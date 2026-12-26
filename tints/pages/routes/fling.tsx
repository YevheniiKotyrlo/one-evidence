import { useEffect } from 'react'
import { range } from '../components/pages'
import { report } from '../components/platform'

/** A header that sticks to the top of a long list, in plain colors, so a film shows whether it holds still in a fling. */
export default function Fling() {
  useEffect(() => void report({ ready: 'fling' }), [])
  return (
    <main style={{ position: 'absolute', inset: 0, overflowY: 'auto', backgroundColor: '#ffffff' }}>
      <div style={{ height: 60, backgroundColor: '#ff00ff', position: 'sticky', top: 0, zIndex: 1 }} />
      {range(400).map((at) => (
        <div key={at} style={{ height: 64, backgroundColor: at % 2 === 0 ? '#003f5c' : '#2f7f9f' }} />
      ))}
    </main>
  )
}
