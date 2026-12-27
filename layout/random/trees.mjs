// Makes random flex trees, the same for the same seed. Usage: node trees.mjs <seed> <count> [more|across|percents|edges|mixed|mixed-across|mixed-edges|across-edges-calculated] > trees.json
// `more` justifies some containers, gives some boxes limits on their height and some absolute ones a single inset. `across` gives
// boxes limits in percent on their width, `percents` on both axes, and either gives some containers a height. `edges` gives
// boxes paddings and margins in percent. `calculated` writes each of those limits, paddings and margins as a calc() of 6px and
// the percentage. `mixed` puts blocks and grids among the flex boxes.
const [seed, count] = process.argv.slice(2, 4).map(Number)
const kinds = (process.argv[4] ?? '').split('-')
const more = kinds.includes('more')
const percents = kinds.includes('percents')
const across = percents || kinds.includes('across')
const mixed = kinds.includes('mixed')
const edges = kinds.includes('edges')
const part = (percentage) => (kinds.includes('calculated') ? `calc(6px + ${percentage})` : percentage)
let state = seed >>> 0
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0
  let t = state
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const chance = (share) => random() < share
const pick = (values) => values[Math.floor(random() * values.length)]
const between = (from, to) => from + Math.floor(random() * (to - from + 1))
const keyword = () => pick(['min-content', 'max-content', 'fit-content'])

const item = (parent) => {
  const style = {}
  if (chance(0.25)) style.flexGrow = pick([1, 1, 2, 0.5])
  if (chance(0.3)) style.flexShrink = 0
  if (chance(0.2)) style.flexBasis = pick([0, 0, 40, 120, 200, '100%'])
  if (chance(0.12)) style.alignSelf = pick(['flex-start', 'flex-end', 'center', 'stretch'])
  if (chance(0.25)) style.width = chance(0.45) ? keyword() : pick([40, 80, 150, '50%', '100%'])
  if (chance(0.25)) style.minWidth = chance(0.4) ? keyword() : pick([0, 0, 50, 90])
  if (chance(0.15)) style.maxWidth = chance(0.4) ? keyword() : pick([60, 120, '100%'])
  if (chance(0.1)) style.padding = pick([4, 12])
  if (chance(0.08)) style.marginLeft = pick([6, -6, 'auto'])
  if (chance(0.08)) style.marginRight = pick([6, 'auto'])
  if (chance(0.06)) style.overflow = 'hidden'
  if (chance(0.05)) style.boxSizing = 'content-box'
  if (parent.position === 'relative' && chance(0.12)) {
    style.position = 'absolute'
    if (chance(0.5)) Object.assign(style, more ? pick([{ left: 30 }, { right: 40 }, { left: 10, right: 20 }]) : { left: 10, right: 20 })
  }
  if (more && chance(0.12)) style.minHeight = pick([15, 40, 'min-content'])
  if (more && chance(0.08)) style.maxHeight = pick([15, 40, 'max-content'])
  if (across && chance(0.3)) style.minWidth = part(pick(['25%', '50%']))
  if (across && chance(0.2)) style.maxWidth = part(pick(['30%', '60%']))
  if (percents && chance(0.3)) style.minHeight = part(pick(['25%', '50%']))
  if (percents && chance(0.2)) style.maxHeight = part(pick(['30%', '60%']))
  if (edges && chance(0.3)) style.padding = part(pick(['3%', '10%']))
  if (edges && chance(0.25)) style.marginLeft = part(pick(['5%', '12%', '-4%']))
  if (edges && chance(0.25)) style.marginRight = part(pick(['5%', '12%']))
  return style
}
const block = () => ({ display: 'block', ...(chance(0.3) && { position: 'relative' }) })
const grid = () => ({
  display: 'grid',
  columns: pick(['1fr', '1fr 1fr', 'auto auto', 'auto 1fr', '60px 1fr', 'minmax(0,1fr) auto', 'min-content 1fr', 'fit-content(80px) auto']),
  ...(chance(0.3) && { gap: 4 }),
  ...(chance(0.25) && { justifyItems: pick(['start', 'center', 'end']) }),
})
const container = (parent) => {
  const other = mixed && chance(parent?.display ? 0.3 : 0.6)
  if (other) return chance(0.55) ? block() : grid()
  const style = { ...(mixed && parent?.display === 'block' && chance(0.3) && { float: pick(['left', 'right']) }), direction: chance(0.6) ? 'row' : 'column' }
  if (style.direction === 'row' && chance(0.3)) style.wrap = 'wrap'
  if (chance(0.35)) style.gap = pick([4, 10])
  if (chance(0.4)) style.alignItems = pick(['flex-start', 'center', 'flex-end'])
  if (chance(0.2)) style.position = 'relative'
  if (across && chance(0.4)) style.height = pick([60, 120])
  if (more && chance(0.3)) style.justifyContent = pick(['center', 'flex-end', 'space-between', 'space-around'])
  return style
}
const box = (parent, depth) => {
  const own = item(parent)
  const kind = depth > 2 ? 'text' : pick(['text', 'text', 'box', 'box', 'empty'])
  if (kind === 'text') return { style: { ...own, words: Array.from({ length: between(1, 9) }, () => between(2, 12) * 5) } }
  if (kind === 'empty') return { style: { width: pick([20, 30, 80]), height: 10, ...own } }
  if (mixed && parent.display === 'block' && !own.position && chance(0.15)) own.float = pick(['left', 'right'])
  const style = { ...own, ...container(parent), ...(own.position && { position: own.position }) }
  return { style, children: Array.from({ length: between(1, 4) }, () => box(style, depth + 1)) }
}
const trees = Array.from({ length: count }, () => {
  const style = container()
  return { width: pick([120, 240, 300]), box: { style, children: Array.from({ length: between(1, 4) }, () => box(style, 1)) } }
})
process.stdout.write(JSON.stringify(trees))
