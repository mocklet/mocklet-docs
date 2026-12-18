import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { inBrowser, useRoute } from 'vitepress'
import { nextTick, onMounted, watch, h } from 'vue'
import mediumZoom from 'medium-zoom'
import { theme as openapiTheme, useOpenapi, usePlayground } from 'vitepress-openapi/client'
import 'vitepress-openapi/dist/style.css'
import 'virtual:group-icons.css'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/400.css'
import spec from '../generated/openapi.json'
import PageMeta from './components/PageMeta.vue'
import { installDemoSession } from './demo-session'
import demoMocks from '../docs-mocks.json'
import './custom.css'

const apiDemo = (demoMocks.mocks as Array<{ name: string, mock_id: string, base_url: string }>).find((mock) => mock.name === 'mocklet-api')

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(PageMeta, { position: 'before' }),
      'doc-footer-before': () => h(PageMeta, { position: 'after' }),
    })
  },
  async enhanceApp(ctx) {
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
    openapiTheme.enhanceApp(ctx)
    if (inBrowser) installDemoSession()
  },
  setup() {
    const route = useRoute()
    // Screenshots open full size on click; skip images inside links.
    const zoom = () => {
      if (inBrowser) mediumZoom('.vp-doc img:not(a img)', { background: 'var(--vp-c-bg)' })
    }
    onMounted(zoom)
    watch(() => route.path, () => nextTick(zoom))
  },
} satisfies Theme
