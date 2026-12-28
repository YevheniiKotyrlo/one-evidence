// Rewrites a web build of One as a design would write it, and names its scripts by content again.
// Usage: node design.mjs <build> <output folder> as|time|table|map
//   as     nothing taken out: what One does today, named by this script
//   time   the time of the build stands in the first script, client-<20 hex digits>.js, in place of the entry
//   table  the names of lazy scripts stand there too, the code asking for them by their place in the table
//   map    and static imports name a script by its place, which an import map in the document resolves
import { createHash } from 'node:crypto'
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [build, output, arm] = process.argv.slice(2)
rmSync(output, { recursive: true, force: true })
cpSync(build, output, { recursive: true })
const folder = join(output, 'c')
const texts = new Map(readdirSync(folder).filter((file) => file.endsWith('.js'))
  .map((file) => [file.slice(0, -3), readFileSync(join(folder, file), 'utf8')]))
const first = [...texts.keys()].find((name) => /^client-[0-9a-f]{20}$/.test(name))
const [, list] = [...texts.values()].map((text) => /import\.meta\.url,(\[(?:"[\w-]+",?)+\])/.exec(text)).find(Boolean)
// bun leaves the client- of the entry out of its table
const named = JSON.parse(list).map((name) => (texts.has(name) ? name : `client-${name}`))
const table = [...named, ...[...texts.keys()].filter((name) => name !== first && !named.includes(name)).sort()]
if (!table.every((name) => texts.has(name))) throw new Error('the table names a script the build does not hold')
const place = (name) => table.indexOf(name.length === 8 && !texts.has(name) ? `client-${name}` : name)
const lazy = arm === 'table' || arm === 'map'
let time = ''

for (const [name, text] of texts) {
  if (name === first) continue
  let next = text
  if (arm !== 'as') next = next.replace(/cacheKey:"(\d{13})"/, (_, key) => ((time = key), 'cacheKey:globalThis.__ONE_BUILD__'))
  if (lazy) next = next
    .replace(/(from|import)?"\/c\/([\w-]+)\.js"/g, (whole, fixed, other) => fixed
      ? (arm === 'map' ? `${fixed}"/c/s${place(other)}.js"` : whole)
      : `("/c/"+__ONE_SCRIPTS__[${place(other)}]+".js")`)
    .replace(/"([\w-]{8})"/g, (whole, other) => (place(other) < 0 ? whole : `__ONE_SCRIPTS__[${place(other)}].slice(-8)`))
  texts.set(name, next)
}
if (arm !== 'as' && !time) throw new Error('no script holds the time of the build')

// a script's name is the hash of its text and of each text it names, as its own names carry theirs
const others = (name) => table.filter((other) => other !== name && texts.get(name).includes(other.slice(-8)))
const nameless = (text) => table.reduce((left, name) => left.replaceAll(name.slice(-8), '*'), text)
const reach = (name, seen = new Set([name])) => {
  for (const other of others(name)) if (!seen.has(other)) reach(other, seen.add(other))
  return seen
}
const hash = (text, length) => createHash('sha256').update(text).digest('hex').slice(0, length)
const renamed = new Map(table.map((name) => [name, name.slice(0, -8) +
  hash([nameless(texts.get(name)), ...[...reach(name)].map((other) => nameless(texts.get(other))).sort()].join('\0'), 8)]))
const rename = (text) => table.reduce((left, name) => left.replaceAll(name.slice(-8), renamed.get(name).slice(-8)), text)

const head = [
  arm !== 'as' ? `globalThis.__ONE_BUILD__="${time}";` : '',
  lazy ? `globalThis.__ONE_SCRIPTS__=${JSON.stringify(table.map((name) => renamed.get(name)))};` : '',
].join('')
const start = head + rename(texts.get(first))
const startName = `client-${hash(start, 20)}`
for (const name of texts.keys()) rmSync(join(folder, `${name}.js`))
for (const name of table) writeFileSync(join(folder, `${renamed.get(name)}.js`), rename(texts.get(name)))
writeFileSync(join(folder, `${startName}.js`), start)
const map = JSON.stringify({ imports: Object.fromEntries(table.map((name, index) => [`/c/s${index}.js`, `/c/${renamed.get(name)}.js`])) })
for (const page of readdirSync(output).filter((file) => file.endsWith('.html'))) {
  const html = rename(readFileSync(join(output, page), 'utf8').replaceAll(first, startName))
  writeFileSync(join(output, page), arm === 'map' ? html.replace('<head>', () => `<head><script type="importmap">${map}</script>`) : html)
}
