// Stress tests each fix of onejs/one's fix/windows-host on the host it runs on, each against an oracle
// the host provides — the OS's own process start, Bun's parser, Java, Gradle's launchers, wslpath,
// unzip or tar, GNU patch — and, where the defect shows on this host, the unfixed code beside it.
// usage: bun stress.ts --source <source/packages> --out <folder> [--seed <n>] [--java <JDK bin>]
//   [--chrome <executable>] [--corpus <folder>]... [--nitro <react-native-nitro-modules>]
//   [--gradle-cache <folder>] [--only <fix>,...]
import { type ChildProcess, execFileSync, spawn, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { hostname, tmpdir } from 'node:os'
import { delimiter, dirname, join, relative } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    source: { type: 'string' },
    out: { type: 'string' },
    seed: { type: 'string', default: '1' },
    java: { type: 'string' },
    chrome: { type: 'string' },
    corpus: { type: 'string', multiple: true, default: [] },
    nitro: { type: 'string' },
    'gradle-cache': { type: 'string' },
    only: { type: 'string' },
  },
})
if (!values.source || !values.out)
  throw new Error('usage: bun stress.ts --source <source/packages> --out <folder> [options]')
const source = values.source
const out = values.out
const windows = process.platform === 'win32'
if (values.java) process.env.PATH = values.java + delimiter + process.env.PATH

type Finding = {
  readonly fix: string
  readonly check: string
  readonly cases: number
  readonly failures: readonly string[]
  readonly control?: string
  readonly skipped?: string
  readonly ms: number
}
type Outcome = Omit<Finding, 'fix' | 'check' | 'ms'>
type Host = {
  readonly platform: NodeJS.Platform
  readonly environment: Readonly<Record<string, string | undefined>>
}

const scratchRoot = mkdtempSync(join(tmpdir(), 'one-stress-'))
const scratch = (name: string) => mkdtempSync(join(scratchRoot, name + '-'))
const module = <T>(path: string): Promise<T> => import(join(source, path))
const message = (error: unknown) => (error instanceof Error ? error.message : String(error))
const skip = (reason: string): Outcome => ({ cases: 0, failures: [], skipped: reason })
const median = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)] ?? 0

// mulberry32: the same seed draws the same cases on every host
function randomSource(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}
// each check draws from a sequence of its own, seeded by the seed and its name, so its cases are the same on every
// host and in any --only run
let random: () => number = () => {
  throw new Error('a check draws only from its own sequence')
}
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!
const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1))

async function measured(fix: string, check: string, run: () => Promise<Outcome>): Promise<Finding> {
  const started = performance.now()
  try {
    return { fix, check, ...(await run()), ms: Math.round(performance.now() - started) }
  } catch (error) {
    return {
      fix,
      check,
      cases: 0,
      failures: [`threw: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`],
      ms: Math.round(performance.now() - started),
    }
  }
}

// W1: Bun keeps every absolute import external that webBuildExternals names
async function webBuildExternals(): Promise<Outcome> {
  const { webBuildExternals } = await module<{
    webBuildExternals(imports: Iterable<string>): string[]
  }>('one-native-engine/src/webBuildExternals.ts')
  const directory = scratch('w1')
  const names = ['_layout', 'route with space', 'é中文', '[id]', '+not-found', '(group)', 'deep/er/still']
  const baseExternals = ['./*', '../*', '/*', 'react-refresh/runtime', 'react', '*/jsx-runtime', '*/jsx-dev-runtime', 'some-package']
  const failures: string[] = []
  let baseBundled = 0
  for (const [index, name] of names.entries()) {
    const library = join(directory, 'lib', `${name}.ts`)
    mkdirSync(dirname(library), { recursive: true })
    writeFileSync(library, `export const body = 'ABSOLUTE_BODY_${index}'\n`)
    const entry = join(directory, `entry-${index}.ts`)
    writeFileSync(
      entry,
      `import { body } from ${JSON.stringify(library)}\nimport external from 'some-package'\nconsole.log(body, external)\n`,
    )
    const built = async (external: string[]) => {
      const result = await Bun.build({ entrypoints: [entry], target: 'browser', format: 'cjs', external })
      if (!result.success) throw new Error(result.logs.map(String).join('\n'))
      return result.outputs[0]!.text()
    }
    const fixed = await built(webBuildExternals([library, 'some-package', './relative']))
    if (fixed.includes(`ABSOLUTE_BODY_${index}`)) failures.push(`bundled ${library}`)
    if (!fixed.includes(JSON.stringify(library).slice(1, -1))) failures.push(`the output requires no ${library}`)
    if ((await built(baseExternals)).includes(`ABSOLUTE_BODY_${index}`)) baseBundled++
  }
  return {
    cases: names.length,
    failures,
    control: `the base's externals bundle ${baseBundled} of ${names.length} absolute imports`,
  }
}

// W2: every batch starts within the host's command line and passes its arguments intact
async function commandLines(): Promise<Outcome> {
  const { commandLineBatches, commandLineBudget } = await module<{
    commandLineBatches(command: readonly string[], items: readonly string[], host: Host): readonly (readonly string[])[]
    commandLineBudget(host: Host): number
  }>('one-native-engine/src/commandLine.ts')
  const directory = scratch('w2')
  const receiver = join(directory, 'receiver.js')
  writeFileSync(
    receiver,
    "require('fs').writeFileSync(process.env.STRESS_OUT, JSON.stringify(process.argv.slice(2)))\n",
  )
  const failures: string[] = []
  const controls: string[] = []
  let cases = 0
  for (const paddedBytes of windows ? [0] : [0, 400_000]) {
    const received = join(directory, `received-${paddedBytes}.json`)
    // Linux refuses any one variable past 128 KiB (MAX_ARG_STRLEN), so a large environment is many variables
    const padding = Object.fromEntries(
      Array.from({ length: paddedBytes / 4000 }, (_, index) => [`STRESS_PADDING_${index}`, 'x'.repeat(4000)]),
    )
    const environment = { ...process.env, STRESS_OUT: received, ...padding }
    const host = { platform: process.platform, environment }
    const budget = commandLineBudget(host)
    const root = windows
      ? 'C:\\Users\\dev\\app\\.one\\native\\bundle-cache\\sources\\'
      : '/home/dev/app/.one/native/bundle-cache/sources/'
    const items = Array.from(
      { length: Math.ceil((budget * 3) / 110) },
      (_, index) => root + String(index).padStart(64, '0') + '.tsx',
    )
    items.push('with space', 'quote"inside', 'trailing\\', 'trailing\\\\', 'é中文😀', '\\\\"\\', '')
    const batches = commandLineBatches([process.execPath, receiver], items, host)
    const all: string[] = []
    for (const batch of batches) {
      cases++
      const result = spawnSync(process.execPath, [receiver, ...batch], { env: environment, windowsHide: true })
      if (result.error || result.status !== 0) {
        failures.push(`a batch of ${batch.length} failed: ${result.error?.message ?? String(result.stderr)}`)
        continue
      }
      const got: string[] = JSON.parse(readFileSync(received, 'utf8'))
      if (JSON.stringify(got) !== JSON.stringify(batch)) failures.push(`a batch of ${batch.length} arrived changed`)
      all.push(...got)
    }
    if (JSON.stringify(all) !== JSON.stringify(items)) failures.push('the batches together are not the items')
    const whole = spawnSync(process.execPath, [receiver, ...items], { env: environment, windowsHide: true })
    const wholeOutcome = whole.error ? String((whole.error as NodeJS.ErrnoException).code) : `status ${whole.status}`
    controls.push(
      `environment padded by ${paddedBytes} bytes: ${items.length} arguments in ${batches.length} starts under a ${budget}-unit budget; all in one start: ${wholeOutcome}`,
    )
  }
  return { cases, failures, control: controls.join('; ') }
}

