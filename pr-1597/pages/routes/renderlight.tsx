import '../components/Page.css'
import { startTransition, useEffect, useState } from 'react'

const rows = 6000

function Row({ round }: { round: number }) {
  return round < 0 ? 'row' : null
}

// every half second a transition of many components that do next to nothing, while nothing moves
export default function Page() {
  const [shown, setShown] = useState({ round: 0, asked: 0 })
  useEffect(() => {
    console.error('frames ready')
    const timer = setInterval(() => {
      const asked = performance.now()
      startTransition(() => setShown(({ round }) => ({ round: round + 1, asked })))
    }, 500)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (shown.round > 0) console.error(`frames rendered in ${(performance.now() - shown.asked).toFixed(1)} ms`)
  }, [shown])
  return (
    <main className="fixed">
      <p className="row">{shown.round}</p>
      {Array.from({ length: rows }, (_, row) => (
        <Row key={row} round={shown.round} />
      ))}
    </main>
  )
}
