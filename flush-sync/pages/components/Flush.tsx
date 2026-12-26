import './speed.css'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { report } from './platform'

const STEPS = 10
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

let stored = 0
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
const store = (value: number) => {
  stored = value
  for (const listener of listeners) listener()
}

/** Sets state and a store inside flushSync, ten times, and reads the text and the height of what shows them as it returns. */
export function Flush({ run }: { readonly run: string | null }) {
  const [step, setStep] = useState(0)
  const change = useSyncExternalStore(subscribe, () => stored, () => stored)
  const shown = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let ended = false
    const tell = (line: Readonly<Record<string, unknown>>) => report({ run, ...line })
    const all = async () => {
      await wait(1500)
      await tell({ began: 'flush' })
      const read: { text: string | null; height: number; answer: number }[] = []
      for (let next = 1; next <= STEPS && !ended; next += 1) {
        await wait(100)
        const answer = flushSync(() => {
          setStep(next)
          store(next)
          return next
        })
        const box = shown.current!
        read.push({ text: box.textContent, height: Math.round(box.getBoundingClientRect().height), answer })
      }
      const right = read.filter(({ text, height, answer }, at) => text === `${at + 1}:${at + 1}` && height === 40 + (at + 1) * 10 && answer === at + 1).length
      await tell({ page: 'flush', right, of: STEPS, read })
      await tell({ done: true, agent: typeof navigator === 'undefined' ? '' : navigator.userAgent })
    }
    all().catch((error: unknown) => tell({ failed: String(error) }))
    return () => {
      ended = true
    }
  }, [run])

  return (
    <main className="stage">
      <p className="title">flushSync</p>
      <div ref={shown} style={{ height: 40 + step * 10, background: 'lightblue' }}>
        {`${step}:${change}`}
      </div>
    </main>
  )
}