function elevated() {
  return (
    execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        '([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)',
      ],
      { encoding: 'utf8', windowsHide: true },
    ).trim() === 'True'
  )
}

// every Chrome process the profile names, the one a de-elevated relaunch starts included
function stopBrowser(pid: number | undefined, profile: string) {
  if (windows) {
    const pattern = profile.replaceAll("'", "''")
    spawnSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${pattern}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`,
      ],
      { windowsHide: true },
    )
    return
  }
  if (pid) spawnSync('kill', ['-9', String(pid)], { windowsHide: true })
  spawnSync('pkill', ['-9', '-f', profile], { windowsHide: true })
}

type BrowserRound =
  | { readonly kind: 'stayed'; readonly answeredMs: number }
  | { readonly kind: 'silent'; readonly waitedMs: number; readonly exitCode: number | null; readonly stderr: string }
  | {
      readonly kind: 'left'
      readonly answeredMs: number
      readonly request: string
      readonly exitCode: number | null
      readonly stderr: string
    }

function describeBrowserRound(round: BrowserRound): string {
  switch (round.kind) {
    case 'stayed':
      return `DevTools answered in ${round.answeredMs} ms`
    case 'silent':
      return `no DevTools line from One’s process in ${round.waitedMs} ms, exit ${round.exitCode}; ${round.stderr}`
    case 'left':
      return `DevTools answered in ${round.answeredMs} ms, then ${round.request}, exit ${round.exitCode}; ${round.stderr}`
    default: {
      const unknown: never = round
      return unknown
    }
  }
}

async function browserRound(chrome: string, args: readonly string[], profile: string): Promise<BrowserRound> {
  const started = performance.now()
  const child = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
  let stderr = ''
  child.stderr!.on('data', (chunk: Buffer) => {
    stderr += chunk
  })
  const port = await new Promise<string | undefined>((resolvePort) => {
    const timer = setTimeout(() => resolvePort(undefined), 30_000)
    child.stderr!.on('data', () => {
      const match = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr)
      if (!match) return
      clearTimeout(timer)
      resolvePort(match[1])
    })
    child.on('exit', () => {
      clearTimeout(timer)
      resolvePort(undefined)
    })
  })
  const elapsed = Math.round(performance.now() - started)
  const tail = () => stderr.trim().split(/\r?\n/).slice(-3).join(' | ').slice(0, 400)
  let round: BrowserRound
  if (!port) round = { kind: 'silent', waitedMs: elapsed, exitCode: child.exitCode, stderr: tail() }
  else {
    const request = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(10_000) }).then(
      (response) => (response.ok ? 'answered' : `the version request answered ${response.status}`),
      (error: unknown) => `the version request failed: ${message(error)}`,
    )
    round =
      request === 'answered' && child.exitCode === null
        ? { kind: 'stayed', answeredMs: elapsed }
        : { kind: 'left', answeredMs: elapsed, request, exitCode: child.exitCode, stderr: tail() }
  }
  stopBrowser(child.pid, profile)
  return round
}

// W3: Chrome started with One's arguments stays in the process One started and answers DevTools
async function webBrowser(): Promise<Outcome> {
  if (!values.chrome) return skip('no Chrome on this host')
  const chrome = values.chrome
  const { webBrowserArguments } = await module<{
    webBrowserArguments(profile: string, media: readonly string[]): readonly string[]
  }>('one-native-engine/src/webBrowserArguments.ts')
  const failures: string[] = []
  const answered: number[] = []
  const rounds = 20
  for (let index = 0; index < rounds; index++) {
    const profile = scratch('w3')
    const round = await browserRound(chrome, webBrowserArguments(profile, []), profile)
    if (round.kind === 'stayed') answered.push(round.answeredMs)
    else failures.push(`round ${index}: ${describeBrowserRound(round)}`)
  }
  const baseRounds: BrowserRound[] = []
  for (let index = 0; index < 5; index++) {
    const profile = scratch('w3-base')
    const used = webBrowserArguments(profile, []).filter((argument) => argument !== '--do-not-de-elevate')
    baseRounds.push(await browserRound(chrome, used, profile))
  }
  const baseOutcomes = [
    ...new Set(
      baseRounds.map((round) =>
        round.kind === 'stayed' ? 'stayed' : round.kind === 'silent' ? `no DevTools line, exit ${round.exitCode}` : `left, exit ${round.exitCode}`,
      ),
    ),
  ]
  return {
    cases: rounds,
    failures,
    control: `DevTools answered from One’s process in ${median(answered)} ms median; without --do-not-de-elevate ${baseRounds.filter(({ kind }) => kind === 'stayed').length} of ${baseRounds.length} stayed (${baseOutcomes.join(', ')})${windows ? `; this session is ${elevated() ? '' : 'not '}elevated` : ''}`,
  }
}

// W4: a registration import names its module as written, whatever characters the path holds
async function registrationImports(): Promise<Outcome> {
  const { registrationImport, CLIENT_PREFIX } = await module<{
    registrationImport(specifier: string): string
    CLIENT_PREFIX: string
  }>('one-bundler/src/loaderJSXTransform.ts')
  const pieces = ['a', 'Z', '0', '/', '\\', '\\b', '\\f', '\\n', '\\u0041', '\\x41', "'", '"', '`', '$', '${', '}', ' ', 'é', '中', '😀', '.', '-', '_', '@', '#', '%', '\n', '\u2028', '\t']
  const transpiler = new Bun.Transpiler({ loader: 'js' })
  const parsed = (code: string) => {
    try {
      return transpiler.scanImports(code)[0]?.path
    } catch {
      return undefined
    }
  }
  const failures: string[] = []
  let baseWrong = 0
  const cases = 5000
  for (let index = 0; index < cases; index++) {
    const path =
      pick(['C:\\Users\\dev\\app\\', 'D:\\build\\fonts\\', '/home/dev/app/', '\\\\server\\share\\']) +
      Array.from({ length: between(1, 30) }, () => pick(pieces)).join('')
    const specifier = CLIENT_PREFIX + path
    if (parsed(registrationImport(specifier)) !== specifier) failures.push(JSON.stringify(specifier))
    if (parsed(`import '${specifier}'`) !== specifier) baseWrong++
  }
  return {
    cases,
    failures: failures.slice(0, 20),
    control: `the base's raw literal names another module, or fails to parse, for ${baseWrong} of ${cases} paths`,
  }
}

// A1: racing builds leave exactly one owner, and an owner's liveness reads as the OS reports it
async function storeLock(): Promise<Outcome> {
  const lockModule = join(source, 'peach-engine/core-abi/build/store-lock.ts')
  const { storeLockOwner, storeLockOwnerLives } = await module<{
    storeLockOwner(lock: string): string
    storeLockOwnerLives(owner: string): boolean
  }>('peach-engine/core-abi/build/store-lock.ts')
  const directory = scratch('a1')
  const racer = join(directory, 'racer.ts')
  writeFileSync(
    racer,
    [
      "import { existsSync, writeFileSync } from 'node:fs'",
      `const { takeStoreLock } = await import(${JSON.stringify(lockModule)})`,
      'const [claim, lock, go] = process.argv.slice(2)',
      'writeFileSync(claim, String(process.pid))',
      "console.log('ready')",
      'while (!existsSync(go)) await Bun.sleep(0)',
      "console.log(takeStoreLock(claim, lock) ? 'won' : 'lost')",
    ].join('\n'),
  )
  const failures: string[] = []
  const rounds = 25
  const racers = 8
  for (let round = 0; round < rounds; round++) {
    const lock = join(directory, `round-${round}.lock`)
    const go = join(directory, `round-${round}.go`)
    const runs = Array.from({ length: racers }, (_, index) => {
      const claim = join(directory, `round-${round}-${index}.claim`)
      const child = spawn(process.execPath, [racer, claim, lock, go], {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
      let text = ''
      const ready = new Promise<void>((resolveReady) =>
        child.stdout!.on('data', (chunk: Buffer) => {
          text += chunk
          if (text.includes('ready')) resolveReady()
        }),
      )
      const done = new Promise<string>((resolveDone) => child.on('close', () => resolveDone(text)))
      return { pid: child.pid, ready, done }
    })
    await Promise.all(runs.map(({ ready }) => ready))
    writeFileSync(go, '')
    const outputs = await Promise.all(runs.map(({ done }) => done))
    const winners = outputs.flatMap((text, index) => (text.includes('won') ? [index] : []))
    if (winners.length !== 1) failures.push(`round ${round}: ${winners.length} owners`)
    else if (storeLockOwner(lock) !== String(runs[winners[0]!]!.pid))
      failures.push(`round ${round}: the lock names ${storeLockOwner(lock)}, not its winner`)
  }
  const exited = spawnSync(process.execPath, ['-e', 'process.exit(0)'], { windowsHide: true }).pid
  const liveness: [string, string, boolean][] = [
    ['this process', String(process.pid), true],
    ['a process that exited', String(exited), false],
    [windows ? 'System, pid 4' : 'init, pid 1', windows ? '4' : '1', true],
    ['no owner', '', false],
    ['not a pid', 'abc', false],
  ]
  for (const [name, owner, expected] of liveness)
    if (storeLockOwnerLives(owner) !== expected) failures.push(`${name} reads ${!expected}`)
  return {
    cases: rounds + liveness.length,
    failures,
    control: `${racers} builds raced for each of ${rounds} locks`,
  }
}

// A2: the SDK's tools exist where the host's SDK ships them
async function androidSdk(): Promise<Outcome> {
  const sdkModule = await module<{
    androidSdkLocation(host: Host & { readonly home: string }): string
    androidBuildTools(sdk: string): Record<string, string>
    androidNdkTool(ndk: string, name: string): string
    androidNdkVersion: string
  }>('peach-engine/core-abi/android/sdk.ts')
  const sdk = sdkModule.androidSdkLocation({
    platform: process.platform,
    environment: process.env,
    home: process.env.HOME ?? process.env.USERPROFILE ?? '',
  })
  if (!existsSync(sdk)) return skip(`no Android SDK at ${sdk}`)
  const failures: string[] = []
  let cases = 0
  for (const [name, path] of Object.entries(sdkModule.androidBuildTools(sdk))) {
    cases++
    if (!existsSync(path)) failures.push(`${name}: ${path}`)
  }
  const ndk = join(sdk, 'ndk', sdkModule.androidNdkVersion)
  for (const tool of ['clang', 'llvm-strip', 'llvm-ar', 'ld.lld']) {
    cases++
    const path = sdkModule.androidNdkTool(ndk, tool)
    if (!existsSync(path)) failures.push(`${tool}: ${path}`)
  }
  return { cases, failures, control: `the SDK at ${sdk}` }
}

// A3: java and javac read every argument back from One's argument file as it was written
async function javaArguments(): Promise<Outcome> {
  if (spawnSync('java', ['-version'], { windowsHide: true }).status !== 0) return skip('no Java on this host')
  const { javaArgumentFile, runJava } = await module<{
    javaArgumentFile(args: readonly string[]): string
    runJava(tool: 'java' | 'javac', args: readonly string[]): void
  }>('peach-engine/core-abi/android/java.ts')
  const directory = scratch('a3')
  const sources = join(directory, 'sources with space é')
  const classes = join(directory, 'classes')
  mkdirSync(sources, { recursive: true })
  const echo = join(sources, 'Echo.java')
  writeFileSync(
    echo,
    'public class Echo { public static void main(String[] args) { for (String a : args) System.out.println(java.util.HexFormat.of().formatHex(a.getBytes(java.nio.charset.StandardCharsets.UTF_8))); } }\n',
  )
  runJava('javac', ['-d', classes, echo])
  const version = spawnSync('java', ['-version'], { encoding: 'utf8', windowsHide: true }).stderr.split(/\r?\n/)[0]
  const pieces = ['a', ' ', '"', "'", '\\', '\\\\', '#', '@', '\t', 'é', '中', '😀', '$', '%', 'C:\\Program Files\\x', '/usr/lib', '=', ';', ':']
  const decode = (hex: string) => Buffer.from(hex, 'hex').toString('utf8')
  const failures: string[] = []
  const javaCases = 200
  for (let index = 0; index <= javaCases; index++) {
    const args =
      index === javaCases
        ? Array.from({ length: 5000 }, (_, item) => `C:\\gradle\\caches\\modules\\${String(item).padStart(40, '0')}.jar`)
        : Array.from({ length: between(1, 12) }, () =>
            Array.from({ length: between(0, 12) }, () => pick(pieces)).join(''),
          )
    const file = join(directory, `arguments-${index}`)
    writeFileSync(file, javaArgumentFile(['-cp', classes, 'Echo', ...args]))
    const result = spawnSync('java', ['@' + file], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    })
    const lines = result.stdout.split(/\r?\n/)
    if (lines.at(-1) === '') lines.pop()
    const got = lines.map(decode)
    if (result.status !== 0 || JSON.stringify(got) !== JSON.stringify(args))
      failures.push(
        `java case ${index}: sent ${JSON.stringify(args).slice(0, 200)}, got ${JSON.stringify(got).slice(0, 200)} ${result.stderr.slice(0, 200)}`,
      )
  }
  // characters a file name holds on every host, quotes and backslashes being Windows' to refuse
  const namePieces = [' ', 'é', '中', '😀', "'", '#', '@', '$', '%', ';', '=', ',', '(', ')', '[', ']', '&', '!', '~', '+', 'a', 'Z']
  const name = () => Array.from({ length: between(1, 6) }, () => pick(namePieces)).join('').trim() || 'x'
  const javacCases = 30
  for (let index = 0; index < javacCases; index++) {
    const root = join(directory, `javac-${index}`, name())
    const output = join(root, name())
    const files = Array.from({ length: between(1, 3) }, (_, file) => {
      const path = join(root, name(), `${name()} ${file}.java`)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, `class Stress${index}x${file} {}\n`)
      return path
    })
    try {
      runJava('javac', ['-d', output, ...files])
    } catch (error) {
      failures.push(`javac case ${index}: ${JSON.stringify(files)} ${message(error).slice(0, 200)}`)
      continue
    }
    for (const file of files.keys())
      if (!existsSync(join(output, `Stress${index}x${file}.class`)))
        failures.push(`javac case ${index}: no Stress${index}x${file}.class in ${output}`)
  }
  return {
    cases: javaCases + 1 + javacCases,
    failures: failures.slice(0, 20),
    control: `${version}; javac compiled ${javacCases} sets of sources from folders and files named with spaces, quotes and non-ASCII`,
  }
}

// A4: wslPath names each Windows path as WSL's own wslpath does, and WSLENV carries the compiler's variables
async function wslPaths(): Promise<Outcome> {
  if (!windows) return skip('WSL serves Windows hosts only')
  const { wslMountRoot, wslPath } = await module<{
    wslMountRoot(): string
    wslPath(path: string, root: string): string
  }>('peach-engine/core-abi/android/wsl.ts')
  const segments = ['Users', 'dev', 'app', 'with space', 'é中文', '.one', 'node_modules', '@scope', 'a.b', '[id]', '(group)', '+x', 'Ü']
  const paths = Array.from({ length: 1000 }, () => {
    const separator = pick(['\\', '/'])
    return (
      pick(['C:', 'D:', 'c:', 'd:']) +
      separator +
      Array.from({ length: between(1, 8) }, () => pick(segments)).join(separator)
    )
  })
  const root = wslMountRoot()
  const oracle = execFileSync(
    'wsl.exe',
    ['--exec', 'bash', '-c', 'while IFS= read -r path; do wslpath -u "$path"; done'],
    { input: paths.join('\n') + '\n', encoding: 'utf8', windowsHide: true },
  ).split('\n')
  const failures = paths.flatMap((path, index) =>
    wslPath(path, root) === oracle[index] ? [] : [`${path}: ${wslPath(path, root)} ≠ ${oracle[index]}`],
  )
  const { androidCompiler } = await module<{
    androidCompiler(
      host: 'wsl',
      files: { linuxVM: string; kernel: string; sysroot: string; bun: string; emulator: undefined },
      mountRoot: () => string,
    ): { environment(host: NodeJS.ProcessEnv, variables: Readonly<Record<string, string>>): NodeJS.ProcessEnv }
  }>('peach-engine/core-abi/android/compiler.ts')
  const compiler = androidCompiler('wsl', { linuxVM: '', kernel: '', sysroot: 'C:\\', bun: 'C:\\', emulator: undefined }, () => root)
  const carried = execFileSync('wsl.exe', ['--exec', 'printenv', 'NODE_ENV', 'BUN_AOT_REPLACE_WRITTEN'], {
    env: compiler.environment(process.env, { NODE_ENV: 'production', BUN_AOT_REPLACE_WRITTEN: '1' }),
    encoding: 'utf8',
    windowsHide: true,
  }).split(/\r?\n/)
  if (carried[0] !== 'production' || carried[1] !== '1') failures.push(`WSLENV carried ${JSON.stringify(carried)}`)
  return { cases: paths.length + 1, failures: failures.slice(0, 20), control: `mount root ${root}` }
}

type ZipArchive = { readonly entries: ReadonlyMap<string, { readonly size: number }> }

// A5: every entry of every archive reads back, checksum checked, under the names the host's own reader lists
async function archives(): Promise<Outcome> {
  const roots = values.corpus ?? []
  if (!roots.length) return skip('no corpus named')
  const zip = await module<{
    readZipFile(file: string): ZipArchive
    openZip(bytes: Uint8Array, label: string): ZipArchive
    readZipEntry(archive: ZipArchive, name: string): Uint8Array
    zipEntryNames(archive: ZipArchive): readonly string[]
    extractZip(archive: ZipArchive, folder: string): void
  }>('peach-engine/core-abi/build/zip.ts')
  const files: string[] = []
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (/\.(jar|aar|zip|apk)$/.test(entry.name)) files.push(path)
    }
  }
  for (const root of roots) walk(root)
  files.sort()
  const listed = (file: string) =>
    windows
      ? execFileSync('C:\\Windows\\System32\\tar.exe', ['-tf', file], {
          encoding: 'utf8',
          maxBuffer: 256 * 1024 * 1024,
          windowsHide: true,
        })
      : execFileSync('unzip', ['-Z1', file], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true })
  // Windows' and macOS's default filesystems keep one file of names that differ only in case
  const foldsCase = windows || process.platform === 'darwin'
  const fold = (name: string) => (foldsCase ? name.toLowerCase() : name)
  const failures: string[] = []
  const refused: string[] = []
  let entries = 0
  let bytes = 0
  let nested = 0
  let duplicates = 0
  let caseTwins = 0
  const readAll = (archive: ZipArchive, label: string) => {
    for (const name of zip.zipEntryNames(archive)) {
      const data = zip.readZipEntry(archive, name)
      entries++
      bytes += data.length
      if (/\.(jar|aar)$/.test(name) && data.length > 22) {
        nested++
        readAll(zip.openZip(data, `${label}!/${name}`), `${label}!/${name}`)
      }
    }
  }
  for (const [index, file] of files.entries()) {
    let archive: ZipArchive
    try {
      archive = zip.readZipFile(file)
    } catch (error) {
      if (message(error).includes('zip64')) refused.push(file)
      else failures.push(`${file}: ${message(error)}`)
      continue
    }
    try {
      readAll(archive, file)
      const ours = [...zip.zipEntryNames(archive)].sort()
      const listedNames = listed(file).split(/\r?\n/).filter(Boolean)
      const theirs = [...new Set(listedNames)].sort()
      duplicates += listedNames.length - theirs.length
      if (JSON.stringify(ours) !== JSON.stringify(theirs))
        failures.push(`${file}: ${ours.length} names, the host's reader lists ${theirs.length}`)
      if (index < 20) {
        const folded = new Map<string, number>()
        for (const name of ours) folded.set(fold(name), (folded.get(fold(name)) ?? 0) + 1)
        const folder = scratch('a5')
        zip.extractZip(archive, folder)
        for (const [name, entry] of archive.entries) {
          if (name.endsWith('/')) continue
          if (folded.get(fold(name))! > 1) {
            caseTwins++
            continue
          }
          if (statSync(join(folder, name)).size !== entry.size) failures.push(`${file}: ${name} extracted at another size`)
        }
        rmSync(folder, { recursive: true, force: true })
      }
    } catch (error) {
      failures.push(`${file}: ${message(error)}`)
    }
  }
  return {
    cases: files.length,
    failures: failures.slice(0, 20),
    control: `${files.length} archives and ${nested} archives inside them, ${entries} entries, ${(bytes / 1048576).toFixed(0)} MiB read; ${refused.length} zip64 archives refused${refused.length ? `: ${refused.slice(0, 5).join(', ')}` : ''}; ${duplicates} names an archive lists twice, read once; ${caseTwins} extracted entries left unchecked for a name only case tells from another's`,
  }
}

