import './three.css'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { pages as everyday, type Page } from './everyday'
import { pages as looks } from './looks'
import { drawing } from './pictures'
import { report } from './platform'

export type { Page, View } from './everyday'

export const range = (length: number) => Array.from({ length }, (_, at) => at)
const odd = (step: number) => step % 2 === 1
const people = range(400).map((id) => ({ id, name: `Person ${(id * 7919) % 400}`, detail: `Room ${100 + id}` }))
// up to `most` and down again, `by` a step
const swing = (step: number, by: number, most: number) => most - Math.abs(most - ((step * by) % (2 * most)))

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

function useScroll(offset: number) {
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => void list.current?.scrollTo(0, offset), [offset])
  return list
}

const Lines = ({ id }: { readonly id: number }) => (
  <div className="lines">
    <p className="name">{people[id]?.name}</p>
    <p className="detail">{people[id]?.detail}</p>
  </div>
)

// --- glass

const plain = (count: number) =>
  range(count).map((id) => (
    <div className="row" key={id}>
      <div className="avatar" />
      <Lines id={id} />
    </div>
  ))
const sixty = plain(60)
const everyone = plain(400)

/** A list below a header and a tab bar of glass, scrolled as far as it says. */
function Below({ offset, rows = sixty }: { readonly offset: number; readonly rows?: ReactNode }) {
  const list = useScroll(offset)
  return (
    <div className="ground">
      <div className="list" ref={list}>
        {rows}
      </div>
      <div className="header" />
      <div className="tab-bar" />
    </div>
  )
}

const OFFSET = 37 * 12

/** A list that takes 37 frames to its place below two bars, and stands there. */
function Scrolled() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (step === 37) return
    const frame = requestAnimationFrame(() => setStep(step + 1))
    return () => cancelAnimationFrame(frame)
  }, [step])
  useStands('glass-scrolled', step === 37)
  return <Below offset={step * 12} />
}

const filters = [
  'blur(1px)',
  'blur(2px)',
  'blur(4px)',
  'blur(8px)',
  'blur(16px)',
  'blur(40px)',
  'brightness(1.5)',
  'grayscale(1)',
  'invert(1)',
  'hue-rotate(90deg)',
  'saturate(180%) blur(20px)',
  'blur(12px) contrast(0.6)',
] as const

/** False as a page is made and true once the app has had the time to make what draws its glass on the GPU. */
function useChanged() {
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setChanged(true), 1500)
    return () => clearTimeout(timer)
  }, [])
  return changed
}

/** Glass of twelve kinds over stripes and words that change once, the last ones past the edge of what they stand in. */
function Kinds() {
  const changed = useChanged()
  useStands('glass-kinds', changed)
  return (
    <div className="under">
      <div className="stripes" />
      {range(12).map((at) => (
        <p className="said-under" key={at} style={{ top: 24 + at * 44, left: (at % 3) * 40 }}>{`${changed ? 'Words under glass' : 'Glass over words'} ${at + 1}`}</p>
      ))}
      {filters.map((backdropFilter, at) => (
        <div className="glass" key={backdropFilter} style={{ top: 12 + Math.floor(at / 3) * 142, left: 8 + (at % 3) * 122, backdropFilter, backgroundColor: at % 2 ? 'transparent' : 'rgba(255, 255, 255, 0.3)' }} />
      ))}
    </div>
  )
}

/** Glass over a picture, a box, a text and a box that moves, each of which changes once below it, and none of which changes the glass. */
function After() {
  const changed = useChanged()
  useStands('glass-after', changed)
  return (
    <div className="under">
      <img alt="" className="picture-under" src={drawing(changed ? 7 : 2)} />
      <div className={changed ? 'box-under box-under-on' : 'box-under'} />
      <div className="moved-under" style={{ transform: `translateX(${changed ? 60 : 0}px)` }} />
      <p className="said-under" style={{ top: 370, left: 0 }}>
        {changed ? 'Words that came after' : 'Words from before'}
      </p>
      {[20, 150, 270, 360].map((top) => (
        <div className="glass" key={top} style={{ top, left: 28, backdropFilter: 'blur(10px)', backgroundColor: 'rgba(255, 255, 255, 0.2)' }} />
      ))}
    </div>
  )
}

// --- rows with a control the system draws

const checks = (count: number) =>
  range(count).map((id) => (
    <div className="row" key={id}>
      <div className="avatar" />
      <Lines id={id} />
      <input aria-label={`Check ${id + 1}`} defaultChecked={odd(id)} type="checkbox" />
    </div>
  ))
const texts = (count: number) =>
  range(count).map((id) => (
    <div className="row" key={id}>
      <div className="avatar" />
      <Lines id={id} />
      <input aria-label={`Text ${id + 1}`} className="typed-in" defaultValue={`Text ${id + 1}`} type="text" />
    </div>
  ))
const pushes = (count: number) =>
  range(count).map((id) => (
    <div className="row" key={id}>
      <div className="avatar" />
      <Lines id={id} />
      <button type="button">Add</button>
    </div>
  ))
