// Writes one page of boxes within boxes, to see that what a layout costs grows with the page and not with its depth.
// Usage: node deep.mjs <shrink|percent|limits|wrap|column|fit> <depth> [block|grid]   the last puts one between every two flex boxes
const [, , kind, depth, between] = process.argv
const boxes = { block: 'display=block', grid: 'display=grid columns=1fr' }
const words = (length) => `words=${Array.from({ length }, (_, at) => 20 + ((at * 7 + length) % 5) * 8).join(',')}`
const lines = ['tree 390', '0 direction=column']
const styles = {
  shrink: () => ['direction=row gap=4', '', ''],
  percent: () => ['direction=row gap=4', 'width=50%', ''],
  limits: () => ['direction=row gap=4 maxWidth=max-content', 'minWidth=min-content', ''],
  wrap: () => ['direction=row wrap=wrap gap=4', '', ''],
  column: (at) => [at % 2 ? 'direction=column alignItems=flex-start' : 'direction=row', 'width=100%', ''],
  fit: (at) => [at % 2 ? 'direction=column width=fit-content minWidth=fit-content' : 'direction=row width=max-content', '', 'maxWidth=100%'],
}
for (let at = 0; at < Number(depth); ++at) {
  const [container, first, last] = styles[kind](at)
  const level = between ? at * 2 + 1 : at + 1
  lines.push(`${level} ${container}`.trimEnd(), `${level + 1} ${first} ${words(6)}`.replace('  ', ' '), `${level + 1} ${last} ${words(3)}`.replace('  ', ' '))
  if (between && at + 1 < Number(depth)) lines.push(`${level + 1} ${boxes[between]}`)
}
process.stdout.write(`${lines.join('\n')}\n`)
