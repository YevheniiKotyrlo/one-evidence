// Times what the fixes put on an Android build's path against what the base runs in its place, on a host
// where both run: archive reads (the `unzip` program against build/zip.ts), Nitro's patches (the `patch`
// program against applyPatchFile), Gradle's start (bin/gradle against gradleCommand), java's arguments
// (inline against an argument file), the SDK header test, and a starter's web build by the release's One against
// the release with the fixes applied. Each round runs the base, the head and the base again in a rotated order;
// the base against itself is the noise floor.
// usage: bun compare.ts --source <source/packages> --out <folder> --corpus <folder>... --nitro <react-native-nitro-modules>
//   --gradle <distribution home> --java <JDK bin> --one-base <one> --one-head <one> --app <starter> [--rounds <n>]
//   [--only <measure>,...]
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, delimiter, join } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    source: { type: 'string' },
    out: { type: 'string' },
    corpus: { type: 'string', multiple: true, default: [] },
    nitro: { type: 'string' },
    gradle: { type: 'string' },
    java: { type: 'string' },
    'one-base': { type: 'string' },
    'one-head': { type: 'string' },
    app: { type: 'string' },
    rounds: { type: 'string', default: '15' },
    only: { type: 'string' },
  },
})
if (
  !values.source ||
  !values.out ||
  !values.nitro ||
  !values.gradle ||
  !values.java ||
  !values['one-base'] ||
  !values['one-head'] ||
  !values.app ||
  values.corpus.length === 0
)
  throw new Error(
    'usage: bun compare.ts --source <source/packages> --out <folder> --corpus <folder>... --nitro <folder> --gradle <home> --java <JDK bin> --one-base <one> --one-head <one> --app <starter> [--rounds <n>] [--only <measure>,...]',
  )
const source = values.source
const out = values.out
const nitro = values.nitro
const gradleHome = values.gradle
const javaBin = values.java
const oneBase = values['one-base']
const oneHead = values['one-head']
const app = values.app
const rounds = Number(values.rounds)
process.env.PATH = javaBin + delimiter + process.env.PATH

const scratchRoot = mkdtempSync(join(tmpdir(), 'one-cost-'))
const scratch = (name: string) => mkdtempSync(join(scratchRoot, name + '-'))
const module = <T>(path: string): Promise<T> => import(join(source, path))

const { readZipFile, readZipEntry, zipEntryNames, extractZip } = await module<{
  readZipFile(file: string): unknown
  readZipEntry(archive: unknown, name: string): Uint8Array
  zipEntryNames(archive: unknown): string[]
  extractZip(archive: unknown, folder: string): void
}>('peach-engine/core-abi/build/zip.ts')
const { applyPatchFile } = await module<{ applyPatchFile(patchFile: string, directory: string): void }>(
  'peach-engine/core-abi/build/unified-patch.ts',
)
const { gradleCommand } = await module<{
  gradleCommand(
    home: string,
    version: string,
    host: { readonly platform: NodeJS.Platform; readonly environment: Readonly<Record<string, string | undefined>> },
  ): readonly string[]
}>('peach-engine/core-abi/android/gradle.ts')
const { javaArgumentFile } = await module<{ javaArgumentFile(args: readonly string[]): string }>(
  'peach-engine/core-abi/android/java.ts',
)
const { isImmutableSdkHeader } = await module<{ isImmutableSdkHeader(path: string): boolean }>(
  'peach-engine/core-abi/closure/sdkHeaders.ts',
)

// the predicate the base ships in closure/objectCompiler.ts
const baseIsImmutableSdkHeader = (path: string) =>
  path.includes('.sdk/System/Library/') ||
  path.includes('.sdk/usr/include/') ||
  path.includes('/Toolchains/XcodeDefault.xctoolchain/usr/include/') ||
  (path.includes('/toolchains/llvm/prebuilt/') &&
    (path.includes('/sysroot/usr/include/') || path.includes('/lib/clang/')))

const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(folder, entry.name)) : entry.isFile() ? [join(folder, entry.name)] : [],
  )
const corpus = values.corpus.flatMap(files).sort()
const bySizeDescending = (paths: readonly string[]) =>
  [...paths].sort((a, b) => statSync(b).size - statSync(a).size || a.localeCompare(b))
const jars = corpus.filter((path) => path.endsWith('.jar'))
const aarsWithClasses = corpus
  .filter((path) => path.endsWith('.aar'))
  .filter((path) => zipEntryNames(readZipFile(path)).includes('classes.jar'))
