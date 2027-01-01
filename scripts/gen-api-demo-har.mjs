// Builds the demo mock behind "Try it out" on /reference/api/ from the OpenAPI contract.
// One source, three outputs, so the form and the mock can never disagree:
//   docs/public/examples/mocklet-api.har         one recorded exchange per public operation
//   docs/public/examples/mocklet-api.rules.json  matching rules the demo mock is created with
//   docs/.vitepress/api-demo.json                the values the form starts with (body, path, query)
// `--check` fails when the committed files are not what the contract produces.
import { readFileSync, writeFileSync } from 'node:fs'
import { STATUS_CODES } from 'node:http'
import { publicContract, readContract } from './public-contract.mjs'

const outputs = {
  har: 'docs/public/examples/mocklet-api.har',
  rules: 'docs/public/examples/mocklet-api.rules.json',
  form: 'docs/.vitepress/api-demo.json',
}
const spec = publicContract(readContract())
const json = 'application/json'
const entries = []
const ignore = {}
const form = {}

function resolve(node) {
  return node?.$ref ? node.$ref.split('/').slice(1).reduce((obj, key) => obj[key], spec) : node
}

// A value for a required property without an example.
function placeholder(node) {
  node = resolve(node)
  if (node.format === 'date-time') return '2026-01-01T12:00:00Z'
  if (node.type === 'integer') return node.minimum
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
      const value = example(property, seen) ?? (node.required?.includes(key) ? placeholder(property) : undefined)
      if (value !== undefined) result[key] = value
    }
    return result
  }
  return node.enum?.[0] ?? node.default
}

// Top-level field names a body of this schema can have.
function fields(node, ancestors = new Set()) {
  node = resolve(node)
  if (!node || ancestors.has(node)) return []
  const seen = new Set(ancestors).add(node)
  const parts = [node.schema, ...node.allOf ?? [], ...node.oneOf ?? [], ...node.anyOf ?? []]
  return [...Object.keys(node.properties ?? {}), ...parts.flatMap(part => part ? fields(part, seen) : [])]
}

function redact(value) {
  if (value === undefined) return
  return JSON.parse(JSON.stringify(value, (key, item) => {
    if (typeof item !== 'string') return item
    if (/password/i.test(key)) return 'DEMO_PASSWORD'
    if (/(token|token_prefix|secret|one_time_code|authorization|cookie|api_key)$/i.test(key)) return 'DEMO_TOKEN'
    if (key === 'invite_url') return 'https://example.com/invite/DEMO_TOKEN'
    return item
  }))
}

// The value a parameter gets in the recording and in the form.
function parameterValue(param) {
  const value = example(param)
  if (value !== undefined) return value
  if (param.in === 'path') return param.name.endsWith('token') ? 'DEMO_INVITATION_TOKEN_PLACEHOLDER' : 'demo-id'
  // Query parameters are ignored by the demo mock, so any value the reader types still matches.
  if (param.required) return `demo-${param.name}`
}

// A response the demo can replay: the first 2xx, else the first 3xx (without Location, so
// the browser shows it instead of following it to a site that has no CORS for the docs).
function pickResponse(op) {
  const codes = Object.keys(op.responses ?? {})
  const code = codes.find(c => /^2\d\d$/.test(c)) ?? codes.find(c => /^3\d\d$/.test(c))
  if (!code) throw new Error(`${op.operationId}: no 2xx or 3xx response to record`)
  const { content = {}, headers = {} } = resolve(op.responses[code])
  const [mimeType = json, media] = Object.entries(content).find(([type]) => type === json) ?? Object.entries(content)[0] ?? []
  let text = ''
  if (media) {
    const value = redact(example(media))
    if (mimeType === json || mimeType.endsWith('+json')) text = JSON.stringify(value ?? {})
    else text = typeof value === 'string' ? value : `Demo ${mimeType} response of ${op.operationId}\n`
  }
  const responseHeaders = text ? [{ name: 'Content-Type', value: mimeType }] : []
  for (const [name, header] of Object.entries(headers)) {
    const value = example(header)
    if (value !== undefined && name.toLowerCase() !== 'location') responseHeaders.push({ name, value: String(value) })
  }
  return { code, mimeType, text, headers: responseHeaders }
}