type GradleCommandOf = (home: string, version: string, host: Host) => readonly string[]
type GradleDistribution = { readonly home: string; readonly version: string }
type LauncherOptions = { readonly JAVA_OPTS?: string; readonly GRADLE_OPTS?: string }

// A6: Gradle started through gradleCommand reports what its own launcher reports
async function gradle(): Promise<Outcome> {
  if (spawnSync('java', ['-version'], { windowsHide: true }).status !== 0) return skip('no Java on this host')
  process.env.ONE_HOME = values['gradle-cache'] ?? scratch('a6-home')
  const { androidGradle, androidServicesGradle, gradleCommand } = await module<{
    androidGradle(): Promise<readonly string[]>
    androidServicesGradle(): Promise<readonly string[]>
    gradleCommand: GradleCommandOf
  }>('peach-engine/core-abi/android/gradle.ts')
  const distributions = [await androidGradle(), await androidServicesGradle()].map((located): GradleDistribution => {
    const launcher = located.at(-1)!
    return { home: dirname(dirname(launcher)), version: /gradle-gradle-cli-main-(.+)\.jar$/.exec(launcher)![1]! }
  })
  // a Gradle user home of the check's own, whose first run prints no welcome for either launcher
  const userHome = scratch('a6-user-home')
  writeFileSync(join(userHome, 'gradle.properties'), 'org.gradle.welcome=never\n')
  const failures: string[] = []
  let cases = 0
  const extras = [{}, { JAVA_OPTS: '-Xss4m', GRADLE_OPTS: '-Dstress.plain=1 "-Dstress.spaced=a b"' }]
  const normalized = (text: string) => text.replace(/\r\n/g, '\n').trim()
  for (const { home, version } of distributions) {
    for (const extra of extras) {
      cases++
      const environment = { ...process.env, GRADLE_USER_HOME: userHome, ...extra }
      const [java, ...rest] = gradleCommand(home, version, { platform: process.platform, environment })
      const ours = spawnSync(java!, [...rest, '--version'], { env: environment, encoding: 'utf8', windowsHide: true })
      const theirs = windows
        ? spawnSync('cmd.exe', ['/d', '/c', join(home, 'bin', 'gradle.bat'), '--version'], {
            env: environment,
            encoding: 'utf8',
            windowsHide: true,
          })
        : spawnSync('sh', [join(home, 'bin', 'gradle'), '--version'], {
            env: environment,
            encoding: 'utf8',
            windowsHide: true,
          })
      if (ours.status !== 0 || normalized(ours.stdout) !== normalized(theirs.stdout))
        failures.push(
          `gradle ${version} ${JSON.stringify(extra)}: ${ours.status} ${normalized(ours.stdout).slice(0, 300)} ≠ ${normalized(theirs.stdout).slice(0, 300)} ${ours.stderr.slice(0, 300)}`,
        )
    }
  }
  const options = launcherOptions(distributions[0]!, gradleCommand)
  return {
    cases: cases + options.cases,
    failures: [...failures, ...options.failures],
    control: `gradle --version through gradleCommand against the distribution’s own launcher, with and without JAVA_OPTS and GRADLE_OPTS; ${options.control}`,
  }
}

