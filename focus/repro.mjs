// On the web, a button that moves its own row up loses the keyboard's focus, and a list hears its focus leave as its
// focused row is removed, on a page rendered in the browser. Puts index.tsx into a new One app twice, as a prerendered
// page and as one rendered in the browser, and opens both in headless Chromium, in the production build under
// `one serve` and then under `one dev`. Each page holds two lists, one drawn by One and one by React DOM's own root. On
// each it presses Enter on the second row's `Move up`, then, on a fresh page, on its `Remove`.
// Needs `one` and `npm` on PATH; it installs playwright-core and its Chromium into a folder of its own.
// Environment: the run sets TEMP, TMP and TMPDIR for every program it starts to a folder of its own. The verdict
// depends on neither.
// Run: node repro.mjs
// Exit 1 while a list One draws loses the focus or hears it leave, 0 once none does, 2 when a step or the control
// fails.
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const minute = 60_000
// A route's `+spa` suffix has One render it in the browser, where the app's own mode prerenders it
const pages = [
  { name: 'a prerendered page', path: '/', route: 'index.tsx' },
  { name: 'a page rendered in the browser', path: '/browser', route: 'browser+spa.tsx' },
]
// The rows are `Apple`, `Banana` and `Cherry`, and the acts are the second row's
const acts = {
  'Move up': { row: 0, holds: 'Banana' },
  Remove: { row: 1, holds: 'Cherry' },
}
const here = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === 'win32'
// Windows starts a .cmd only through a shell, and taskkill /T fails on a shell whose child already ended
const batchLaunchers = new Set(['one', 'npm'])
const taskkill = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe')
const safeArgument = /^[\w.,:=@/\\+-]+$/
const work = mkdtempSync(join(resolve(tmpdir()), 'one-moved-focus-'))
const temporary = join(work, 'tmp')
mkdirSync(temporary)
const environment = { ...process.env, TEMP: temporary, TMP: temporary, TMPDIR: temporary }
/** @type {Set<number>} */
const running = new Set()

class StepFailure extends Error {}

/** @param {string} message @returns {never} */
function fail(message) {
  throw new StepFailure(message)
}

/** @param {number} pid */
function killTree(pid) {
  if (windows) {
    const result = spawnSync(taskkill, ['/T', '/F', '/PID', String(pid)], { env: environment, encoding: 'utf8', windowsHide: true })
    // 128: the process already ended
    if (result.error || (result.status !== 0 && result.status !== 128))
      console.log(`taskkill of ${pid} failed: ${result.error?.message ?? result.stderr.trim()}`)
    return
  }
  try {
    process.kill(-pid, 'SIGKILL')
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'ESRCH') console.log(`kill of group ${pid} failed: ${String(error)}`)
  }
}