const common = { httpVersion: 'HTTP/1.1', cookies: [], headersSize: -1 }
for (const [path, operations] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(operations)) {
    if (method === 'parameters') continue
    const parameters = [...operations.parameters ?? [], ...op.parameters ?? []].map(resolve)
    const defaults = { path: {}, query: {} }

    const concrete = path.replace(/\{([^}]+)\}/g, (_, name) => {
      const value = parameterValue(parameters.find(p => p.in === 'path' && p.name === name))
      defaults.path[name] = value
      return encodeURIComponent(value)
    })
    const url = new URL(concrete, 'https://api.example.com')
    for (const param of parameters) {
      if (param.in !== 'query' || !param.required) continue
      const value = parameterValue(param)
      defaults.query[param.name] = value
      url.searchParams.set(param.name, String(value))
    }

    const requestBody = resolve(op.requestBody)
    const rules = {
      // Every query parameter and every top-level body field is left out of the request key,
      // so editing a value in the form still gets the recorded answer.
      query_parameters: parameters.filter(p => p.in === 'query').map(p => p.name),
      // The playground sends a token only for some operations; the demo answers either way.
      headers: ['Authorization'],
    }
    const requestHeaders = []
    let postData
    if (requestBody?.content?.[json]) {
      const body = redact(example(requestBody.content[json]))
      if (body !== undefined) {
        defaults.body = body
        const text = JSON.stringify(body)
        postData = { mimeType: json, text }
        requestHeaders.push({ name: 'Content-Type', value: json })
        rules.body_parameters = [...new Set([...fields(requestBody.content[json]), ...Object.keys(body)])]
      }
    } else if (requestBody?.content?.['multipart/form-data']) {
      // Recorded without a body: with every field ignored, any multipart body matches it.
      rules.multipart_parameters = [...new Set(fields(requestBody.content['multipart/form-data']))]
    }
    const security = op.security ?? spec.security ?? []
    if (security.length && security.every(requirement => Object.keys(requirement).length)) {
      requestHeaders.push({ name: 'Authorization', value: 'Bearer <placeholder>' })
    }

    const response = pickResponse(op)
    const size = Buffer.byteLength(response.text)
    ignore[entries.length] = Object.fromEntries(Object.entries(rules).filter(([, list]) => list.length))
    form[`${method.toUpperCase()} ${path}`] = defaults
    entries.push({
      startedDateTime: '2026-01-01T00:00:00.000Z', time: 0,
      request: {
        method: method.toUpperCase(), url: url.href, ...common,
        headers: requestHeaders,
        queryString: Array.from(url.searchParams, ([name, value]) => ({ name, value })),
        ...(postData && { postData }),
        bodySize: postData ? Buffer.byteLength(postData.text) : 0,
      },
      response: {
        status: Number(response.code), statusText: STATUS_CODES[response.code], ...common,
        headers: response.headers,
        content: { size, mimeType: response.mimeType, ...(size && { text: response.text }) },
        redirectURL: '', bodySize: size,
      },
      cache: {}, timings: { send: 0, wait: 0, receive: 0 },
    })
  }
}

const files = {
  [outputs.har]: { log: { version: '1.2', creator: { name: 'Mocklet docs', version: '1.0' }, entries } },
  [outputs.rules]: { ignore },
  [outputs.form]: { operations: form },
}
let stale = false
for (const [file, value] of Object.entries(files)) {
  const text = JSON.stringify(value, null, 2) + '\n'
  if (!process.argv.includes('--check')) writeFileSync(file, text)
  else if (readFileSync(file, 'utf8') !== text) {
    console.error(`${file} is out of date with external/contract: run "npm run gen:api-har" and commit it`)
    stale = true
  }
}
if (stale) process.exitCode = 1