const uncontrolled = (count: number) =>
  range(count).map((id) => (
    <div className="row" key={id}>
      <div className="avatar" />
      <Lines id={id} />
    </div>
  ))
const allChecks = checks(400)
const allTexts = texts(400)

function ScrolledRows({ offset, rows }: { readonly offset: number; readonly rows: ReactNode }) {
  const list = useScroll(offset)
  return (
    <div className="list" ref={list}>
      {rows}
    </div>
  )
}

// events come in bunches, so a list's speed is read over a stretch of so many ms
const STRETCH = 50

/** 400 rows that a finger flings. Says how fast the list went, once it rests. */
function Flung({ rows }: { readonly rows: ReactNode }) {
  const list = useRef<HTMLDivElement>(null)
  const flight = useRef({ top: 0, at: 0, fastest: 0, rests: 0 })
  const scrolled = () => {
    const now = performance.now()
    const top = list.current?.scrollTop ?? 0
    const { at, fastest, rests } = flight.current
    clearTimeout(rests)
    const passed = now - at
    if (at === 0 || passed > 2 * STRETCH) flight.current = { ...flight.current, top, at: now }
    else if (passed >= STRETCH) {
      const speed = (Math.abs(top - flight.current.top) * 1000) / passed
      flight.current = { ...flight.current, top, at: now, fastest: Math.max(fastest, speed) }
    }
    flight.current.rests = Number(
      setTimeout(() => {
        void report({ flung: Math.round(flight.current.fastest) })
        flight.current = { top, at: 0, fastest: 0, rests: 0 }
      }, 250),
    )
  }
  return (
    <div className="list" onScroll={scrolled} ref={list}>
      {rows}
    </div>
  )
}

/** Somebody is in a field, the next controls stand below 400 rows, and a box changes its style in every animation frame. */
function Focused({ step }: { readonly step: number }) {
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => field.current?.focus(), [])
  return (
    <div>
      <div className="line">
        <input aria-label="First" className="typed-in" ref={field} type="text" />
        <div className="avatar" style={{ opacity: odd(step) ? 0.5 : 1 }} />
      </div>
      <div className="list">
        {everyone}
        <div className="line">
          <input aria-label="Last" className="typed-in" type="text" />
          <button type="button">Add</button>
        </div>
      </div>
    </div>
  )
}

const nothing = () => {}
/** Rows whose switch, field and button all change with `on`. */
const turned = (count: number, on: boolean) =>
  range(count).map((id) => (
    <div className="control-row" key={id}>
      <input aria-label={`Check ${id + 1}`} checked={on !== odd(id)} onChange={nothing} type="checkbox" />
      <input aria-label={`Text ${id + 1}`} className="typed-in" onChange={nothing} type="text" value={`${on ? 'After' : 'Before'} ${id + 1}`} />
      <button disabled={on === odd(id)} type="button">
        Add
      </button>
    </div>
  ))

const keptRows = 48
/** Rows that scroll out of sight, change there and come back. */
function ChangedAway() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (step === 3) return
    const timer = setTimeout(() => setStep(step + 1), 700)
    return () => clearTimeout(timer)
  }, [step])
  useStands('changed-away', step === 3)
  return <ScrolledRows offset={step === 1 || step === 2 ? keptRows * 64 : 0} rows={turned(keptRows, step >= 2)} />
}

/**
 * Rows with a switch, a field, a slider and a choice each. `Far` leaves the field and scrolls to the end, `Near` scrolls
 * back, and `Last` puts somebody into the last row's field, which tells what it hears.
 */
