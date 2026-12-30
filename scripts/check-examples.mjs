#!/usr/bin/env node
// Runs the downloadable examples the way the pages tell readers to:
// installs the CLI version the quick start names, replays coffee-shop.har
// with `mocklet mock serve` and checks the answers the pages show.
// Usage: node scripts/check-examples.mjs [path/to/mocklet]
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const read = (path) => readFileSync(join(root, path), 'utf8')
const failures = []
const check = (ok, message) => { if (!ok) failures.push(message) }

// The quick start and the generated reference must name the same CLI release.
const version = read('docs/get-started/cli.md').match(/^\$Version = "(\d+\.\d+\.\d+)"$/m)?.[1]
const referenceVersion = read('docs/reference/cli/index.md').match(/Generated from `mocklet v(\d+\.\d+\.\d+)`/)?.[1]
check(version, 'docs/get-started/cli.md: no $Version = "x.y.z" line')
check(version === referenceVersion, `CLI version in the quick start (${version}) differs from the reference (${referenceVersion})`)

// Example files are what the pages say they are.
const shop = JSON.parse(read('docs/public/examples/coffee-shop.har'))
check(shop.log.entries.length === 7, `coffee-shop.har: expected 7 entries, got ${shop.log.entries.length}`)
const roast = JSON.parse(read('docs/public/examples/products-with-roast.har'))
check(roast.log.entries.length === 1 && new URL(roast.log.entries[0].request.url).pathname === '/products/1',
  'products-with-roast.har: expected exactly one GET /products/1 entry')
const contract = read('docs/public/examples/coffee-shop-openapi.yaml')
check(/^openapi: 3\./m.test(contract) && /^  \/products:$/m.test(contract) && /^  \/products\/\{id\}:$/m.test(contract),
  'coffee-shop-openapi.yaml: expected OpenAPI 3 with /products and /products/{id}')

let binary = process.argv[2]
if (!binary && version) {
  const dir = mkdtempSync(join(tmpdir(), 'mocklet-cli-'))
  const base = `https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${version}/downloads`
  const archive = `mocklet_${version}_linux_amd64.tar.gz`
  const download = async (name) => {
    const response = await fetch(`${base}/${name}`)
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
  }
  const [tarball, sums] = await Promise.all([download(archive), download('checksums.txt')])
  const expected = sums.toString().split('\n').find((line) => line.endsWith(`  ${archive}`))?.split(' ')[0]
  const actual = createHash('sha256').update(tarball).digest('hex')
  if (expected !== actual) throw new Error(`${archive}: checksum ${actual} does not match checksums.txt (${expected})`)
  writeFileSync(join(dir, archive), tarball)
  execFileSync('tar', ['-xzf', join(dir, archive), '-C', dir, 'mocklet'])
  binary = join(dir, 'mocklet')
}

if (binary) {
  const reported = execFileSync(binary, ['version'], { encoding: 'utf8' })
  check(!version || reported.includes(`v${version}`), `mocklet version printed ${reported.trim()}, expected v${version}`)

  const listen = '127.0.0.1:18080'
  const server = spawn(binary, ['mock', 'serve', join(root, 'docs/public/examples/coffee-shop.har'), '--listen', listen], { stdio: 'inherit' })
  const url = `http://${listen}`
  try {
    for (let attempt = 0; ; attempt++) {
      try { await fetch(`${url}/products/1`); break } catch (error) {
        if (attempt > 50) throw error
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    }
    const call = async (path, init) => {
      const response = await fetch(url + path, init)
      return { status: response.status, body: await response.json() }
    }

    // get-started/web.md and get-started/cli.md
    const product = await call('/products/1')
    check(product.status === 200 && JSON.stringify(product.body) === JSON.stringify({ id: 1, name: 'Espresso cup', price: 12.5, in_stock: true }),
      `GET /products/1: ${product.status} ${JSON.stringify(product.body)}`)
    const list = await call('/products?page=1')
    check(list.status === 200 && list.body.items?.length === 2, `GET /products?page=1: ${list.status} ${JSON.stringify(list.body)}`)
    const missing = await call('/products/3')
    check(missing.status === 404, `GET /products/3: expected the recorded 404, got ${missing.status}`)
    const order = await call('/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(JSON.parse(shop.log.entries.find((e) => e.request.method === 'POST').request.postData.text)) })
    check(order.status === 201, `POST /orders: expected 201, got ${order.status}`)
    const statuses = []
    for (let i = 0; i < 4; i++) statuses.push((await call('/orders/ord_1001')).body.status)
    check(statuses.join() === 'pending,paid,shipped,pending', `GET /orders/ord_1001 x4: ${statuses.join()}`)
    // `mock serve` answers a miss like the cloud runtime, as the pages show.
    for (const path of ['/products/7', '/products?page=2']) {
      const miss = await call(path)
      check(
        miss.status === 404 && miss.body?.code === 'endpoint_not_found' && miss.body?.message === 'No matching endpoint found',
        `GET ${path}: expected 404 endpoint_not_found, got ${miss.status} ${JSON.stringify(miss.body)}`
      )
    }
  } finally {
    server.kill()
  }
}

if (failures.length) {
  console.error(`Examples check failed:\n- ${failures.join('\n- ')}`)
  process.exit(1)
}
console.log(`Examples OK (mocklet v${version})`)
