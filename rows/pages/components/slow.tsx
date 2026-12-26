import { memo, useEffect, useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'

let worked = 0
function work(rounds: number) {
  for (let round = 0; round < rounds; round += 1) worked = (worked * 31 + round) | 0
}

// how much work takes this device a quarter of a millisecond, in its own engine
let quarter = 0

/** Finds what a quarter of a millisecond is, three times, since an engine settles on how it runs a loop. */
export function measureWork() {
  let rounds = 1000
  for (let long = 0; long < 3; ) {
    const from = performance.now()
    work(rounds)
    const took = performance.now() - from
    if (took < 40) {
      rounds *= 2
      continue
    }
    quarter = rounds / took / 4
    long += 1
  }
}

function SlowCell({ at, step }: { readonly at: number; readonly step: number }) {
  work(quarter)
  return step % 5000 === at ? <i className="mark" /> : null
}

/** 80 components of a quarter of a millisecond each: a render of 20 ms, which no frame has room for. */
export const Slow = memo(function Slow({ step }: { readonly step: number }) {
  return Array.from({ length: 80 }, (_, at) => <SlowCell at={at} key={at} step={step} />)
})

export const Mover = ({ step }: { readonly step: number }) => (
  <>
    <p className="title">{step}</p>
    <div className="handle" style={{ transform: `translateX(${String(step % 200)}px)` }} />
  </>
)

/** Asks for a slow render again and again, while a finger drags a box: its state is set at once in every frame. */
export function SlowBesideFinger({ onCommit }: { readonly onCommit: () => void }) {
  const [step, setStep] = useState(0)
  const [dragged, setDragged] = useState(0)
  useLayoutEffect(() => {
    if (step > 0) onCommit()
  }, [step, onCommit])
  useEffect(() => {
    const timer = setTimeout(() => setStep(step + 1), 0)
    return () => clearTimeout(timer)
  }, [step])
  useEffect(() => {
    let frame = requestAnimationFrame(function drag() {
      flushSync(() => setDragged((last) => last + 1))
      frame = requestAnimationFrame(drag)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <div>
      <Mover step={dragged} />
      <Slow step={step} />
    </div>
  )
}

/** Changes every 300 ms and tells how long after each commit a promise made in it goes on. */
export function Settling({ onCommit }: { readonly onCommit: (settled: number) => void }) {
  const [step, setStep] = useState(0)
  useLayoutEffect(() => {
    const at = performance.now()
    if (step > 0) void Promise.resolve().then(() => onCommit(performance.now() - at))
  }, [step, onCommit])
  useEffect(() => {
    const timer = setInterval(() => setStep((last) => last + 1), 300)
    return () => clearInterval(timer)
  }, [])
  return <p className="title">{step}</p>
}
