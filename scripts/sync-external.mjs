// Copies content owned by other repositories into docs/ before a build:
// - self-hosting guides from external/self-hosted (git submodule, pinned to a tag)
// - the OpenAPI contract from external/contract (git submodule)
// Generated files are git-ignored; edit them in their source repositories.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, normalize, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { selfHostedPages } from './external-pages.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const docs = join(root, 'docs')
const selfHosted = join(root, 'external/self-hosted')
const contract = join(root, 'external/contract')
const selfHostedRepo = 'https://gitlab.com/keystr0ke/mocklet-self-hosted'

function requireSubmodule(dir) {
  if (!existsSync(join(dir, '.git'))) {
    throw new Error(`${dir} is empty: run "git submodule update --init"`)
  }
}

function gitRef(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'describe', '--tags', '--exact-match'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD']).toString().trim()
  }
}

// Source path in mocklet-self-hosted -> page path under docs/.
const pageBySource = new Map(Object.entries(selfHostedPages).map(([page, source]) => [source, page]))

function rewriteLink(target, sourcePath, pagePath, ref) {
  if (/^([a-z]+:|#|\/)/i.test(target)) return target
  const [file, anchor] = target.split('#')
  const resolved = normalize(posix.join(posix.dirname(sourcePath), file)).replaceAll('\\', '/')
  const page = pageBySource.get(resolved)
  const hash = anchor ? `#${anchor}` : ''
  if (page) {
    const from = posix.dirname(pagePath)
    let rel = posix.relative(from, page.replace(/\.md$/, ''))
    if (!rel.startsWith('.')) rel = `./${rel}`
    return `${rel}${hash}`
  }
  return `${selfHostedRepo}/-/blob/${ref}/${resolved}${hash}`
}

// Keep whole sentences up to ~160 characters, so search snippets never end mid-word.
function shortDescription(text) {
  const sentences = text.split(/(?<=[.!?])\s+/)
  let out = ''
  for (const sentence of sentences) {
    if (out && out.length + sentence.length + 1 > 160) break
    out = out ? `${out} ${sentence}` : sentence
  }
  return out.trim()
}

function toPage(markdown, sourcePath, pagePath, ref) {
  const title = markdown.match(/^# (.+)$/m)?.[1]?.trim() ?? posix.basename(pagePath, '.md')
  const afterTitle = markdown.split(/^# .+$/m)[1] ?? ''
  const firstParagraph = afterTitle.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('>') && !p.startsWith('|') && !p.startsWith('```') && !p.startsWith('#'))
  const rawDescription = (firstParagraph ?? title)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const description = shortDescription(rawDescription)
  const body = markdown.replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${rewriteLink(target, sourcePath, pagePath, ref)})`)
  const source = `${selfHostedRepo}/-/blob/${ref}/${sourcePath}`
  const notice = `::: info Maintained in mocklet-self-hosted\nThis guide is published from [${sourcePath}](${source}) (${ref}). To change it, open a merge request in [mocklet-self-hosted](${selfHostedRepo}).\n:::\n`
  const frontmatter = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    'type: guide',
    'editLink: false',
    `source: ${JSON.stringify(source)}`,
    '---',
    '',
  ].join('\n')
  return frontmatter + body.replace(/^(# .+\n)/m, `$1\n${notice}`)
}

function syncSelfHosted() {
  requireSubmodule(selfHosted)
  const ref = gitRef(selfHosted)
  for (const [page, source] of Object.entries(selfHostedPages)) {
    const markdown = readFileSync(join(selfHosted, source), 'utf8')
    const out = join(docs, page)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, toPage(markdown, source, page, ref))
  }
  return ref
}

function syncContract() {
  requireSubmodule(contract)
  const spec = parseYaml(readFileSync(join(contract, 'openapi.yaml'), 'utf8'))
  const json = JSON.stringify(spec, null, 2)
  for (const out of [join(docs, '.vitepress/generated/openapi.json'), join(docs, 'public/openapi.json')]) {
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, json)
  }
  return gitRef(contract)
}

const selfHostedRef = syncSelfHosted()
const contractRef = syncContract()
console.log(`synced self-hosting guides (${selfHostedRef}) and OpenAPI contract (${contractRef})`)
