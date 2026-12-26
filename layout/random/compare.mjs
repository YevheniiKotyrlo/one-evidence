// Compares layouts of the same trees with what the browsers agree on. Usage: node compare.mjs <folder> <layout> [<layout before>]
// The folder holds trees.json and a file for each of chromium, webkit, firefox and each layout, one line a tree. SHOW=<n> prints
// so many of the wrong trees, the smallest first, LOST=1 those that were right before, WHY=1 which styles the wrong ones share,
// CAUSES=1 how many hold a style One is known to read another way, and ONLY=<cause> prints those of one cause, `rest` the others.
import { readFileSync } from 'node:fs'

const [folder, now, before] = process.argv.slice(2)
const trees = JSON.parse(readFileSync(`${folder}/trees.json`, 'utf8'))
const read = (name) =>
  readFileSync(`${folder}/${name}.txt`, 'utf8').trim().split('\n').map((line) => line.trim().split(' ').map((box) => box.split(',').map(Number)))
const browsers = ['chromium', 'webkit', 'firefox'].map(read)
const same = (one, other) => one.every((box, at) => box.every((value, side) => Math.abs(value - other[at][side]) < 0.6))
const agreed = trees.map((_, at) => browsers.every((each) => same(each[at], browsers[0][at])))
const right = (layout) => trees.map((_, at) => same(layout[at], browsers[0][at]))
const layout = read(now)
const rightNow = right(layout)
const count = (flags) => flags.filter(Boolean).length
console.log(`${trees.length} trees, ${count(agreed)} laid out alike by the three browsers; ${now} is right in ${count(rightNow.map((each, at) => each && agreed[at]))} of them, as Chromium in ${count(rightNow)} of all`)
const older = before && read(before)
const rightBefore = older && right(older)
if (rightBefore) {
  const lost = trees.flatMap((_, at) => (agreed[at] && rightBefore[at] && !rightNow[at] ? [at] : []))
  console.log(`${before} was right in ${count(rightBefore.map((each, at) => each && agreed[at]))} and as Chromium in ${count(rightBefore)}; won ${count(rightNow.map((each, at) => each && agreed[at] && !rightBefore[at]))}, lost ${lost.length}: ${lost.slice(0, 12).join(' ')}`)
}
const lostOnly = Boolean(process.env.LOST)
const wrong = trees
  .map((tree, at) => ({ at, tree, boxes: layout[at].length }))
  .filter(({ at }) => !rightNow[at] && agreed[at] && (!lostOnly || rightBefore[at]))
const holds = (box, test, parent) => test(box.style, parent) || (box.children ?? []).some((child) => holds(child, test, box.style))
const percent = (value) => String(value).endsWith('%')
const causes = {
  grid: (style) => style.display === 'grid',
  'percent basis in a column': (style, parent) => parent?.direction === 'column' && percent(style.flexBasis),
  'auto margin between insets': (style) => style.left !== undefined && [style.marginLeft, style.marginRight].includes('auto'),
  'auto margin in a justified row': (style, parent) => parent?.justifyContent && parent.direction === 'row' && [style.marginLeft, style.marginRight].includes('auto'),
  absolute: (style) => style.position === 'absolute',
  'percent height': (style) => [style.minHeight, style.maxHeight].some(percent),
  'percent width': (style) => [style.width, style.minWidth, style.maxWidth, style.flexBasis].some(percent),
  wrap: (style) => style.wrap === 'wrap',
}
const causeOf = ({ box }) => Object.keys(causes).find((cause) => holds(box, causes[cause])) ?? 'rest'
if (process.env.CAUSES) {
  for (const cause of [...Object.keys(causes), 'rest']) {
    const all = trees.filter((tree, at) => agreed[at] && causeOf(tree) === cause).length
    console.log(`${cause}: ${wrong.filter(({ tree }) => causeOf(tree) === cause).length} wrong of ${all}`)
  }
}
if (process.env.ONLY) wrong.splice(0, wrong.length, ...wrong.filter(({ tree }) => causeOf(tree) === process.env.ONLY))
wrong.sort((one, other) => one.boxes - other.boxes || JSON.stringify(one.tree).length - JSON.stringify(other.tree).length)
if (process.env.WHY) {
  const seen = new Map()
  const features = ({ style, children = [] }, parent) => [
    ...Object.entries(style)
      .filter(([key]) => !['words', 'height'].includes(key))
      .map(([key, value]) => `${parent}: ${key}: ${typeof value === 'number' && value > 2 ? 'px' : value}`),
    ...children.flatMap((child) => features(child, `${style.direction}${style.wrap ? ' wrap' : ''}`)),
  ]
  trees.forEach(({ box }, at) => {
    if (!agreed[at]) return
    for (const feature of new Set(features(box, 'root'))) {
      const of = seen.get(feature) ?? [0, 0]
      of[rightNow[at] ? 0 : 1] += 1
      seen.set(feature, of)
    }
  })
  const shares = [...seen].map(([feature, [ok, bad]]) => ({ feature, ok, bad, share: bad / (ok + bad) })).filter(({ ok, bad }) => ok + bad > 40)
  shares.sort((one, other) => other.share - one.share)
  for (const { feature, ok, bad, share } of shares.slice(0, 26)) console.log(`${Math.round(share * 100)}% of ${ok + bad} wrong with ${feature}`)
}
for (const { at, tree } of wrong.slice(0, Number(process.env.SHOW ?? 8))) {
  const print = ({ style, children = [] }, depth) => {
    console.log(`${'  '.repeat(depth)}${Object.entries(style).map(([key, value]) => `${key}: ${value}`).join('; ')}`)
    for (const child of children) print(child, depth + 1)
  }
  console.log(`\n#${at}, ${tree.width} wide`)
  print(tree.box, 1)
  console.log(`  browsers ${browsers[0][at].join(' | ')}\n  ${now} ${layout[at].join(' | ')}`)
}
