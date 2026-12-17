// Checks the documentation structure (run after `npm run sync`):
// - every sidebar link has a page and every page is linked from the sidebar;
// - every page has the frontmatter contract: title, description, type, related;
// - prerequisites and related point at existing pages;
// - no page is an orphan (each page except the home is referenced by another page's
//   prerequisites or related, or is a section index).
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { selfHostedPages } from './external-pages.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const docs = join(root, 'docs')
const types = new Set(['tutorial', 'guide', 'concept', 'reference', 'integration'])
const synced = new Set(Object.keys(selfHostedPages))
const errors = []

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (name.startsWith('.') || name === 'public') return []
    if (statSync(path).isDirectory()) return walk(path)
    return name.endsWith('.md') ? [relative(docs, path)] : []
  })
}

function toLink(page) {
  return `/${page}`.replace(/index\.md$/, '').replace(/\.md$/, '')
}

function sidebarLinks() {
  // sidebar.ts is TypeScript; the links are plain string literals, so a regex is enough.
  const source = readFileSync(join(docs, '.vitepress/sidebar.ts'), 'utf8')
  return [...source.matchAll(/link: '([^']+)'/g)].map((m) => m[1])
}

function frontmatter(page) {
  const text = readFileSync(join(docs, page), 'utf8')
  const match = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!match) return null
  return parseYaml(match[1]) ?? {}
}

const pages = walk(docs)
const links = new Map(pages.map((page) => [toLink(page), page]))
const inSidebar = new Set(sidebarLinks())

for (const link of inSidebar) {
  if (!links.has(link)) errors.push(`sidebar links to ${link}, but there is no page for it`)
}

const referenced = new Set()
for (const [link, page] of links) {
  if (link !== '/' && !inSidebar.has(link)) errors.push(`${page}: not in the sidebar (docs/.vitepress/sidebar.ts)`)
  const fm = frontmatter(page)
  if (!fm) {
    errors.push(`${page}: no frontmatter`)
    continue
  }
  if (synced.has(page)) {
    // Pages from mocklet-self-hosted get title, description and type from sync-external.mjs.
    for (const key of ['title', 'description', 'type']) if (!fm[key]) errors.push(`${page}: sync did not set ${key}`)
    continue
  }
  for (const key of ['title', 'description', 'type']) {
    if (typeof fm[key] !== 'string' || !fm[key].trim()) errors.push(`${page}: frontmatter needs ${key}`)
  }
  if (fm.type && !types.has(fm.type)) errors.push(`${page}: type must be one of ${[...types].join(', ')}`)
  if (fm.description && fm.description.length > 200) errors.push(`${page}: description is longer than 200 characters`)
  if (!Array.isArray(fm.related)) errors.push(`${page}: frontmatter needs related (a list, may be empty only on the home page)`)
  else if (link !== '/' && fm.related.length === 0) errors.push(`${page}: related is empty`)
  for (const key of ['prerequisites', 'related']) {
    for (const target of fm[key] ?? []) {
      const path = String(target).split('#')[0]
      if (!links.has(path)) errors.push(`${page}: ${key} points to ${target}, which does not exist`)
      else if (path === link) errors.push(`${page}: ${key} points to the page itself`)
      else referenced.add(path)
    }
  }
}

for (const [link, page] of links) {
  const sectionIndex = page.endsWith('index.md')
  if (link !== '/' && !sectionIndex && !synced.has(page) && !referenced.has(link)) {
    errors.push(`${page}: orphan page, no other page lists it in prerequisites or related`)
  }
}

if (errors.length) {
  console.error(errors.map((e) => `- ${e}`).join('\n'))
  console.error(`\n${errors.length} problem(s) found`)
  process.exit(1)
}
console.log(`${links.size} pages OK`)
