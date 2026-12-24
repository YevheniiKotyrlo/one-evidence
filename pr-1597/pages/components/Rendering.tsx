import './Page.css'
import { type ReactNode, startTransition, useEffect, useState } from 'react'

const rows = 300
const milliseconds = 0.3

// takes React as long on every phone
function Row(_: { round: number }) {
  const end = performance.now() + milliseconds
  while (performance.now() < end);
  return null
}

// a transition that takes React 90 ms to render, every half second, and what moves meanwhile
export function Rendering({ children }: { children?: ReactNode }) {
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
      {children}
      <p className="row">{shown.round}</p>
      {Array.from({ length: rows }, (_, row) => (
        <Row key={row} round={shown.round} />
      ))}
    </main>
  )
}
