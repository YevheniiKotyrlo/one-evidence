import './painted.css'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { late } from './late'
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

type Color = readonly [red: number, green: number, blue: number]
/** What a browser draws in a part of a box, in points from its top left corner: some of a color, or none of it. */
type Seen = readonly [left: number, top: number, width: number, height: number, color: Color, none?: 'none']
type Holds = 'box' | 'image' | 'text' | 'letters' | 'child' | 'scroller' | 'field' | 'choice'
interface Look {
  readonly name: string
  readonly style: CSSProperties
  /** What the look comes from in the second box, where that is not the look all others come from. */
  readonly from?: CSSProperties
  readonly holds?: Holds
  readonly seen: readonly Seen[]
}

const white: Color = [255, 255, 255]
const purple: Color = [102, 51, 153]
const red: Color = [255, 0, 0]
const blue: Color = [0, 0, 255]
const gray: Color = [128, 128, 128]
const at = (x: number, y: number, color: Color): Seen => [x, y, 1, 1, color]
const leftHalf = [at(12, 20, purple), at(36, 20, white)]

const filled: CSSProperties = { backgroundColor: '#663399' }
// a picture of two pixels, the left one black and the right one clear
const half = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAD0lEQVR42mNgYGD4D8QMAAUEAQAJfvTVAAAAAElFTkSuQmCC'
// one of a single purple pixel
const purplePixel = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="40"%3E%3Crect width="48" height="40" fill="%23663399"/%3E%3C/svg%3E'
const toTheRight = 'linear-gradient(to right, black 50%, transparent 50%)'
const toTheFoot = 'linear-gradient(black 50%, transparent 50%)'

