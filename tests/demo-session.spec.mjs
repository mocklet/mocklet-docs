import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const { mocks } = JSON.parse(readFileSync('docs/.vitepress/docs-mocks.json', 'utf8'))
const api = mocks.find(mock => mock.name === 'mocklet-api')
const { log } = JSON.parse(readFileSync('docs/public/examples/mocklet-api.har', 'utf8'))

test.skip(!mocks.length, 'No demo mocks configured')

test('demo requests carry a private session header', async ({ page, baseURL }) => {
  const origin = new URL((api ?? mocks[0]).base_url).origin
  const requests = []
  let recording
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === baseURL) return route.continue()
    if (url.origin !== origin || !recording) return route.abort()
    if (request.method() !== 'OPTIONS') requests.push(request)
    await route.fulfill({
      status: recording.response.status,
      contentType: 'application/json',
      body: recording.response.content.text,
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  })

  await page.addInitScript(() => {
    const header = /X-Mocklet-Session/i
    window.headerExposed = false
    new MutationObserver(records => {
      for (const change of records) {
        if (header.test(change.oldValue) ||
            (change.type === 'attributes' && header.test(change.target.getAttribute(change.attributeName))) ||
            (change.type === 'characterData' && header.test(change.target.data))) {
          window.headerExposed = true
        }
        for (const node of change.addedNodes) {
          if (header.test(node.outerHTML ?? node.textContent)) window.headerExposed = true
        }
      }
    }).observe(document, {
      subtree: true, childList: true, attributeOldValue: true, characterDataOldValue: true,
    })
  })

  const response = await page.goto('/reference/api/')
  expect(await response.text()).not.toMatch(/X-Mocklet-Session/i)
  await page.waitForFunction(() => !!document.querySelector('#app').__vue_app__)
  // The API reference is a lazy chunk and hydrates after the app mounts.
  await page.waitForFunction(() => window.__apiReferenceReady === true)

  async function exercise(id, method, path, responseText, authorization = null) {
    recording = log.entries.find(({ request }) =>
      request.method === method && new URL(request.url).pathname === path)
    const expected = recording.request
    const url = new URL(expected.url)
    const button = page.locator(`.OAPath:has(#${id})`).getByRole('button', { name: 'Try it out', exact: true })
    if (api) {
      // Operations hydrate on entering the viewport.
      await button.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
      await expect(button).toBeInViewport()
      await button.click()
    } else {
      await expect(button).toHaveCount(0)
      await page.evaluate(url => fetch(url), origin + path)
    }
    await expect.poll(() => requests.length).toBe(1)
    const request = requests.shift()
    expect(request.method()).toBe(method)
    expect(request.url()).toBe((api?.base_url ?? origin).replace(/\/$/, '') + path + url.search)
    expect(Array.from(url.searchParams, ([name, value]) => ({ name, value }))).toEqual(expected.queryString)
    expect(await request.headerValue('x-mocklet-session')).toMatch(/^[a-z0-9_-]{1,64}$/i)
    const auth = expected.headers.find(h => h.name === 'Authorization')?.value ?? null
    expect(auth).toBe(authorization)
    expect(await request.headerValue('authorization')).toBe(auth)
    expect(request.postDataJSON()).toEqual(expected.postData ? JSON.parse(expected.postData.text) : null)
    if (api) await expect(button.locator('xpath=../details')).toContainText(responseText)
  }

  await exercise('healthCheck', 'GET', '/health', 'ok')
  if (api) await exercise('createMockRaw', 'POST', '/api/v1/mocks', 'abc123', 'Bearer <placeholder>')
  expect(await page.evaluate(() => window.headerExposed)).toBe(false)
})
