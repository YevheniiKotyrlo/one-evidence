// onejs/one: the records two checkouts compile of random selectors and keyframes, asked for again in random order, byte for
// byte. Run: NODE_PATH=<a node_modules with the css-tree One uses> bun records.ts <main's source folder> <the branch's> [draws] [seed]
process.on('uncaughtException', (error) => {
  console.error(error)
  process.exit(2)
})
const [mainSource, branchSource, draws = '40000', seed = '1331'] = process.argv.slice(2)
let state = Number(seed)
const below = (count: number) => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return Math.floor((state / 2 ** 32) * count)
}
const of = <Value>(values: readonly Value[]) => values[below(values.length)]!
const many = <Value>(least: number, most: number, make: () => Value) => Array.from({ length: least + below(most - least + 1) }, make)

const name = () => of(['icon', 'label', 'row', 'tab-bar', 'x', '_a1', 'caf\\e9', '\u00e9t\u00e9', '-webkit-y'])
const attribute = () => of([
  () => `[data-${of(['slot', 'id', 'state'])}]`,
  () => `[data-slot${of(['=', '~=', '|=', '^=', '$=', '*='])}"${name()}-${below(300)}"${of(['', '', ' i', ' s'])}]`,
])()
const pseudo = (depth: number): string => of([
  () => of([':hover', ':focus-visible', ':first-child', ':last-child', ':empty', ':root', ':checked', ':disabled', ':active']),
  () => `:nth-${of(['child', 'last-child', 'of-type'])}(${of(['odd', 'even', '3', '2n+1', '-n+4'])})`,
  () => (depth ? `:${of(['not', 'is', 'where', 'has'])}(${list(depth - 1, 2)})` : ':first-child'),
])()
const compound = (depth: number) => {
  const parts = [of(['', '', '*', 'div', 'span', 'button', 'input']), ...many(0, 3, () => of([() => `.${name()}`, () => `#${name()}`, attribute, () => pseudo(depth)])())].join('')
  return parts || `.${name()}`
}
const complex = (depth: number) => many(1, 3, () => compound(depth)).reduce((left, right) => left + of([' ', ' > ', '>', ' + ', ' ~ ']) + right)
const list = (depth: number, most: number): string => many(1, most, () => complex(depth)).join(of([', ', ',', ' , ']))
const selector = () => {
  const text = list(2, 3)
  // a text cut short or with a stray sign in it, which both have to refuse alike
  return below(10) ? text : below(2) ? text.slice(0, below(text.length)) : text + of(['[', '::', '>>', ')', ',', '{}', '"'])
}

const value = {
  opacity: () => of(['0', '1', '0.25', 0.5, '50%', 'calc(1 / 3)']),
  translate: () => of(['none', `${below(400)}px`, `${below(90)}px -${below(90)}px`, '10% 0px']),
  scale: () => of(['1', '0.5 2', 'none']),
  rotate: () => of(['45deg', '0.5turn', 'none']),
  transform: () => of(['none', `translateX(${below(400)}px) scale(${below(3)})`, 'rotate(20deg)']),
  backgroundColor: () => of(['red', '#12345678', 'oklch(0.7 0.1 200)', 'var(--tint)', 'transparent']),
  width: () => of(['auto', '10px', '50%', 'nonsense']),
  easing: () => of(['ease-in', 'linear', 'cubic-bezier(0.2, 0, 0, 1)', 'steps(4, end)']),
  '--tint': () => of(['blue', '1', ' spaced  out ']),
}
const property = () => of(Object.keys(value) as (keyof typeof value)[])
const frame = () => Object.fromEntries(many(1, 4, property).map((each) => [each, value[each]()]))
const keyframes = () => {
  if (below(2)) return Object.fromEntries(many(1, 3, property).map((each) => [each, below(4) ? many(1, 4, value[each]) : value[each]()]))
  const frames: Record<string, unknown>[] = many(0, 5, frame)
  if (below(3) === 0) frames.forEach((each, at) => below(2) && (each.offset = of([at / 6, null, at / 5, 2])))
  return frames
}

const side = async (source: string) => {
  const { compileDOMSelector } = await import(`${source}/packages/one-runtime/src/core/web/pcss-compile.ts`)
  const { animateElement } = await import(`${source}/packages/one-runtime/src/core/web/dom-animations.ts`)
  const answer = (compile: () => Uint8Array) => {
    try {
      return Buffer.from(compile()).toString('hex')
    } catch (error) {
      return `throws ${(error as Error).name}: ${(error as Error).message}`
    }
  }
  return {
    selector: (text: string, schema: number) => answer(() => compileDOMSelector(text, schema)),
    keyframes: (frames: unknown, schema: number) =>
      answer(() => {
        let record: Uint8Array | undefined
        const core = { styleSchema: () => schema, cssAnimate: (_node: number, records: Uint8Array) => ((record = records), 1), cssAnimation: () => [0, 0] }
        animateElement({ container: { core }, node: 1 }, frames, 200)
        return record!
      }),
  }
}
const [main, branch] = [await side(mainSource!), await side(branchSource!)]
for (const [kind, make] of [['selector', selector], ['keyframes', keyframes]] as const) {
  // more texts than are kept, half of the draws from a few, so that some are kept, some let go of and compiled again
  const texts = Array.from({ length: 2000 }, make)
  const told = { records: new Set<string>(), refused: 0, again: 0, differ: 0 }
  const seen = new Set<unknown>()
  let schema = 7
  for (let draw = 0; draw < Number(draws); draw++) {
    if (below(2000) === 0) schema = schema === 7 ? 8 : 7
    const text = below(2) ? texts[below(100)]! : of(texts)
    const wanted = main[kind](text as never, schema)
    const given = branch[kind](text as never, schema)
    if (seen.has(text)) told.again++
    seen.add(text)
    if (wanted.startsWith('throws')) told.refused++
    else told.records.add(wanted)
    if (given !== wanted && told.differ++ < 5) console.log(`differs: ${JSON.stringify(text)}\n  main   ${wanted.slice(0, 300)}\n  branch ${given.slice(0, 300)}`)
  }
  console.log(`${kind}: ${draws} asked for, ${told.again} of them again, ${told.records.size} records, ${told.refused} refused by main, ${told.differ} differ`)
  if (told.differ || told.records.size < 500) process.exitCode = 1
}
