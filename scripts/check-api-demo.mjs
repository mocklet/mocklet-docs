// Checks the live mocklet-api demo mock behind Try it out on /reference/api/:
// every recorded request gets its recorded status, and requests the reader may edit
// (other body values, optional query parameters, another or no token, a real file
// upload) still match. Run after the demo mocks are refreshed and after each deploy.
// Usage: node scripts/check-api-demo.mjs [base_url]   (default: docs-mocks.json)
import { readFileSync } from 'node:fs'
import { loadDemo } from './demo-match.mjs'

const { mocks } = JSON.parse(readFileSync('docs/.vitepress/docs-mocks.json', 'utf8'))
const base = (process.argv[2] ?? mocks.find(mock => mock.name === 'mocklet-api')?.base_url ?? '').replace(/\/$/, '')
if (!base) throw new Error('No mocklet-api demo mock in docs-mocks.json')
const { entries } = loadDemo()

async function send(method, path, { headers = {}, body } = {}) {
  const response = await fetch(base + path, {
    method, headers: { 'X-Mocklet-Session': 'docs-check', ...headers }, body,
    redirect: 'manual', signal: AbortSignal.timeout(30000),
  })
  await response.arrayBuffer()
  return response.status
}

const failures = []
async function expectStatus(name, expected, method, path, init) {
  let status
  for (let attempt = 0; attempt < 3 && status === undefined; attempt++) {
    try {
      status = await send(method, path, init)
    } catch (error) {
      if (attempt === 2) status = String(error.cause?.code ?? error.name)
    }
  }
  if (status !== expected) failures.push(`${name}: expected ${expected}, got ${status}`)
}

for (const { request, response } of entries) {
  const url = new URL(request.url)
  const headers = Object.fromEntries(request.headers.map(h => [h.name, h.value]))
  await expectStatus(`${request.method} ${url.pathname}`, response.status, request.method,
    url.pathname + url.search, { headers, body: request.postData?.text })
}

const json = { 'Content-Type': 'application/json' }
const form = new FormData()
form.append('file', new Blob(['{"log":{"version":"1.2","entries":[]}}'], { type: 'application/json' }), 'mine.har')
await expectStatus('edited JSON body', 200, 'POST', '/api/v1/auth/login',
  { headers: json, body: '{ "password": "another", "email": "someone@example.org" }' })
await expectStatus('optional query parameters', 200, 'GET', '/api/v1/mocks?limit=5&cursor=abc',
  { headers: { Authorization: 'Bearer mine' } })
await expectStatus('no token', 200, 'GET', '/api/v1/auth/me')
await expectStatus('real multipart upload', 200, 'POST', '/api/v1/har/validate-file', { body: form })
await expectStatus('unrecorded ID still misses', 404, 'GET', '/api/v1/mocks/not-recorded')

if (failures.length) {
  console.error(`Demo mock ${base} does not answer as recorded:\n${failures.join('\n')}`)
  process.exitCode = 1
} else {
  console.log(`Demo mock ${base}: ${entries.length} operations and 5 edited requests answer as expected`)
}
