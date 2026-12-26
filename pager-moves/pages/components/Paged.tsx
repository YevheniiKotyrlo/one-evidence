import { Pager, type PagerScrollEvent } from 'one/ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import { range } from './pages'
import { report } from './platform'

const PAGES = 12
const BAR = 24

/** Who hears of the pages' moves: nobody, a handler that styles the bar itself, or one that has React render it. */
export type Heard = 'by nobody' | 'by a style' | 'by a state'

/** Pages over one another, dark and light in turns, and a magenta bar on the left that the scroll handler holds at the edge between the two that show. */
export default function Paged({ name, heard }: { readonly name: string; readonly heard: Heard }) {
  const box = useRef<HTMLElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  const [offset, setOffset] = useState(0)
  useEffect(() => {
    setHeight(box.current?.getBoundingClientRect().height ?? 0)
    void report({ ready: name })
  }, [name])
  const follow = useCallback(
    ({ nativeEvent }: PagerScrollEvent) => {
      if (heard === 'by a state') setOffset(nativeEvent.offset)
      else if (bar.current) bar.current.style.transform = `translateY(${height * (1 - nativeEvent.offset)}px)`
    },
    [heard, height],
  )
  return (
    <main ref={box} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <Pager onPageScroll={heard === 'by nobody' ? undefined : follow} orientation="vertical" style={{ position: 'absolute', width: '100%', height: '100%' }}>
        {range(PAGES).map((at) => (
          <div key={at} style={{ width: '100%', height: '100%', backgroundColor: at % 2 === 0 ? '#003f5c' : '#ffa600' }} />
        ))}
      </Pager>
      <div ref={bar} style={{ position: 'absolute', left: 0, top: 0, width: '40%', height: BAR, backgroundColor: '#ff00ff', pointerEvents: 'none', transform: `translateY(${height * (1 - offset)}px)` }} />
    </main>
  )
}
