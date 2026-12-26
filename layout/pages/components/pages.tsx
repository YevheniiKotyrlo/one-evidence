import './widths.css'
import { useSearchParams } from 'one'
import { useEffect, useRef, type ReactNode } from 'react'
import { report } from './platform'

export type View = (props: { readonly step: number }) => ReactNode

export type Page =
  /** Changes `steps` times, `pause` ms after the last change was drawn. */
  | { readonly kind: 'changed'; readonly steps: number; readonly pause: number; readonly View: View }
  /** Sets state in every animation frame. */
  | { readonly kind: 'played'; readonly slow?: true; readonly View: View }
  /** Sets its own state and tells of each commit. */
  | { readonly kind: 'its own'; readonly slow?: true; readonly View: (props: { readonly onCommit: (settled?: number) => void }) => ReactNode }
  /** Stands still for a picture, once it says that it does. */
  | { readonly kind: 'looked at'; readonly View: View }

export const range = (length: number) => Array.from({ length }, (_, at) => at)

type Keep = (name: string) => (element: Element | null) => void
type Words = (first: string, other: string) => string

/** What stands in each box of the page, and in `Words` the text it has at even steps and at odd ones. */
const examples: readonly { readonly shows: string; readonly Example: (props: { readonly keep: Keep; readonly words: Words }) => ReactNode }[] = [
  {
    shows: 'width: fit-content and max-content, in a column',
    Example: ({ keep, words }) => (
      <div className="w-ground w-column" ref={keep('column')}>
        <button className="w-button" ref={keep('fit-content')} style={{ width: 'fit-content' }} type="button">
          {words('Save', 'Save and close')}
        </button>
        <button className="w-button" ref={keep('max-content')} style={{ width: 'max-content' }} type="button">
          {words('Save and close', 'Save')}
        </button>
      </div>
    ),
  },
  {
    shows: 'a row of three cells, each min-width: 104px, in 200px',
    Example: ({ keep, words }) => (
      <div className="w-ground w-row" ref={keep('page')} style={{ width: 200 }}>
        <div className="w-row w-teal" ref={keep('header')}>
          {range(3).map((at) => (
            <div className="w-cell" key={at} ref={keep(`cell ${at}`)}>
              {words('Name', 'Room')} {at + 1}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    shows: 'min-width: max-content beside a second button',
    Example: ({ keep, words }) => (
      <div className="w-ground w-row w-gap">
        <div className="w-button w-share" ref={keep('held')} style={{ minWidth: 'max-content' }}>
          {words('Sign out of all accounts and devices', 'Sign out')}
        </div>
        <div className="w-button w-share w-free" ref={keep('beside')}>
          OK
        </div>
      </div>
    ),
  },
  {
    shows: 'flex: 1 1 0 in a row that wraps, 280px',
    Example: ({ keep, words }) => (
      <div className="w-ground w-row w-gap w-wrap" ref={keep('line')} style={{ width: 280 }}>
        <div className="w-button w-share" ref={keep('address')}>
          {words('reservations@northwind.example', 'anna@northwind.example')}
        </div>
        <div className="w-button w-share" ref={keep('change')}>
          Change
        </div>
      </div>
    ),
  },
  {
    shows: 'a field of flex: 1 1 240px and a button, in a row of 320px that wraps',
    Example: ({ keep, words }) => (
      <div className="w-ground w-row w-gap w-wrap" ref={keep('form')} style={{ width: 320 }}>
        <div className="w-field" ref={keep('field')}>
          {words('Blue running shoes', 'Shoes')}
        </div>
        <div className="w-button" ref={keep('search')} style={{ flex: '0 0 120px' }}>
          Search
        </div>
      </div>
    ),
  },
  {
    shows: 'a group of colors that wraps, in a row of 200px',
    Example: ({ keep, words }) => (
      <div className="w-ground w-row" ref={keep('outer')} style={{ width: 200 }}>
        <div className="w-row w-wrap" ref={keep('group')} style={{ gap: 8 }}>
          {range(words('14', '9') === '14' ? 14 : 9).map((at) => (
            <div className="w-color" key={at} />
          ))}
        </div>
      </div>
    ),
  },
  {
    shows: 'width: fit-content, a text and a square, in 240px',
    Example: ({ keep, words }) => (
      <div className="w-ground w-column" style={{ alignItems: 'flex-start', width: 240 }}>
        <div className="w-row" ref={keep('fits')} style={{ width: 'fit-content' }}>
          <p className="w-text" ref={keep('its text')} style={{ flexShrink: 1, minWidth: 0 }}>
            {words('A street, a house, a floor and a door of the second yard', 'A street')}
          </p>
          <div className="w-color" ref={keep('its square')} style={{ flexShrink: 0 }} />
        </div>
      </div>
    ),
  },
  {
    shows: 'a flex box with position: absolute in a block of 240px',
    Example: ({ keep, words }) => (
      <div className="w-ground" style={{ height: 40, position: 'relative', width: 240 }}>
        <div className="w-row w-note w-absolute" ref={keep('note')}>
          <p className="w-text">{words('Your table is booked for Friday at eight in the evening', 'Booked')}</p>
        </div>
      </div>
    ),
  },
  {
    shows: 'two flex boxes in a grid of 1fr 1fr',
    Example: ({ keep, words }) => (
      <div className="w-ground w-grid" ref={keep('grid')}>
        <div className="w-row w-note" ref={keep('first card')}>
          <p className="w-text">{words('A table for two by the window, on Friday at eight', 'Friday')}</p>
        </div>
        <div className="w-row w-note" ref={keep('second card')}>
          <p className="w-text">{words('Friday', 'A table for two by the window, on Friday at eight')}</p>
        </div>
      </div>
    ),
  },
]

const tenths = (value: number) => Math.round(value * 10) / 10

/** The examples under each other. It says where each box stands in its example, once a step is laid out. */
function Widths({ step }: { readonly step: number }) {
  const elements = useRef(new Map<string, Element>())
  const run = useSearchParams().get('run')
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const at = [...elements.current].map(([name, element]) => {
          const example = elements.current.get(`${name.split(':')[0]}:`)?.getBoundingClientRect()
          const box = element.getBoundingClientRect()
          return [name, [box.left - (example?.left ?? 0), box.top - (example?.top ?? 0), box.width, box.height].map(tenths)] as const
        })
        void report({ ...(run === null ? {} : { run }), stands: 'widths', step, boxes: Object.fromEntries(at.filter(([name]) => !name.endsWith(':'))) })
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [run, step])
  const keep =
    (example: number): Keep =>
    (name) =>
    (element) => {
      if (element) elements.current.set(`${example}:${name}`, element)
    }
  return (
    <div className="w-examples">
      {examples.map(({ shows, Example }, at) => (
        <div key={shows}>
          <p className="w-caption">
            {at + 1}. {shows}
          </p>
          <div ref={keep(at + 1)('')}>
            <Example keep={keep(at + 1)} words={(first, other) => (step % 2 === 0 ? first : other)} />
          </div>
        </div>
      ))}
    </div>
  )
}

const vocabulary = 'Somebody writes a page of text with a few words in bold and a link to somewhere else and goes on for a while so that it wraps'.split(' ')
const phrase = (from: number, length: number) =>
  range(length)
    .map((at) => vocabulary[(from * 7 + at * 5) % vocabulary.length])
    .join(' ')

/** 60 rows of an avatar, a name over a line of a message, and a time. Each step changes every text. */
const List: View = ({ step }) => (
  <div className="w-list">
    {range(60).map((at) => (
      <div className="w-row w-person" key={at}>
        <div className="w-avatar" />
        <div className="w-lines">
          <p className="w-name">{phrase(at + step, 2)}</p>
          <p className="w-text">{phrase(at + 3 * step, 4 + (at % 9))}</p>
        </div>
        <p className="w-text">
          {(at + step) % 24}:{10 + (at % 50)}
        </p>
      </div>
    ))}
  </div>
)

/** 20 labels over fields with hints below them. Each step changes every text. */
const Form: View = ({ step }) => (
  <div className="w-list">
    {range(20).map((at) => (
      <div className="w-column" key={at} style={{ gap: 6, marginBottom: 12 }}>
        <div className="w-row" style={{ justifyContent: 'space-between' }}>
          <p className="w-name">{phrase(at + step, 2)}</p>
          <p className="w-text">{phrase(at, 1)}</p>
        </div>
        <div className="w-row w-entry">
          <div className="w-color" />
          <p className="w-text" style={{ flexGrow: 1 }}>
            {phrase(at + 2 * step, 3)}
          </p>
          <div className="w-color" />
        </div>
        <p className="w-text">{phrase(at + 3 * step, 5 + (at % 6))}</p>
      </div>
    ))}
  </div>
)

/** Six weeks of seven days, each a date over up to three events. Each step changes every event. */
const Month: View = ({ step }) => (
  <div className="w-column">
    {range(6).map((week) => (
      <div className="w-row" key={week}>
        {range(7).map((day) => (
          <div className="w-day" key={day}>
            <p className="w-text" style={{ alignSelf: 'center' }}>
              {week * 7 + day + 1}
            </p>
            {range((week * 7 + day) % 4).map((event) => (
              <div className="w-row w-event" key={event}>
                <div className="w-dot" />
                <p className="w-word">{phrase(week + day + event + step, 2)}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    ))}
  </div>
)

/** Blocks and a grid with flex boxes in it, in the columns given. Each step changes every text. */
const cards = (gridTemplateColumns: string): View => ({ step }) => (
  <div className="w-list">
    <div className="w-grid" style={{ gridTemplateColumns }}>
      {range(40).map((at) => (
        <div className="w-column w-card" key={at}>
          <div className="w-row" style={{ alignItems: 'center', gap: 8 }}>
            <div className="w-avatar" />
            <p className="w-name">{phrase(at + step, 2)}</p>
          </div>
          <p className="w-text">{phrase(at + 3 * step, 6 + (at % 7))}</p>
          <div className="w-row w-gap w-wrap">
            {range(3).map((tag) => (
              <div className="w-tag" key={tag}>
                {phrase(at + tag + step, 1)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
)

export const pages: Readonly<Record<string, Page>> = {
  widths: { kind: 'looked at', View: Widths },
  read: { kind: 'changed', steps: 2, pause: 400, View: Widths },
  list: { kind: 'changed', steps: 40, pause: 60, View: List },
  form: { kind: 'changed', steps: 40, pause: 60, View: Form },
  month: { kind: 'changed', steps: 40, pause: 60, View: Month },
  cards: { kind: 'changed', steps: 40, pause: 60, View: cards('1fr 1fr') },
  held: { kind: 'changed', steps: 40, pause: 60, View: cards('minmax(0, 1fr) minmax(0, 1fr)') },
}
