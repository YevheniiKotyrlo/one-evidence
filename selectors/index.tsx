import { useRef, useState } from 'react'

const rounds = 41
const each = 20
const warmUp = 4000

// microseconds one look-up of each kind takes, the median of 41 rounds of 20, the kinds in turns
function time(...kinds: ((at: number) => unknown)[]) {
  const taken = kinds.map(() => [] as number[])
  for (let round = 0; round < rounds; round++)
    kinds.forEach((look, kind) => {
      const from = performance.now()
      for (let at = 0; at < each; at++) look(round * each + at)
      taken[kind]!.push(((performance.now() - from) / each) * 1000)
    })
  return taken.map((times) => Math.round(times.sort((a, b) => a - b)[rounds >> 1]!))
}

export default function Page() {
  const row = useRef<HTMLDivElement>(null)
  const [told, tell] = useState('Not measured yet')

  function measure() {
    const element = row.current
    if (!element) return
    // the JavaScript engine has compiled the code by then, whatever is timed first
    for (let at = 0; at < warmUp; at++) element.querySelector(`[data-slot="icon"], [data-slot="warm-${at}"]`)
    const [byId, byNewText, bySameText] = time(
      () => document.getElementById('icon'),
      (at) => element.querySelector(`[data-slot="icon"], [data-slot="avatar-${at}"]`),
      () => element.querySelector('[data-slot="icon"], [data-slot="avatar"]'),
    )
    const found = element.querySelector('[data-slot="icon"]') === document.getElementById('icon')
    tell(`id ${byId} us, new selector ${byNewText} us, same selector ${bySameText} us, found ${found}`)
  }

  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: 24, paddingTop: 96 }}>
      <button type="button" style={{ padding: 24, background: '#0a7', color: 'white' }} onClick={measure}>
        Measure
      </button>
      <p>{told}</p>
      <div ref={row}>
        <span id="icon" data-slot="icon">
          Icon
        </span>
      </div>
    </main>
  )
}
