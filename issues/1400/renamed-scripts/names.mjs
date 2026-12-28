// Holds the scripts of two web builds beside each other: which carry a new name, and which differ in more than the
// names they hold.
// Usage: node names.mjs <first build> <second build>
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const scripts = (folder) => new Map(readdirSync(folder, { recursive: true })
  .filter((file) => file.endsWith('.js'))
  .map((file) => [basename(file), readFileSync(join(folder, file), 'utf8')]))
const [first, second] = process.argv.slice(2).map(scripts)
const nameless = (text) => text.replace(/[\w-]+\.js/g, '*')
const known = new Set([...first.values()].map(nameless))
for (const [name, text] of [...second].sort((a, b) => b[1].length - a[1].length)) {
  const holds = [...second.keys()].filter((other) => other !== name && text.includes(other))
  const what = first.has(name) ? 'same name' : known.has(nameless(text)) ? 'NEW NAME, same text but for names' : 'NEW NAME, new text'
  console.log(`${name}  ${(text.length / 1000).toFixed(1)} KB  ${what}  holds: ${holds.join(' ') || 'no name'}`)
}
const fresh = [...second.keys()].filter((name) => !first.has(name))
const touched = fresh.filter((name) => !known.has(nameless(second.get(name))))
console.log(`${second.size} scripts, ${fresh.length} with a new name, ${touched.length} with a new text`)
