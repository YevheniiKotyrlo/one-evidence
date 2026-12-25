import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Buttons } from './Buttons'
import { Mover, Settling, Slow, SlowBesideFinger } from './slow'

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
const odd = (step: number) => step % 2 === 1
const ignore = () => {}

const shapes = [
  'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10',
  'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
  'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6',
]
const Icon = ({ at }: { readonly at: number }) => (
  <svg className="icon" fill="none" height={24} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} viewBox="0 0 24 24" width={24}>
    <path d={shapes[at % shapes.length]} />
  </svg>
)

// 7919 and 400 have no common factor, so each number comes once
const people = range(400).map((id) => ({ id, name: `Person ${(id * 7919) % 400}`, detail: `Room ${100 + id}` }))
type Person = (typeof people)[number]

const Row = ({ person, selected = false, children }: { readonly person: Person; readonly selected?: boolean; readonly children?: ReactNode }) => (
  <div className={selected ? 'row row-selected' : 'row'}>
    <div className="avatar" />
    <div className="lines">
      <p className="name">{person.name}</p>
      <p className="detail">{person.detail}</p>
    </div>
    {children}
  </div>
)
const plain = (count: number) => people.slice(0, count).map((person) => <Row key={person.id} person={person} />)
const withButton = (count: number, selected?: number) =>
  people.slice(0, count).map((person) => (
    <Row key={person.id} person={person} selected={person.id === selected}>
      <button className="open" type="button">
        Open
      </button>
    </Row>
  ))
const withIcons = (count: number) =>
  people.slice(0, count).map((person) => (
    <Row key={person.id} person={person}>
      {range(4).map((at) => (
        <Icon at={at} key={at} />
      ))}
    </Row>
  ))
const ROW = 64
// the same elements each time, so a change beside them renders none of them again
const sixtyPlain = plain(60)
const sixtyWithButton = withButton(60)
const allWithButton = withButton(400)

const words = 'Somebody writes a page of text with a few words in bold and a link to somewhere else and goes on for a while so that it wraps'.split(' ')
const phrase = (from: number, length: number) =>
  range(length)
    .map((at) => words[(from * 7 + at * 5) % words.length])
    .join(' ')

// up to `most` and down again, `by` a step
const swing = (step: number, by: number, most: number) => most - Math.abs(most - ((step * by) % (2 * most)))

/** 60 rows scrolled 12 px a step, below what stands over them. */
function Below({ step, children }: { readonly step: number; readonly children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null)
  // a browser's scrollTo may answer a promise, which React would take for the effect's cleanup
  useLayoutEffect(() => void list.current?.scrollTo(0, swing(step, 12, 3240)), [step])
  return (
    <div className="ground">
      <div className="list" ref={list}>
        {sixtyPlain}
      </div>
      {children}
    </div>
  )
}
const header = <div className="header" />
const bars = (
  <>
    {header}
    <div className="tab-bar" />
  </>
)
const backdrop = (
  <div className="backdrop">
    <div className="dialog">
      <p>Save the changes before you go?</p>
    </div>
  </div>
)