// an Android build unpacks each AAR it links, so the measure takes 40 spread evenly across their sizes
const aars = bySizeDescending(corpus.filter((path) => path.endsWith('.aar')))
const extracted = aars.filter((_, index) => index % Math.max(1, Math.floor(aars.length / 40)) === 0).slice(0, 40)
const listed = jars.slice(0, 300)
const read = aarsWithClasses.slice(0, 200)
const patches = ['nitro-0.37.1-promise-receiver.patch', 'nitro-0.37.1-jsi-cache.patch'].map((name) =>
  join(source, 'peach-engine/core-abi/native', name),
)
const gradleVersion = basename(gradleHome).replace(/^gradle-/, '')
const gradleUserHome = scratch('gradle-user-home')
writeFileSync(join(gradleUserHome, 'gradle.properties'), 'org.gradle.welcome=never\n')
const gradleEnvironment = { ...process.env, JAVA_HOME: join(javaBin, '..'), GRADLE_USER_HOME: gradleUserHome }
const echoClasses = scratch('echo')
writeFileSync(
  join(echoClasses, 'Echo.java'),
  'public class Echo { public static void main(String[] args) { System.out.println(args.length); } }\n',
)
execFileSync('javac', ['-d', echoClasses, join(echoClasses, 'Echo.java')], { windowsHide: true })
const javaArguments = Array.from({ length: 400 }, (_, index) => `--argument-${index}=/home/dev/app/.one/native/${index}`)
const headerPaths = Array.from({ length: 3000 }, (_, index) =>
  index % 10 === 9
    ? `/home/dev/app/peach-engine/core-abi/closure/file${index}.h`
    : `/home/dev/Android/Sdk/ndk/27.1.12297006/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/include/h${index}.h`,
)

const started = (command: string, args: readonly string[], options: Parameters<typeof spawnSync>[2] = {}) => {
  const result = spawnSync(command, args, { windowsHide: true, ...options })
  if (result.error || result.status !== 0)
    throw new Error(
      `${command} ${args.slice(0, 4).join(' ')} exited ${result.status ?? result.signal}: ${result.error?.message ?? String(result.stderr).slice(0, 400)}`,
    )
}
const nitroCopy = () => {
  const folder = scratch('nitro')
  cpSync(join(nitro, 'cpp'), join(folder, 'cpp'), { recursive: true })
  return folder
}

type Side = { readonly prepare?: () => string; readonly run: (prepared: string) => void }
type Measure = { readonly name: string; readonly what: string; readonly base: Side; readonly head: Side }

const measures: readonly Measure[] = [
  {
    name: 'archive-extract',
    what: `${extracted.length} AARs of every size written out whole`,
    base: { prepare: () => scratch('x'), run: (folder) => extracted.forEach((archive, index) => started('unzip', ['-q', archive, '-d', join(folder, String(index))])) },
    head: { prepare: () => scratch('x'), run: (folder) => extracted.forEach((archive, index) => extractZip(readZipFile(archive), join(folder, String(index)))) },
  },
  {
    name: 'archive-entry',
    what: `classes.jar read from ${read.length} AARs`,
    base: { run: () => read.forEach((archive) => execFileSync('unzip', ['-p', archive, 'classes.jar'], { maxBuffer: 256 * 1024 * 1024, windowsHide: true })) },
    head: { run: () => read.forEach((archive) => readZipEntry(readZipFile(archive), 'classes.jar')) },
  },
  {
    name: 'archive-list',
    what: `entry names of ${listed.length} JARs`,
    base: { run: () => listed.forEach((archive) => execFileSync('unzip', ['-Z1', archive], { maxBuffer: 256 * 1024 * 1024, windowsHide: true })) },
    head: { run: () => listed.forEach((archive) => zipEntryNames(readZipFile(archive))) },
  },
  {
    name: 'nitro-patch',
    what: 'both Nitro 0.37.1 patches applied to a copy of its cpp folder',
    base: { prepare: nitroCopy, run: (folder) => patches.forEach((patch) => started('patch', ['--batch', '--forward', '--fuzz=0', '-p1', '-i', patch], { cwd: folder })) },
    head: { prepare: nitroCopy, run: (folder) => patches.forEach((patch) => applyPatchFile(patch, folder)) },
  },
  {
    name: 'gradle-start',
    what: `gradle --version, Gradle ${gradleVersion}`,
    base: { run: () => started(join(gradleHome, 'bin', 'gradle'), ['--version'], { env: gradleEnvironment }) },
    head: {
      run: () => {
        const [command, ...args] = gradleCommand(gradleHome, gradleVersion, { platform: process.platform, environment: gradleEnvironment })
        started(command!, [...args, '--version'], { env: gradleEnvironment })
      },
    },
  },
  {
    name: 'java-arguments',
    what: `java started with ${javaArguments.length} arguments`,
    base: { run: () => started('java', ['-cp', echoClasses, 'Echo', ...javaArguments]) },
    head: {
      prepare: () => scratch('arguments'),
      run: (folder) => {
        const file = join(folder, 'java.args')
        writeFileSync(file, javaArgumentFile(['-cp', echoClasses, 'Echo', ...javaArguments]))
        started('java', ['@' + file])
      },
    },
  },
  {
    name: 'sdk-header-test',
    what: `${headerPaths.length} include paths tested 200 times`,
    base: { run: () => { for (let pass = 0; pass < 200; pass++) headerPaths.forEach(baseIsImmutableSdkHeader) } },
    head: { run: () => { for (let pass = 0; pass < 200; pass++) headerPaths.forEach(isImmutableSdkHeader) } },
  },
  {
    name: 'web-build',
    what: `one build of the starter ${basename(app)}`,
    base: { run: () => started(oneBase, ['build'], { cwd: app, stdio: ['ignore', 'ignore', 'pipe'] }) },
    head: { run: () => started(oneHead, ['build'], { cwd: app, stdio: ['ignore', 'ignore', 'pipe'] }) },
  },
]

