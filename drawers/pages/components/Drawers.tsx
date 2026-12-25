import './speed.css'
import './drawers.css'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { report } from './platform'

const TURNS = 8
const SIXTIETH = 1000 / 60

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
const tenths = (value: number) => Math.round(value * 10) / 10
const range = (length: number) => Array.from({ length }, (_, at) => at)
// a pause of whole frames would land every press on the same edge of a frame, so the pauses end all over one
const within = (turn: number) => (turn * 5) % 17
const ignore = () => {}

const people = range(60).map((id) => ({ id, name: `Person ${(id * 7) % 60}`, detail: `Room ${100 + id}` }))
/** The same row as in pages.tsx. */
const Row = ({ person }: { readonly person: (typeof people)[number] }) => (
  <div className="row">
    <div className="avatar" />
    <div className="lines">
      <p className="name">{person.name}</p>
      <p className="detail">{person.detail}</p>
    </div>
    <button className="open" type="button">
      Open
    </button>
  </div>
)
const rows = (count: number) => people.slice(0, count).map((person) => <Row key={person.id} person={person} />)

const questions = ['Name', 'Phone', 'Email', 'Place', 'Day', 'From', 'Until', 'Price', 'Discount', 'Deposit', 'Color', 'Room']
const Form = () => (
  <>
    {questions.map((question, at) => (
      <label className="drawer-question" key={question}>
        <span className="detail">{question}</span>
        <input className="drawer-input" onChange={ignore} placeholder="Not said" type="text" value={at % 3 === 0 ? '' : `${question} ${at}`} />
      </label>
    ))}
    {['Send a message', 'Repeat every week', 'Keep the place free'].map((label, at) => (
      <label className="drawer-switch" key={label}>
        <input checked={at === 1} className="drawer-check" onChange={ignore} type="checkbox" />
        <span className="name">{label}</span>
      </label>
    ))}
    <textarea className="drawer-input drawer-text" onChange={ignore} rows={3} value="What the person asked for the last time, and what to have ready." />
    {rows(8)}
  </>
)
const List = () => rows(40)
const Waiting = () => range(8).map((at) => <div className="drawer-waiting" key={at} />)

type Drawer = {
  /** Whether it slides in from its first frame, where the others are laid out and drawn first, out of sight. */
  readonly direct?: true
  /** What it holds, `loaded` once an answer it waits for came, 110 ms after it was mounted, while it slides. */
  readonly Content: (props: { readonly loaded: boolean }) => ReactNode
}
const drawers: Readonly<Record<string, Drawer>> = {
  form: { Content: Form },
  'form-direct': { direct: true, Content: Form },
  list: { Content: List },
  answer: { Content: ({ loaded }) => (loaded ? <List /> : <Waiting />) },
}

type Phase = 'away' | 'laid' | 'in' | 'out'
/**
 * A drawer's way in or out. `commit`, `moves` and `done` are ms from the press: until React committed, until the first
 * animation frame that finds the panel under way, and until its slide has ended. `jump` is how many percent of its way
 * lay behind it there, `still` the longest time in ms its place did not change after that, and `late` how many ms past a
 * sixtieth of a second the animation frames came meanwhile, added up.
 */
type Way = Readonly<Record<'commit' | 'moves' | 'jump' | 'done' | 'still' | 'late', number>>
/** Where the panel stood in an animation frame after the press, and whether its slide had begun. */
type Seen = { readonly at: number; readonly left: number; readonly top: number; readonly sliding: boolean }

function wayOf(opens: boolean, places: readonly Seen[], panel: { readonly width: number; readonly height: number }, commit: number, done: number): Way {
  const open = places[opens ? places.length - 1 : 0]
  if (open === undefined) throw new Error('no animation frame came while the drawer moved')
  const away = ({ left, top }: Seen) => Math.max(Math.abs(left - open.left) / panel.width, Math.abs(top - open.top) / panel.height)
  const slide = places.filter(({ sliding }) => sliding).map((seen) => ({ at: seen.at, gone: opens ? 1 - away(seen) : away(seen) }))
  const under = slide.findIndex(({ gone }) => gone > 0.001)
  const start = slide[under]
  if (start === undefined) throw new Error('the drawer was never seen to move')
  let [still, changed] = [0, start]
  for (const seen of slide.slice(under + 1)) {
    if (Math.abs(seen.gone - changed.gone) < 0.0005) continue
    still = Math.max(still, seen.at - changed.at)
    changed = seen
  }
  const late = places.reduce((sum, { at }, index) => {
    const gap = at - (places[index - 1]?.at ?? at)
    return sum + (gap > SIXTIETH * 1.25 ? gap - SIXTIETH : 0)
  }, 0)
  return { commit: tenths(commit), moves: tenths(start.at), jump: tenths(start.gone * 100), done: tenths(done), still: tenths(still), late: tenths(late) }
}

/**
 * Opens and closes drawers as apps build them, by a press on a button. One mounts out of sight and slides in once it was
 * laid out and drawn, over a page it veils and takes from the keyboard and the reader, and leaves the tree once it has slid
 * out.
 */
