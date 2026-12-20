// The demo mock's request matching, ported from harmockery internal/domain/matcher.go,
// so tests can tell without a network whether a request would get a recorded answer.
// Method, path, query (without ignored names), whether Authorization is sent (unless
// ignored) and the body (without ignored top-level JSON or multipart fields) must match.
import { readFileSync } from 'node:fs'

const lower = list => new Set((list ?? []).map(name => name.toLowerCase()))

function canonical(pairs, ignored) {
  return pairs.filter(([name]) => name && !ignored.has(name.toLowerCase()))
    .map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`).sort().join('&')
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortKeys(value[key])]))
  }
  return value
}

async function bodyKey(body, contentType, rules) {
  if (!body?.length) return null
  const media = (contentType ?? '').split(';')[0].trim().toLowerCase()
  if (rules.body_parameters?.length && (media === 'application/json' || media.endsWith('+json'))) {
    try {
      const value = JSON.parse(Buffer.from(body).toString('utf8'))
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const ignored = lower(rules.body_parameters)
        for (const key of Object.keys(value)) if (ignored.has(key.toLowerCase())) delete value[key]
        return 'json:' + JSON.stringify(sortKeys(value))
      }
    } catch {}
  }
  if (rules.multipart_parameters?.length && media === 'multipart/form-data' && /boundary=/i.test(contentType)) {
    try {
      const form = await new Response(body, { headers: { 'Content-Type': contentType } }).formData()
      const pairs = []
      for (const [name, value] of form) pairs.push([name, typeof value === 'string' ? value : await value.text()])
      return canonical(pairs, lower(rules.multipart_parameters)) || null
    } catch {}
  }
  return 'raw:' + Buffer.from(body).toString('base64')
}

/** The key of a request: { method, url, headers: { name: value }, body: Uint8Array | string | null }. */
export async function requestKey({ method, url, headers, body }, rules = {}) {
  const parsed = new URL(url)
  const header = name => Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1]
  const auth = lower(rules.headers).has('authorization') ? false : header('authorization') !== undefined
  const bytes = typeof body === 'string' ? Buffer.from(body) : body
  return JSON.stringify([
    method.toUpperCase(), parsed.pathname,
    canonical([...parsed.searchParams], lower(rules.query_parameters)),
    auth, await bodyKey(bytes, header('content-type'), rules),
  ])
}

export function loadDemo(name = 'mocklet-api') {
  const { log } = JSON.parse(readFileSync(`docs/public/examples/${name}.har`, 'utf8'))
  const { ignore } = JSON.parse(readFileSync(`docs/public/examples/${name}.rules.json`, 'utf8'))
  return { entries: log.entries, ignore }
}

function harRequest({ request }) {
  return {
    method: request.method,
    url: request.url,
    headers: Object.fromEntries([
      ...request.headers.map(h => [h.name, h.value]),
      ...request.postData ? [['Content-Type', request.postData.mimeType]] : [],
    ]),
    body: request.postData?.text ?? null,
  }
}

/** The recorded entry a request gets, or undefined when the demo mock would answer 404. */
export async function findEntry(demo, request) {
  for (const [index, entry] of demo.entries.entries()) {
    const rules = demo.ignore[index] ?? {}
    if (await requestKey(request, rules) === await requestKey(harRequest(entry), rules)) return entry
  }
}
