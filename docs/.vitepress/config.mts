import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons'
import llmstxt from 'vitepress-plugin-llms'
import { sidebar } from './sidebar'

const hostname = 'https://docs.mocklet.io'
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

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }],
    ['meta', { name: 'theme-color', content: '#1a1d23' }],
    ['meta', { property: 'og:site_name', content: 'Mocklet Docs' }],
    ['meta', { property: 'og:image', content: `${hostname}/og-image.png` }],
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
    // Draft pages are built so links work, but search engines should not index them yet.
    if (pageData.frontmatter.draft) pageData.frontmatter.head.push(['meta', { name: 'robots', content: 'noindex' }])
  },

  markdown: {
    theme: { light: 'github-light', dark: 'github-dark' },
    config(md) {
      md.use(groupIconMdPlugin)
    },
  },

  vite: {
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
      copyright: '<a href="https://mocklet.io">mocklet.io</a> · <a href="https://mocklet.io/privacy">Privacy</a> · <a href="https://mocklet.io/terms">Terms</a>',
    },
  },

  mermaid: {},
}))
