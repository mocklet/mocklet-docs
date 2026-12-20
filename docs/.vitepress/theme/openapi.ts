// Loaded only by the API reference page: vitepress-openapi and the bundled
// spec are large, so the rest of the site must not pay for them.
import { defineComponent, h, onMounted, type App } from 'vue'
import { theme as openapiTheme, useOpenapi, usePlayground, OASpec } from 'vitepress-openapi/client'
import 'vitepress-openapi/dist/style.css'
import spec from '../generated/openapi.json'
import demoMocks from '../docs-mocks.json'
import apiDemo from '../api-demo.json'

const demoMock = (demoMocks.mocks as Array<{ name: string, mock_id: string, base_url: string }>).find((mock) => mock.name === 'mocklet-api')

type Spec = typeof spec & Record<string, any>
type Defaults = { path: Record<string, unknown>, query: Record<string, unknown>, body?: unknown }

// The form must start with exactly the values recorded in the demo mock
// (scripts/gen-api-demo-har.mjs writes both), or the default request misses it.
// Left alone, the playground synthesizes bodies from schemas and leaves
// parameters without an example empty.
function useRecordedValues(target: Spec) {
  const resolve = (node: any) => node?.$ref
    ? node.$ref.split('/').slice(1).reduce((obj: any, key: string) => obj[key], target)
    : node
  for (const [key, defaults] of Object.entries(apiDemo.operations as Record<string, Defaults>)) {
    const [method, path] = key.split(' ')
    const operations = target.paths[path]
    const op = operations[method.toLowerCase()]
    const values: Record<string, unknown> = { ...defaults.path, ...defaults.query }
    const own = (list: any[] = []) => list.map((param) => {
      const resolved = resolve(param)
      return resolved.name in values && resolved.in !== 'header'
        ? { ...resolved, example: values[resolved.name], schema: { ...resolved.schema, example: values[resolved.name] } }
        : param
    })
    // Path-level parameters are copied onto the operation so each one gets its own value.
    op.parameters = [
      ...own(operations.parameters).filter((p: any) => !(op.parameters ?? []).some((o: any) => resolve(o).name === resolve(p).name)),
      ...own(op.parameters),
    ]
    const media = resolve(op.requestBody)?.content?.['application/json']
    if (media && 'body' in defaults) {
      op.requestBody = structuredClone(resolve(op.requestBody))
      Object.assign(op.requestBody.content['application/json'], { example: defaults.body, examples: { recorded: { value: defaults.body } } })
    }
  }
}

let installed = false

export function setupOpenapi(app: App) {
  if (!installed) {
    installed = true
    const playgroundSpec: Spec = demoMock ? structuredClone(spec) : spec
    if (demoMock) {
      playgroundSpec.servers = [{ url: demoMock.base_url, description: 'Demo mock' }]
      usePlayground().setSecuritySchemeDefaultValues({ 'http-bearer': '<placeholder>' })
      useRecordedValues(playgroundSpec)
    }
    useOpenapi({
      spec: playgroundSpec as never,
      config: {
        storage: { prefix: `mocklet-docs-${demoMock?.mock_id ?? 'offline'}`, persistAuth: false },
        // Try it out must call a demo mock of the Mocklet API, never the real API
        // (it has no CORS for the docs and needs an account). Until that demo mock
        // is listed in docs-mocks.json, the button is hidden.
        operation: demoMock ? {} : { hiddenSlots: ['playground', 'try-it'] },
      },
    })
    openapiTheme.enhanceApp({ app } as never)
  }
  return ApiReference
}

// The reference hydrates after its chunk loads; tests wait for this flag
// before clicking Try it out.
const ApiReference = defineComponent({
  name: 'ApiReference',
  setup() {
    onMounted(() => { (window as { __apiReferenceReady?: boolean }).__apiReferenceReady = true })
    return () => h(OASpec)
  },
})
