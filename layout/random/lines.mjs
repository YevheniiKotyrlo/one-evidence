// Writes the trees as lay.inc reads them. Usage: node lines.mjs <trees.json>
import { readFileSync } from 'node:fs'

const lines = []
const write = ({ style, children = [] }, depth) => {
  lines.push([depth, ...Object.entries(style).map(([key, value]) => `${key}=${String(value).replaceAll(' ', '_')}`)].join(' '))
  for (const child of children) write(child, depth + 1)
}
for (const { width, box } of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {
  lines.push(`tree ${width}`)
  write(box, 0)
}
process.stdout.write(`${lines.join('\n')}\n`)
