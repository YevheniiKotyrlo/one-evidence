// Builds the markdown library and links libpeach.so, plain and with drawing, as android/produce-runtime.ts of the checkout does.
// Usage: bun link-hosts.ts <checkout> <core> <engine> <output>
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'

const [checkout, core, engine, output] = process.argv.slice(2).map((path) => resolve(path)) as [string, string, string, string]
const abi = join(checkout, 'source/packages/peach-engine/core-abi')
const { linkAndroidHost } = await import(join(abi, 'android/link-host.ts'))
const { nativeSkiaAndroidNdk, nativeSkiaLibraries } = await import(join(abi, 'closure/nativeSkia.ts'))
const { androidClang } = await import(join(abi, 'android/sdk.ts'))
const target = 'android'
const clang = androidClang(nativeSkiaAndroidNdk(nativeSkiaLibraries(target)), target)
const markdown = spawnSync(process.execPath, [join(abi, 'markdown/build.ts'), target, join(core, target, 'markdown'), clang.cxx], {
  stdio: 'inherit',
  windowsHide: true,
})
if (markdown.status !== 0) process.exit(1)
for (const drawing of [false, true]) {
  await linkAndroidHost({
    target,
    corePath: join(core, target),
    bunLibrary: join(engine, 'libbun.so'),
    jscHeaders: join(engine, 'jsc'),
    embedHeaders: engine,
    inputs: join(output, drawing ? 'drawing' : 'plain'),
    drawing,
    markdownReady: true,
  })
}
