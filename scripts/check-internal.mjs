// Fails when a published file has an operation that the contract marks x-internal.
import { existsSync, readFileSync } from 'node:fs'
import { internalOperations, readContract } from './public-contract.mjs'

const published = {
  spec: 'docs/public/openapi.json',
  page: 'docs/.vitepress/generated/openapi.json',
  har: 'docs/public/examples/mocklet-api.har',
  form: 'docs/.vitepress/api-demo.json',
}
const missing = Object.values(published).filter(file => !existsSync(file))
if (missing.length) throw new Error(`${missing.join(', ')} not found: run "npm run sync"`)
const read = file => JSON.parse(readFileSync(file, 'utf8'))

const internal = internalOperations(readContract())
const problems = []
for (const file of [published.spec, published.page]) {
  const spec = read(file)
  for (const operation of internalOperations(spec)) problems.push(`${file}: ${operation} is marked x-internal`)
  for (const operation of internal) {
    const [method, path] = operation.split(' ')
    if (spec.paths[path]?.[method.toLowerCase()]) problems.push(`${file}: ${operation}`)
  }
}
const recorded = read(published.har).log.entries.map(({ request }) => [request.method, new URL(request.url).pathname])
const form = Object.keys(read(published.form).operations)
for (const operation of internal) {
  const [method, path] = operation.split(' ')
  const pattern = new RegExp(`^${path.split(/\{[^}]+\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]+')}$`)
  if (recorded.some(([m, p]) => m === method && pattern.test(p))) problems.push(`${published.har}: ${operation}`)
  if (form.includes(operation)) problems.push(`${published.form}: ${operation}`)
}
if (problems.length) {
  console.error(`Internal operations must not be published:\n${problems.join('\n')}`)
  process.exitCode = 1
} else {
  console.log(`no internal operations in the published API files (${internal.length} in the contract)`)
}