function Kept() {
  const list = useRef<HTMLDivElement>(null)
  const [first, last] = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]
  const ends = new Map([
    [0, first],
    [keptRows - 1, last],
  ])
  const go = (offset: number) => () => {
    for (const field of ends.values()) field.current?.blur()
    list.current?.scrollTo(0, offset)
    void report({ went: offset })
  }
  return (
    <div>
      <div className="line">
        <button className="drawn" onClick={go(keptRows * 64)}>
          Far
        </button>
        <button className="drawn" onClick={go(0)}>
          Near
        </button>
        <button className="drawn" onClick={() => last.current?.focus()}>
          Last
        </button>
      </div>
      <div className="list" ref={list}>
        {range(keptRows).map((id) => (
          <div className="control-row" key={id}>
            <input aria-label={`Check ${id + 1}`} type="checkbox" />
            <input aria-label={`Text ${id + 1}`} className="typed-in" defaultValue="" onChange={({ target }) => void report({ typed: target.value, at: id + 1 })} ref={ends.get(id)} type="text" />
            <input aria-label={`Share ${id + 1}`} className="share" defaultValue={(id * 10) % 100} max={100} min={0} type="range" />
            <select aria-label={`Choice ${id + 1}`} defaultValue={odd(id) ? 'b' : 'a'}>
              <option value="a">First</option>
              <option value="b">Other</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Three rows with a field, forty with none and three with one again. Each field says that somebody came into it. */
const Tabbed = () => {
  const [typed, setTyped] = useState(false)
  return (
    <div className="list">
      {range(46).map((id) => (
        <div className="control-row" key={id}>
          <p className="name">{people[id]?.name}</p>
          {(id < 3 || id > 42) && (
            <input
              aria-label={`Text ${id + 1}`}
              className="typed-in"
              disabled={typed && id === 43}
              onFocus={() => void report({ focused: id + 1 })}
              onInput={() => setTyped(true)}
              type="text"
            />
          )}
        </div>
      ))}
    </div>
  )
}

// --- borders whose sides are bare or of two colors

const bordered = range(120).map((id) => (
  <div className="bordered-row" key={id}>
    <div className="avatar" />
    <Lines id={id} />
  </div>
))

const sides: readonly CSSProperties[] = [
  { borderBottom: '1px solid #111827', borderRadius: 12 },
  { borderBottom: '4px solid #111827', borderRadius: 12 },
  { borderTop: '2px solid #ef4444', borderRadius: 12 },
  { borderLeft: '5px solid #3b82f6', borderRadius: 16 },
  { borderRight: '5px solid rgba(17, 24, 39, 0.4)', borderRadius: 16 },
  { borderStyle: 'solid', borderColor: '#ef4444 #10b981', borderWidth: 4, borderRadius: 14 },
  { borderStyle: 'solid', borderColor: '#10b981 #ef4444', borderWidth: 4, borderRadius: 14 },
  { borderStyle: 'solid', borderColor: '#ef4444 #f59e0b #10b981 #3b82f6', borderWidth: '1px 3px 6px 9px', borderRadius: 14 },
  { borderBottom: '3px solid #7c3aed', borderRadius: '30px / 14px' },
  { borderBottom: '3px solid #7c3aed', borderRadius: '4px 10px 18px 22px' },
  { borderBottom: '3px solid #7c3aed', borderRadius: 22 },
]
const boxSizes: readonly CSSProperties[] = [{}, { height: 45 }, { width: 71.5 }]

/** Each border on boxes of three sizes, each box twice, and clips whose shape is a path, twice too. */
function Sides() {
  return (
    <div className="side-boxes">
      {sides.flatMap((side, at) => boxSizes.flatMap((size, of) => range(2).map((twin) => <div className="side-box" key={`${at} ${of} ${twin}`} style={{ ...side, ...size }} />)))}
      {['30px / 14px', '4px 10px 18px 22px'].flatMap((borderRadius) =>
        range(2).map((twin) => (
          <div className="side-box" key={`${borderRadius} ${twin}`} style={{ borderRadius, overflow: 'hidden' }}>
            <img alt="" src={drawing(3)} style={{ display: 'block', width: 72, height: 44 }} />
          </div>
        )),
      )}
    </div>
  )
}

export const pages: Readonly<Record<string, Page>> = {
  ...everyday,
  ...looks,
  // the everyday `buttons`, whose name a list of the system's takes below
  'buttons-still': everyday.buttons,
  // two bars of glass over a list at rest, beside a number that changes in every frame
  'glass-at-rest': {
    kind: 'played',
    View: ({ step }) => (
      <>
        <Below offset={OFFSET} />
        <p className="counter apart">{step}</p>
      </>
    ),
  },
  // a dialog's backdrop over 400 rows at rest, whose own number changes in every frame
  'dialog-at-rest': {
    kind: 'played',
    View: ({ step }) => (
      <div className="ground">
        <div className="list">{everyone}</div>
        <div className="backdrop">
          <div className="dialog">
            <p className="counter">{step}</p>
          </div>
        </div>
      </div>
    ),
  },
  // 400 rows scrolled 48 px a frame below two bars
  'long-below-bars': { kind: 'played', View: ({ step }) => <Below offset={swing(step, 48, 22000)} rows={everyone} /> },
  'glass-kinds': { kind: 'looked at', View: Kinds },
  'glass-scrolled': { kind: 'looked at', View: Scrolled },
  'glass-after': { kind: 'looked at', View: After },
  // 120 rows come and go
  checks: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && checks(120)}</div> },
  texts: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && texts(120)}</div> },
  buttons: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && pushes(120)}</div> },
  'no-controls': { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && uncontrolled(120)}</div> },
  // 400 rows scrolled 12 px a frame
  'checks-scrolled': { kind: 'played', View: ({ step }) => <ScrolledRows offset={swing(step, 12, 3240)} rows={allChecks} /> },
  // 400 rows, to be flung
  'flung-checks': { kind: 'looked at', View: () => <Flung rows={allChecks} /> },
  'flung-texts': { kind: 'looked at', View: () => <Flung rows={allTexts} /> },
  'flung-plain': { kind: 'looked at', View: () => <Flung rows={everyone} /> },
  focused: { kind: 'played', View: Focused },
  // 400 rows whose controls all change, most of them out of sight
  'form-changed': { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{turned(400, odd(step))}</div> },
  'changed-away': { kind: 'looked at', View: ChangedAway },
  kept: { kind: 'looked at', View: Kept },
  tabbed: { kind: 'looked at', View: Tabbed },
  'bordered-rows': { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && bordered}</div> },
  sides: { kind: 'looked at', View: Sides },
}
