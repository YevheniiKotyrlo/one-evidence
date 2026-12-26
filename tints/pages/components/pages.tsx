import './tint.css'
import { useEffect, useRef, type ReactNode } from 'react'
import { report } from './platform'

export type View = (props: { readonly step: number }) => ReactNode

export type Page =
  /** Changes `steps` times, `pause` ms after the last change was drawn. */
  | { readonly kind: 'changed'; readonly steps: number; readonly pause: number; readonly View: View }
  /** Sets state in every animation frame. */
  | { readonly kind: 'played'; readonly slow?: true; readonly View: View }
  /** Sets its own state and tells of each commit, or of how long what awaited it took to go on. */
  | { readonly kind: 'its own'; readonly slow?: true; readonly View: (props: { readonly onCommit: (settled?: number) => void }) => ReactNode }
  /** Stands still for a picture. */
  | { readonly kind: 'looked at'; readonly View: View }

export const range = (length: number) => Array.from({ length }, (_, at) => at)

const SETTLED_MS = 1500

/** One of each control whose look hangs on `accent-color` or `appearance`. */
const controls = (
  <>
    <div className="tint">
      <input type="checkbox" defaultChecked />
      <input type="radio" defaultChecked />
      <input type="range" defaultValue={60} />
    </div>
    <div className="tint">
      <progress max={100} value={60} />
      <input className="plain" type="checkbox" defaultChecked />
    </div>
    <div className="tint back">
      <input type="checkbox" defaultChecked />
      <input type="range" defaultValue={60} />
    </div>
  </>
)

/** Checking the first box turns the form crimson by `:has(.dark:checked)`. The form below it is crimson from the
 * start. The last row of each has no tint of its own by then. */
function Tinted() {
  const dark = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const checked = setTimeout(() => {
      if (dark.current) dark.current.checked = true
    }, SETTLED_MS)
    const stands = setTimeout(() => void report({ stands: 'tinted' }), 2 * SETTLED_MS)
    return () => {
      clearTimeout(checked)
      clearTimeout(stands)
    }
  }, [])
  return (
    <>
      <form className="tints">
        <input className="dark" ref={dark} type="checkbox" />
        {controls}
      </form>
      <form className="tints crimson">
        <input defaultChecked type="checkbox" />
        {controls}
      </form>
    </>
  )
}

const note = <textarea className="note" defaultValue={'A note of\ntwo lines'} />
const BLINK_MS = 200

/** A focused field whose caret is moved away and back at once, so that a picture never falls in its blink. */
function useCaret() {
  const typed = useRef<HTMLInputElement>(null)
  useEffect(() => {
    typed.current?.focus()
    const blinks = setInterval(() => {
      typed.current?.setSelectionRange(1, 1)
      typed.current?.setSelectionRange(3, 3)
    }, BLINK_MS)
    return () => clearInterval(blinks)
  }, [])
  return typed
}

/** A field that names no `caret-color`. */
function Unnamed() {
  const typed = useCaret()
  useEffect(() => {
    const stands = setTimeout(() => void report({ stands: 'unnamed' }), 2 * SETTLED_MS)
    return () => clearTimeout(stands)
  }, [])
  return (
    <form className="tints">
      <input className="unnamed" ref={typed} defaultValue="A name" />
    </form>
  )
}

/** Checking the box gives the note above taller lines, those of the note below, and the field between them the
 * platform's own caret back. */
function Written() {
  const dark = useRef<HTMLInputElement>(null)
  const typed = useCaret()
  useEffect(() => {
    const checked = setTimeout(() => {
      if (dark.current) dark.current.checked = true
    }, SETTLED_MS)
    const stands = setTimeout(() => void report({ stands: 'written' }), 2 * SETTLED_MS)
    return () => {
      clearTimeout(checked)
      clearTimeout(stands)
    }
  }, [])
  return (
    <>
      <form className="tints">
        <input className="dark" ref={dark} type="checkbox" />
        {note}
        <input className="typed" ref={typed} defaultValue="A name" />
      </form>
      <form className="tints crimson">{note}</form>
    </>
  )
}

export const pages: Readonly<Record<string, Page>> = {
  tinted: { kind: 'looked at', View: Tinted },
  written: { kind: 'looked at', View: Written },
  unnamed: { kind: 'looked at', View: Unnamed },
}