/** Looks that a clip or a mask cuts. */
const cuts: readonly Look[] = [
  { name: 'plain', style: filled, seen: [at(12, 20, purple), at(36, 20, purple)] },
  { name: 'inset()', style: { ...filled, clipPath: 'inset(0 24px 0 0)' }, seen: leftHalf },
  { name: 'inset() round', style: { ...filled, clipPath: 'inset(4px round 14px)' }, seen: [at(24, 20, purple), at(5, 5, white), at(24, 2, white)] },
  { name: 'inset() outside', style: { ...filled, boxShadow: '0 0 0 5px red', clipPath: 'inset(0 -5px)' }, seen: [at(24, 20, purple), at(-3, 20, red), at(24, -3, white)] },
  { name: 'polygon()', style: { ...filled, clipPath: 'polygon(0 0, 50% 0, 50% 100%, 0 100%)' }, seen: leftHalf },
  { name: 'circle()', style: { ...filled, clipPath: 'circle(10px at 12px 20px)' }, seen: [...leftHalf, at(3, 3, white)] },
  { name: 'path()', style: { ...filled, clipPath: "path('M 0 0 H 24 V 40 H 0 Z')" }, seen: leftHalf },
  { name: 'a clipped child', style: { clipPath: 'inset(0 24px 0 0)' }, holds: 'child', seen: leftHalf },
  { name: 'hidden, its child', style: { paddingTop: 8, backgroundColor: 'red', visibility: 'hidden', clipPath: 'inset(0 24px 0 0)' }, holds: 'child', seen: [...leftHalf, at(12, 4, white)] },
  { name: 'a clipped text', style: { ...filled, color: 'white', clipPath: 'inset(0 24px 0 0)' }, holds: 'text', seen: [at(12, 36, purple), at(36, 36, white)] },
  { name: 'a clipped image', style: { clipPath: 'inset(0 24px 0 0)' }, holds: 'image', seen: leftHalf },
  { name: 'a clipped scroller', style: { ...filled, overflow: 'auto', clipPath: 'inset(0 24px 0 0)' }, holds: 'scroller', seen: leftHalf },
  { name: 'blurred, clipped', style: { ...filled, filter: 'blur(3px)', clipPath: 'inset(0 24px 0 0)' }, seen: [at(18, 20, purple), at(28, 20, white)] },
  { name: 'mask', style: { ...filled, maskImage: toTheRight }, seen: leftHalf },
  { name: 'half a mask', style: { backgroundColor: 'black', maskImage: 'linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5))' }, seen: [at(24, 20, gray)] },
  { name: 'mask, a picture', style: { ...filled, maskImage: `url(${half})`, maskSize: '100% 100%', imageRendering: 'pixelated' }, seen: [at(6, 20, purple), at(42, 20, white)] },
  { name: 'mask, an image', style: { maskImage: toTheRight }, holds: 'image', seen: leftHalf },
  { name: 'masked, clipped', style: { ...filled, maskImage: toTheRight, clipPath: 'inset(0 0 20px 0)' }, seen: [at(12, 10, purple), at(36, 10, white), at(12, 30, white)] },
  { name: 'a radial mask', style: { ...filled, maskImage: 'radial-gradient(circle 14px at center, black 95%, transparent)' }, seen: [at(24, 20, purple), at(4, 20, white)] },
  { name: 'a conic mask', style: { ...filled, maskImage: 'conic-gradient(black 50%, transparent 50%)' }, seen: [at(36, 20, purple), at(12, 20, white)] },
  { name: 'masks that intersect', style: { ...filled, maskImage: `${toTheRight}, ${toTheFoot}`, maskComposite: 'intersect' }, seen: [at(12, 10, purple), at(36, 10, white), at(12, 30, white)] },
  { name: 'masks that exclude', style: { ...filled, maskImage: `${toTheRight}, ${toTheFoot}`, maskComposite: 'exclude' }, seen: [at(12, 10, white), at(36, 10, purple), at(12, 30, purple), at(36, 30, white)] },
  { name: 'a mask that repeats', style: { ...filled, maskImage: toTheRight, maskSize: '24px 100%' }, seen: [at(6, 20, purple), at(18, 20, white), at(30, 20, purple), at(42, 20, white)] },
  { name: 'blurred, masked', style: { ...filled, filter: 'blur(3px)', maskImage: toTheRight }, seen: [at(18, 20, purple), at(28, 20, white)] },
  { name: 'hidden by a clip', style: { ...filled, clipPath: 'inset(50%)' }, holds: 'text', seen: [at(24, 20, white), at(8, 8, white)] },
  { name: 'a clipped field', style: { ...filled, clipPath: 'inset(0 24px 0 0)' }, holds: 'field', seen: [at(12, 34, purple), at(36, 34, white)] },
  { name: 'a field, hidden so', style: { ...filled, clipPath: 'inset(50%)' }, holds: 'field', seen: [at(24, 34, white), at(8, 34, white)] },
]
/** Looks of a background and of a border. */
const grounds: readonly Look[] = [
  { name: 'text, a gradient', style: { color: 'transparent', backgroundImage: 'linear-gradient(red, red)', backgroundClip: 'text' }, holds: 'letters', seen: [[0, 0, 48, 40, red], [0, 0, 48, 40, white], [0, 0, 3, 3, red, 'none']] },
  { name: 'text, a color', style: { color: 'transparent', backgroundColor: 'red', backgroundClip: 'text' }, holds: 'letters', seen: [[0, 0, 48, 40, red], [0, 0, 48, 40, white], [0, 0, 3, 3, red, 'none']] },
  { name: 'border-area', style: { border: '6px dashed transparent', background: 'linear-gradient(red, red) border-area' }, seen: [[0, 1, 48, 4, red], [0, 1, 48, 4, white], at(24, 20, white)] },
  { name: 'border-image', style: { ...filled, border: '8px solid black', borderImage: 'linear-gradient(red, blue) 1' }, seen: [at(24, 1, [242, 0, 13]), at(24, 38, [13, 0, 242]), at(24, 20, purple)] },
  { name: 'border-image, fill', style: { border: '8px solid black', borderImage: `url(${JSON.stringify(purplePixel)}) 1 fill` }, seen: [at(24, 2, purple), at(24, 20, purple)] },
  { name: 'blend mode', style: { backgroundImage: 'linear-gradient(yellow, yellow), linear-gradient(cyan, cyan)', backgroundBlendMode: 'multiply' }, seen: [at(24, 20, [0, 255, 0])] },
  { name: 'padding-box, a color', style: { border: '6px solid rgba(0, 0, 0, 0.5)', backgroundColor: 'red', backgroundClip: 'padding-box' }, seen: [at(3, 20, gray), at(24, 20, red)] },
  { name: 'padding-box, round', style: { border: '6px solid transparent', borderRadius: 16, backgroundImage: 'linear-gradient(red, red)', backgroundClip: 'padding-box' }, seen: [at(24, 20, red), at(3, 20, white), at(7, 7, white)] },
  { name: 'content-box, a color', style: { padding: 8, backgroundColor: 'red', backgroundClip: 'content-box' }, seen: [at(4, 20, white), at(24, 20, red)] },
  { name: 'text over an image', style: { color: 'transparent', backgroundImage: 'linear-gradient(blue, blue), linear-gradient(red, red)', backgroundSize: '100% 50%, 100% 100%', backgroundRepeat: 'no-repeat', backgroundClip: 'text' }, holds: 'letters', seen: [[0, 0, 48, 20, blue], [0, 20, 48, 20, red], [0, 0, 3, 3, blue, 'none']] },
]
const cyan: Color = [0, 255, 255]
const inRed: CSSProperties = { backgroundColor: 'red' }
/** Where a background ends inside its box, layers that blend, and a blur that a clip or a mask cuts after it. */
const insides: readonly Look[] = [
  { name: 'padding-box, a color', style: { ...inRed, border: '6px solid rgba(0, 0, 0, 0.5)', backgroundClip: 'padding-box' }, seen: [at(3, 20, gray), at(24, 20, red)] },
  { name: 'padding-box, round', style: { ...inRed, border: '6px solid transparent', borderRadius: 16, backgroundClip: 'padding-box' }, seen: [at(24, 20, red), at(3, 20, white), at(7, 7, white)] },
  { name: 'a gradient, round', style: { border: '6px solid transparent', borderRadius: 16, backgroundImage: 'linear-gradient(red, red)', backgroundClip: 'padding-box' }, seen: [at(24, 20, red), at(3, 20, white), at(7, 7, white)] },
  { name: 'a color, from none', style: { ...inRed, border: '6px solid transparent', backgroundClip: 'padding-box' }, from: { border: '6px solid transparent', backgroundClip: 'padding-box' }, seen: [at(3, 20, white), at(24, 20, red)] },
  { name: 'content-box, a color', style: { ...inRed, padding: 8, backgroundClip: 'content-box' }, seen: [at(4, 20, white), at(24, 20, red)] },
  { name: 'content-box, round', style: { ...inRed, padding: 8, borderRadius: 16, backgroundClip: 'content-box' }, seen: [at(4, 20, white), at(24, 20, red), at(9, 9, white)] },
  { name: 'layers that multiply', style: { backgroundImage: 'linear-gradient(yellow, yellow), linear-gradient(cyan, cyan)', backgroundBlendMode: 'multiply' }, seen: [at(24, 20, [0, 255, 0])] },
  { name: 'blurred, clipped', style: { ...filled, filter: 'blur(3px)', clipPath: 'inset(0 24px 0 0)' }, seen: [at(22, 20, purple), at(25, 20, white)] },
  { name: 'blurred, masked', style: { ...filled, filter: 'blur(3px)', maskImage: toTheRight }, seen: [at(22, 20, purple), at(25, 20, white)] },
  { name: 'round layers that multiply', style: { borderRadius: 20, backgroundImage: 'linear-gradient(yellow, yellow), linear-gradient(cyan, cyan)', backgroundBlendMode: 'multiply' }, seen: [at(24, 20, [0, 255, 0]), at(2, 2, white)] },
  { name: 'blurred, in a clip far larger', style: { ...filled, filter: 'blur(3px)', clipPath: 'circle(200vmax)' }, seen: [at(24, 20, purple)] },
  // no line shows between an opaque border and the color inside it
  { name: 'padding-box, a round border', style: { ...inRed, border: '6px solid red', borderRadius: 16, backgroundClip: 'padding-box' }, seen: [at(24, 20, red), [8, 8, 2, 2, [255, 72, 72], 'none']] },
  // half of the color is left at its edge
  { name: 'a blurred choice, clipped', style: { ...filled, border: 0, filter: 'blur(6px)', clipPath: 'inset(0)' }, holds: 'choice', seen: [at(0, 20, [178, 153, 204])] },
]
/** A picture that multiplies the color below it. */
const lateLayers: readonly Look[] = [
  { name: 'a late layer', style: { backgroundImage: `url(${late}), linear-gradient(cyan, cyan)`, backgroundSize: '100% 100%', backgroundBlendMode: 'multiply' }, seen: [at(6, 20, [0, 0, 0]), at(42, 20, cyan)] },
]
/** The same picture behind a box and as its mask. */
const lates: readonly Look[] = [
  { name: 'a late picture', style: { backgroundImage: `url(${late})`, backgroundSize: '100% 100%' }, seen: [at(6, 20, [0, 0, 0]), at(42, 20, white)] },
  { name: 'a late mask', style: { ...filled, maskImage: `url(${late})`, maskSize: '100% 100%' }, seen: [at(6, 20, purple), at(42, 20, white)] },
]
// what a look comes from, which holds a clip, a mask and a picture of its own
const before: CSSProperties = { ...filled, border: '3px solid #111827', clipPath: 'circle(30%)', maskImage: 'linear-gradient(transparent, black)', borderImage: 'linear-gradient(blue, red) 1' }

