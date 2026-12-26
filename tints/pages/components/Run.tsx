import './speed.css'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { pages, type View } from './pages'
import { FRAMES_UNTIL_DRAWN, report } from './platform'
import { measureWork } from './slow'

const SIXTIETH = 1000 / 60
const PLAYED_MS = 4000

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
const tenths = (value: number) => Math.round(value * 10) / 10
const median = (values: readonly number[]) => [...values].sort((a, b) => a - b)[values.length >> 1] ?? 0
// a pause of whole frames would land every change on the same edge of a frame, so the pauses end all over one
const within = (step: number) => (step * 5) % 17

/** Follows the page's animation frames until the function it answers is called, which says how they came. */
function followFrames() {
  const times: number[] = []
  let following = true
  requestAnimationFrame(function follow(time) {
    times.push(time)
    if (following) requestAnimationFrame(follow)
  })
  return () => {
    following = false
    const gaps = times
      .slice(1)
      .map((time, at) => time - (times[at] ?? time))
      .sort((a, b) => a - b)
    const refresh = gaps[gaps.length >> 2] ?? 0
    return {
      frames: times.length,
      refresh: tenths(refresh),
      missed: gaps.reduce((sum, gap) => sum + Math.max(0, Math.round(gap / refresh) - 1), 0),
      longest: tenths(gaps[gaps.length - 1] ?? 0),
      stood: tenths(gaps.reduce((sum, gap) => sum + (gap > SIXTIETH * 1.25 ? gap - SIXTIETH : 0), 0)),
    }
  }
}

/** Sets state in every animation frame, as an animation driven by React does. */
function Played({ View, onCommit }: { readonly View: View; readonly onCommit: () => void }) {
  const [step, setStep] = useState(0)
  useLayoutEffect(() => onCommit(), [step, onCommit])
  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      setStep((last) => last + 1)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return <View step={step} />
}

type Current = { readonly name?: string; readonly step: number }
type Drawn = { readonly commit: number; readonly shown: number }

/** Runs pages one after the other, reports each and lists what it reported. A square turns beside them, so the display keeps its full rate. */
export function Run({ names, run }: { readonly names: string; readonly run: string | null }) {
  const [current, setCurrent] = useState<Current>({ step: 0 })
  const [said, setSaid] = useState<readonly string[]>([])
  const committed = useRef<(() => void) | undefined>(undefined)
  const own = useRef<{ commits: number; settled: number[] }>({ commits: 0, settled: [] })
  const onCommit = useCallback((settled?: number) => {
    if (settled === undefined) own.current.commits += 1
    else own.current.settled.push(tenths(settled))
  }, [])

  useLayoutEffect(() => {
    committed.current?.()
    committed.current = undefined
  }, [current])

  useEffect(() => {
    let ended = false
    const lines: string[] = []
    const tell = (line: Readonly<Record<string, unknown>>) => report(run === null ? line : { run, ...line })
    const say = (line: Readonly<Record<string, unknown>>) => {
      lines.push(JSON.stringify(line))
      return tell(line)
    }
    const show = (next: Current) =>
      new Promise<Drawn>((resolve) => {
        const started = performance.now()
        committed.current = () => {
          const commit = tenths(performance.now() - started)
          let left = FRAMES_UNTIL_DRAWN
          requestAnimationFrame(function drawn() {
            left -= 1
            if (left > 0) requestAnimationFrame(drawn)
            else resolve({ commit, shown: tenths(performance.now() - started) })
          })
        }
        setCurrent(next)
      })
    const measure = async (name: string) => {
      const page = pages[name]
      if (page === undefined) throw new Error(`no page is ${name}`)
      if ('slow' in page) measureWork()
      await show({ name, step: 0 })
      if (page.kind === 'looked at') {
        await tell({ ready: name })
        return new Promise<void>(() => {})
      }
      await wait(1000)
      await tell({ began: name })
      const stop = followFrames()
      if (page.kind === 'changed') {
        const drawn: Drawn[] = []
        for (let step = 1; step <= page.steps && !ended; step += 1) {
          await wait(page.pause + within(step))
          drawn.push(await show({ name, step }))
        }
        await wait(500)
        return say({ page: name, ...stop(), commits: drawn.map(({ commit }) => commit), shown: drawn.map(({ shown }) => shown) })
      }
      own.current = { commits: 0, settled: [] }
      const began = performance.now()
      await wait(PLAYED_MS)
      const { commits, settled } = own.current
      const steps = tenths((commits * 1000) / (performance.now() - began))
      return say({ page: name, ...stop(), ...(settled.length > 0 ? { settled: median(settled) } : { steps }) })
    }
    const all = async () => {
      await wait(1500)
      for (const name of names.split(',')) if (!ended) await measure(name)
      await show({ step: 0 })
      await say({ done: true, agent: typeof navigator === 'undefined' ? '' : navigator.userAgent })
      setSaid(lines)
    }
    all().catch(async (error: unknown) => {
      await say({ failed: String(error) })
      setSaid(lines)
    })
    return () => {
      ended = true
    }
  }, [names, run])

  return (
    <main className="stage">
      <div className="ticker" />
      <p className="title">{current.name ?? 'One speed'}</p>
      {said.map((line) => (
        <p className="said" key={line}>
          {line}
        </p>
      ))}
      {current.name === undefined ? null : <Stage key={current.name} name={current.name} onCommit={onCommit} step={current.step} />}
    </main>
  )
}

function Stage({ name, step, onCommit }: { readonly name: string; readonly step: number; readonly onCommit: (settled?: number) => void }): ReactNode {
  const page = pages[name]
  if (page === undefined) return null
  if (page.kind === 'played') return <Played View={page.View} onCommit={onCommit} />
  if (page.kind === 'its own') return <page.View onCommit={onCommit} />
  return <page.View step={step} />
}
