import '../components/Page.css'
import { useEffect, useRef } from 'react'

const rows = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`)

// a list under a square that fits the page at rest and turns past both its sides, twice in each half turn
export default function Page() {
  const list = useRef<HTMLElement>(null)
  useEffect(() => {
    const element = list.current
    const read = () => console.error(`scrolled to ${Math.round(element?.scrollTop ?? 0)}`)
    element?.addEventListener('scroll', read, { passive: true })
    console.error('frames ready')
    return () => element?.removeEventListener('scroll', read)
  }, [])
  return (
    <main ref={list} className="scroller">
      <div className="spinner wide" />
      {rows.map((row) => (
        <p key={row} className="row">
          {row}
        </p>
      ))}
    </main>
  )
}