const echoProgram = [
  'public class Echo {',
  '  public static void main(String[] args) {',
  '    java.util.HexFormat hex = java.util.HexFormat.of();',
  '    for (String a : java.lang.management.ManagementFactory.getRuntimeMXBean().getInputArguments())',
  '      System.out.println("jvm " + hex.formatHex(a.getBytes(java.nio.charset.StandardCharsets.UTF_8)));',
  '    for (String a : args)',
  '      System.out.println("arg " + hex.formatHex(a.getBytes(java.nio.charset.StandardCharsets.UTF_8)));',
  '  }',
  '}',
  '',
].join('\n')

function runTool(command: string, args: readonly string[]) {
  const child = spawnSync(command, args, { encoding: 'utf8', windowsHide: true })
  if (child.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${child.stderr ?? ''}${child.error ?? ''}`)
}

// a copy of a distribution's launchers whose main jar is Echo, which prints the JVM options and arguments it got
function echoDistribution({ home: real, version }: GradleDistribution) {
  const settings = spawnSync('java', ['-XshowSettings:properties', '-version'], { encoding: 'utf8', windowsHide: true }).stderr
  const javaHome = /^\s*java\.home = (.+)$/m.exec(settings)?.[1]?.trim()
  if (!javaHome) throw new Error(`java names no java.home: ${settings.slice(0, 300)}`)
  const work = scratch('a6-echo')
  const classes = join(work, 'classes')
  writeFileSync(join(work, 'Echo.java'), echoProgram)
  writeFileSync(join(work, 'Agent.java'), 'public class Agent { public static void premain(String options) {} }\n')
  writeFileSync(join(work, 'agent.mf'), 'Premain-Class: Agent\n')
  runTool(join(javaHome, 'bin', 'javac'), ['-d', classes, join(work, 'Echo.java'), join(work, 'Agent.java')])
  const home = join(work, `gradle-${version}`)
  cpSync(join(real, 'bin'), join(home, 'bin'), { recursive: true })
  mkdirSync(join(home, 'lib', 'agents'), { recursive: true })
  const jar = join(javaHome, 'bin', 'jar')
  runTool(jar, ['--create', '--file', join(home, 'lib', `gradle-gradle-cli-main-${version}.jar`), '--main-class', 'Echo', '-C', classes, 'Echo.class'])
  runTool(jar, [
    '--create',
    '--file',
    join(home, 'lib', 'agents', `gradle-instrumentation-agent-${version}.jar`),
    '--manifest',
    join(work, 'agent.mf'),
    '-C',
    classes,
    'Agent.class',
  ])
  return home
}

// what Echo printed, the agent named by its file alone, since each launcher spells its folder its own way
const echoed = (stdout: string) =>
  stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [kind, hex = ''] = line.split(' ')
      const text = Buffer.from(hex, 'hex').toString('utf8')
      return `${kind} ${text.startsWith('-javaagent:') ? '-javaagent:' + text.split(/[\\/]/).at(-1) : text}`
    })
const javaErrors = (stderr: string) => stderr.split(/\r?\n/).filter((line) => /^(Error|Caused by):/.test(line))

// gradle.bat hands cmd.exe's own metacharacters to cmd, so its pieces leave them out
const launcherPieces = windows
  ? ['a', 'b', 'é', '=', '/', '.', ':', ';', '#', '$', '%', '~', "'", '\\', '\\\\', '"', '\\"', '\\\\"', '\\\\\\"', '""', '"x y"', '"x\ty"']
  : ['a', 'b', 'é', '=', '/', '.', ':', ';', '#', '$HOME', '`id`', '*', '&', '|', '<', '(', '!', '~', '\\', '\\\\', '\\ ', "\\'", '\\"', "'", '"', "''", '""', "'x y'", '"x y"', '"x\\y"', "'x\\y'", '"it\'s"', "'say \"hi\"'"]

// a piece that opens a quote it does not close leaves most sets unreadable to either launcher
const openingPieces: ReadonlySet<string> = new Set(windows ? ['"', '\\\\"'] : ['"', "'"])
const closingPieces = launcherPieces.filter((piece) => !openingPieces.has(piece))

// the option sets gradle.test.ts expects words of, which the launcher itself must read the same way
const fixedLauncherOptions: readonly LauncherOptions[] = windows
  ? [
      {
        JAVA_OPTS: '-Xss4m',
        GRADLE_OPTS: '"-Dpath=C:\\Program Files\\x" -Dquote=\\"q\\" "-Dtrailing=C:\\dir\\\\" -Dkept=C:\\dir\\ -Ddoubled="a""b" -Descaped=\\""c"',
      },
      { JAVA_OPTS: "-Dsingle='a'" },
      { JAVA_OPTS: '"-Dsplit=a', GRADLE_OPTS: 'b" -Dnext' },
      { GRADLE_OPTS: '"-Dx=a b' },
    ]
  : [
      {
        JAVA_OPTS: "-Xss4m '-Dsingle=a b'",
        GRADLE_OPTS: '"-Ddouble=c d" -Descaped=e\\ f -Dapostrophe=it\\\'s \'\' -Dempty=\'\' "-Dpath=C:\\dir\\\\" -Dtrailing=x\\',
      },
      { JAVA_OPTS: "'-Dsplit=a", GRADLE_OPTS: "b' -Dnext" },
      { JAVA_OPTS: '-Djoined=a\\', GRADLE_OPTS: '-Dnext' },
      { JAVA_OPTS: "-Dx='a b" },
      { GRADLE_OPTS: '"-Dx=a b' },
    ]

// gradleCommand's JVM options against those the distribution's launcher starts java with, for the
// unit tests' option sets and random ones
function launcherOptions(distribution: GradleDistribution, gradleCommand: GradleCommandOf): Outcome {
  const home = echoDistribution(distribution)
  const launch = (environment: NodeJS.ProcessEnv) =>
    windows
      ? spawnSync('cmd.exe', ['/d', '/c', join(home, 'bin', 'gradle.bat'), 'stress-argument'], {
          env: environment,
          encoding: 'utf8',
          windowsHide: true,
        })
      : spawnSync('sh', [join(home, 'bin', 'gradle'), 'stress-argument'], { env: environment, encoding: 'utf8', windowsHide: true })
  const randomOptions = Array.from({ length: 120 }, (_, round): LauncherOptions => {
    const pieces = round % 3 ? closingPieces : launcherPieces
    const text = Array.from(
      { length: between(1, 4) },
      (_, index) => `-Dstress.${index}=` + Array.from({ length: between(1, 5) }, () => pick(pieces)).join(''),
    ).join(' ')
    const cut = between(0, text.length)
    return { JAVA_OPTS: text.slice(0, cut), GRADLE_OPTS: text.slice(cut) }
  })
  const cases = [...fixedLauncherOptions, ...randomOptions]
  const failures: string[] = []
  let reached = 0
  let refused = 0
  for (const options of cases) {
    const environment = { ...process.env, JAVA_OPTS: options.JAVA_OPTS ?? '', GRADLE_OPTS: options.GRADLE_OPTS ?? '' }
    const label = JSON.stringify(options)
    let command: readonly string[]
    try {
      command = gradleCommand(home, distribution.version, { platform: process.platform, environment })
    } catch (error) {
      refused++
      const reported = windows || /unmatched|unterminated/.test(launch(environment).stderr)
      if (!reported) failures.push(`${label}: gradleCommand refused it (${message(error)}) where xargs reported nothing`)
      continue
    }
    const [java, ...rest] = command
    const ours = spawnSync(java!, [...rest, 'stress-argument'], { env: environment, encoding: 'utf8', windowsHide: true })
    const theirs = launch(environment)
    const seen = ({ status, stdout, stderr }: { status: number | null; stdout: string; stderr: string }) =>
      JSON.stringify([status, ...echoed(stdout), ...(status ? javaErrors(stderr) : [])])
    if (seen(ours) !== seen(theirs)) failures.push(`${label}: ${seen(ours).slice(0, 400)} ≠ launcher ${seen(theirs).slice(0, 400)}`)
    else if (ours.status === 0) reached++
  }
  return {
    cases: cases.length,
    failures,
    control: `${cases.length} JAVA_OPTS and GRADLE_OPTS sets (${fixedLauncherOptions.length} the unit tests’, the rest random, two in three from pieces that close their own quotes) through a copy of the launchers whose main jar prints its JVM options: ${reached} reached it alike, ${refused} left a quote open, which gradleCommand refuses${windows ? '' : ' and xargs reports'}, the rest failed alike at java’s main class`,
  }
}

function treeText(folder: string) {
  const texts: Record<string, string> = {}
  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name)
      if (entry.isDirectory()) walk(path)
      else texts[relative(folder, path).replaceAll('\\', '/')] = readFileSync(path, 'utf8')
    }
  }
  walk(folder)
  return texts
}

// A7: a unified diff applies as GNU patch applies it, to random edits of real files and to Nitro
async function patches(): Promise<Outcome> {
  const { applyPatchFile } = await module<{ applyPatchFile(patch: string, directory: string): void }>(
    'peach-engine/core-abi/build/unified-patch.ts',
  )
  const patchProgram = windows ? 'C:\\Program Files\\Git\\usr\\bin\\patch.exe' : 'patch'
  const patchVersion = spawnSync(patchProgram, ['--version'], { encoding: 'utf8', windowsHide: true }).stdout.split(/\r?\n/)[0] ?? ''
  // macOS ships BSD patch, which places a hunk anchored to the file's start at an offset where GNU patch refuses it
  const patchIsGnu = patchVersion.startsWith('GNU patch')
  const failures: string[] = []
  const controls: string[] = []
  let cases = 0
  if (values.nitro) {
    for (const name of ['nitro-0.37.1-promise-receiver.patch', 'nitro-0.37.1-jsi-cache.patch']) {
      cases++
      const patch = join(source, 'peach-engine/core-abi/native', name)
      const ours = scratch('a7-nitro')
      const theirs = scratch('a7-nitro-gnu')
      cpSync(join(values.nitro, 'cpp'), join(ours, 'cpp'), { recursive: true })
      cpSync(join(values.nitro, 'cpp'), join(theirs, 'cpp'), { recursive: true })
      applyPatchFile(patch, ours)
      const gnu = spawnSync(patchProgram, ['--batch', '--forward', '--fuzz=0', '-p1', '-i', patch], {
        cwd: theirs,
        encoding: 'utf8',
        windowsHide: true,
      })
      if (gnu.status !== 0) failures.push(`${patchVersion} refused ${name}: ${gnu.stdout}${gnu.stderr}`)
      else if (JSON.stringify(treeText(ours)) !== JSON.stringify(treeText(theirs))) failures.push(`${name} applied differently`)
    }
    controls.push(`both Nitro patches against react-native-nitro-modules 0.37.1, file for file against ${patchVersion}`)
  }
  type Applied = { readonly kind: 'applied'; readonly text: string } | { readonly kind: 'refused'; readonly reason: string }
  const sameApplied = (left: Applied, right: Applied) =>
    left.kind === right.kind && (left.kind === 'refused' || left.text === (right as typeof left).text)
  const shown = (applied: Applied) => (applied.kind === 'applied' ? JSON.stringify(applied.text) : `refused (${applied.reason})`)
  // the patch git diff writes from `original` to `edited`, applied to `target` by applyPatchFile and by the host's patch program
  const applyBoth = (original: string, edited: string, target: string) => {
    const folder = scratch('a7')
    const file = (tree: string) => join(folder, tree, 'src', 'file.ts')
    const write = (tree: string, text: string) => {
      mkdirSync(dirname(file(tree)), { recursive: true })
      writeFileSync(file(tree), text)
    }
    write('a', original)
    write('b', edited)
    const diff = spawnSync(
      'git',
      ['diff', '--no-index', '--no-color', '--no-prefix', '-U3', 'a/src/file.ts', 'b/src/file.ts'],
      { cwd: folder, encoding: 'utf8', windowsHide: true },
    )
    const patch = join(folder, 'change.patch')
    writeFileSync(patch, diff.stdout)
    write('ours', target)
    write('gnu', target)
    let ours: Applied
    try {
      applyPatchFile(patch, join(folder, 'ours'))
      ours = { kind: 'applied', text: readFileSync(file('ours'), 'utf8') }
    } catch (error) {
      ours = { kind: 'refused', reason: message(error) }
    }
    const gnuRun = spawnSync(patchProgram, ['--batch', '--fuzz=0', '-p1', '-i', patch], {
      cwd: join(folder, 'gnu'),
      encoding: 'utf8',
      windowsHide: true,
    })
    const gnu: Applied =
      gnuRun.status === 0
        ? { kind: 'applied', text: readFileSync(file('gnu'), 'utf8') }
        : { kind: 'refused', reason: `${gnuRun.stdout}${gnuRun.stderr}`.trim() }
    rmSync(folder, { recursive: true, force: true })
    return { changed: diff.stdout !== '', ours, gnu }
  }
  // a file's last line with and without its newline, as diff marks it "\ No newline at end of file"; each
  // expectation is GNU patch's on Linux, where it reads bytes as written
  const applied = (text: string): Applied => ({ kind: 'applied', text })
  const refused: Applied = { kind: 'refused', reason: 'the hunk does not apply' }
  const endOfFileCases: readonly (readonly [string, string, string, string, Applied])[] = [
    ['a line added after the last, the new last without a newline', 'a\nb\n', 'a\nb\nc', 'a\nb\n', applied('a\nb\nc')],
    ['the last line gains its newline', 'a\nb', 'a\nb\n', 'a\nb', applied('a\nb\n')],
    ['the last line loses its newline', 'a\nb\n', 'a\nb', 'a\nb\n', applied('a\nb')],
    ['a line added after a last line without a newline', 'a\nb', 'a\nb\nc', 'a\nb', applied('a\nb\nc')],
    ['the last line without a newline replaced', 'a\nb', 'a\nc', 'a\nb', applied('a\nc')],
    ['a CRLF last line gains its newline', 'a\r\nb', 'a\r\nb\r\n', 'a\r\nb', applied('a\r\nb\r\n')],
    ['a patch with a newline at the end, applied to a last line without one', '#pragma once\n', '#pragma once\n#include <string>\n', '#pragma once', refused],
    ['a patch without a newline at the end, applied to a last line with one', 'a\nb', 'a\nb\nc', 'a\nb\n', refused],
  ]
  const gnuEndOfFile: string[] = []
  for (const [label, original, edited, target, expected] of endOfFileCases) {
    cases++
    const { ours, gnu } = applyBoth(original, edited, target)
    if (!sameApplied(ours, expected)) failures.push(`${label}: expected ${shown(expected)}, applyPatchFile ${shown(ours)}`)
    if (!sameApplied(gnu, expected)) gnuEndOfFile.push(`${label}: ${shown(gnu)}`)
  }
  controls.push(
    `${endOfFileCases.length} cases of a last line with and without its newline; ${patchVersion} ${gnuEndOfFile.length ? `differed on ${gnuEndOfFile.join('; ')}` : 'agreed on each'}`,
  )
  const corpus: string[] = []
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'vendor') continue
      const path = join(folder, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name.endsWith('.ts')) corpus.push(path)
    }
  }
  walk(join(source, 'peach-engine/core-abi/android'))
  walk(join(source, 'one-native-engine/src'))
  corpus.sort()
  const gnuMissedEdits: string[] = []
  const placedByOtherPatch: string[] = []
  let anchoredRefusals = 0
  const rounds = 300
  for (let round = 0; round < rounds; round++) {
    const original = readFileSync(pick(corpus), 'utf8').replace(/\r\n/g, '\n').split('\n')
    const edited = [...original]
    for (let edit = between(1, 6); edit > 0; edit--) {
      const at = between(0, edited.length)
      const span = between(1, 4)
      const kind = pick(['delete', 'insert', 'replace', 'blank'] as const)
      if (kind === 'delete') edited.splice(at, span)
      else if (kind === 'insert')
        edited.splice(at, 0, ...Array.from({ length: span }, (_, line) => `// stress ${round}.${line}`))
      else if (kind === 'replace') edited.splice(at, span, `const stress${round} = ${at}`)
      else edited.splice(at, 0, '')
    }
    const crlf = round % 5 === 0
    const shifted = round % 3 === 0
    const label = `round ${round}${crlf ? ' crlf' : ''}${shifted ? ' shifted' : ''}`
    const text = (lines: readonly string[], end = crlf ? '\r\n' : '\n') => lines.join(end)
    const header = shifted ? ['// a header the patch never saw', '// and a second line'] : []
    const { changed, ours, gnu } = applyBoth(text(original), text(edited), text([...header, ...original]))
    if (!changed) continue
    cases++
    // the patch program reads LF text as written on every host, so the LF twin of a CRLF round is its oracle
    const gnuOnLf = crlf ? applyBoth(text(original, '\n'), text(edited, '\n'), text([...header, ...original], '\n')).gnu : gnu
    const expected: Applied =
      gnuOnLf.kind === 'applied' && crlf ? applied(gnuOnLf.text.replaceAll('\n', '\r\n')) : gnuOnLf
    const edit = applied(text([...header, ...edited]))
    if (patchIsGnu) {
      if (!sameApplied(ours, expected)) failures.push(`${label}: GNU patch ${shown(expected).slice(0, 160)}, applyPatchFile ${shown(ours).slice(0, 160)}`)
    } else if (ours.kind === 'applied' ? !sameApplied(ours, edit) : !shifted)
      failures.push(`${label}: applyPatchFile ${shown(ours).slice(0, 160)}`)
    else if (!sameApplied(ours, expected)) placedByOtherPatch.push(label)
    if (!shifted && !sameApplied(ours, applied(text(edited)))) failures.push(`${label}: the result is not the edit`)
    if (!shifted && !sameApplied(gnuOnLf, applied(text(edited, '\n')))) gnuMissedEdits.push(label)
    if (shifted && expected.kind === 'refused') anchoredRefusals++
  }
  controls.push(
    `${rounds} random edits of real sources, every fifth with CRLF and every third under two lines the patch never saw, each against ${patchVersion} on its LF twin; ${anchoredRefusals} shifted rounds it refused, a hunk anchored to the file's start; ${patchVersion} missed the edit on ${gnuMissedEdits.length} unshifted rounds${gnuMissedEdits.length ? ` (${gnuMissedEdits.slice(0, 5).join(', ')})` : ''}${placedByOtherPatch.length ? `; ${patchVersion} placed ${placedByOtherPatch.length} shifted rounds at an offset where GNU patch's anchoring refuses them (${placedByOtherPatch.slice(0, 5).join(', ')})` : ''}`,
  )
  return { cases, failures: failures.slice(0, 20), control: controls.join('; ') }
}

