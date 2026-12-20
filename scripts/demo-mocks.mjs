import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

const file = 'docs/.vitepress/docs-mocks.json'
const {
  MOCKLET_API_URL: base = 'https://api.mocklet.io',
  MOCKLET_DEMO_EMAIL: email,
  MOCKLET_DEMO_PASSWORD: password,
} = process.env
const ttl_seconds = 2592000
let token

async function request(path, method = 'GET', body) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  const response = await fetch(new URL('/api/v1/' + path, base), {
    method, headers, body, redirect: 'error', signal: AbortSignal.timeout(60000),
  })
  if (method === 'GET' && response.status === 404) return null
  if (!response.ok) {
    console.error(`${method} ${path} failed (HTTP ${response.status})`)
    process.exit(1)
  }
  return response.json()
}

async function readOptional(file) {
  try {
    return await readFile(file)
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

async function refresh(name, previous) {
  const har = await readFile(`docs/public/examples/${name}.har`)
  const rules = await readOptional(`docs/public/examples/${name}.rules.json`)
  // A mock built from another HAR or other rules would answer 404 to what the docs send.
  const source = createHash('sha256').update(har).update(rules ?? '').digest('hex')
  // Docs are served over HTTPS, so an http:// demo mock cannot be called from them.
  if (previous?.base_url?.startsWith('https://') && previous.source_sha256 === source) {
    const path = 'mocks/' + encodeURIComponent(previous.mock_id)
    const current = await request(path)
    if (current?.status === 'active') {
      const updated = await request(path, 'PATCH', { ttl_seconds })
      return { ...previous, ...current, ...updated, source_sha256: source }
    }
  }
  const form = new FormData()
  form.append('file', new Blob([har], { type: 'application/json' }), name + '.har')
  if (rules) form.append('matching_rules', new Blob([rules], { type: 'application/json' }))
  const created = await request(`mocks/file?ttl_seconds=${ttl_seconds}&sequence_mode=stick_last&ssl_enabled=true`, 'POST', form)
  return { ...created, source_sha256: source }
}

async function main() {
  if (!email || !password) {
    console.error('Set MOCKLET_DEMO_EMAIL and MOCKLET_DEMO_PASSWORD')
    process.exit(1)
  }
  const before = await readFile(file, 'utf8')
  const previous = JSON.parse(before).mocks
  token = (await request('auth/login', 'POST', { email, password })).token
  if (!token || typeof token !== 'string') throw new Error()

  const mocks = []
  for (const name of ['mocklet-api', 'coffee-shop']) {
    const { mock_id, base_url, expires_at, source_sha256 } = await refresh(name, previous.find(mock => mock.name === name))
    const url = new URL(base_url)
    if (!mock_id || !/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error()
    mocks.push({ name, mock_id, base_url, source_sha256 })
    console.log(name, mock_id, expires_at)
  }
  const after = JSON.stringify({ mocks }, null, 2) + '\n'
  if (before !== after) {
    await writeFile(file, after)
    console.log('CHANGED=1')
  }
}

// Never dump request details, response bodies or exception causes into CI logs.
main().catch(() => {
  console.error('Demo refresh failed. Check the configuration, HAR files and API response.')
  process.exitCode = 1
})
