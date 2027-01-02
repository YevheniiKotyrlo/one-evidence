// Compiles the Java of One's Android host as One's own release does, puts it into an installed runtime, and writes the sum
// of each of the runtime's files into its runtime.json, which One checks. host.sh runs it, once the runtime holds the Kotlin.
// Usage: bun --no-env-file host.ts <source/ of a clone of One> <folder of runtime-android-arm64> <a folder to compile in>
import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

interface Reference {
  readonly file: number
}

interface Manifest {
  readonly files: { readonly name: string; sha256: string }[]
  readonly archives: readonly Reference[]
  readonly classes: Reference
  readonly services: Readonly<Record<string, { readonly unlinked: Reference }>>
}

const [source, runtime, output] = process.argv.slice(2)
if (!source || !runtime || !output) throw new Error('usage: host.ts <source> <runtime> <output>')
const load = (file: string) => import(join(source, 'packages/peach-engine/core-abi/android', file))
const { androidHostJavaSources, androidLinkedServices, androidNoNativeSources } = await load('host-apk.ts')
const { compileAndroidHostClasses } = await load('host-classes.ts')
const { sdkTools } = await load('sdk.ts')

const manifestFile = join(runtime, 'runtime.json')
const manifest: Manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
const placeOf = ({ file }: Reference): string => join(runtime, manifest.files[file].name)
const archives = manifest.archives.map(placeOf)
const unlinked = { billing: false, review: false, camera: false, video: false, push: false, languageModel: false, maps: false, integrity: false }
compileAndroidHostClasses({
  sources: androidHostJavaSources({ oneActivity: false, reactActivity: false, linked: { ...unlinked, video: true } }),
  stub: androidNoNativeSources(unlinked),
  jars: archives.filter((file) => extname(file) === '.jar'),
  archives: archives.filter((file) => extname(file) === '.aar'),
  ...sdkTools(37),
  outputs: [
    ...androidLinkedServices.map(({ name, classes }: { name: string; classes: RegExp }) => ({ file: join(output, `${name}.jar`), classes })),
    { file: join(output, 'host.jar'), classes: /^/ },
  ],
})

function put(reference: Reference, built: string): void {
  rmSync(placeOf(reference))
  copyFileSync(join(output, built), placeOf(reference))
}
put(manifest.classes, 'host.jar')
for (const [name, service] of Object.entries(manifest.services)) put(service.unlinked, `${name}.jar`)
for (const entry of manifest.files) entry.sha256 = createHash('sha256').update(readFileSync(join(runtime, entry.name))).digest('hex')
rmSync(manifestFile)
writeFileSync(manifestFile, JSON.stringify(manifest))
