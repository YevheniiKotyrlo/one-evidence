import { PHOTO } from './photo'

const palette = ['#ffd6a5', '#a0c4ff', '#caffbf', '#ffc6ff', '#fdffb6', '#9bf6ff', '#bdb2ff', '#ffadad']
const spots = [
  [110, 90, 110],
  [330, 70, 90],
  [430, 220, 120],
  [220, 200, 100],
  [70, 260, 80],
  [300, 290, 70],
] as const

// six blurred spots on a colored ground, as an illustration has them, in other colors for each row
function draw(row: number) {
  const color = (at: number) => palette[(row + at) % palette.length] ?? '#ffffff'
  const drawn = spots.map(([x, y, radius], at) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color(at + 1)}" filter="url(#b)"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="510" height="310" viewBox="0 0 510 310"><defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter></defs><rect width="510" height="310" fill="${color(0)}"/>${drawn}</svg>`
}

const drawings = Array.from({ length: 40 }, (_, row) => `data:image/svg+xml,${encodeURIComponent(draw(row))}`)

export const drawing = (row: number) => drawings[row] ?? ''

const photos = new Map<number, string>()

// a data URL takes a parameter (RFC 2397), so the same bytes stand as another picture in each row
export function photo(row: number) {
  let address = photos.get(row)
  if (address === undefined) photos.set(row, (address = `data:image/png;row=${row};base64,${PHOTO}`))
  return address
}
