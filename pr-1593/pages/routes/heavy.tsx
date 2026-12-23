import { useEffect } from 'react'
import { Scroller } from '../components/Scroller'

// each frame's script runs 11 ms, longer than a 120 Hz refresh with the frame's own work
export default function Page() {
  useEffect(() => {
    let frame = 0
    const work = () => {
      const end = performance.now() + 11
      while (performance.now() < end);
      frame = requestAnimationFrame(work)
    }
    frame = requestAnimationFrame(work)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <Scroller />
}
