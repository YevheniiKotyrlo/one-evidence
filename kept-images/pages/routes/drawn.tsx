import { Filled } from '../filled'

// Pictures that need no network, each drawn anew: the decodes alone.
const sources = Array.from({ length: 60 }, (_, index) => {
  const circles = Array.from({ length: 120 }, (_, at) => `<circle cx="${(at * 37) % 400}" cy="${(at * 53 + index) % 400}" r="${10 + (at % 30)}" fill="hsl(${(at * 11 + index) % 360} 70% 50%)" fill-opacity=".5"/>`).join('')
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">${circles}</svg>`)}`
})

export default function Drawn() {
  return <Filled page="drawn" sources={sources} size={40} />
}
