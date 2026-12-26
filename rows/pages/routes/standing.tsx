import { memo, useEffect, useState } from 'react'
import { range } from '../components/pages'
import { report } from '../components/platform'

const line = { margin: 0, color: '#1a1c1e', fontSize: 14 }

/** A number that changes in each frame, always three digits wide. */
function Count() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      setStep((last) => last + 1)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return <p style={line}>{100 + (step % 900)}</p>
}

const Row = memo(function Row({ at }: { readonly at: number }) {
  return (
    <div style={{ height: 64, paddingLeft: 16 }}>
      <p style={line}>Row {at + 1}</p>
      <div>
        <p style={line}>{`it stands, ${(at + 1) * 7}`}</p>
        <p style={line}>{at % 3 === 0 ? 'late' : 'paid'}</p>
      </div>
    </div>
  )
})

/** 400 rows whose boxes only lay out, all mounted and none changing, below a number that changes in each frame. */
export default function Standing() {
  useEffect(() => void report({ ready: 'standing' }), [])
  return (
    <main style={{ position: 'absolute', inset: 0, overflowY: 'auto', backgroundColor: '#ffffff' }}>
      <Count />
      {range(400).map((at) => (
        <Row at={at} key={at} />
      ))}
    </main>
  )
}