// A8: the object compiler skips hashing every header of the NDK its compiler's dependency file lists,
// whatever separator its host writes
async function sdkHeaders(): Promise<Outcome> {
  const { isImmutableSdkHeader } = await module<{ isImmutableSdkHeader(path: string): boolean }>(
    'peach-engine/core-abi/closure/sdkHeaders.ts',
  )
  const { dependencyPaths } = await module<{ dependencyPaths(file: string): string[] }>(
    'peach-engine/core-abi/build/store.ts',
  )
  const { androidSdkLocation, androidNdkVersion } = await module<{
    androidSdkLocation(host: Host & { readonly home: string }): string
    androidNdkVersion: string
  }>('peach-engine/core-abi/android/sdk.ts')
  const sdk = androidSdkLocation({
    platform: process.platform,
    environment: process.env,
    home: process.env.HOME ?? process.env.USERPROFILE ?? '',
  })
  const prebuilt = join(sdk, 'ndk', androidNdkVersion, 'toolchains', 'llvm', 'prebuilt')
  if (!existsSync(prebuilt)) return skip(`no NDK ${androidNdkVersion} at ${prebuilt}`)
  // the predicate the base ships, which matches forward slashes only
  const baseIsSdkHeader = (path: string) =>
    path.includes('/toolchains/llvm/prebuilt/') && (path.includes('/sysroot/usr/include/') || path.includes('/lib/clang/'))
  const files = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(join(folder, entry.name)) : [join(folder, entry.name)],
    )
  const headers = readdirSync(prebuilt).flatMap((host) => [
    ...files(join(prebuilt, host, 'sysroot', 'usr', 'include')),
    ...readdirSync(join(prebuilt, host, 'lib', 'clang')).flatMap((version) =>
      files(join(prebuilt, host, 'lib', 'clang', version, 'include')),
    ),
  ])
  const projectFiles = files(join(source, 'peach-engine/core-abi/closure'))
  // the object compiler tests each path as it reads it from the dependency file the compiler writes
  const listed = (paths: readonly string[]) => {
    const file = join(scratch('sdk-headers'), 'object.d')
    writeFileSync(file, `object.o: ${paths.map((path) => path.replaceAll(/([ #])/g, '\\$1')).join(' \\\n  ')}\n`)
    return dependencyPaths(file)
  }
  const failures = [
    ...listed(headers).filter((path) => !isImmutableSdkHeader(path)).map((path) => `not an SDK header: ${path}`),
    ...listed(projectFiles).filter((path) => isImmutableSdkHeader(path)).map((path) => `an SDK header: ${path}`),
  ]
  return {
    cases: headers.length + projectFiles.length,
    failures: failures.slice(0, 20),
    control: `${headers.length} NDK headers and ${projectFiles.length} project files; the base names ${headers.filter(baseIsSdkHeader).length} of the headers SDK headers`,
  }
}

const processAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

async function processEnds(pid: number, deadline: number) {
  while (processAlive(pid)) {
    if (Date.now() > deadline) return false
    await Bun.sleep(50)
  }
  return true
}

// W5: an aborted download's extractor ends with every process it started
async function processTrees(): Promise<Outcome> {
  const { terminateProcessTree, terminateProcessGroup } = await module<{
    terminateProcessTree(child: ChildProcess): Promise<void>
    terminateProcessGroup(child: ChildProcess, signal: NodeJS.Signals, gracefulTimeoutMs: number): Promise<void>
  }>('one-native-engine/src/process-group.ts')
  const directory = scratch('d1')
  const extractor = join(directory, 'extractor.ts')
  writeFileSync(
    extractor,
    [
      "import { spawn } from 'node:child_process'",
      "const started = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', windowsHide: true })",
      'console.log(String(started.pid))',
      'setInterval(() => {}, 1000)',
    ].join('\n'),
  )
  const startExtractor = async () => {
    // as verifiedDownload starts its extractor: a process group of its own on POSIX
    const child = spawn(process.execPath, [extractor], {
      stdio: ['ignore', 'pipe', 'ignore'],
      detached: process.platform !== 'win32',
      windowsHide: true,
    })
    const exited = new Promise<void>((resolveExit) => child.once('exit', () => resolveExit()))
    const started = await new Promise<number>((resolvePid) => {
      let text = ''
      child.stdout!.on('data', (chunk: Buffer) => {
        text += chunk
        const match = /^(\d+)\r?\n/.exec(text)
        if (match) resolvePid(Number(match[1]))
      })
    })
    return { child, exited, started }
  }
  const failures: string[] = []
  const rounds = 20
  for (let round = 0; round < rounds; round++) {
    const { child, exited, started } = await startExtractor()
    const deadline = Date.now() + 10_000
    try {
      await terminateProcessTree(child)
    } catch (error) {
      failures.push(`round ${round}: ${message(error)}`)
    }
    const extractorEnded = await Promise.race([exited.then(() => true), Bun.sleep(10_000).then(() => false)])
    if (!extractorEnded) failures.push(`round ${round}: the extractor still runs`)
    if (!(await processEnds(started, deadline))) failures.push(`round ${round}: the process it started still runs`)
  }
  const base = await startExtractor()
  const baseOutcome = await Promise.race([
    terminateProcessGroup(base.child, 'SIGKILL', 0).then(
      () => 'returned',
      (error: unknown) => `threw ${message(error).split('\n')[0]}`,
    ),
    Bun.sleep(30_000).then(() => 'had not returned after 30 s'),
  ])
  const baseLeft = processAlive(base.started)
  if (windows) spawnSync('taskkill', ['/PID', String(base.child.pid), '/T', '/F'], { windowsHide: true })
  else if (base.child.pid) spawnSync('kill', ['-9', `-${base.child.pid}`], { windowsHide: true })
  if (processAlive(base.started)) process.kill(base.started)
  return {
    cases: rounds,
    failures,
    control: `the base's group kill ${baseOutcome}${baseLeft ? ', the process the extractor started still running' : ''}`,
  }
}

