import './hosts.css'
import { useRouter } from 'one'
import { Android } from 'one/android'
import { useEffect, useRef, useState, type ReactNode } from 'react'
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
const ignore = () => {}

/** Goes up by one every 400 ms until it is `last`, and says that the page has made its last change half a second after. */
function useSteps(page: string, last: number) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => (step < last ? setStep(step + 1) : void report({ stands: page })), step < last ? 400 : 500)
    return () => clearTimeout(timer)
  }, [last, page, step])
  return step
}

const lines = (count: number) =>
  range(count).map((at) => (
    <p className="host-line" key={at}>
      {`Line ${at + 1}`}
    </p>
  ))

/**
 * The platform's own views below a box that takes another height: a card whose content grows and asks for room by itself, a
 * web view, a choice, a date, a slider, a switch and a text field.
 */
function Hosts() {
  const step = useSteps('hosts', 4)
  return (
    <div className="hosts">
      <div className="host-box" style={{ height: 8 + step * 10 }} />
      <Android.Card composeStyle={{ padding: 12 }}>
        <Android.Column spacing={4}>
          {range(1 + step).map((at) => (
            <Android.Text key={at} text={`Row ${at + 1}`} />
          ))}
        </Android.Column>
      </Android.Card>
      <iframe className="host-web" srcDoc="<body style='margin:0;background:#fde68a;font:16px sans-serif'><p style='margin:12px'>A page of its own</p></body>" title="web" />
      <div className="host-row">
        <select defaultValue="b">
          <option value="a">First</option>
          <option value="b">Second</option>
        </select>
        <input aria-label="date" onChange={ignore} type="date" value="2026-12-25" />
      </div>
      <div className="host-row">
        <input aria-label="slider" max={100} min={0} onChange={ignore} type="range" value={step * 25} />
        <input aria-label="switch" checked={step % 2 === 0} onChange={ignore} type="checkbox" />
        <input aria-label="text" className="host-field" onChange={ignore} type="text" value={`text ${step}`} />
      </div>
      <div className="host-scroller">{lines(4 + step * 4)}</div>
      <p className="host-line">Below them all</p>
    </div>
  )
}

/** A popover whose content grows once it shows, below a box that moves what it hangs from. */
function Popover() {
  const step = useSteps('popover', 3)
  const opens = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (step === 1) opens.current?.click()
  }, [step])
  return (
    <div className="hosts">
      <div className="host-box" style={{ height: 8 + step * 10 }} />
      <button popoverTarget="grows" popoverTargetAction="show" ref={opens} type="button">
        Show it
      </button>
      <div className="host-popover" id="grows" popover="manual">
        {lines(1 + step)}
      </div>
      <p className="host-line">Beside it</p>
    </div>
  )
}

/** A dialog whose content grows once it shows. */
function Dialog() {
  const step = useSteps('dialog', 3)
  const shown = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (step === 1) shown.current?.showModal()
  }, [step])
  return (
    <div className="hosts">
      <dialog className="host-dialog" ref={shown}>
        {lines(1 + step)}
      </dialog>
      <p className="host-line">Behind it</p>
    </div>
  )
}

/** A list scrolled to its end that then loses most of its rows, so the platform holds it at its new end. */
function Shorter() {
  const step = useSteps('shorter', 3)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (step === 1) list.current?.scrollTo(0, 100_000)
  }, [step])
  return (
    <div className="host-scroller host-tall" ref={list}>
      {lines(step < 2 ? 200 : 40)}
    </div>
  )
}

const words = 'These words fill three whole lines of the ground they stand on, one beside another, up to its end'

/** Two texts to select, one laid out in a block and one that is a flex container's own, above a ground with no text. */
function Marked() {
  useSteps('marked', 1)
  return (
    <div className="hosts">
      <p className="host-words host-block">{words}</p>
      <div className="host-words host-alone">{words}</div>
      <div className="host-beside" />
    </div>
  )
}

/** Goes to another screen of the stack and back, twice. */
function Screens({ onCommit }: { readonly onCommit: () => void }) {
  const router = useRouter()
  useEffect(() => {
    let turn = 0
    const timer = setInterval(() => {
      if (turn % 2 === 0) router.push('/pushed')
      else router.back()
      turn += 1
      onCommit()
      if (turn === 4) clearInterval(timer)
    }, 900)
    return () => clearInterval(timer)
  }, [onCommit, router])
  return <div className="hosts">{lines(12)}</div>
}

export const pages: Readonly<Record<string, Page>> = {
  hosts: { kind: 'looked at', View: Hosts },
  popover: { kind: 'looked at', View: Popover },
  dialog: { kind: 'looked at', View: Dialog },
  shorter: { kind: 'looked at', View: Shorter },
  marked: { kind: 'looked at', View: Marked },
  screens: { kind: 'its own', View: Screens },
}
