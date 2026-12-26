import './speed.css'
import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { report } from './platform'
import { measureWork, Mover, Slow } from './slow'

const CHANGES = 3
const PLAYED_MS = 4000
/** A change that takes longer is reported as this long, and the state beside it rests until it is shown. */
const PATIENCE_MS = 6000

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
const tenths = (value: number) => Math.round(value * 10) / 10
// a pause of whole frames would land every change on the same edge of a frame, so the pauses end all over one
const within = (step: number) => (step * 5) % 17
const ignore = () => {}

function everyFrame(each: (time: number) => void) {
  let frame = requestAnimationFrame(function next(time) {
    each(time)
    frame = requestAnimationFrame(next)
  })
  return () => cancelAnimationFrame(frame)
}

/** Follows the page's animation frames until the function it answers is called, which says the longest time between two. */
function longestFrame() {
  let last: number | undefined
  let longest = 0
  const stop = everyFrame((time) => {
    longest = Math.max(longest, time - (last ?? time))
    last = time
  })
  return () => {
    stop()
    return tenths(longest)
  }
}

type Beside = (props: { readonly moves: boolean; readonly onCommit: () => void }) => ReactNode

/** State beside the transition, set in every animation frame. */
const state = (set: (change: () => void) => void, View: (props: { readonly step: number }) => ReactNode): Beside =>
  function State({ moves, onCommit }) {
    const [step, setStep] = useState(0)
    useLayoutEffect(() => onCommit(), [step, onCommit])
    useEffect(() => (moves ? everyFrame(() => set(() => setStep((last) => last + 1))) : undefined), [moves])
    return <View step={step} />
  }

/** A store whose readers see how often it changed. */
function countingStore() {
  let count = 0
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  return {
    change() {
      count += 1
      for (const listener of listeners) listener()
    },
    useCount: () => useSyncExternalStore(subscribe, () => count, () => count),
  }
}
const clock = countingStore()
const list = countingStore()

/** A render of 20 ms that reads a store, which changes in every animation frame. */
const SlowStore: Beside = ({ moves, onCommit }) => {
  const step = clock.useCount()
  useLayoutEffect(() => onCommit(), [step, onCommit])
  useEffect(() => (moves ? everyFrame(clock.change) : undefined), [moves])
  return <Slow step={step} />
}

function Clock({ onCommit }: { readonly onCommit: () => void }) {
  const step = clock.useCount()
  useLayoutEffect(() => onCommit(), [step, onCommit])
  return <Mover step={step} />
}

/** A list of 20 ms from a store that changes three times a second, and below it a clock from one that changes in every frame. */
const TwoStores: Beside = ({ moves, onCommit }) => {
  const step = list.useCount()
  useEffect(() => {
    if (!moves) return
    const stop = everyFrame(clock.change)
    const timer = setInterval(list.change, 300)
    return () => {
      stop()
      clearInterval(timer)
    }
  }, [moves])
  return (
    <>
      <Slow step={step} />
      <Clock onCommit={onCommit} />
    </>
  )
}

const besides: Readonly<Record<string, Beside>> = {
  'beside-state': state((change) => change(), Mover),
  // the state beside it takes a render of 20 ms too
  'beside-slow-state': state((change) => change(), ({ step }) => <Slow step={step} />),
  // as under a finger
  'beside-finger': state((change) => flushSync(change), Mover),
  'beside-store': SlowStore,
}
/** A new transition in every animation frame. */
const IN_EVERY_FRAME = 'in-every-frame'
/** No transition: what a store shows beside another whose render outlasts a frame. */
const TWO_STORES = 'two-stores'

/** Transitions after one whose render threw an error no boundary caught. */
const AFTER_AN_ERROR = 'after-an-error'

export const areTransitions = (names: string) => names.split(',').every((name) => name === IN_EVERY_FRAME || name === TWO_STORES || name === AFTER_AN_ERROR || name in besides)

const breaking: { current: (step: number) => void } = { current: ignore }
function Breaks() {
  const [step, setStep] = useState(0)
  useLayoutEffect(() => {
    breaking.current = setStep
  }, [])
  if (step > 0) throw new Error('a render that fails, on purpose')
  return null
}

type Setter = RefObject<(step: number) => void>

