import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons'
import llmstxt from 'vitepress-plugin-llms'
import { sidebar } from './sidebar'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const hostname = 'https://docs.mocklet.io'
const mermaidComponent = createRequire(import.meta.url).resolve('vitepress-plugin-mermaid/Mermaid.vue')
const description = 'Documentation for Mocklet: turn recorded HAR traffic into live API mocks for frontend development, testing and CI.'
// Umami: the landing's website ID, reports are split by hostname. Empty in local builds.
const umamiWebsiteId = process.env.UMAMI_WEBSITE_ID?.trim()

export default withMermaid(defineConfig({
  lang: 'en-US',
  title: 'Mocklet Docs',
  description,
  cleanUrls: true,
  lastUpdated: true,
  // Pages synced from other repositories are listed in .gitignore and built like any other page.
  srcExclude: ['**/README.md'],
  sitemap: { hostname },
  // Mermaid is loaded on demand (theme/lazy-mermaid.ts); fetch it at low priority only.
  shouldPreload: (link) => !/(^|\/)Mermaid\.[\w-]+\.js$/.test(link),

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }],
    ['meta', { name: 'theme-color', content: '#1a1d23' }],
    ['meta', { property: 'og:site_name', content: 'Mocklet Docs' }],
    ['meta', { property: 'og:image', content: `${hostname}/og-image.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: 'Mocklet Docs: record traffic, serve mocks' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ...(umamiWebsiteId
      ? [['script', { defer: '', src: 'https://cloud.umami.is/script.js', 'data-website-id': umamiWebsiteId }] as [string, Record<string, string>]]
      : []),
  ],

  transformPageData(pageData) {
    const canonical = `${hostname}/${pageData.relativePath}`
      .replace(/index\.md$/, '')
      .replace(/\.md$/, '')
    pageData.frontmatter.head ??= []
    pageData.frontmatter.head.push(['link', { rel: 'canonical', href: canonical }])
    // Link previews (Slack, social networks) show the page, not only the site.
    const title = pageData.frontmatter.title ?? pageData.title
    const pageDescription = pageData.frontmatter.description ?? pageData.description ?? description
    pageData.frontmatter.head.push(
      ['meta', { property: 'og:type', content: pageData.relativePath === 'index.md' ? 'website' : 'article' }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:title', content: title ? `${title} | Mocklet Docs` : 'Mocklet Docs' }],
      ['meta', { property: 'og:description', content: pageDescription }],
    )
    // Draft pages are built so links work, but search engines should not index them yet.
    if (pageData.frontmatter.draft) pageData.frontmatter.head.push(['meta', { name: 'robots', content: 'noindex' }])
  },

  markdown: {
    image: { lazyLoading: true },
    theme: { light: 'github-light-default', dark: 'github-dark-default' },
    codeTransformers: [{
      // github-light-default comments are #6E7781, 4.2:1 on the code background; WCAG AA needs 4.5:1.
      name: 'accessible-light-comments',
      span(node) {
        const style = node.properties.style
        if (typeof style === 'string') node.properties.style = style.replace(/--shiki-light:#6E7781/i, '--shiki-light:#57606A')
      },
    }],
    config(md) {
      md.use(groupIconMdPlugin)
    },
  },

  vite: {
    resolve: {
      alias: [
        // See theme/lazy-mermaid.ts.
        { find: /^vitepress-plugin-mermaid\/Mermaid\.vue$/, replacement: fileURLToPath(new URL('./theme/lazy-mermaid.ts', import.meta.url)) },
        { find: /^vitepress-plugin-mermaid-component$/, replacement: mermaidComponent },
        // See theme/components/VPSidebarItem.vue.
        { find: /^.*\/VPSidebarItem\.vue$/, replacement: fileURLToPath(new URL('./theme/components/VPSidebarItem.vue', import.meta.url)) },
      ],
    },
    plugins: [
      groupIconVitePlugin(),
      llmstxt({ domain: hostname }),
    ],
  },

  themeConfig: {
    logo: { src: '/logo.png', alt: 'Mocklet' },
    siteTitle: 'Docs',
    nav: [
      { text: 'Get started', link: '/get-started/', activeMatch: '^/get-started/' },
      { text: 'Guides', link: '/guides/web/create-mock', activeMatch: '^/guides/' },
      { text: 'Integrations', link: '/integrations/', activeMatch: '^/integrations/' },
      { text: 'Reference', link: '/reference/api/', activeMatch: '^/reference/' },
      { text: 'Self-hosting', link: '/self-hosting/', activeMatch: '^/self-hosting/' },
      { text: 'Open app', link: 'https://app.mocklet.io' },
    ],
    sidebar,
    socialLinks: [
      { icon: 'gitlab', link: 'https://gitlab.com/keystr0ke/mocklet-docs' },
      { icon: 'github', link: 'https://github.com/mocklet/mocklet-docs' },
    ],
    editLink: {
      pattern: 'https://gitlab.com/keystr0ke/mocklet-docs/-/edit/master/docs/:path',
      text: 'Edit this page',
    },
    search: { provider: 'local' },
    outline: { level: [2, 3] },
    footer: {
      message: 'Text licensed under CC BY 4.0, code examples under Apache 2.0.',
      copyright: '<a href="https://mocklet.io">mocklet.io</a> · <a href="https://mocklet.io/privacy">Privacy</a> · <a href="https://mocklet.io/terms">Terms</a> · <a href="https://status.mocklet.io">Status</a>',
    },
  },

  mermaid: {},
}))
