import type { ReactNode } from 'react'
import { Mover, Slow } from './slow'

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

/** A box that moves in every frame, above renders of 20 ms each. */
const late = (renders: (step: number) => number): Page => ({
  kind: 'played',
  slow: true,
  View: ({ step }) => (
    <div>
      <Mover step={step} />
      {range(renders(step)).map((at) => (
        <Slow key={at} step={step} />
      ))}
    </div>
  ),
})

export const pages: Record<string, Page> = {
  'late-20': late(() => 1),
  'late-40': late(() => 2),
  // four frames of every hundred are late, one after the other
  'late-in-a-row': late((step) => (step % 100 < 4 ? 1 : 0)),
}