/** 80 components of a quarter of a millisecond each, which show a step set in a transition. */
function Screen({ setter, onShown }: { readonly setter: Setter; readonly onShown: (step: number) => void }) {
  const [step, setStep] = useState(0)
  useLayoutEffect(() => {
    setter.current = setStep
  }, [setter])
  useLayoutEffect(() => onShown(step), [step, onShown])
  return <Slow step={step} />
}

/**
 * Runs pages that change a screen of 20 ms in a transition, one after the other, and reports each: `waits`, the ms from
 * each change until it is committed, `steps`, the commits a second of what is set in every frame, and `longest`, the longest
 * animation frame in ms.
 */
export function Transitions({ names, run }: { readonly names: string; readonly run: string | null }) {
  const [name, setName] = useState<string>()
  const [moves, setMoves] = useState(false)
  const [breaks, setBreaks] = useState(false)
  const setter: Setter = useRef(ignore)
  const shown = useRef<(step: number) => void>(ignore)
  const commits = useRef(0)
  const onShown = useCallback((step: number) => shown.current(step), [])
  const onCommit = useCallback(() => {
    commits.current += 1
  }, [])

  useEffect(() => {
    let ended = false
    const tell = (line: Readonly<Record<string, unknown>>) => report(run === null ? line : { run, ...line })
    const change = (step: number) =>
      new Promise<number>((resolve) => {
        const asked = performance.now()
        // a root that renders nothing more is left after two seconds of rest
        const patience = setTimeout(() => {
          setMoves(false)
          setTimeout(() => resolve(PATIENCE_MS), 2000)
        }, PATIENCE_MS)
        shown.current = (there) => {
          if (there !== step) return
          clearTimeout(patience)
          shown.current = ignore
          resolve(Math.min(PATIENCE_MS, tenths(performance.now() - asked)))
        }
        startTransition(() => {
          setBreaks(false)
          setter.current(step)
        })
      })
    const changes = async () => {
      const waits: number[] = []
      for (let step = 1; step <= CHANGES && !ended; step += 1) {
        setMoves(true)
        await wait(300 + within(step))
        waits.push(await change(step))
      }
      setMoves(false)
      return { waits }
    }
    const inEveryFrame = async () => {
      let step = 0
      shown.current = onCommit
      const stop = everyFrame(() => {
        step += 1
        startTransition(() => setter.current(step))
      })
      await wait(PLAYED_MS)
      stop()
      shown.current = ignore
      return {}
    }
    const afterAnError = async () => {
      setBreaks(true)
      await wait(300)
      startTransition(() => breaking.current(1))
      await wait(300)
      return changes()
    }
    const twoStores = async () => {
      setMoves(true)
      await wait(PLAYED_MS)
      setMoves(false)
      return {}
    }
    const measure = async (page: string) => {
      measureWork()
      setMoves(false)
      setName(page)
      await wait(1000)
      await tell({ began: page })
      commits.current = 0
      const longest = longestFrame()
      const from = performance.now()
      const found = page === IN_EVERY_FRAME ? await inEveryFrame() : page === TWO_STORES ? await twoStores() : page === AFTER_AN_ERROR ? await afterAnError() : await changes()
      const steps = tenths((commits.current * 1000) / (performance.now() - from))
      await tell({ page, ...found, steps, longest: longest() })
    }
    const all = async () => {
      await wait(1500)
      for (const page of names.split(',')) if (!ended) await measure(page)
      await tell({ done: true, agent: typeof navigator === 'undefined' ? '' : navigator.userAgent })
    }
    all().catch((error: unknown) => tell({ failed: String(error) }))
    return () => {
      ended = true
    }
  }, [names, run, onCommit])

  const Moving = name === undefined ? undefined : name === TWO_STORES ? TwoStores : besides[name]
  return (
    <main className="stage">
      <div className="ticker" />
      <p className="title">{name ?? 'Transitions'}</p>
      {Moving === undefined ? null : <Moving key={name} moves={moves} onCommit={onCommit} />}
      {breaks ? <Breaks /> : null}
      {name === undefined || name === TWO_STORES ? null : <Screen key={`${name} screen`} onShown={onShown} setter={setter} />}
    </main>
  )
}
