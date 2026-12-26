import { memo, useCallback, useEffect, useState, type UIEvent } from 'react'
import { range } from '../components/pages'
import { report } from '../components/platform'

const ROW = 64
const LONG = 4000
const MOUNTED = 26

const Row = memo(function Row({ at }: { readonly at: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: ROW, backgroundColor: at % 2 === 0 ? '#003f5c' : '#2f7f9f' }}>
      <span style={{ width: 40, height: 40, borderRadius: 20, marginLeft: 12, marginRight: 12, backgroundColor: '#ffa600' }} />
      <div style={{ flexGrow: 1 }}>
        <p style={{ margin: 0, color: '#ffffff', fontSize: 16 }}>Row {at + 1}</p>
        <p style={{ margin: 0, color: '#ffffff', fontSize: 12 }}>{`mounted as it nears the screen, ${(at + 1) * 7}`}</p>
      </div>
      <span style={{ marginRight: 12, padding: 4, borderRadius: 8, borderWidth: 1, borderStyle: 'solid', borderColor: '#ffffff', color: '#ffffff', fontSize: 12 }}>{at % 3 === 0 ? 'late' : 'paid'}</span>
    </div>
  )
})

/** 4,000 rows in a box its style scrolls, of which the 26 about what shows are mounted, so each row that comes is a commit. White is a row not drawn yet. */
export default function Mounted() {
  const [first, setFirst] = useState(0)
  useEffect(() => void report({ ready: 'mounted' }), [])
  const follow = useCallback((event: UIEvent<HTMLElement>) => setFirst(Math.min(LONG - MOUNTED, Math.max(0, Math.floor(event.currentTarget.scrollTop / ROW) - 6))), [])
  return (
    <main onScroll={follow} style={{ position: 'absolute', inset: 0, overflowY: 'auto', backgroundColor: '#ffffff' }}>
      <div style={{ height: first * ROW }} />
      {range(MOUNTED).map((at) => (
        <Row at={first + at} key={first + at} />
      ))}
      <div style={{ height: (LONG - MOUNTED - first) * ROW }} />
    </main>
  )
}
