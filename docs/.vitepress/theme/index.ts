import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { inBrowser, useRoute } from 'vitepress'
import { nextTick, onMounted, watch, h } from 'vue'
import mediumZoom from 'medium-zoom'
import { theme as openapiTheme, useOpenapi } from 'vitepress-openapi/client'
import 'vitepress-openapi/dist/style.css'
import 'virtual:group-icons.css'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/400.css'
import spec from '../generated/openapi.json'
import PageMeta from './components/PageMeta.vue'
import { installDemoSession } from './demo-session'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(PageMeta, { position: 'before' }),
      'doc-footer-before': () => h(PageMeta, { position: 'after' }),
    })
  },
  async enhanceApp(ctx) {
    useOpenapi({ spec: spec as never })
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
