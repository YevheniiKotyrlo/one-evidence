import './lifted.css'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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

const PURPLE = [102, 51, 153]
/** What the box a look is about is found by. */
const Box = ({ place = '' }: { readonly place?: string }) => <div className={`lifted-box lifted-target ${place}`} />

/** Boxes in plain sight whose parent has no room of its own, or stands far from them. */
const shapes: Readonly<Record<string, (shown: boolean) => ReactNode>> = {
  'by itself': () => <Box place="lifted-positioned" />,
  'in contents, plain': () => <div className="lifted-contents"><Box /></div>,
  'in contents': () => <div className="lifted-contents"><Box place="lifted-positioned" /></div>,
  'in contents, z-index': () => <div className="lifted-contents"><Box place="lifted-ordered" /></div>,
  'in contents, isolated': () => <div className="lifted-contents"><Box place="lifted-isolated" /></div>,
  'in contents, see-through': () => <div className="lifted-contents"><Box place="lifted-see-through" /></div>,
  'in contents, moved': () => <div className="lifted-contents"><Box place="lifted-shifted" /></div>,
  'in contents, filtered': () => <div className="lifted-contents"><Box place="lifted-filtered" /></div>,
  'in contents twice': () => <div className="lifted-contents"><div className="lifted-contents" /><div className="lifted-contents"><Box place="lifted-positioned" /></div></div>,
  'in contents, sticky': () => <div className="lifted-contents"><Box place="lifted-sticky" /></div>,
  'no height': () => <div className="lifted-flat"><Box place="lifted-positioned" /></div>,
  'no width': () => <div className="lifted-thin"><Box place="lifted-positioned" /></div>,
  'no height, absolute': () => <div className="lifted-block"><Box place="lifted-absolute" /></div>,
  'no height, moved': () => <div className="lifted-moved"><Box place="lifted-absolute" /></div>,
  'shown later': (shown) => <div className={shown ? 'lifted-contents' : 'lifted-none'}><Box place="lifted-positioned" /></div>,
  'added later': (shown) => <div className="lifted-contents">{shown ? <Box place="lifted-positioned" /> : null}</div>,
  'positioned later': (shown) => <div className="lifted-contents"><Box place={shown ? 'lifted-positioned' : ''} /></div>,
  'scrolls sideways': () => (
    <div className="lifted-contents">
      <div className="lifted-sideways lifted-positioned">
        <div className="lifted-wide"><div className="lifted-contents"><Box place="lifted-positioned" /></div></div>
      </div>
    </div>
  ),
  'from right to left': () => (
    <div className="lifted-contents">
      <div className="lifted-sideways lifted-positioned" dir="rtl">
        <div className="lifted-wide"><div className="lifted-contents"><Box place="lifted-positioned" /></div></div>
      </div>
    </div>
  ),
  // a table that scrolls both ways
  'scrolls both ways': () => (
    <div className="lifted-contents">
      <div className="lifted-positioned">
        <div className="lifted-both lifted-target"><div className="lifted-large" /></div>
      </div>
    </div>
  ),
}

/** Shows a box of the top layer once the page stands. */
function Opens({ popover }: { readonly popover: string }) {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => button.current?.click(), [])
  return <button className="lifted-opens" popoverTarget={popover} popoverTargetAction="show" ref={button} type="button" />
}

