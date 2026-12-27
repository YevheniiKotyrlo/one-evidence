import { One, useKeyboardValues } from 'one'
import { Values } from 'one/values'
import { useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { report } from './platform'
import './follower.css'

declare global {
  interface Navigator {
    // One answers it and leaves its type out: https://github.com/onejs/one/blob/main/packages/one/docs/styling-reference.md
    readonly virtualKeyboard: { overlaysContent: boolean }
  }
}

const TURNS = 6
const REST_MS = 900

/** What holds the bar at the keyboard's top: a value the renderer reads, the style sheet's own inset, or nothing. */
export type Follows = 'a value' | 'an inset' | 'nothing'

/** A green page, a field whose keyboard opens and closes by itself, and a magenta bar on the left that stands on the keyboard, with a box that turns without end where one is asked for. Where the keyboard is dragged it opens once and waits for a finger on the page. */
export default function Follower({ name, follows, turning = false, dragged = false }: { readonly name: string; readonly follows: Follows; readonly turning?: boolean; readonly dragged?: boolean }) {
  const field = useRef<HTMLInputElement>(null)
  const { height } = useKeyboardValues()
  const lift = useMemo(() => Values.multiply(height, -1), [height])
  useEffect(() => {
    navigator.virtualKeyboard.overlaysContent = true
    void report({ ready: name })
    let turn = 0
    const timer = setInterval(() => {
      if (turn % 2 === 0) field.current?.focus()
      else One.Keyboard.dismiss()
      turn += 1
      if (dragged || turn === TURNS * 2) clearInterval(timer)
    }, REST_MS)
    return () => clearInterval(timer)
  }, [name, dragged])
  const bar: CSSProperties = { position: 'absolute', left: 0, width: '40%', height: 120, backgroundColor: '#ff00ff', ...(follows === 'an inset' ? {} : { bottom: 0 }) }
  const Page = dragged ? One.Keyboard.GestureArea : 'main'
  return (
    <Page {...(dragged ? { showOnSwipeUp: true } : {})} style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#00a000' }}>
      <input ref={field} style={{ position: 'absolute', top: 80, left: 20, width: 200, height: 40, backgroundColor: '#ffffff' }} />
      {turning ? <div className="turning" style={{ position: 'absolute', top: 160, left: 40, width: 60, height: 60, backgroundColor: '#ffffff' }} /> : null}
      {follows === 'a value' ? <div motion={{ translateY: lift }} style={bar} /> : <div className={follows === 'an inset' ? 'stands-on-the-inset' : undefined} style={bar} />}
    </Page>
  )
}
