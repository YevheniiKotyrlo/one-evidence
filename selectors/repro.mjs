// An app compiles the text of a selector anew at each querySelector, so the same one costs as much the 800th time as a new one.
// Builds index.tsx (a button that times 820 look-ups of each kind, the kinds in turns after 4,000 to warm up, and writes what one took) into a new One app and opens it
// on the attached Android device three times over, its data cleared before each. In each play it taps the button and reads
// what the page wrote from the device's accessibility tree.
// The control: the look-up by the selector finds the element the look-up by its id finds.
// Needs `one` and `adb` on PATH, the Android SDK `one build --target android` uses, and one device attached.
// Environment: ANDROID_SERIAL, read by adb, picks the device where more than one is attached; the run sets
// TEMP, TMP and TMPDIR for every program it starts to a folder of its own. The verdict depends on neither.
// Run: node repro.mjs
// Exit 1 while the same selector costs more than half of what a new one does, 0 once it costs less, 2 when a step fails,
// the control is wrong or the three plays differ.
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const applicationId = 'dev.one.repro.sameselector'
const minute = 60_000
const here = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === 'win32'
// Windows starts a .cmd only through a shell, and taskkill /T fails on a shell whose child already ended
const batchLaunchers = new Set(['one'])
const taskkill = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe')
const safeArgument = /^[\w.,:=@/+%-]+$/
const work = mkdtempSync(join(resolve(tmpdir()), 'one-same-selector-'))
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
 * Runs a program to its end, or ends its whole process tree at the deadline.
 * @param {string} command
 * @param {readonly string[]} args
 * @param {{ cwd?: string, timeoutMs?: number }} [options]
 * @returns {Promise<{ status: number | null, stdout: Buffer, stderr: string }>}
 */
function run(command, args, { cwd, timeoutMs = minute } = {}) {
  const child = start(command, args, cwd)
  return new Promise((resolvePromise, reject) => {
    /** @type {Buffer[]} */
    const out = []
    /** @type {Buffer[]} */
    const err = []
    child.stdout.on('data', (chunk) => out.push(chunk))
    child.stderr.on('data', (chunk) => err.push(chunk))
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
      resolvePromise({ status, stdout: Buffer.concat(out), stderr: Buffer.concat(err).toString('utf8') })
    })
  })
}

/**
 * Runs a program that must exit 0.
 * @param {string} command
 * @param {readonly string[]} args
 * @param {{ cwd?: string, timeoutMs?: number }} [options]
 */
async function must(command, args, options) {
  const result = await run(command, args, options)
  if (result.status !== 0) {
    const output = (result.stdout.toString('utf8') + result.stderr).trim().split(/\r?\n/).slice(-15).join('\n')
    fail(`${command} ${args.join(' ')} exited ${result.status}:\n${output}`)
  }
  return result
}

/** @param {readonly string[]} args @param {{ cwd?: string, timeoutMs?: number }} [options] */
async function adb(args, options) {
  return (await must('adb', args, options)).stdout.toString('utf8')
}

/**
 * What the device's accessibility tree holds of the app in front, from its top to its foot.
 * @returns {Promise<{ type: string, words: string, focused: boolean, left: number, top: number, right: number, bottom: number }[]>}
 */
async function readNodes() {
  const { stdout } = await run('adb', ['exec-out', 'uiautomator', 'dump', '/dev/tty'], { timeoutMs: minute })
  return [...stdout.toString('utf8').matchAll(/<node [^>]*>/g)].map(([node]) => {
    const attribute = (/** @type {string} */ name) => new RegExp(` ${name}="([^"]*)"`).exec(node)?.[1] ?? ''
    const [left = 0, top = 0, right = 0, bottom = 0] = (attribute('bounds').match(/-?\d+/g) ?? []).map(Number)
    return { type: attribute('class').split('.').at(-1) ?? '', words: attribute('text') || attribute('content-desc'), focused: attribute('focused') === 'true', left, top, right, bottom }
  })
}

/**
 * Reads the tree again until it holds what a step waits for.
 * @template T
 * @param {string} what @param {(nodes: Awaited<ReturnType<typeof readNodes>>) => T | undefined} find @returns {Promise<T>}
 */
async function readUntil(what, find) {
  const deadline = Date.now() + minute
  for (;;) {
    const found = find(await readNodes())
    if (found !== undefined) return found
    if (Date.now() > deadline) fail(`the accessibility tree did not hold ${what} within ${minute / 1000} s`)
  }
}