/** The shapes, scrolled to the end and back, and 200 rows far below that hold a bar at the screen's foot and a box that reaches up. */
function Shapes({ page }: { readonly page: string }) {
  const [step, setStep] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  // an open popover stands in the top layer, below no scroller
  const near = useRef<HTMLDivElement>(null)
  const reaching = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const far = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (step < 3) {
        if (step > 0) scroller.current?.scrollTo(0, step === 1 ? 100_000 : 0)
        setStep(step + 1)
        return
      }
      const ratio = window.devicePixelRatio
      const pairs = [...(scroller.current?.querySelectorAll('.lifted-pair') ?? [])]
      const targets: Readonly<Record<string, Element | null | undefined>> = {
        ...Object.fromEntries(Object.keys(shapes).map((name, index) => [name, pairs[index]?.querySelector('.lifted-target')])),
        'a popover in contents': near.current,
        'reaches up from far below': reaching.current,
        'fixed, from far below': bar.current,
        'a popover from far below': far.current,
      }
      const lost = Object.keys(targets).filter((name) => !targets[name])
      if (lost.length > 0) return void report({ failed: `${pairs.length} pairs, and no box for ${lost.join(', ')}` })
      for (const [name, target] of Object.entries(targets)) {
        if (!target) continue
        const { left, top } = target.getBoundingClientRect()
        void report({ look: name, seen: [{ at: [left + 24, top + 20, 1, 1].map((value) => Math.round(value * ratio)), color: PURPLE, none: false }] })
      }
      void report({ stands: page })
    }, step === 3 ? 1200 : 500)
    return () => clearTimeout(timer)
  }, [page, step])
  return (
    <div className="lifted" ref={scroller}>
      <div className="lifted-shapes">
        {Object.entries(shapes).map(([name, look]) => (
          <div className="lifted-pair" key={name}>
            {look(step > 0)}
            <p className="lifted-name">{name}</p>
          </div>
        ))}
      </div>
      <div className="lifted-contents">
        <div className="lifted-box lifted-target lifted-popover lifted-popover-near" id="near" popover="manual" ref={near} />
      </div>
      <div className="lifted-room">
        <Opens popover="near" />
        <Opens popover="far" />
      </div>
      <section>
        <div className="lifted-reaching">
          <div className="lifted-box lifted-target" ref={reaching} style={{ position: 'absolute', top: -2920, left: 0 }} />
        </div>
        {range(200).map((row) => (
          <p className="lifted-row" key={row}>{`Row ${row + 1}`}</p>
        ))}
        <div className="lifted-box lifted-target lifted-bar" ref={bar} />
        <div className="lifted-contents">
          <div className="lifted-box lifted-target lifted-popover" id="far" popover="manual" ref={far} />
        </div>
      </section>
    </div>
  )
}

const badged = (count: number) =>
  range(count).map((at) => (
    <div className="lifted-line lifted-badged" key={at}>
      <p>{`Row ${at + 1}`}</p>
      <div className="lifted-badge" />
    </div>
  ))
const manyBadged = badged(400)
const sixtyBadged = badged(60)
const crowd = range(600).map((at) => <div className="lifted-cell" key={at} />)
// up to `most` and down again, `by` a step
const swing = (step: number, by: number, most: number) => most - Math.abs(most - ((step * by) % (2 * most)))

/** 60 such rows, scrolled 12 px a step. */
function Scrolled({ step }: { readonly step: number }) {
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => void list.current?.scrollTo(0, swing(step, 12, 3240)), [step])
  return <div className="lifted-list" ref={list}>{sixtyBadged}</div>
}

export const pages: Readonly<Record<string, Page>> = {
  lifted: { kind: 'looked at', View: () => <Shapes page="lifted" /> },
  // rows that each hold a badge, which is painted beside them: they come and go, stand below a box that moves, and scroll
  badges: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="lifted-list">{step % 2 === 1 && badged(120)}</div> },
  'badges-stand': { kind: 'played', View: ({ step }) => <><div className="lifted-box" style={{ transform: `translateX(${step % 240}px)` }} /><div className="lifted-list">{manyBadged}</div></> },
  // 600 positioned boxes in sight, which are all painted by their scroller, below a box that moves
  crowd: { kind: 'played', View: ({ step }) => <><div className="lifted-box" style={{ transform: `translateX(${step % 240}px)` }} /><div className="lifted-crowd">{crowd}</div></> },
  'badges-scroll': { kind: 'played', View: Scrolled },
  'badges-thousand': { kind: 'looked at', View: () => <div className="lifted-list">{badged(1000)}</div> },
  'badges-still': { kind: 'looked at', View: () => <div className="lifted-list">{badged(120)}</div> },
}
