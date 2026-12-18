import { readFileSync, writeFileSync } from 'node:fs'
import { STATUS_CODES } from 'node:http'
import { parse } from 'yaml'

const spec = parse(readFileSync('external/contract/openapi.yaml', 'utf8'))
const mimeType = 'application/json'
const entries = []

function resolve(node) {
  return node?.$ref ? node.$ref.split('/').slice(1).reduce((obj, key) => obj[key], spec) : node
}

// Some contract schemas provide examples only on individual properties.
function example(node, ancestors = new Set()) {
  node = resolve(node)
  if (!node || ancestors.has(node)) return
  if ('example' in node) return node.example
  if (node.examples) return resolve(Object.values(node.examples)[0])?.value
  const seen = new Set(ancestors).add(node)
  if (node.schema) return example(node.schema, seen)
  if (node.oneOf) {
    for (const alternative of node.oneOf) {
      const value = example(alternative, seen)
      if (value !== undefined) return value
    }
  }
  if (node.items) {
    const item = example(node.items, seen)
    return item === undefined ? [] : [item]
  }
  if (node.allOf) return Object.assign({}, ...node.allOf.map(part => example(part, seen)))
  if (node.properties) {
    const result = {}
    for (const [key, property] of Object.entries(node.properties)) {
      const value = example(property, seen)
      if (value !== undefined) result[key] = value
    }
    return result
  }
  return node.enum?.[0] ?? node.default
}

function json(value) {
  return JSON.stringify(value, (key, item) => {
    if (typeof item !== 'string') return item
    if (/password/i.test(key)) return 'DEMO_PASSWORD'
    if (/(token|token_prefix|secret|one_time_code|authorization|cookie|api_key)$/i.test(key)) return 'DEMO_TOKEN'
    if (key === 'invite_url') return 'https://example.com/invite/DEMO_TOKEN'
    return item
  })
}

const common = { httpVersion: 'HTTP/1.1', cookies: [], headersSize: -1 }
const contentType = { name: 'Content-Type', value: mimeType }
for (const [path, operations] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(operations)) {
    const parameters = [...operations.parameters ?? [], ...op.parameters ?? []].map(resolve)
    for (const [code, response] of Object.entries(op.responses ?? {})) {
      if (!/^2\d\d$/.test(code)) continue
      const { content, headers } = resolve(response)
      const text = json(example(content?.[mimeType]))
      if (text === undefined) continue

      const concrete = path.replace(/\{([^}]+)\}/g, (_, name) => {
        const param = parameters.find(p => p.in === 'path' && p.name === name)
        return encodeURIComponent(example(param) ?? (name.endsWith('token') ? 'DEMO_INVITATION_TOKEN_PLACEHOLDER' : 'demo-id'))
      })
      const body = json(example(resolve(op.requestBody)?.content?.[mimeType]))
      const url = new URL(concrete, 'https://api.example.com')
      for (const param of parameters) {
        if (param.in !== 'query' || !param.required) continue
        const value = example(param)
        if (value === undefined) throw new Error(`Missing example for ${op.operationId}: ${param.name}`)
        url.searchParams.set(param.name, String(value))
      }
      const queryString = Array.from(url.searchParams, ([name, value]) => ({ name, value }))
      const requestHeaders = body ? [contentType] : []
      const security = op.security ?? spec.security ?? []
      if (security.length && security.every(requirement => Object.keys(requirement).length)) {
        requestHeaders.push({ name: 'Authorization', value: 'Bearer <placeholder>' })
      }
      const responseHeaders = [contentType]
      for (const [name, header] of Object.entries(headers ?? {})) {
        const value = example(header)
        if (value !== undefined) responseHeaders.push({ name, value: String(value) })
      }
      const size = Buffer.byteLength(text)
      entries.push({
        startedDateTime: '2026-01-01T00:00:00.000Z', time: 0,
        request: {
          method: method.toUpperCase(), url: url.href, ...common,
          headers: requestHeaders, queryString,
          ...(body && { postData: { mimeType, text: body } }),
          bodySize: body ? Buffer.byteLength(body) : 0,
        },
        response: {
          status: Number(code), statusText: STATUS_CODES[code], ...common,
          headers: responseHeaders, content: { size, mimeType, text }, redirectURL: '', bodySize: size,
        },
        cache: {}, timings: { send: 0, wait: 0, receive: 0 },
      })
      break
    }
  }
}

const log = { version: '1.2', creator: { name: 'Mocklet docs', version: '1.0' }, entries }
writeFileSync('docs/public/examples/mocklet-api.har', JSON.stringify({ log }, null, 2) + '\n')
