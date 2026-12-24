import '../../components/Page.css'
import { useEffect, useRef } from 'react'

const rows = Array.from({ length: 60 }, (_, index) => `Row ${index + 1}`)

// a list under the native tab bar, which a press of the selected tab takes to its top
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
      {rows.map((row) => (
        <p key={row} className="row">
          {row}
        </p>
      ))}
    </main>
  )
}
