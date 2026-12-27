// Writes one page of boxes within boxes, to see that what a layout costs grows with the page and not with its depth.
// Usage: node deep.mjs <shrink|percent|limits|wrap|column|fit|padded|margins|least|most|leastinrow|filled> <depth> [block|grid]   the last puts one between every two flex boxes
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
  // each box takes a part of its container's width
  padded: () => ['direction=row gap=4 padding=2%', 'padding=2%', ''],
  margins: () => ['direction=row gap=4 marginLeft=2%', 'marginLeft=2%', ''],
  least: () => ['direction=column alignSelf=flex-start minWidth=50%', 'alignSelf=flex-start minWidth=50%', ''],
  most: () => ['direction=column alignSelf=flex-start maxWidth=95%', 'alignSelf=flex-start maxWidth=95%', ''],
  // a limit of the height in columns that fill one another, whose height the content gives
  filled: () => ['direction=column height=100%', '', 'minHeight=50%'],
  leastinrow: () => ['direction=row gap=4 minWidth=50%', 'minWidth=20%', ''],
  fit: (at) => [at % 2 ? 'direction=column width=fit-content minWidth=fit-content' : 'direction=row width=max-content', '', 'maxWidth=100%'],
}
for (let at = 0; at < Number(depth); ++at) {
  const [container, first, last] = styles[kind](at)
  const level = between ? at * 2 + 1 : at + 1
  lines.push(`${level} ${container}`.trimEnd(), `${level + 1} ${first} ${words(6)}`.replace('  ', ' '), `${level + 1} ${last} ${words(3)}`.replace('  ', ' '))
  if (between && at + 1 < Number(depth)) lines.push(`${level + 1} ${boxes[between]}`)
}
process.stdout.write(`${lines.join('\n')}\n`)