export function Drawers({ names, run }: { readonly names: string | null; readonly run: string | null }) {
  const [name, setName] = useState('')
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>('away')
  const [loaded, setLoaded] = useState(false)
  const [said, setSaid] = useState<readonly string[]>([])
  const panel = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const closer = useRef<HTMLButtonElement>(null)
  const sliding = useRef(false)
  const committed = useRef<(() => void) | undefined>(undefined)
  const arrived = useRef<(() => void) | undefined>(undefined)
  const { direct = false, Content } = drawers[name] ?? { Content: List }

  if (open && phase === 'away') setPhase(direct ? 'in' : 'laid')
  if (!open && phase === 'in') setPhase('out')

  useLayoutEffect(() => {
    committed.current?.()
    committed.current = undefined
    const behind = page.current
    if (behind === null || phase === 'away') return
    behind.setAttribute('inert', '')
    return () => behind.removeAttribute('inert')
  }, [phase])

  useEffect(() => {
    if (phase !== 'laid') return
    panel.current?.focus({ preventScroll: true })
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase('in'))
    })
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useLayoutEffect(() => {
    sliding.current = phase === 'in' || phase === 'out'
    if (!sliding.current) return
    let left = false
    const motions = panel.current?.getAnimations() ?? []
    void Promise.allSettled(motions.map(({ finished }) => finished)).then(() => {
      if (left) return
      arrived.current?.()
      arrived.current = undefined
      if (phase === 'out') setPhase('away')
    })
    return () => {
      left = true
    }
  }, [phase])

  useEffect(() => {
    if (names === null) return void report({ ready: 'menu' })
    let ended = false
    const lines: string[] = []
    const say = (line: Readonly<Record<string, unknown>>) => {
      lines.push(JSON.stringify(line))
      return report(run === null ? line : { run, ...line })
    }
    const press = async (opens: boolean) => {
      sliding.current = false
      const pressed = performance.now()
      const commit = new Promise<number>((resolve) => {
        committed.current = () => resolve(performance.now() - pressed)
      })
      const slid = new Promise<{ readonly places: readonly Seen[]; readonly done: number }>((resolve) => {
        const places: Seen[] = []
        let frame = 0
        const look = () => {
          const box = panel.current?.getBoundingClientRect()
          if (box) places.push({ at: performance.now() - pressed, left: box.left, top: box.top, sliding: sliding.current })
        }
        const follow = () => {
          look()
          frame = requestAnimationFrame(follow)
        }
        arrived.current = () => {
          cancelAnimationFrame(frame)
          const done = performance.now() - pressed
          look()
          resolve({ places, done })
        }
        frame = requestAnimationFrame(follow)
      })
      const button = opens ? opener.current : closer.current
      button?.click()
      const at = await commit
      if (opens) setTimeout(() => setLoaded(true), 110)
      const mounted = panel.current
      if (mounted === null) throw new Error(`the press ${opens ? 'mounted' : 'found'} no drawer`)
      const size = mounted.getBoundingClientRect()
      const { places, done } = await slid
      return wayOf(opens, places, size, at, done)
    }
    const all = async () => {
      await wait(1500)
      for (const each of names.split(',')) {
        if (drawers[each] === undefined) throw new Error(`no drawer is ${each}`)
        setName(each)
        await wait(1000)
        await say({ began: each })
        const [opens, closes]: [Way[], Way[]] = [[], []]
        for (let turn = 0; turn < TURNS && !ended; turn += 1) {
          setLoaded(false)
          await wait(600 + within(2 * turn))
          opens.push(await press(true))
          await wait(600 + within(2 * turn + 1))
          closes.push(await press(false))
        }
        await wait(600)
        await say({ page: each, opens, closes })
      }
      setName('')
      await say({ done: true, agent: typeof navigator === 'undefined' ? '' : navigator.userAgent })
      setSaid(lines)
    }
    all().catch(async (error: unknown) => {
      await say({ failed: String(error) })
      setSaid(lines)
    })
    return () => {
      ended = true
    }
  }, [names, run])

  return (
    <main className="stage">
      <div className="ticker" />
      <p className="title">{name === '' ? `Drawers: ${Object.keys(drawers).join(', ')}` : name}</p>
      {said.map((line) => (
        <p className="said" key={line}>
          {line}
        </p>
      ))}
      <div className="drawer-ground" ref={page}>
        <button className="open" onClick={() => setOpen(true)} ref={opener} type="button">
          Open the drawer
        </button>
        {ground}
      </div>
      {phase === 'away' ? null : (
        <>
          <div aria-hidden className={`drawer-veil drawer-veil-${phase}`} />
          <div aria-label="Details" aria-modal className={`drawer-panel drawer-panel-${phase}`} ref={panel} role="dialog" tabIndex={-1}>
            <div className="drawer-header">
              <p className="title">Details</p>
              <button className="open" onClick={() => setOpen(false)} ref={closer} type="button">
                Close
              </button>
            </div>
            <div className="drawer-body">
              <Content loaded={loaded} />
            </div>
            <div className="drawer-footer">
              <button className="open" type="button">
                Leave
              </button>
              <button className="open" type="button">
                Save
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  )
}
const ground = rows(60)