type Samples = { base: number[]; head: number[]; baseAgain: number[] }
const timed = (side: Side) => {
  const prepared = side.prepare?.() ?? ''
  const start = performance.now()
  side.run(prepared)
  const elapsed = performance.now() - start
  if (prepared) rmSync(prepared, { recursive: true, force: true })
  return elapsed
}
const quantile = (sorted: readonly number[], q: number) => {
  const at = (sorted.length - 1) * q
  const low = Math.floor(at)
  return sorted[low]! + (sorted[Math.ceil(at)]! - sorted[low]!) * (at - low)
}
const summary = (samples: readonly number[]) => {
  const sorted = [...samples].sort((a, b) => a - b)
  return { median: quantile(sorted, 0.5), q1: quantile(sorted, 0.25), q3: quantile(sorted, 0.75), min: sorted[0]!, max: sorted.at(-1)! }
}

const only = values.only?.split(',')
const unknown = only?.filter((name) => !measures.some((measure) => measure.name === name)) ?? []
if (unknown.length) throw new Error(`no measure named ${unknown.join(', ')}: ${measures.map(({ name }) => name).join(', ')}`)
const results = measures.filter(({ name }) => !only || only.includes(name)).map((measure) => {
  const samples: Samples = { base: [], head: [], baseAgain: [] }
  timed(measure.base)
  timed(measure.head)
  for (let round = 0; round < rounds; round++) {
    const order = (['base', 'head', 'baseAgain'] as const).map((_, index, all) => all[(index + round) % 3]!)
    for (const side of order) samples[side].push(timed(side === 'head' ? measure.head : measure.base))
  }
  const base = summary(samples.base)
  const head = summary(samples.head)
  const baseAgain = summary(samples.baseAgain)
  const change = (head.median - base.median) / base.median
  const noiseFloor = Math.abs(baseAgain.median - base.median) / base.median
  const separated = head.q3 < Math.min(base.q1, baseAgain.q1) || head.q1 > Math.max(base.q3, baseAgain.q3)
  const verdict = Math.abs(change) > noiseFloor && separated ? (change < 0 ? 'faster' : 'slower') : 'within the noise floor'
  const line = `${measure.name} · ${measure.what} · base ${base.median.toFixed(1)} ms [${base.q1.toFixed(1)}–${base.q3.toFixed(1)}] · head ${head.median.toFixed(1)} ms [${head.q1.toFixed(1)}–${head.q3.toFixed(1)}] · ${(change * 100).toFixed(1)}% · noise floor ${(noiseFloor * 100).toFixed(1)}% · ${verdict}`
  console.log(line)
  return { ...measure, base: undefined, head: undefined, samples, summary: { base, head, baseAgain }, change, noiseFloor, verdict, line }
})

mkdirSync(out, { recursive: true })
writeFileSync(
  join(out, `cost-${process.platform}-${process.arch}.json`),
  JSON.stringify({ host: `${process.platform}-${process.arch}`, bun: Bun.version, rounds, corpus: values.corpus, results }, null, 2),
)
rmSync(scratchRoot, { recursive: true, force: true })