/** Taps the button and reads what the page timed. @returns {Promise<number>} 0 where the same selector costs less than half of a new one, 1 while it does not, 2 where the control is wrong */
async function play() {
  const button = await readUntil('the button', (nodes) => nodes.find(({ words }) => words === 'Measure'))
  await adb(['shell', 'input', 'tap', String((button.left + button.right) >> 1), String((button.top + button.bottom) >> 1)])
  const [, byId, byNew, bySame, found] = await readUntil('the times', (nodes) =>
    nodes.map(({ words }) => /^id (\d+) us, new selector (\d+) us, same selector (\d+) us, found (\w+)$/.exec(words) ?? undefined).find((match) => match !== undefined))
  writeFileSync('screen.png', (await must('adb', ['exec-out', 'screencap', '-p'])).stdout)
  await adb(['shell', 'am', 'force-stop', applicationId])
  const right = found === 'true'
  console.log(`${right ? 'right' : 'WRONG'} (control): the selector finds the element with the id: ${found}`)
  if (!right) {
    console.log('result: the control is wrong, so this run shows nothing about the defect')
    return 2
  }
  const kept = Number(bySame) * 2 < Number(byNew)
  console.log(`one look-up by id: ${byId} us, by a new selector: ${byNew} us`)
  console.log(`${kept ? 'right' : 'WRONG'}: one look-up by the same selector: ${bySame} us`)
  console.log(`result: ${kept ? 'a selector asked for again is not compiled again' : 'DEFECT, a selector asked for again costs what a new one does'}`)
  return kept ? 0 : 1
}

async function main() {
  const one = (await must('one', ['--version'])).stdout.toString('utf8').trim()
  console.log(`system: ${one}, Node ${process.version}, ${process.platform} ${process.arch}`)
  const state = (await adb(['get-state'])).trim()
  if (state !== 'device') fail(`adb get-state answered ${state}`)
  const property = async (/** @type {string} */ name) => (await adb(['shell', 'getprop', name])).trim()
  console.log(
    `device: ${await property('ro.product.manufacturer')} ${await property('ro.product.model')}, Android ${await property('ro.build.version.release')} (API ${await property('ro.build.version.sdk')})`,
  )

  const app = join(work, 'app')
  await must('one', ['create', 'app'], { cwd: work, timeoutMs: 10 * minute })
  if (!existsSync(join(app, 'routes'))) fail(`one create wrote no routes folder in ${app}`)
  copyFileSync(join(here, 'index.tsx'), join(app, 'routes', 'index.tsx'))
  writeFileSync(
    join(app, 'one.config.ts'),
    `export default { app: { name: 'SameSelector' }, native: { app: { android: { applicationId: '${applicationId}' } } } }\n`,
  )
  console.log(`app: a new One app, with this folder's index.tsx as routes/index.tsx and applicationId ${applicationId}`)
  const build = await must('one', ['build', '--target', 'android'], { cwd: app, timeoutMs: 60 * minute })
  const lines = build.stdout.toString('utf8').split(/\r?\n/).filter((line) => /^Built /.test(line.trim()))
  console.log(`build: ${lines.map((line) => line.trim()).join(' | ')}`)
  if (!existsSync(join(app, '.one', 'native', 'android', 'app.apk'))) fail(`no .one/native/android/app.apk in ${app}`)

  await adb(['install', '-r', '.one/native/android/app.apk'], { cwd: app, timeoutMs: 5 * minute })
  const activity = (await adb(['shell', 'cmd', 'package', 'resolve-activity', '--brief', '-c', 'android.intent.category.LAUNCHER', applicationId]))
    .trim()
    .split(/\r?\n/)
    .pop()
  if (activity === undefined || !activity.startsWith(`${applicationId}/`)) fail(`no launcher activity for ${applicationId}: ${activity}`)
  /** @type {number[]} */
  const codes = []
  for (const turn of [1, 2, 3]) {
    console.log(`play ${turn} of 3`)
    await adb(['shell', 'am', 'force-stop', applicationId])
    await adb(['shell', 'pm', 'clear', applicationId])
    await adb(['shell', 'input', 'keyevent', 'KEYCODE_WAKEUP'])
    await adb(['shell', 'wm', 'dismiss-keyguard'])
    await adb(['shell', 'am', 'start', '-W', '-n', activity])
    codes.push(await play())
  }
  const [code = 2] = codes
  return new Set(codes).size > 1 ? fail(`the plays differ: their verdicts are ${codes.join(', ')}`) : code
}

main().then((code) => process.exit(code), abort)
