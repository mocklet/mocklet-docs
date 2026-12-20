import DefaultTheme from 'vitepress/theme-without-fonts'
import type { Theme } from 'vitepress'
import { inBrowser, useRoute } from 'vitepress'
import { defineAsyncComponent, nextTick, onMounted, watch, h } from 'vue'
import mediumZoom from 'medium-zoom'
import 'virtual:group-icons.css'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/400.css'
import PageMeta from './components/PageMeta.vue'
import DemoVideo from './components/DemoVideo.vue'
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
  enhanceApp({ app }) {
    app.component('DemoVideo', DemoVideo)
    app.component('ApiReference', defineAsyncComponent(async () => (await import('./openapi')).setupOpenapi(app)))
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