export const pages: Readonly<Record<string, Page>> = {
  // state set in every animation frame
  count: { kind: 'played', View: Mover },
  pushed: {
    kind: 'played',
    View: ({ step }) => (
      <div className="list">
        <div style={{ height: swing(step, 2, 180) }} />
        {sixtyWithButton}
      </div>
    ),
  },
  counters: {
    kind: 'played',
    View: ({ step }) => (
      <div className="boxes">
        {range(40).map((at) => (
          <p className="counter" key={at}>
            {((step * (at + 3)) % 997).toFixed(2)}
          </p>
        ))}
      </div>
    ),
  },
  chart: {
    kind: 'played',
    View: ({ step }) => (
      <svg height={220} viewBox="0 0 360 220" width={360}>
        <path
          d={range(120)
            .map((at) => `${at ? 'L' : 'M'}${at * 3} ${(110 + 90 * Math.sin((at + step) / 9)).toFixed(1)}`)
            .join(' ')}
          fill="none"
          stroke="teal"
          strokeWidth={3}
        />
      </svg>
    ),
  },
  dragged: {
    kind: 'played',
    View: ({ step }) => (
      <>
        <div className="handle" style={{ transform: `translateX(${String(step % 240)}px)` }} />
        <div className="list">{allWithButton}</div>
      </>
    ),
  },
  settled: { kind: 'its own', View: Settling },
  // a render of 20 ms
  slow: {
    kind: 'played',
    slow: true,
    View: ({ step }) => (
      <div>
        <Mover step={step} />
        <Slow step={step} />
      </div>
    ),
  },
  'slow-beside-finger': { kind: 'its own', slow: true, View: SlowBesideFinger },
  // a list scrolled by its page below frosted glass
  header: { kind: 'played', View: ({ step }) => <Below step={step}>{header}</Below> },
  bars: { kind: 'played', View: ({ step }) => <Below step={step}>{bars}</Below> },
  backdrop: { kind: 'played', View: ({ step }) => <Below step={step}>{backdrop}</Below> },
  // a list of 120 rows comes and goes
  rows: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && withButton(120)}</div> },
  // a box above 60 rows takes another height over 300 ms
  grows: {
    kind: 'changed',
    steps: 12,
    pause: 600,
    View: ({ step }) => (
      <div className="list">
        <div className={odd(step) ? 'fold fold-open' : 'fold'} />
        {sixtyWithButton}
      </div>
    ),
  },
  // 60 rows, each placed by its `top`, change places over 300 ms
  sorted: {
    kind: 'changed',
    steps: 12,
    pause: 600,
    View: ({ step }) => (
      <div className="list">
        <div className="places" style={{ height: 60 * ROW }}>
          {sixtyWithButton.map((row, at) => (
            <div className="place" key={at} style={{ top: (odd(step) ? 59 - at : at) * ROW }}>
              {row}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  // the selection moves on through a list of 400 rows
  selected: { kind: 'changed', steps: 12, pause: 300, View: ({ step }) => <div className="list">{withButton(400, step)}</div> },
  texts: {
    kind: 'changed',
    steps: 12,
    pause: 400,
    View: ({ step }) => (
      <div className="boxes">
        {range(200).map((at) => (
          <p className="detail" key={at}>{`${at + step} of 200`}</p>
        ))}
      </div>
    ),
  },
  colors: {
    kind: 'changed',
    steps: 12,
    pause: 400,
    View: ({ step }) => (
      <div className="boxes">
        {range(480).map((at) => (
          <div className={odd(step) ? 'box box-on' : 'box'} key={at} />
        ))}
      </div>
    ),
  },
  // a field narrows a list of 400 down, a letter at a time
  search: {
    kind: 'changed',
    steps: 20,
    pause: 300,
    View: ({ step }) => {
      const typed = 'Person 12'.slice(0, step % 10)
      return (
        <div className="list">
          <input className="field" onChange={ignore} type="text" value={typed} />
          {people
            .filter((person) => person.name.startsWith(typed))
            .map((person) => (
              <Row key={person.id} person={person} />
            ))}
        </div>
      )
    },
  },
  // 40 paragraphs, each with a phrase in bold and a link, come and go
  article: {
    kind: 'changed',
    steps: 12,
    pause: 500,
    View: ({ step }) => (
      <div className="list">
        {odd(step) &&
          range(40).map((at) => (
            <p className="paragraph" key={at}>
              {`${phrase(at, 9)} `}
              <b>{phrase(at + 5, 2)}</b>
              {` ${phrase(at + 11, 8)}, `}
              <a href="#there">{phrase(at + 17, 3)}</a>
              {` ${phrase(at + 23, 7)} ${at + 1}.`}
            </p>
          ))}
      </div>
    ),
  },
  // 48 rows of four icons come and go
  icons: { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <div className="list">{odd(step) && withIcons(48)}</div> },
  // 180 icons of four shapes take another color
  tinted: {
    kind: 'changed',
    steps: 12,
    pause: 400,
    View: ({ step }) => (
      <div className="boxes" style={{ color: odd(step) ? 'crimson' : 'navy' }}>
        {range(180).map((at) => (
          <Icon at={at} key={at} />
        ))}
      </div>
    ),
  },
  // twelve cards rise with their shadows and come down
  raised: {
    kind: 'changed',
    steps: 12,
    pause: 500,
    View: ({ step }) => (
      <div className="boxes">
        {range(12).map((at) => (
          <div className={odd(step) ? 'card card-raised' : 'card'} key={at}>
            <p className="name">{`Card ${at + 1}`}</p>
          </div>
        ))}
      </div>
    ),
  },
  // for pictures
  buttons: { kind: 'looked at', View: Buttons },
  'rows-still': { kind: 'looked at', View: () => <div className="list">{withButton(120)}</div> },
  'bars-still': { kind: 'looked at', View: () => <Below step={37}>{bars}</Below> },
  'backdrop-still': { kind: 'looked at', View: () => <Below step={37}>{backdrop}</Below> },
}
