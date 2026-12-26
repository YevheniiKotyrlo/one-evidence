import './waiting.css'
import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { report } from './platform'
import { Mover } from './slow'

export type View = (props: { readonly step: number }) => ReactNode

export type Page =
  /** Changes `steps` times, `pause` ms after the last change was drawn. */
  | { readonly kind: 'changed'; readonly steps: number; readonly pause: number; readonly View: View }
  /** Sets state in every animation frame. */
  | { readonly kind: 'played'; readonly slow?: true; readonly View: View }
  /** Sets its own state and tells of each commit. */
  | { readonly kind: 'its own'; readonly slow?: true; readonly View: (props: { readonly onCommit: (settled?: number) => void }) => ReactNode }
  /** Stands still for a picture. */
  | { readonly kind: 'looked at'; readonly View: View }

export const range = (length: number) => Array.from({ length }, (_, at) => at)
const ignore = () => {}

const ROWS = 300
const ROW_PX = 56
// the page's own time begins a second after it is made
const CHANGED_AT_MS = 300
const SCROLLED_AT_MS = 1300
const SCROLLED_MS = 3400

const Answers = memo(function Answers({ changed }: { readonly changed: boolean }) {
  return range(ROWS).map((at) => (
    <div className="answer" key={at}>
      <input aria-label={`Text ${at + 1}`} className="answer-text" onChange={ignore} type="text" value={`${changed ? 'new' : 'old'} ${at + 1}`} />
      <input aria-label={`Choice ${at + 1}`} checked={changed} onChange={ignore} type="checkbox" />
      <input aria-label={`Share ${at + 1}`} className="answer-share" max={100} min={0} onChange={ignore} type="range" value={changed ? 100 : 0} />
    </div>
  ))
})

/** A form of 900 controls that all change once, unless they are left, before its time begins. */
function useChanged(changes: boolean) {
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    if (!changes) return
    const timer = setTimeout(() => setChanged(true), CHANGED_AT_MS)
    return () => clearTimeout(timer)
  }, [changes])
  return changed
}

/** Scrolls the form from its first row to its last in even time, by the clock, so a late frame shortens nothing. */
const scrolled = (changes: boolean) =>
  function Scrolled({ onCommit }: { readonly onCommit: () => void }) {
    const changed = useChanged(changes)
    const form = useRef<HTMLDivElement>(null)
    useEffect(() => {
      let frame = 0
      const timer = setTimeout(() => {
        const began = performance.now()
        frame = requestAnimationFrame(function move() {
          const share = Math.min(1, (performance.now() - began) / SCROLLED_MS)
          form.current?.scrollTo(0, share * (ROWS * ROW_PX - 600))
          onCommit()
          if (share < 1) frame = requestAnimationFrame(move)
        })
      }, SCROLLED_AT_MS)
      return () => {
        clearTimeout(timer)
        cancelAnimationFrame(frame)
      }
    }, [onCommit])
    return (
      <div className="form" ref={form}>
        <Answers changed={changed} />
      </div>
    )
  }

/** The form stands still while a box above it moves in every frame. */
const beside = (changes: boolean): View =>
  function Beside({ step }) {
    const changed = useChanged(changes)
    return (
      <>
        <Mover step={step} />
        <div className="form">
          <Answers changed={changed} />
        </div>
      </>
    )
  }

const hints = [
  ['one color, then another', 'hint-green', 'hint-turned'],
  ['none, then a color', 'hint-blue', 'hint-given'],
  ['a color, then none', '', 'hint-taken'],
] as const

/** Empty fields whose placeholders take another color by a class on their form, and by nothing else, each beside one that is made so. */
const Hints: View = () => {
  const changed = useChanged(true)
  useEffect(() => {
    if (!changed) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => void report({ stands: 'hints' }))
    })
    return () => cancelAnimationFrame(frame)
  }, [changed])
  return (
    <div className={changed ? 'hints-changed' : 'hints'}>
      {hints.map(([name, made, comes]) => (
        <div className="answer" key={name}>
          <input aria-label={`${name}, made so`} className={`answer-text ${made}`} onChange={ignore} placeholder={name} type="text" value="" />
          <input aria-label={name} className={`answer-text ${comes}`} onChange={ignore} placeholder={name} type="text" value="" />
        </div>
      ))}
    </div>
  )
}

// a French phone number is written two digits at a time
const grouped = (text: string) => text.replace(/\D/g, '').replace(/(\d\d)(?=\d)/g, '$1 ')

/** A field whose page writes a phone number as it is typed. It tells what it holds, and at Enter empties itself and tells what it held. */
function Phone({ name, inputMode }: { readonly name: string; readonly inputMode: 'text' | 'numeric' }) {
  const [phone, setPhone] = useState('')
  const type = (text: string) => {
    setPhone(grouped(text))
    void report({ field: name, holds: grouped(text) })
  }
  return (
    <div className="answer">
      <input
        aria-label={name}
        className="answer-text"
        inputMode={inputMode}
        onChange={({ target }) => type(target.value)}
        onFocus={() => void report({ field: name, focused: true })}
        onKeyDown={({ key }) => {
          if (key !== 'Enter') return
          void report({ field: name, entered: phone })
          setPhone('')
        }}
        type="text"
        value={phone}
      />
    </div>
  )
}

/** Two such fields, one of them for digits alone. Says where each stands on the screen, in pixels. */
const Phones: View = () => {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const field of list.current?.querySelectorAll('input') ?? []) {
        const { left, top, width, height } = field.getBoundingClientRect()
        void report({ field: field.getAttribute('aria-label'), at: [left + width / 2, top + height / 2].map((value) => Math.round(value * window.devicePixelRatio)) })
      }
      void report({ stands: 'phones' })
    }, 600)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div ref={list}>
      <Phone inputMode="text" name="a text field" />
      <Phone inputMode="numeric" name="a field of digits" />
    </div>
  )
}

export const pages: Readonly<Record<string, Page>> = {
  // every control changed out of sight and comes into sight by a scroll
  'scrolled-changed': { kind: 'its own', View: scrolled(true) },
  'scrolled-left': { kind: 'its own', View: scrolled(false) },
  // every control out of sight changed and none comes into sight, while something else moves
  'beside-changed': { kind: 'played', View: beside(true) },
  'beside-left': { kind: 'played', View: beside(false) },
  hints: { kind: 'looked at', View: Hints },
  phones: { kind: 'looked at', View: Phones },
}