/** @param {unknown} error */
function abort(error) {
  for (const pid of running) killTree(pid)
  console.log(`failed: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}

process.on('uncaughtException', abort)
process.on('unhandledRejection', abort)
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGQUIT', 'SIGBREAK']) process.on(signal, () => abort(new StepFailure(`stopped by ${signal}`)))

/**
 * Starts a program, its whole process tree ended by `killTree`.
 * @param {string} command
 * @param {readonly string[]} args
 * @param {string | undefined} cwd
 */
function start(command, args, cwd) {
  for (const argument of args) if (!safeArgument.test(argument)) fail(`refusing to pass ${argument} to ${command}`)
  // where process groups exist the child leads one, so a deadline ends everything it started
  const child = windows && batchLaunchers.has(command)
    ? spawn([command, ...args].join(' '), { cwd, env: environment, shell: true, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    : spawn(command, args, { cwd, env: environment, detached: !windows, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  const pid = child.pid
  if (pid !== undefined) running.add(pid)
  child.on('close', () => {
    if (pid !== undefined) running.delete(pid)
  })
  return child
}

/**
 * Runs a program that must exit 0, or ends its whole process tree at the deadline.
 * @param {string} command
 * @param {readonly string[]} args
 * @param {{ cwd?: string, timeoutMs?: number }} [options]
 * @returns {Promise<string>}
 */
function must(command, args, { cwd, timeoutMs = minute } = {}) {
  const child = start(command, args, cwd)
  return new Promise((resolvePromise, reject) => {
    /** @type {Buffer[]} */
    const output = []
    child.stdout.on('data', (chunk) => output.push(chunk))
    child.stderr.on('data', (chunk) => output.push(chunk))
    const timer = setTimeout(() => {
      if (child.pid !== undefined) killTree(child.pid)
      reject(new StepFailure(`${command} ${args.join(' ')} did not end within ${timeoutMs / 1000} s`))
    }, timeoutMs)
    child.on('error', (error) => {
      clearTimeout(timer)
      reject(new StepFailure(`${command} could not start: ${error.message}`))
    })
    child.on('close', (status) => {
      clearTimeout(timer)
      const text = Buffer.concat(output).toString('utf8')
      if (status === 0) resolvePromise(text)
      else reject(new StepFailure(`${command} ${args.join(' ')} exited ${status}:\n${text.trim().split(/\r?\n/).slice(-15).join('\n')}`))
    })
  })
}

/**
 * Starts `one serve` or `one dev` and answers the address it prints once it listens, with its process.
 * @param {string} app
 * @param {'serve' | 'dev'} command
 * @param {number} port
 * @returns {Promise<{ address: string, pid: number | undefined }>}
 */
function listen(app, command, port) {
  const child = start('one', [command, '--port', String(port)], app)
  return new Promise((resolvePromise, reject) => {
    let printed = ''
    const timer = setTimeout(() => reject(new StepFailure(`one ${command} printed no address within 60 s:\n${printed.trim()}`)), minute)
    const read = (/** @type {Buffer} */ chunk) => {
      printed += chunk.toString('utf8')
      const address = /http:\/\/[\w.:]+\//.exec(printed)?.[0]
      if (address === undefined) return
      clearTimeout(timer)
      resolvePromise({ address, pid: child.pid })
    }
    child.stdout.on('data', read)
    child.stderr.on('data', read)
    child.on('close', (status) => {
      clearTimeout(timer)
      reject(new StepFailure(`one ${command} exited ${status} before it listened:\n${printed.trim()}`))
    })
  })
}

/** @returns {Promise<number>} a port no process listens on now */
function freePort() {
  return new Promise((resolvePromise, reject) => {
    const server = createServer()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() => (address !== null && typeof address === 'object' ? resolvePromise(address.port) : reject(new StepFailure('no port'))))
    })
  })
}

async function main() {
  const one = (await must('one', ['--version'])).trim()
  console.log(`system: ${one}, Node ${process.version}, ${process.platform} ${process.arch}`)

  const app = join(work, 'app')
  await must('one', ['create', 'app'], { cwd: work, timeoutMs: 10 * minute })
  if (!existsSync(join(app, 'routes'))) fail(`one create wrote no routes folder in ${app}`)
  for (const { route } of pages) copyFileSync(join(here, 'index.tsx'), join(app, 'routes', route))
  console.log(`app: ${app}, with this folder's index.tsx as ${pages.map(({ route }) => `routes/${route}`).join(' and ')}`)
  const built = (await must('one', ['build'], { cwd: app, timeoutMs: 30 * minute })).split(/\r?\n/).filter((line) => /^Built /.test(line.trim()))
  console.log(`build: ${built.map((line) => line.trim()).join(' | ')}`)

  const tools = join(work, 'tools')
  mkdirSync(tools)
  await must('npm', ['install', '--prefix', tools, '--no-audit', '--no-fund', '--silent', 'playwright-core@latest'], { timeoutMs: 10 * minute })
  const playwrightCore = join(tools, 'node_modules', 'playwright-core')
  await must(process.execPath, [join(playwrightCore, 'cli.js'), 'install', 'chromium'], { timeoutMs: 20 * minute })
  /** @type {typeof import('playwright-core')} */
  const { chromium } = await import(pathToFileURL(join(playwrightCore, 'index.mjs')).href)

  const browser = await chromium.launch({ headless: true })
  try {
    console.log(`browser: Chromium ${browser.version()}`)
    /**
     * Presses Enter on one button of a list's second row, on a page of its own, and reads the focus after it.
     * @param {string} address
     * @param {string} renderer
     * @param {keyof typeof acts} act
     */
    const press = async (address, renderer, act) => {
      const page = await browser.newPage()
      await page.goto(address, { timeout: minute })
      // React DOM's list mounts from an effect, so its rows say the page runs
      await page.getByRole('region', { name: 'React DOM' }).getByRole('listitem').first().waitFor({ timeout: minute })
      const list = page.getByRole('region', { name: renderer, exact: true })
      const rows = list.getByRole('listitem')
      await rows.nth(1).getByRole('button', { name: act }).press('Enter', { timeout: minute })
      const { row, holds } = acts[act]
      await rows.nth(row).filter({ hasText: holds }).waitFor({ timeout: 10_000 })
      const holder = await page.evaluate(() => {
        const { activeElement, body } = document
        return activeElement === null || activeElement === body
          ? 'the page itself'
          : `${activeElement.closest('li')?.firstChild?.textContent?.trim()} ${activeElement.textContent}`
      })
      const left = await list.getByRole('status').textContent()
      await page.close()
      return { holder, left }
    }
    /**
     * Moves the focused row of both lists, and removes it.
     * @param {string} address
     */
    const read = async (address) => {
      const answers = []
      for (const { renderer, control } of [
        { renderer: 'React DOM', control: true },
        { renderer: 'One', control: false },
      ]) {
        const { holder } = await press(address, renderer, 'Move up')
        const { left } = await press(address, renderer, 'Remove')
        answers.push(
          { renderer, control, what: 'what holds the focus once its row moved up', expected: 'Banana Move up', actual: holder },
          { renderer, control, what: 'leavings the list heard as its focused row was removed', expected: '0', actual: left },
        )
      }
      return answers
    }
    /**
     * Reads both pages as a build serves them.
     * @param {'production' | 'development'} mode
     * @param {'serve' | 'dev'} command
     */
    const measure = async (mode, command) => {
      const server = await listen(app, command, await freePort())
      console.log(`${mode}: one ${command} at ${server.address}`)
      try {
        const checks = []
        for (const { name, path } of pages)
          for (const { renderer, control, what, expected, actual } of await read(new URL(path, server.address).href))
            checks.push({ name: `${mode}, ${name}, ${renderer}: ${what}`, expected, actual, control })
        return checks
      } finally {
        if (server.pid !== undefined) killTree(server.pid)
      }
    }
    const checks = [...(await measure('production', 'serve')), ...(await measure('development', 'dev'))]
    for (const { name, expected, actual, control } of checks)
      console.log(`${actual === expected ? 'right' : 'WRONG'}${control ? ' (control)' : ''}: ${name}: expected ${expected}, actual ${actual}`)
    if (checks.some(({ actual, expected, control }) => control && actual !== expected)) {
      console.log('result: a control is wrong, so this run shows nothing about the defect')
      return 2
    }
    const wrong = checks.filter(({ actual, expected }) => actual !== expected)
    if (wrong.length === 0) {
      console.log('result: the focus stayed with its row, and no list heard it leave')
      return 0
    }
    console.log(`result: DEFECT, ${wrong.length} of ${checks.length} checks are wrong`)
    return 1
  } finally {
    await browser.close()
    for (const pid of running) killTree(pid)
  }
}

main().then((code) => process.exit(code), abort)
