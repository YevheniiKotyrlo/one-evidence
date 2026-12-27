// onejs/one: the first 820 look-ups after an app's start, with One as released and with the change, on an attached Android phone.
// Each reading is a start of its own: the app is ended, opened, one button tapped once and what the page wrote read. The two apps and
// the two buttons go in turns, the order of the apps turned about each round.
// Run: node start.mjs <folder> <rounds>, the folder holding released.apk and change.apk, release builds of start.tsx whose
// applicationId is dev.one.repro.coldreleased and dev.one.repro.coldchange. Needs adb on the PATH.
// Environment: ANDROID_SERIAL, read by adb, picks the phone where more than one is attached; the run sets TEMP, TMP and TMPDIR for
// adb to a folder of its own. The verdict, the times it prints, depends on neither.
// Exit 0 once every reading is taken, 2 when a step fails.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [, , folder, rounds] = process.argv
const temporary = mkdtempSync(join(resolve(tmpdir()), 'one-start-'))
const env = { ...process.env, TEMP: temporary, TMP: temporary, TMPDIR: temporary }
process.on('exit', () => rmSync(temporary, { recursive: true, force: true }))
/** @param {unknown} error @returns {never} */
function abort(error) {
  console.log(`failed: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}
process.on('uncaughtException', abort)
process.on('unhandledRejection', abort)
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGQUIT', 'SIGBREAK']) process.on(signal, () => abort(`stopped by ${signal}`))
const adb = (/** @type {string[]} */ ...args) => execFileSync('adb', args, { encoding: 'utf8', env, timeout: 60_000, windowsHide: true, maxBuffer: 1 << 26, stdio: 'pipe' })
const marks = [1, 20, 100, 400, 820]
const buttons = { new: 'All new', mixed: 'Every other one the same' }
const sides = ['released', 'change']
const deadlineMs = 30_000

/** @template T @param {string} what @param {(tree: string) => T | undefined} find @returns {T} */
function readUntil(what, find) {
  const deadline = Date.now() + deadlineMs
  for (;;) {
    let tree = ''
    try {
      tree = adb('exec-out', 'uiautomator', 'dump', '/dev/tty')
    } catch {}
    const found = find(tree)
    if (found !== undefined) return found
    if (Date.now() > deadline) throw new Error(`the screen did not hold ${what} within ${deadlineMs / 1000} s: ${tree.slice(0, 600)}`)
  }
}

for (const side of sides) adb('install', '-r', join(folder, `${side}.apk`))
adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP')
adb('shell', 'wm', 'dismiss-keyguard')
console.log(`device: ${adb('shell', 'getprop', 'ro.product.model').trim()}, Android ${adb('shell', 'getprop', 'ro.build.version.release').trim()}`)
/** @type {Record<string, number[][]>} */
const taken = {}
/** @param {string} kind @param {string} label @param {string} side */
function reading(kind, label, side) {
  const id = `dev.one.repro.cold${side}`
  adb('shell', 'am', 'force-stop', id)
  adb('shell', 'monkey', '-p', id, '-c', 'android.intent.category.LAUNCHER', '1')
  const [left, top, right, bottom] = readUntil(`the button "${label}"`, (tree) =>
    new RegExp(`<node [^>]*(?:text|content-desc)="${label}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`).exec(tree)?.slice(1).map(Number))
  adb('shell', 'input', 'tap', String((left + right) >> 1), String((top + bottom) >> 1))
  const times = readUntil('the times', (tree) => new RegExp(`"${kind}((?: \\d+){5})"`).exec(tree)?.[1]?.trim().split(' ').map(Number))
  adb('shell', 'am', 'force-stop', id)
  return times
}

let cut = 0
for (let round = 0; round < Number(rounds); round++)
  for (const [kind, label] of Object.entries(buttons))
    for (const side of round % 2 ? sides.toReversed() : sides) {
      let times
      while (!times) {
        try {
          times = reading(kind, label, side)
        } catch (error) {
          // adb lost the phone: the reading is thrown away and taken again from a fresh start of the app
          console.log(`round ${round + 1}, ${kind}, ${side}: cut, ${String(error).split('\n')[1] ?? String(error).split('\n')[0]}`)
          if (++cut > 10) throw error
          adb('wait-for-device')
        }
      }
      ;(taken[`${kind} ${side}`] ??= []).push(times)
      console.log(`round ${round + 1}, ${kind}, ${side}: ${times.join(' ')}`)
    }
const at = (/** @type {number[]} */ values, /** @type {number} */ share) => {
  const sorted = values.toSorted((a, b) => a - b)
  const place = (sorted.length - 1) * share
  const below = Math.floor(place)
  return Math.round(sorted[below] + (sorted[Math.ceil(place)] - sorted[below]) * (place - below))
}
console.log(`us the first ${marks.join(', ')} look-ups after the start take, the median of ${rounds} starts and its quartiles`)
for (const [name, rows] of Object.entries(taken))
  console.log(`${name}: ${marks.map((_, mark) => rows.map((row) => row[mark])).map((column) => `${at(column, 0.5)} (${at(column, 0.25)}-${at(column, 0.75)})`).join(' | ')}`)
