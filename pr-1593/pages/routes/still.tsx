import '../components/Page.css'
import { useEffect, useState } from 'react'

const rows = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`)

// a scroller whose first row changes four times a second and rests between, each change one frame
export default function Page() {
  const [count, setCount] = useState(0)
  useEffect(() => {
    console.error('frames ready')
    const timer = setInterval(() => setCount((current) => current + 1), 250)
    return () => clearInterval(timer)
  }, [])
  return (
    <main className="scroller">
      <p className="row">Count {count}</p>
      {rows.map((row) => (
        <p key={row} className="row">
          {row}
        </p>
      ))}
    </main>
  )
}
