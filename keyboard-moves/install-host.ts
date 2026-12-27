// Puts a built host into an installed Android runtime: the two libpeach.so, the host jar and each service's unlinked
// jar, with their sums in runtime.json, which the compiler checks. `classes` puts the jars alone, for a change of the
// host's Java that host.ts compiled by `classes`, and `libraries` the libpeach.so alone, which the React Native host shares.
// Usage: bun install-host.ts <installed runtime folder> <host folder> [classes | libraries]
import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

process.on('uncaughtException', (error) => {
  console.error(error)
  process.exit(2)
})
const [runtime, host, part] = process.argv.slice(2)
if (!runtime || !host || (part && part !== 'classes' && part !== 'libraries')) throw new Error('usage: install-host.ts <runtime> <host> [classes | libraries]')
const manifestFile = join(runtime, 'runtime.json')
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
const put = (reference: { file: number }, built: string) => {
  const entry = manifest.files[reference.file]
  const target = join(runtime, entry.name)
  rmSync(target)
  copyFileSync(join(host, built), target)
  entry.sha256 = createHash('sha256').update(readFileSync(target)).digest('hex')
  console.log(`${entry.name} ${entry.sha256}`)
}
if (part !== 'classes') {
  put(manifest.hosts.plain, 'libpeach-plain.so')
  put(manifest.hosts.drawing, 'libpeach-drawing.so')
}
if (part !== 'libraries') {
  put(manifest.classes, 'host.jar')
  for (const [name, { unlinked }] of Object.entries<{ unlinked: { file: number } }>(manifest.services)) put(unlinked, `host-${name}-unlinked.jar`)
}
rmSync(manifestFile)
writeFileSync(manifestFile, JSON.stringify(manifest))
