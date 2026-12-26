import './looks.css'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { drawing, photo } from './pictures'
import { report } from './platform'

export type View = (props: { readonly step: number }) => ReactNode

export type Page =
  /** Changes `steps` times, `pause` ms after the last change was drawn. */
  | { readonly kind: 'changed'; readonly steps: number; readonly pause: number; readonly View: View }
  /** Sets state in every animation frame. */
  | { readonly kind: 'played'; readonly slow?: true; readonly View: View }
  /** Sets its own state and tells of each commit. */
  | { readonly kind: 'its own'; readonly slow?: true; readonly View: (props: { readonly onCommit: (settled?: number) => void }) => ReactNode }
  /** Stands still for a picture, once what it changes by itself has changed. */
  | { readonly kind: 'looked at'; readonly View: View }

export const range = (length: number) => Array.from({ length }, (_, at) => at)
const odd = (step: number) => step % 2 === 1
const ignore = () => {}

/** False as the page is made and true from 100 ms on, so a picture shows what came to be from another look. */
function useChanged() {
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setChanged(true), 100)
    return () => clearTimeout(timer)
  }, [])
  return changed
}

/** Says that a page has made its last change, two frames after it. */
function useStands(page: string, stands: boolean) {
  useEffect(() => {
    if (!stands) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => void report({ stands: page }))
    })
    return () => cancelAnimationFrame(frame)
  }, [page, stands])
}

type Look = readonly [string, CSSProperties]

const boxes: readonly Look[] = [
  ['even', { border: '2px solid #1d4ed8', borderRadius: 12, backgroundColor: '#dbeafe' }],
  ['one side', { borderBottom: '1px solid #111827', backgroundColor: '#f3f4f6' }],
  ['dashed', { border: '3px dashed #b91c1c', borderRadius: 12, backgroundColor: '#fee2e2' }],
  ['dotted', { border: '4px dotted #047857', borderRadius: 12, backgroundColor: '#d1fae5' }],
  ['widths', { borderStyle: 'solid', borderColor: '#7c3aed', borderWidth: '1px 3px 6px 10px', borderRadius: 14, backgroundColor: '#ede9fe' }],
  ['colors', { borderStyle: 'solid', borderColor: '#ef4444 #f59e0b #10b981 #3b82f6', borderWidth: 5, borderRadius: 16, backgroundColor: '#f9fafb' }],
  ['square', { borderStyle: 'solid', borderColor: '#ef4444 #f59e0b #10b981 #3b82f6', borderWidth: 5, backgroundColor: '#f9fafb' }],
  ['two sides', { borderTop: '4px solid #ef4444', borderLeft: '4px solid #3b82f6', borderRadius: 16, backgroundColor: '#e5e7eb' }],
  ['clear', { border: '8px solid rgba(17, 24, 39, 0.35)', borderRadius: 14, backgroundColor: '#fbbf24' }],
  ['circle', { border: '4px solid #111827', borderRadius: '50%', backgroundColor: '#fde68a' }],
  ['corners', { border: '3px solid #0f766e', borderRadius: '4px 12px 24px 36px', backgroundColor: '#ccfbf1' }],
  ['ellipse', { border: '3px solid #9d174d', borderRadius: '40px / 16px', backgroundColor: '#fce7f3' }],
  ['gradient', { border: '3px solid #111827', borderRadius: 14, backgroundImage: 'linear-gradient(90deg, #f472b6, #60a5fa)' }],
  ['shadow', { border: '1px solid #d1d5db', borderRadius: 14, backgroundColor: '#ffffff', boxShadow: '0 4px 10px rgba(0, 0, 0, 0.35)' }],
  ['inset', { borderRadius: 14, backgroundColor: '#e5e7eb', boxShadow: 'inset 0 3px 6px rgba(0, 0, 0, 0.5)' }],
  ['outline', { border: '2px solid #1d4ed8', borderRadius: 12, outline: '3px solid #f97316', outlineOffset: 2, backgroundColor: '#dbeafe' }],
  ['clips', { border: '3px solid #111827', borderRadius: 18, overflow: 'hidden', backgroundColor: '#ffffff' }],
  ['border', { border: '2px solid #1d4ed8', borderRadius: 12 }],
  ['ground', { borderRadius: 12, backgroundColor: '#a7f3d0' }],
  ['nothing', {}],
]
const beforeShadows: CSSProperties = { borderRadius: '30px / 9px', backgroundColor: '#fde68a', boxShadow: 'inset 0 3px 6px #ef4444, 0 1px 1px #10b981' }
const before: CSSProperties = { border: '7px double #000000', borderRadius: 3, backgroundColor: '#ffffff', boxShadow: '0 2px 4px #ef4444' }

