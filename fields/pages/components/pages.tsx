import './fields.css'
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

/** A page that checks its box once it stands, and tells of it once that shows. */
function Turned({ name, children }: { readonly name: string; readonly children: ReactNode }) {
  const dark = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const turned = setTimeout(() => {
      if (dark.current) dark.current.checked = true
    }, SETTLED_MS)
    const stands = setTimeout(() => void report({ stands: name }), 2 * SETTLED_MS)
    return () => {
      clearTimeout(turned)
      clearTimeout(stands)
    }
  }, [name])
  return (
    <form className="fields">
      <input className="dark" ref={dark} type="checkbox" />
      {children}
    </form>
  )
}

/** Empty fields: one without a rule of the page's, and one for each way a rule reaches a placeholder. */
const Placeholders = () => (
  <Turned name="placeholders">
    <input className="field" placeholder="No rule" />
    <input className="field red" placeholder="Red" />
    <input className="field red" placeholder="Red password" type="password" />
    <input className="field pale" placeholder="Pale blue" type="search" />
    <input className="field late" placeholder="Crimson once the box is checked" />
    <input className="field red unset" placeholder="Red, then the field's own color" />
    <textarea className="field lines red" placeholder="Red, in a field of several lines that wraps where the field ends" />
  </Turned>
)

/** A field that holds the focus and a selection, which no keyboard covers. */
const selected = (name: string, className: string, text: string, from: number, to: number, multiline = false) =>
  function Selected() {
    const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
    useEffect(() => {
      const select = setTimeout(() => {
        field.current?.focus()
        field.current?.setSelectionRange(from, to)
      }, SETTLED_MS / 3)
      return () => clearTimeout(select)
    }, [])
    const shared = { className: `field ${className}`, defaultValue: text, inputMode: 'none' as const, ref: field }
    return <Turned name={name}>{multiline ? <textarea {...shared} /> : <input {...shared} />}</Turned>
  }

const words = 'Somebody writes a line of text that is longer than the field is wide and goes on for a while'
const looks: Readonly<Record<string, View>> = {
  'selected-plain': selected('selected-plain', '', 'Somebody writes', 0, 8),
  'selected-banded': selected('selected-banded', 'banded', 'Somebody writes', 0, 8),
  'selected-inked': selected('selected-inked', 'inked', 'Somebody writes', 4, 11),
  'selected-bare': selected('selected-bare', 'bare', 'Somebody writes', 0, 8),
  'selected-turned': selected('selected-turned', 'banded turned', 'Somebody writes', 0, 8),
  'selected-scrolled': selected('selected-scrolled', 'inked', words, 60, words.length),
  'selected-lines': selected('selected-lines', 'lines inked', words, 12, 58, true),
}

/** 80 empty fields the page colors, beside a mark that takes another color. */
const Crowd = ({ step }: { readonly step: number }) => (
  <div className="fields">
    <div className={step % 2 === 1 ? 'mark mark-on' : 'mark'} />
    <div className="crowd">
      {range(80).map((at) => (
        <input aria-label={`Field ${at + 1}`} className="field red banded" key={at} placeholder="0.00" />
      ))}
    </div>
  </div>
)

export const pages: Readonly<Record<string, Page>> = {
  placeholders: { kind: 'looked at', View: Placeholders },
  ...Object.fromEntries(Object.entries(looks).map(([name, View]) => [name, { kind: 'looked at', View } as const])),
  crowd: { kind: 'changed', steps: 24, pause: 200, View: Crowd },
}
