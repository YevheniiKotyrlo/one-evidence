import '../components/Page.css'
import { useEffect, useState } from 'react'

// a square in a scroller that stands still for 3 s and then crosses it in 1 s, so each crossing leaves rest, longer than
// an app's request for a frame rate outlasts its motion
export default function Page() {
  const [across, setAcross] = useState(false)
  useEffect(() => {
    console.error('frames ready')
    const timer = setInterval(() => setAcross((current) => !current), 4000)
    return () => clearInterval(timer)
  }, [])
  return (
    <main className="scroller">
      <div className={across ? 'square across' : 'square'} />
    </main>
  )
}
