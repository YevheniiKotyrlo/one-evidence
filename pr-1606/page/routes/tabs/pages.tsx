import '../../components/Page.css'
import { useEffect, useRef } from 'react'

const rows = Array.from({ length: 60 }, (_, index) => `Row ${index + 1}`)

// two lists side by side in a row that scrolls sideways, the second one shown, which a press of the selected tab is for
export default function Page() {
  const pages = useRef<HTMLElement>(null)
  const first = useRef<HTMLDivElement>(null)
  const second = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const lists = [first.current, second.current]
    const read = () => console.error(`scrolled to ${lists.map((list) => Math.round(list?.scrollTop ?? 0)).join(' and ')}`)
    for (const list of lists) list?.addEventListener('scroll', read, { passive: true })
    const page = pages.current
    if (page) page.scrollLeft = page.clientWidth
    if (first.current) first.current.scrollTop = 600
    console.error('frames ready')
    return () => {
      for (const list of lists) list?.removeEventListener('scroll', read)
    }
  }, [])
  return (
    <main ref={pages} className="pages">
      {[first, second].map((list, page) => (
        <div key={page} ref={list} className="page">
          {rows.map((row) => (
            <p key={row} className="row">
              {row} of page {page + 1}
            </p>
          ))}
        </div>
      ))}
    </main>
  )
}
