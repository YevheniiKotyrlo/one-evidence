import './states.css'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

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

/** A script checks every box, as "select all" does, and a row is taller while its box is checked. */
function Choices({ count, step }: { readonly count: number; readonly step: number }) {
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  useLayoutEffect(() => {
    for (const box of boxes.current) if (box) box.checked = step % 2 === 1
  }, [step])
  return (
    <div className="choices">
      {range(count).map((at) => (
        <label className="choice" key={at}>
          <input ref={(box) => void (boxes.current[at] = box)} type="checkbox" />
          <span>{`Choice ${at + 1}`}</span>
        </label>
      ))}
    </div>
  )
}

export const pages: Readonly<Record<string, Page>> = {
  'checked-by-a-script': { kind: 'changed', steps: 12, pause: 600, View: ({ step }) => <Choices count={80} step={step} /> },
}