function Painted({ holds = 'box', style }: { readonly holds?: Holds | undefined; readonly style: CSSProperties }) {
  if (holds === 'image') return <img alt="" className="painted-box" src={purplePixel} style={style} />
  if (holds === 'text') return <p className="painted-box" style={style}>a</p>
  if (holds === 'choice') return <select aria-label="Choice" className="painted-box" style={style} />
  if (holds === 'field') return <input aria-label="Field" className="painted-box painted-field" style={style} type="text" />
  return (
    <div className="painted-box" style={style}>
      {holds === 'child' ? <div className="painted-inside" style={{ visibility: 'visible' }} /> : null}
      {holds === 'letters' ? <p className="painted-title">HH</p> : null}
      {holds === 'scroller' ? <p className="painted-name">in it</p> : null}
    </div>
  )
}

/** Each look twice: as it is made, and as it comes to be from another one. Says where on the screen which color has to be. */
function Looks({ looks, page }: { readonly looks: readonly Look[]; readonly page: string }) {
  const [changed, setChanged] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const timer = setTimeout(() => setChanged(true), 400)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!changed) return
    // a picture in a mask is decoded beside the page
    const timer = setTimeout(() => {
      const ratio = window.devicePixelRatio
      const boxes = [...(list.current?.querySelectorAll('.painted-boxes') ?? [])].flatMap((pair) => [...pair.children])
      // a line a box, since android cuts a logged line at 4000 letters
      boxes.forEach((box, index) => {
        const look = looks[index >> 1]
        const { left, top } = box.getBoundingClientRect()
        const seen = (look?.seen ?? []).map(([x, y, width, height, color, none]) => ({
          at: [left + x, top + y, width, height].map((value) => Math.round(value * ratio)),
          color,
          none: none !== undefined,
        }))
        void report({ look: `${look?.name}${index % 2 ? ', changed to' : ''}`, seen })
      })
      void report({ stands: page })
    }, 1200)
    return () => clearTimeout(timer)
  }, [changed, looks, page])
  return (
    <div className="painted" ref={list}>
      {looks.map(({ from = before, holds, name, style }) => (
        <div className="painted-pair" key={name}>
          <div className="painted-boxes">
            <Painted holds={holds} style={style} />
            <Painted holds={holds} style={changed ? style : { ...from, ...(holds === 'letters' ? { color: 'black' } : {}) }} />
          </div>
          <p className="painted-name">{name}</p>
        </div>
      ))}
    </div>
  )
}

