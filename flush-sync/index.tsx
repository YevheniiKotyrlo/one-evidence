import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

// Raises its count inside flushSync as its button is clicked, and reads the count off the page as flushSync returns.
function Counter({ renderer }: { readonly renderer: string }) {
  const [count, setCount] = useState(0)
  const [read, setRead] = useState<string>()
  const shown = useRef<HTMLOutputElement>(null)

  return (
    <section style={{ marginBottom: 24 }}>
      <button
        type="button"
        onClick={() => {
          flushSync(() => setCount((value) => value + 1))
          setRead(shown.current?.textContent)
        }}
      >
        {renderer}
      </button>{' '}
      <output ref={shown}>{count}</output>
      {read === undefined ? null : <p className="read">{`${renderer}: ${read}`}</p>}
    </section>
  )
}

// One draws the first counter, and React DOM's own root the second.
export default function FlushSync() {
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = createRoot(container.current!)
    root.render(<Counter renderer="React DOM" />)
    return () => root.unmount()
  }, [])

  return (
    <main style={{ padding: 24 }}>
      <Counter renderer="One" />
      <div ref={container} />
    </main>
  )
}
