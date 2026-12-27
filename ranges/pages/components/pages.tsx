import './ranges.css'
import * as UI from 'one/ui'
import { useEffect, useRef, useState, type ComponentType, type RefObject } from 'react'
import { report } from './platform'

const SETTLED_MS = 1500
// the width ranges.css gives the issue's thumb, and what Android's own slider keeps free beside its track
const [THUMB, FREE] = [48, 32]
// the value a slider turns into the platform's own at
const TURNS = 60

/** Makes a page's last change, then says that the page stands and where the issue's slider is. */
function useStands(name: string, change: () => void, free = THUMB): RefObject<HTMLInputElement | null> {
  const issue = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const changed = setTimeout(change, SETTLED_MS)
    const stands = setTimeout(() => {
      const box = issue.current?.getBoundingClientRect()
      const drag = box && { center: box.left + box.width / 2, bottom: box.bottom, travel: box.width - free, pixelRatio: devicePixelRatio }
      void report({ stands: name, drag })
    }, 2 * SETTLED_MS)
    return () => {
      clearTimeout(changed)
      clearTimeout(stands)
    }
  }, [])
  return issue
}

/** The slider of the issue, which says what a finger moves it to. */
const Issue = ({ slider }: { slider: RefObject<HTMLInputElement | null> }) => (
  <input
    aria-label="The issue's"
    className="range track thumb"
    defaultValue={50}
    onChange={({ currentTarget }) => void report({ slid: Number(currentTarget.value) })}
    ref={slider}
    type="range"
  />
)

/** A slider for each way a page draws its parts, and the box that changes the rules of some. */
const ranges = (name: string, turns: boolean) =>
  function Ranges() {
    const dark = useRef<HTMLInputElement>(null)
    const issue = useStands(name, () => {
      if (turns && dark.current) dark.current.checked = true
    })
    return (
      <form className="ranges">
        <input className="dark" ref={dark} type="checkbox" />
        <input aria-label="The platform's" className="range tinted" type="range" />
        <Issue slider={issue} />
        <input aria-label="At its start" className="range track thumb" defaultValue={0} type="range" />
        <input aria-label="At its end" className="range track thumb tinted" defaultValue={100} type="range" />
        <input aria-label="A ring" className="range track ringed" type="range" />
        <input aria-label="A faded ring" className="range track ringed faded" type="range" />
        <input aria-label="A clear ring" className="range track ringed clear" type="range" />
        <input aria-label="A track alone" className="range track" type="range" />
        <input aria-label="A thumb alone" className="range tinted square" type="range" />
        <input aria-label="No thumb" className="range track none" type="range" />
        <input aria-label="A late thumb" className="range track late" type="range" />
        <input aria-label="A track that leaves" className="range track thumb leaving" type="range" />
      </form>
    )
  }

/** The issue's slider in a modal dialog, which Android shows in a window of its own. */
function InDialog() {
  const dialog = useRef<HTMLDialogElement>(null)
  const issue = useStands('ranges-dialog', () => dialog.current?.showModal())
  return (
    <dialog className="ranges bare" ref={dialog}>
      <Issue slider={issue} />
    </dialog>
  )
}

/** The issue's slider in a row that a finger swipes aside. */
function InRow() {
  const issue = useStands('ranges-row', () => {})
  return (
    <UI.Swipeable.Root>
      <div className="ranges row">
        <Issue slider={issue} />
      </div>
      <UI.Swipeable.Actions edge="trailing">
        <UI.Swipeable.Action onAction={() => {}}>Archive</UI.Swipeable.Action>
      </UI.Swipeable.Actions>
    </UI.Swipeable.Root>
  )
}

/** A slider that a finger drags past the value at which it turns into the platform's own, over one that always was. */
const turned = (name: string, drawn: string) =>
  function Turned() {
    const [value, setValue] = useState(50)
    const slider = useStands(name, () => {}, FREE)
    return (
      <form className="ranges">
        <input
          aria-label="Turns on the way"
          className={value > TURNS ? 'range' : `range ${drawn}`}
          onChange={({ currentTarget }) => {
            setValue(Number(currentTarget.value))
            void report({ slid: Number(currentTarget.value) })
          }}
          ref={slider}
          type="range"
          value={value}
        />
        <input aria-label="The platform's" className="range" readOnly type="range" value={value} />
      </form>
    )
  }

export const pages: Readonly<Record<string, ComponentType>> = {
  ranges: ranges('ranges', false),
  'ranges-turned': ranges('ranges-turned', true),
  'ranges-dialog': InDialog,
  'ranges-row': InRow,
  'ranges-untinted': turned('ranges-untinted', 'tinted'),
  'ranges-given-back': turned('ranges-given-back', 'track thumb'),
}
