// Compiles the style sheets beside it as One does for an app: drawn.css, drawn-later.css and each line of random.css, which it
// draws from a seed first. Each line is a sheet of a few rules, since of two that search alike one can hide what the other lacks.
// Usage: bun sheets.ts <a clone of One, with `bun install` run in its source/>
import { resolve } from 'node:path'

process.on('uncaughtException', (error) => {
  console.error(error)
  process.exit(2)
})

const SHEETS = 400
const RULES = 5
const clone = process.argv[2]
if (!clone) throw new Error('usage: bun sheets.ts <a clone of One>')
const { compileNativeStylesheet } = await import(resolve(clone, 'source/packages/one-runtime/src/core/web/pcss-compile.ts'))

let state = 1496
function draw(below: number): number {
  state = Math.imul(state ^ (state >>> 15), 1 | state)
  state ^= state + Math.imul(state ^ (state >>> 7), 61 | state)
  state = (state + 0x6d2b79f5) | 0
  return ((state ^ (state >>> 14)) >>> 0) % below
}
const one = <Item>(items: readonly Item[]): Item => items[draw(items.length)]

const names = ['.label', '.icon', '.g-one', '.g-two', '.peer', '.press', '.a', '.b', '.c', '.d', '#one', '[data-kind]', "[data-kind='x']"]
const tests = [':active', ':active', ':hover', ':hover', ':focus', ':focus-within', ':first-child', ':last-child', ':nth-child(2n)',
  ':nth-last-child(2)', ':nth-child(2n of .a)', ':empty', ':not(:active)', ':not(:first-child)']
const between = [' ', ' ', ' > ', ' + ', ' ~ ']
const properties = ['width', 'height', 'padding-left', 'margin-top', 'top']

// a compound with a test in it at times, and with selectors nested in it down to `depth`
function compound(depth: number, has: boolean): string {
  const tag = draw(6) ? '' : one(['div', 'span'])
  const named = Array.from({ length: draw(3) && 1 }, () => one(names)).join('')
  const tested = draw(2) ? one(tests) : ''
  const nested = depth && draw(2) ? nest(depth - 1, has) : ''
  return tag + named + tested + nested || '*'
}
function nest(depth: number, has: boolean): string {
  const kind = one(has ? ['is', 'is', 'where', 'not', 'has'] : ['is', 'is', 'where', 'not'])
  if (kind === 'has') return `:has(${one(['', '> ', '+ ', '~ '])}${complex(depth, false)})`
  return `:${kind}(${Array.from({ length: 1 + draw(2) }, () => complex(depth, has)).join(', ')})`
}
function complex(depth: number, has: boolean): string {
  let selector = compound(depth, has)
  for (let more = draw(3); more; more--) selector += one(between) + compound(depth, has)
  return selector
}

async function compiled(css: string): Promise<Uint8Array> {
  return new Uint8Array(await compileNativeStylesheet(css))
}

const random = Array.from({ length: SHEETS }, () =>
  Array.from({ length: RULES }, (_, rule) => `${complex(2, true)} { ${properties[rule]}: ${rule + 1}px }`).join(' '),
)
await Bun.write(`${import.meta.dir}/random.css`, `${random.join('\n')}\n`)
const parts: Uint8Array[] = []
for (const css of random) {
  const sheet = await compiled(css)
  parts.push(new Uint8Array(new Uint32Array([sheet.byteLength]).buffer), sheet)
}
await Bun.write(`${import.meta.dir}/random.sheets`, new Blob(parts))
for (const name of ['drawn', 'drawn-later'])
  await Bun.write(`${import.meta.dir}/${name}.sheet`, await compiled(await Bun.file(`${import.meta.dir}/${name}.css`).text()))
