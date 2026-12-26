// Takes `position: relative` off every box but the root of a seed's trees, so an absolute box's containing block is further
// out than its parent. Usage: node unplaced.mjs <trees.json>
import { readFileSync } from 'node:fs'

const place = (box, isRoot) => {
  if (box.style.position === 'relative') delete box.style.position
  if (isRoot) box.style.position = 'relative'
  box.children?.forEach((child) => place(child, false))
}
const holdsAbsolute = (box) => box.style.position === 'absolute' || Boolean(box.children?.some(holdsAbsolute))
const trees = JSON.parse(readFileSync(process.argv[2], 'utf8')).filter(({ box }) => holdsAbsolute(box))
trees.forEach(({ box }) => place(box, true))
console.log(JSON.stringify(trees))
