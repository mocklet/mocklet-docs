// The OpenAPI contract without what the public reference must not show: operations marked
// x-internal and the components that only they use.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

const methods = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'])

export function readContract(root = '.') {
  return parse(readFileSync(join(root, 'external/contract/openapi.yaml'), 'utf8'))
}

/** "METHOD /path" of every internal operation. */
export function internalOperations(spec) {
  return Object.entries(spec.paths).flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([method, operation]) => methods.has(method) && (item['x-internal'] === true || operation['x-internal'] === true))
      .map(([method]) => `${method.toUpperCase()} ${path}`))
}

// "section/name" of every component that the paths use, directly or through other components.
function usedComponents(spec) {
  const used = new Set()
  const use = (section, name) => {
    const key = `${section}/${name}`
    if (used.has(key)) return
    used.add(key)
    visit(spec.components?.[section]?.[name])
  }
  const visit = (node) => {
    if (!node || typeof node !== 'object') return
    if (typeof node.$ref === 'string') use(...node.$ref.split('/').slice(2))
    Object.values(node).forEach(visit)
  }
  visit(spec.paths)
  const operations = Object.values(spec.paths).flatMap(item => Object.values(item))
  for (const requirement of [spec, ...operations].flatMap(node => node?.security ?? [])) {
    Object.keys(requirement).forEach(name => use('securitySchemes', name))
  }
  return used
}

export function publicContract(spec) {
  const result = structuredClone(spec)
  const before = usedComponents(result)
  for (const operation of internalOperations(result)) {
    const [method, path] = operation.split(' ')
    delete result.paths[path][method.toLowerCase()]
    if (!Object.keys(result.paths[path]).some(key => methods.has(key))) delete result.paths[path]
  }
  const after = usedComponents(result)
  for (const key of before) {
    const [section, name] = key.split('/')
    if (!after.has(key)) delete result.components[section][name]
  }
  return result
}
