// Loaded only by the API reference page: vitepress-openapi and the bundled
// spec are large, so the rest of the site must not pay for them.
import { defineComponent, h, onMounted, type App } from 'vue'
import { theme as openapiTheme, useOpenapi, usePlayground, OASpec } from 'vitepress-openapi/client'
import 'vitepress-openapi/dist/style.css'
import spec from '../generated/openapi.json'
import demoMocks from '../docs-mocks.json'

const apiDemo = (demoMocks.mocks as Array<{ name: string, mock_id: string, base_url: string }>).find((mock) => mock.name === 'mocklet-api')

let installed = false

export function setupOpenapi(app: App) {
  if (!installed) {
    installed = true
    const playgroundSpec = apiDemo ? structuredClone(spec) : spec
    if (apiDemo) {
      playgroundSpec.servers = [{ url: apiDemo.base_url, description: 'Demo mock' }]
      usePlayground().setSecuritySchemeDefaultValues({ 'http-bearer': '<placeholder>' })
      // The playground synthesizes a body unless the oneOf example is on the media type.
      const media = playgroundSpec.paths['/api/v1/mocks'].post.requestBody.content['application/json']
      Object.assign(media, { examples: { wrapped: { value: spec.components.schemas.CreateMockWrapped.example } } })
    }
    useOpenapi({
      spec: playgroundSpec as never,
      config: {
        storage: { prefix: `mocklet-docs-${apiDemo?.mock_id ?? 'offline'}`, persistAuth: false },
        // Try it out must call a demo mock of the Mocklet API, never the real API
        // (it has no CORS for the docs and needs an account). Until that demo mock
        // is listed in docs-mocks.json, the button is hidden.
        operation: apiDemo ? {} : { hiddenSlots: ['playground', 'try-it'] },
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
