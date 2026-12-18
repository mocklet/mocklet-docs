// vitepress-plugin-mermaid registers its component in the app entry, which
// pulled Mermaid and every diagram type into every page. config.mts aliases
// the plugin's component to this wrapper so Mermaid loads only on pages
// that have a diagram.
import { defineAsyncComponent } from 'vue'

export default defineAsyncComponent(() => import('vitepress-plugin-mermaid-component'))