const white: CSSProperties = { borderRadius: 14, backgroundColor: '#ffffff' }
const shadows: readonly Look[] = [
  ['two, small', { ...white, borderRadius: 8, boxShadow: '0 1px 3px rgba(0, 0, 0, 0.5), 0 1px 2px -1px rgba(0, 0, 0, 0.5)' }],
  ['circle', { ...white, borderRadius: '50%', boxShadow: '0 1px 2px rgba(0, 0, 0, 0.6)' }],
  ['pill', { ...white, borderRadius: 999, boxShadow: '0 3px 8px rgba(0, 0, 0, 0.6)' }],
  ['large', { ...white, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.8)' }],
  ['ring', { ...white, boxShadow: '0 0 0 3px #f97316' }],
  ['square ring', { backgroundColor: '#ffffff', boxShadow: '0 0 0 3px #f97316' }],
  ['wide ring', { ...white, borderRadius: 3, boxShadow: '0 0 0 5px #3b82f6' }],
  ['two rings', { ...white, boxShadow: '0 0 0 2px #ffffff, 0 0 0 5px #1d4ed8' }],
  ['clear', { borderRadius: 14, boxShadow: '0 4px 10px rgba(0, 0, 0, 0.8)' }],
  ['half clear', { borderRadius: 14, backgroundColor: 'rgba(251, 191, 36, 0.4)', boxShadow: '0 4px 10px rgba(0, 0, 0, 0.8)' }],
  ['aside', { ...white, borderRadius: 10, boxShadow: '5px 5px 0 #111827' }],
  ['aside, blurred', { ...white, borderRadius: 10, boxShadow: '-5px 4px 8px #9d174d' }],
  ['below alone', { ...white, borderRadius: 10, boxShadow: '0 9px 0 -4px #111827' }],
  ['top corners', { ...white, borderRadius: '16px 16px 0 0', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.8)' }],
  ['one corner', { ...white, borderRadius: '0 0 24px 0', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.8)' }],
  ['corners', { ...white, borderRadius: '4px 12px 24px 36px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.8)' }],
  ['ellipse', { ...white, borderRadius: '40px / 16px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.8)' }],
  ['fraction', { ...white, borderRadius: 9.5, width: 71.4, height: 39.7, boxShadow: '0 2px 5px #111827' }],
  ['inset', { ...white, boxShadow: 'inset 0 3px 6px rgba(0, 0, 0, 0.8)' }],
  ['inset ring', { ...white, boxShadow: 'inset 0 0 0 3px #1d4ed8' }],
  ['inset, square', { backgroundColor: '#ffffff', boxShadow: 'inset 6px 6px 0 #f97316' }],
  ['inset, bordered', { ...white, border: '4px solid #111827', boxShadow: 'inset 0 4px 8px #b91c1c' }],
  ['inset, uneven', { ...white, borderStyle: 'solid', borderColor: '#7c3aed', borderWidth: '1px 3px 6px 10px', boxShadow: 'inset 0 4px 8px #111827' }],
  ['in and out', { ...white, boxShadow: 'inset 0 2px 0 #f97316, 0 4px 8px rgba(0, 0, 0, 0.8)' }],
  ['nothing', { width: 0, height: 0, boxShadow: '8px 8px 6px 6px #ef4444' }],
]

/** Each look twice: as it is made, and as it comes to be from another one, which has to give the same picture. */
function Boxes({ page, looks, before }: { readonly page: string; readonly looks: readonly Look[]; readonly before: CSSProperties }) {
  const changed = useChanged()
  useStands(page, changed)
  const box = (style: CSSProperties) => (
    <div className="look-box" style={style}>
      {style.overflow === 'hidden' ? <div className="look-inside" /> : null}
    </div>
  )
  return (
    <div className="looks">
      {looks.map(([name, style]) => (
        <div className="look-pair" key={name}>
          <div className="look-boxes">
            {box(style)}
            {box(changed ? style : before)}
          </div>
          <p className="look-name">{name}</p>
        </div>
      ))}
    </div>
  )
}

const sizes = [11, 12, 13, 14, 15, 16, 17, 18, 20, 24, 28, 32]
const heights = [28, 32, 36, 37, 40, 44, 45, 48, 51]
const texts = ['1,234,567.89', 'a line far longer than the field is wide', 'مرحبا بالعالم', 'שלום 123', '漢字テスト', '😀👍🏽 ok', 'Ǻgjpq Ñ', '  two spaces  ', 'fi ffl AVA To']

/** Fields of many sizes, heights and texts, each given its text once it stands. */
function Fields() {
  const changed = useChanged()
  useStands('fields', changed)
  const field = (key: string, value: string, style: CSSProperties, disabled = false, before = 'x', placeholder?: string) => (
    <input className="look" disabled={disabled} key={key} onChange={ignore} placeholder={placeholder} style={style} type="text" value={changed ? value : before} />
  )
  return (
    <div className="looks">
      {sizes.map((fontSize) => field(`size ${fontSize}`, 'Ag 1,234.50', { fontSize }))}
      {heights.map((height) => field(`height ${height}`, `Ag of ${height}`, { height }))}
      {texts.map((text) => field(text, text, {}))}
      {field('no padding', 'no padding', { padding: 0 })}
      {field('uneven', 'uneven padding', { padding: '3px 5.5px 11px 17.3px' })}
      {field('color', 'red', { color: 'red' })}
      {field('disabled', 'disabled', {}, true)}
      {field('to the right', 'שלום 1', {}, false, 'שלום 1')}
      {field('from the right', 'after it', {}, false, 'שלום 1')}
      {field('from nothing', 'שלום 2', {}, false, '')}
      {field('beside a placeholder', 'שלום 3', {}, false, 'x', 'a name')}
      {field('emptied', '', {}, false, 'שלום 1', 'a name')}
    </div>
  )
}

/** A long form whose controls all change while its first rows show, then scrolled to its end. */
function Form() {
  const changed = useChanged()
  const [scrolled, setScrolled] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  useStands('form', scrolled)
  useEffect(() => {
    if (!changed) return
    const timer = setTimeout(() => {
      list.current?.scrollTo(0, 60 * 56)
      setScrolled(true)
    }, 300)
    return () => clearTimeout(timer)
  }, [changed])
  return (
    <div className="list" ref={list}>
      {range(60).map((at) => (
        <div className="look-row" key={at}>
          <span className="detail">{`Row ${at + 1}`}</span>
          <input aria-label={`Text ${at + 1}`} className="look" onChange={ignore} type="text" value={`${changed ? 'new' : 'old'} ${at + 1}`} />
          <input aria-label={`Switch ${at + 1}`} checked={changed} onChange={ignore} type="checkbox" />
          <input aria-label={`Slider ${at + 1}`} className="look-slider" max={100} min={0} onChange={ignore} type="range" value={changed ? 100 : 0} />
          <progress aria-label={`Progress ${at + 1}`} className="look-progress" max={100} value={changed ? 80 : 20} />
        </div>
      ))}
    </div>
  )
}

/** A long form whose last field, out of sight, a button focuses. It tells of that focus and of each text typed there. */
function Typed() {
  const changed = useChanged()
  const [text, setText] = useState<string>()
  const last = useRef<HTMLInputElement>(null)
  useStands('typed', changed)
  const type = (value: string) => {
    setText(value)
    void report({ typed: value })
  }
  return (
    <div className="list">
      <button className="page" onClick={() => last.current?.focus()} type="button">
        Go to the last field
      </button>
      {range(60).map((at) => {
        const said = `${changed ? 'new' : 'old'} ${at + 1}`
        return (
          <div className="look-row" key={at}>
            <span className="detail">{`Row ${at + 1}`}</span>
            {at < 59 ? <input aria-label={`Text ${at + 1}`} className="look" onChange={ignore} type="text" value={said} /> : null}
            {at === 59 ? <input aria-label="Text 60" className="look" onChange={({ target }) => type(target.value)} onFocus={() => void report({ focused: 'the last field' })} ref={last} type="text" value={text ?? said} /> : null}
          </div>
        )
      })}
    </div>
  )
}

export const pages: Readonly<Record<string, Page>> = {
  borders: { kind: 'looked at', View: () => <Boxes before={before} looks={boxes} page="borders" /> },
  shadows: { kind: 'looked at', View: () => <Boxes before={beforeShadows} looks={shadows} page="shadows" /> },
  fields: { kind: 'looked at', View: Fields },
  form: { kind: 'looked at', View: Form },
  typed: { kind: 'looked at', View: Typed },
  // one image whose src goes between two photographs, then between two drawings
  swap: { kind: 'changed', steps: 24, pause: 250, View: ({ step }) => <img alt="" className="look-picture" src={photo(odd(step) ? 1 : 2)} /> },
  'swap-drawing': { kind: 'changed', steps: 24, pause: 250, View: ({ step }) => <img alt="" className="look-picture" src={drawing(odd(step) ? 1 : 2)} /> },
}
