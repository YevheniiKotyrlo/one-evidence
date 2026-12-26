import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

const FRUIT = ['Apple', 'Banana', 'Cherry']

function moveUp(rows: string[], row: string): string[] {
  const at = rows.indexOf(row)
  return at === 0 ? rows : [...rows.slice(0, at - 1), row, rows[at - 1]!, ...rows.slice(at + 1)]
}

// Each row holds a button that moves it up and one that removes it. The line below counts how often the list hears
// that the focus left it.
function Basket({ renderer }: { readonly renderer: string }) {
  const [rows, setRows] = useState(FRUIT)
  const [left, setLeft] = useState(0)

  return (
    <section aria-label={renderer} style={{ marginBottom: 32 }}>
      <h2>{renderer}</h2>
      <ul
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setLeft((count) => count + 1)
        }}
      >
        {rows.map((row) => (
          <li key={row}>
            {row}{' '}
            <button type="button" onClick={() => setRows((held) => moveUp(held, row))}>
              Move up
            </button>{' '}
            <button type="button" onClick={() => setRows((held) => held.filter((other) => other !== row))}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <p>
        The focus left the list <output>{left}</output> times.
      </p>
    </section>
  )
}

// One draws the first list, and React DOM's own root the second.
export default function Baskets() {
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = createRoot(container.current!)
    root.render(<Basket renderer="React DOM" />)
    return () => root.unmount()
  }, [])

  return (
    <main style={{ background: 'white', color: 'black', padding: 24 }}>
      <Basket renderer="One" />
      <div ref={container} />
    </main>
  )
}