/** Boxes that come into a page that stands, so they are drawn before their picture is decoded. */
const coming = (page: string, looks: readonly Look[]): Page => ({
  kind: 'looked at',
  View: function Coming() {
    const [stands, setStands] = useState(false)
    useEffect(() => {
      const timer = setTimeout(() => setStands(true), 600)
      return () => clearTimeout(timer)
    }, [])
    return stands ? <Looks looks={looks} page={page} /> : null
  },
})

/** The same looks in a scroller, whose surface the core's painter draws. A control would give it views again. */
const scrolled = (page: string, all: readonly Look[]): Page => {
  const looks = all.filter(({ holds }) => holds !== 'field' && holds !== 'choice')
  return {
    kind: 'looked at',
    View: () => (
      <div className="painted-scroller">
        <Looks looks={looks} page={page} />
        <div className="painted-room" />
      </div>
    ),
  }
}

const labelled = (label: string) =>
  range(200).map((index) => (
    <div className="painted-row" key={index}>
      <p className="painted-text">{`Row ${index + 1}`}</p>
      <button className="painted-button" type="button">
        <span className="painted-hidden">{`${label} row ${index + 1}`}</span>
      </button>
    </div>
  ))
const avatars = range(40).map((index) => (
  <div className="painted-row" key={index}>
    <img alt="" className="painted-avatar" src={purplePixel} />
    <p className="painted-text">{`Person ${index + 1}`}</p>
  </div>
))
const plain = range(40).map((index) => (
  <div className="painted-row" key={index}>
    <p className="painted-text">{`Row ${index + 1}`}</p>
  </div>
))

const swing = (step: number) => Math.round(20 + 18 * Math.sin(step / 20))
const twelve = (look: (step: number, index: number) => CSSProperties, inside?: ReactNode): View =>
  function Twelve({ step }) {
    return (
      <div className="painted">
        {range(12).map((index) => (
          <div className="painted-box" key={index} style={look(step, index)}>
            {inside}
          </div>
        ))}
      </div>
    )
  }

