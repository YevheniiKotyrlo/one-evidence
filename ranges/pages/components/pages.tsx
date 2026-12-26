import './ranges.css'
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
// the width ranges.css gives the issue's thumb
const THUMB = 48

/** A slider for each way a page draws its parts, and the box that changes the rules of some. */
const ranges = (name: string, turns: boolean) =>
  function Ranges() {
    const dark = useRef<HTMLInputElement>(null)
    const issue = useRef<HTMLInputElement>(null)
    useEffect(() => {
      const turned = setTimeout(() => {
        if (turns && dark.current) dark.current.checked = true
      }, SETTLED_MS)
      const stands = setTimeout(() => {
        const box = issue.current?.getBoundingClientRect()
        const drag = box && { center: box.left + box.width / 2, bottom: box.bottom, travel: box.width - THUMB, pixelRatio: devicePixelRatio }
        void report({ stands: name, drag })
      }, 2 * SETTLED_MS)
      return () => {
        clearTimeout(turned)
        clearTimeout(stands)
      }
    }, [])
    return (
      <form className="ranges">
        <input className="dark" ref={dark} type="checkbox" />
        <input aria-label="The platform's" className="range tinted" type="range" />
        <input
          aria-label="The issue's"
          className="range track thumb"
          defaultValue={50}
          onChange={({ currentTarget }) => void report({ slid: Number(currentTarget.value) })}
          ref={issue}
          type="range"
        />
        <input aria-label="At its start" className="range track thumb" defaultValue={0} type="range" />
        <input aria-label="At its end" className="range track thumb tinted" defaultValue={100} type="range" />
        <input aria-label="A ring" className="range track ringed" type="range" />
        <input aria-label="A track alone" className="range track" type="range" />
        <input aria-label="A thumb alone" className="range tinted square" type="range" />
        <input aria-label="No thumb" className="range track none" type="range" />
        <input aria-label="A late thumb" className="range track late" type="range" />
        <input aria-label="A track that leaves" className="range track thumb leaving" type="range" />
      </form>
    )
  }

export const pages: Readonly<Record<string, Page>> = {
  ranges: { kind: 'looked at', View: ranges('ranges', false) },
  'ranges-turned': { kind: 'looked at', View: ranges('ranges-turned', true) },
}
