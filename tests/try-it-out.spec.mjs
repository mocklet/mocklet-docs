// Every operation on /reference/api/ must get a recorded answer from the demo mock when the
// reader presses Try it out without changing anything, and still get one after editing values.
// Requests are answered here by the same matching rules the demo mock uses (scripts/demo-match.mjs),
// so this needs no network; scripts/check-api-demo.mjs checks the live mock.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { findEntry, loadDemo } from '../scripts/demo-match.mjs'

const { mocks } = JSON.parse(readFileSync('docs/.vitepress/docs-mocks.json', 'utf8'))
const api = mocks.find(mock => mock.name === 'mocklet-api')
const demo = loadDemo()
// Every operation that was used stays in the memory of its page: all of them on one page took
// 1.4 GB, and the browser was killed in the 2 GB of a CI job.
const OPERATIONS_PER_PAGE = 40

test.skip(!api, 'No mocklet-api demo mock configured')

async function openReference(page, baseURL, answer) {
  const origin = new URL(api.base_url).origin
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === baseURL) return route.continue()
    if (url.origin !== origin) return route.abort()
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const entry = await answer({
      method: request.method(), url: request.url(),
      headers: await request.allHeaders(), body: request.postDataBuffer(),
    })
    if (!entry) {
      return route.fulfill({ status: 404, contentType: 'application/json', headers: cors, body: '{"code":"endpoint_not_found","message":"No matching endpoint found"}' })
    }
    const { status, content } = entry.response
    await route.fulfill({ status, headers: { ...cors, 'Content-Type': content.mimeType }, body: content.text ?? '' })
  })
  await page.goto('/reference/api/')
  await page.waitForFunction(() => window.__apiReferenceReady === true)
  return page.locator('.OAPath')
}

async function tryIt(page, operation, sent) {
  // Operations hydrate on entering the viewport.
  await operation.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  const button = operation.getByRole('button', { name: 'Try it out', exact: true })
  await expect(button).toBeVisible()
  const before = sent.length
  await button.click()
  try {
    await expect.poll(() => sent.length, { timeout: 5000 }).toBe(before + 1)
  } catch {
    return { title: await operation.locator('h1, h2').first().innerText() }
  }
  return sent[before]
}

test('every operation gets its recorded answer with the default values', async ({ browser, baseURL }) => {
  // CI needs up to 2 s for one operation, and the API keeps growing.
  test.setTimeout(60000 + demo.entries.length * 3000)
  const sent = []
  const answer = async request => {
    const entry = await findEntry(demo, request)
    sent.push({ request, entry })
    return entry
  }
  const misses = []
  const answered = new Set()
  for (let start = 0; start < demo.entries.length; start += OPERATIONS_PER_PAGE) {
    const page = await browser.newPage({ baseURL })
    const operations = await openReference(page, baseURL, answer)
    await expect(operations).toHaveCount(demo.entries.length)
    const end = Math.min(start + OPERATIONS_PER_PAGE, demo.entries.length)
    for (let i = start; i < end; i++) {
      const { request, entry, title } = await tryIt(page, operations.nth(i), sent)
      if (!request) misses.push(`${title}: the form sent no request`)
      else if (!entry) misses.push(`${request.method} ${new URL(request.url).pathname}${new URL(request.url).search}`)
      else answered.add(entry)
    }
    await page.close()
  }
  expect(misses, 'Try it out requests the demo mock would answer with 404').toEqual([])
  expect(answered.size).toBe(demo.entries.length)
})

test('edited values still get the recorded answer', async () => {
  const base = api.base_url.replace(/\/$/, '')
  const cases = {
    'changed JSON body values': { method: 'POST', url: base + '/api/v1/auth/login', headers: { 'Content-Type': 'application/json' }, body: '{ "password": "another", "email": "someone@example.org" }' },
    'optional query parameters': { method: 'GET', url: base + '/api/v1/mocks?limit=5&cursor=abc', headers: { Authorization: 'Bearer mine' }, body: null },
    'changed required query value': { method: 'POST', url: base + '/api/v1/mocks?ttl_seconds=60', headers: { 'Content-Type': 'application/json' }, body: '{"har":{"log":{"entries":[]}}}' },
    'no token': { method: 'GET', url: base + '/api/v1/auth/me', headers: {}, body: null },
  }
  const form = new FormData()
  form.append('file', new Blob(['{"log":{}}'], { type: 'application/json' }), 'mine.har')
  const multipart = new Request('https://x.invalid', { method: 'POST', body: form })
  cases['a real multipart upload'] = {
    method: 'POST', url: base + '/api/v1/har/validate-file',
    headers: { 'Content-Type': multipart.headers.get('content-type') }, body: Buffer.from(await multipart.arrayBuffer()),
  }
  for (const [name, request] of Object.entries(cases)) {
    expect(await findEntry(demo, request), name).toBeTruthy()
  }
  // A path that was never recorded still misses: the demo answers only the documented example IDs.
  expect(await findEntry(demo, { method: 'GET', url: base + '/api/v1/mocks/other', headers: {}, body: null })).toBeUndefined()
})
