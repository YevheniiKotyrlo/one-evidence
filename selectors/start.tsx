import { useRef, useState } from 'react'

const marks = [1, 20, 100, 400, 820]

// microseconds the first 1, 20, 100, 400 and 820 look-ups since the app started take together, each kind in a start of its own
export default function Page() {
  const row = useRef<HTMLDivElement>(null)
  const [told, tell] = useState('Not measured yet')

  function measure(kind: string, text: (at: number) => string) {
    const element = row.current
    if (!element) return
    const texts = Array.from({ length: 820 }, (_, at) => text(at))
    const taken: number[] = []
    const from = performance.now()
    for (let at = 0; at < texts.length; at++) {
      element.querySelector(texts[at]!)
      if (marks.includes(at + 1)) taken.push(Math.round((performance.now() - from) * 1000))
    }
    tell(`${kind} ${taken.join(' ')}`)
  }

  const button = { padding: 24, background: '#0a7', color: 'white' }
  return (
    <main style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: 24, paddingTop: 96 }}>
      <button type="button" style={button} onClick={() => measure('new', (at) => `[data-slot="icon"], [data-slot="avatar-${at}"]`)}>
        All new
      </button>
      <button type="button" style={button} onClick={() => measure('mixed', (at) => `[data-slot="icon"], [data-slot="avatar-${at % 2 ? at : 0}"]`)}>
        Every other one the same
      </button>
      <p>{told}</p>
      <div ref={row}>
        <span data-slot="icon">Icon</span>
      </div>
    </main>
  )
}
