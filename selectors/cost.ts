// onejs/one: what the compile of a look-up and of an animate() costs on two checkouts, taken in turns in one process.
// Run: NODE_PATH=<a node_modules with the css-tree One uses> BUN_JSC_useJIT=0 bun cost.ts <main's source folder> <the branch's>
process.on('uncaughtException', (error) => {
  console.error(error)
  process.exit(2)
})
const load = async (source: string) => {
  const runtime = `${source}/packages/one-runtime/src/core/web`
  const { compileDOMSelector } = await import(`${runtime}/pcss-compile.ts`)
  const { animateElement } = await import(`${runtime}/dom-animations.ts`)
  const core = { styleSchema: () => 1, cssAnimate: () => 1, cssAnimation: () => [0, 0] }
  const target = { container: { core }, node: 1 }
  const slide = (x: number) => animateElement(target, [{ translate: `${x}px 0px` }, { translate: '0px 0px' }], 200)
  return {
    'one slot, asked for once': (at: number) => compileDOMSelector(`[data-slot="icon-${at}"]`, 1),
    'one slot, again': () => compileDOMSelector('[data-slot="icon-1"]', 1),
    'two slots, asked for once': (at: number) => compileDOMSelector(`[data-slot="tab-bar-link-icon-${at}"], [data-slot="tab-bar-link-avatar"]`, 1),
    'two slots, again': () => compileDOMSelector('[data-slot="tab-bar-link-icon-1"], [data-slot="tab-bar-link-avatar"]', 1),
    'an animate() of new values': slide,
    'an animate(), again': () => slide(1),
  }
}
const sides = [await load(process.argv[2]!), await load(process.argv[3]!)] as const
const ROUNDS = 400
const EACH = 20
let at = 10000
const timed = (run: (at: number) => unknown) => {
  const from = Bun.nanoseconds()
  for (let index = 0; index < EACH; index++) run(at++)
  return (Bun.nanoseconds() - from) / EACH / 1000
}
const quantile = (values: number[], part: number) => values.toSorted((a, b) => a - b)[Math.floor(values.length * part)]!.toFixed(1)
for (const name of Object.keys(sides[0]) as (keyof (typeof sides)[0])[]) {
  const spent: [number[], number[]] = [[], []]
  for (let round = 0; round < ROUNDS; round++)
    for (const side of round % 2 ? ([1, 0] as const) : ([0, 1] as const)) spent[side].push(timed(sides[side][name]))
  const [main, branch] = spent.map((values) => `${quantile(values, 0.5)} us (quarter ${quantile(values, 0.25)}, least ${quantile(values, 0)})`)
  console.log(`${name}: main ${main}, branch ${branch}`)
}
