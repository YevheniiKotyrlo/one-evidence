import { useLayoutEffect, useRef, useState } from 'react'
import { report } from './report'

const LENGTHS = [150, 200, 300, 500, 1000]
const ACROSS = 280
const tenths = (value: number) => Math.round(value * 10) / 10

// how much of its way a square is across the page
const across = (square: HTMLElement) => Number(/^matrix\((?:[^,]+,){4}([^,)]+)/.exec(getComputedStyle(square).transform)?.[1] ?? 0) / ACROSS

/**
 * After each rest a square crosses the page by a transition, beside a timer as long as it. Each turn reports, in
 * milliseconds of the motion, its longest `step` from one animation frame to the next, how far it was `apart` from where
 * the clock has it and until when, what it had `left` as its timer ran out, and how much later its `end` came.
 */
export function Beside({ turns, onDone }: { readonly turns: number; readonly onDone: () => void }) {
  const square = useRef<HTMLDivElement>(null)
  const [turn, setTurn] = useState(0)
  const length = LENGTHS[turn % LENGTHS.length] ?? 0
  const away = turn % 2 === 1

  useLayoutEffect(() => {
    const box = square.current
    if (box === null) return
    if (turn > turns) {
      onDone()
      return
    }
    if (turn === 0) {
      const first = setTimeout(() => setTurn(1), 3000)
      return () => clearTimeout(first)
    }
    const began = performance.now()
    const motion = () => (away ? across(box) : 1 - across(box)) * length
    let [last, step, apart, until, left, timer, frame] = [0, 0, 0, 0, 0, 0, 0]
    const follow = () => {
      const [stands, clock] = [motion(), performance.now() - began]
      if (clock < length) {
        step = Math.max(step, stands - last)
        apart = Math.max(apart, Math.abs(stands - clock))
        if (Math.abs(stands - clock) > 1000 / 120) until = clock
        last = stands
      }
      frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)
    const timed = setTimeout(() => {
      timer = performance.now() - began
      left = length - motion()
    }, length)
    let next: ReturnType<typeof setTimeout> | undefined
    const onEnd = () => {
      cancelAnimationFrame(frame)
      const end = performance.now() - began - timer
      void report({ beside: length, step: tenths(step), apart: tenths(apart), until: tenths(until), left: tenths(left), end: tenths(end) })
      next = setTimeout(() => setTurn(turn + 1), 3000)
    }
    box.addEventListener('transitionend', onEnd, { once: true })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timed)
      clearTimeout(next)
      box.removeEventListener('transitionend', onEnd)
    }
  }, [turn, turns, onDone, away, length])

  return <div className="box" ref={square} style={{ backgroundColor: 'crimson', transform: `translateX(${away ? ACROSS : 0}px)`, transition: `transform ${length}ms linear` }} />
}