export const pages: Readonly<Record<string, Page>> = {
  cuts: { kind: 'looked at', View: () => <Looks looks={cuts} page="cuts" /> },
  grounds: { kind: 'looked at', View: () => <Looks looks={grounds} page="grounds" /> },
  late: coming('late', lates),
  insides: { kind: 'looked at', View: () => <Looks looks={insides} page="insides" /> },
  'late-layers': coming('late-layers', lateLayers),
  'cuts-scrolled': scrolled('cuts-scrolled', cuts),
  'grounds-scrolled': scrolled('grounds-scrolled', grounds),
  'insides-scrolled': scrolled('insides-scrolled', insides),
  // 200 rows whose button has a label for a screen reader alone, as they come and go, as their labels change and as they stand
  labels: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="painted-list">{step % 2 === 1 && labelled('Open')}</div> },
  'labels-change': { kind: 'changed', steps: 12, pause: 300, View: ({ step }) => <div className="painted-list">{labelled(step % 2 === 1 ? 'Open' : 'Close')}</div> },
  'labels-still': { kind: 'looked at', View: () => <div className="painted-list">{labelled('Open')}</div> },
  // 40 rows with a picture cut to a circle by its clip-path
  avatars: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="painted-list">{step % 2 === 1 && avatars}</div> },
  'avatars-still': { kind: 'looked at', View: () => <div className="painted-list">{avatars}</div> },
  // a mask as large as the screen, over rows that move under it and over rows that stand
  'mask-over-moving': { kind: 'played', View: ({ step }) => <div className="painted-screen"><div style={{ transform: `translateY(${-swing(step) * 10}px)` }}>{plain}</div></div> },
  // the same mask over rows that stand, below a box that moves
  'mask-beside-moving': { kind: 'played', View: ({ step }) => <><div className="painted-box" style={{ ...filled, transform: `translateX(${swing(step) * 6}px)` }} /><div className="painted-screen">{plain}</div></> },
  'mask-still': { kind: 'looked at', View: () => <div className="painted-screen">{plain}</div> },
  'clip-moves': { kind: 'played', View: twelve((step, index) => ({ ...filled, clipPath: `inset(0 ${swing(step + index * 5)}px 0 0)` })) },
  // 60 boxes whose color ends at their padding, and takes another value in every frame
  'edges-tinted': {
    kind: 'played',
    View: ({ step }) => (
      <div className="painted">
        {range(60).map((index) => (
          <div className="painted-box" key={index} style={{ border: '4px solid transparent', backgroundColor: `rgb(${(step * 3 + index * 7) % 256}, 80, 160)`, backgroundClip: 'padding-box' }} />
        ))}
      </div>
    ),
  },
  // 60 boxes whose color ends at their padding, and whose border takes another color in every frame
  'edges-bordered': {
    kind: 'played',
    View: ({ step }) => (
      <div className="painted">
        {range(60).map((index) => (
          <div className="painted-box" key={index} style={{ ...filled, border: `4px solid rgb(${(step * 3 + index * 7) % 256}, 80, 160)`, backgroundClip: 'padding-box' }} />
        ))}
      </div>
    ),
  },
  // twelve blurred boxes whose clip and color change in every frame
  'blurs-cut': { kind: 'played', View: twelve((step, index) => ({ backgroundColor: `rgb(${(step * 3 + index * 7) % 256}, 80, 160)`, clipPath: `inset(0 ${swing(step + index * 5)}px 0 0)`, filter: 'blur(3px)' })) },
  // a box as large as the screen whose two layers blend with a color that changes in every frame
  'blends-tinted': {
    kind: 'played',
    View: ({ step }) => (
      <div style={{ height: 640, backgroundBlendMode: 'multiply, screen', backgroundColor: `rgb(${(step * 3) % 256}, 80, 160)`, backgroundImage: 'linear-gradient(yellow, cyan), linear-gradient(90deg, red, blue)' }} />
    ),
  },
  'mask-fades': { kind: 'played', View: twelve((step, index) => ({ ...filled, maskImage: toTheRight, opacity: swing(step + index * 5) / 40 })) },
  'text-shines': {
    kind: 'played',
    View: twelve(
      (step) => ({ color: 'transparent', backgroundImage: 'linear-gradient(90deg, red, blue, red)', backgroundSize: '200% 100%', backgroundPosition: `${swing(step) * 2}% 0`, backgroundClip: 'text' }),
      <p className="painted-title">HH</p>,
    ),
  },
}