const checks: Record<string, readonly [string, () => Promise<Outcome>]> = {
  W1: ['absolute imports stay external in a real Bun.build', webBuildExternals],
  W2: ['batches start within the OS command line, arguments intact', commandLines],
  W3: ['headless Chrome stays in One’s process and answers DevTools', webBrowser],
  W4: ['5000 random paths round-trip through Bun’s parser', registrationImports],
  A1: ['racing builds leave one lock owner; liveness as the OS reports it', storeLock],
  A2: ['every build tool and NDK tool exists where named', androidSdk],
  A3: ['java and javac read back random arguments from an argument file', javaArguments],
  A4: ['1000 random paths against wslpath; WSLENV carries the variables', wslPaths],
  A5: ['every archive entry reads back under the host reader’s names', archives],
  A6: ['gradle --version through gradleCommand equals its launcher’s', gradle],
  A7: ['patches apply as GNU patch applies them', patches],
  A8: ['every NDK header is an SDK header, no project file is', sdkHeaders],
  W5: ['an aborted extractor ends with every process it started', processTrees],
}
const only = values.only?.split(',')
const findings: Finding[] = []
for (const [fix, [check, run]] of Object.entries(checks)) {
  if (only && !only.includes(fix)) continue
  random = randomSource(Bun.hash.crc32(`${values.seed}:${fix}`))
  const finding = await measured(fix, check, run)
  findings.push(finding)
  const verdict = finding.skipped
    ? `skipped: ${finding.skipped}`
    : finding.failures.length
      ? `FAIL ${finding.failures.length}`
      : 'pass'
  console.log(
    `${fix} ${verdict} · ${finding.cases} cases · ${finding.ms} ms · ${check}${finding.control ? ` · ${finding.control}` : ''}`,
  )
  for (const failure of finding.failures.slice(0, 5)) console.log(`   ${failure.slice(0, 400)}`)
}
const host = `${process.platform}-${process.arch}`
mkdirSync(out, { recursive: true })
writeFileSync(
  join(out, `stress-${host}.json`),
  JSON.stringify({ host, machine: hostname(), bun: Bun.version, seed: values.seed, findings }, null, 2) + '\n',
)
rmSync(scratchRoot, { recursive: true, force: true })
process.exit(findings.some(({ failures }) => failures.length) ? 1 : 0)
