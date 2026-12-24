import '../components/Page.css'
import { useEffect, useRef } from 'react'

const rows = Array.from({ length: 300 }, (_, index) => index + 1)

// two bordered boxes of 300 rows, too tall for One to draw into a texture, scrolled past their first screenful: one a
// finger may scroll and one only the page may
export default function Page() {
  const auto = useRef<HTMLDivElement>(null)
  const hidden = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const boxes = [auto.current, hidden.current].filter((box) => box !== null)
    for (const box of boxes) box.scrollTop = 3000
    const timer = setTimeout(() => {
      const places = boxes.map((box) => {
        const { left, top, width, height } = box.getBoundingClientRect()
        return { ratio: window.devicePixelRatio, left, top, width, height, scrolled: box.scrollTop }
      })
      console.error(`boxes ${JSON.stringify(places)}`)
      console.error('frames ready')
    }, 500)
    return () => clearTimeout(timer)
  }, [])
  const list = rows.map((row) => (
    <p key={row} className={row % 2 === 0 ? 'even' : 'odd'}>
      {`row ${row}`}
    </p>
  ))
  return (
    <main className="boxes">
      <div ref={auto} className="box auto">
        {list}
      </div>
      <div ref={hidden} className="box hidden">
        {list}
      </div>
    </main>
  )
}
