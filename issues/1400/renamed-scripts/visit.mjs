// Has Chromium open the app, puts the next build in its place, and has the same browser come back: what it downloads
// again of the scripts, and whether the page still starts and follows a link.
// Usage: node visit.mjs <folder of the arms, each holding a folder a build> <arm>...
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { brotliCompressSync } from 'node:zlib'
import { chromium } from 'playwright'

const [root, ...arms] = process.argv.slice(2)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }
const browser = await chromium.launch()

async function comeBack(arm, change) {
  let build = join(root, arm, 'first')
  let sent = []
  const server = createServer((request, response) => {
    const path = request.url.split('?')[0]
    const file = [path, `${path}.html`, '/index.html'].map((name) => join(build, name)).find((name) => extname(name) && existsSync(name))
    if (path.startsWith('/c/') && !existsSync(join(build, path))) return response.writeHead(404).end()
    const body = brotliCompressSync(readFileSync(path === '/' ? join(build, 'index.html') : file))
    if (path.endsWith('.js')) sent.push([path, body.length])
    response.writeHead(200, {
      'content-type': types[extname(file)] ?? 'application/octet-stream',
      'content-encoding': 'br',
      'cache-control': path.startsWith('/c/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    }).end(body)
  })
  await new Promise((listening) => server.listen(0, '127.0.0.1', listening))
  const context = await browser.newContext()
  const faults = []
  const visit = async () => {
    sent = []
    const page = await context.newPage()
    page.on('pageerror', (error) => faults.push(error.message))
    page.on('response', (response) => response.status() >= 400 && !response.url().endsWith('favicon.ico') && faults.push(`${response.status()} ${response.url()}`))
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'networkidle' })
    const loaded = await page.evaluate(() => (window.stayed = true))
    await page.getByRole('link', { name: 'prices' }).click()
    await page.getByRole('heading', { name: 'prices' }).waitFor({ timeout: 10_000 })
    // a page the router did not take over loads anew and loses what the window held
    if (!loaded || !(await page.evaluate(() => window.stayed === true))) faults.push('the link loaded a whole page')
    await page.waitForLoadState('networkidle')
    await page.close()
    return { scripts: sent.length, bytes: sent.reduce((sum, [, size]) => sum + size, 0) }
  }
  try {
    const before = await visit()
    build = join(root, arm, change)
    const after = await visit()
    const kb = ({ scripts, bytes }) => `${scripts} scripts, ${bytes} bytes`
    return `${arm.padEnd(6)} ${change.padEnd(7)} first visit ${kb(before)}; back after the release ${kb(after)}${faults.length ? `; FAULTS ${[...new Set(faults)].join(' | ')}` : ''}`
  } finally {
    await context.close()
    server.close()
  }
}

try {
  console.log(`Chromium ${browser.version()}`)
  const runs = arms.flatMap((arm) => ['again', 'word', 'shared'].map((change) => comeBack(arm, change)))
  for (const line of await Promise.all(runs)) console.log(line)
} finally {
  await browser.close()
}
