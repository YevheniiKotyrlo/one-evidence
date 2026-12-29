import { memo, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const COMMITS = 60
const FIRST = 10
const numbers = (length: number) => Array.from({ length }, (_, index) => index)

interface View { fields: number; named: string; ids: boolean; change: 'text' | 'row'; labels?: boolean }

/** What stands beside the fields, and what each commit changes. */
const scenes = {
  form: { fields: 50, named: 'label', ids: false, change: 'text' },
  related: { fields: 50, named: 'aria-labelledby', ids: false, change: 'text' },
  'form, a row comes and goes': { fields: 50, named: 'label', ids: false, change: 'row' },
  'one field, 2,000 ids': { fields: 1, named: 'label', ids: true, change: 'text' },
  'one field, 2,000 ids, a row comes and goes': { fields: 1, named: 'label', ids: true, change: 'row' },
  'one related field, 2,000 ids': { fields: 1, named: 'aria-labelledby', ids: true, change: 'text' },
  'one related field, 2,000 ids, a row comes and goes': { fields: 1, named: 'aria-labelledby', ids: true, change: 'row' },
  'one described field, 2,000 ids': { fields: 1, named: 'aria-describedby', ids: true, change: 'text' },
  'one described field, 2,000 ids, a row comes and goes': { fields: 1, named: 'aria-describedby', ids: true, change: 'row' },
  'one field, 1,600 labels, a row comes and goes': { fields: 1, named: 'label', ids: false, change: 'row', labels: true },
  '1 new description in each commit, 2,000 ids': { fields: 1, named: 'a new one', ids: true, change: 'text' },
  '8 new descriptions in each commit, 2,000 ids': { fields: 8, named: 'a new one', ids: true, change: 'text' },
  '11 new descriptions in each commit, 2,000 ids': { fields: 11, named: 'a new one', ids: true, change: 'text' },
  '14 new descriptions in each commit, 2,000 ids': { fields: 14, named: 'a new one', ids: true, change: 'text' },
  'aria-label alone': { fields: 50, named: 'aria-label', ids: false, change: 'text' },
  'no field': { fields: 0, named: 'label', ids: true, change: 'text' },
  'no field, a row comes and goes': { fields: 0, named: 'label', ids: true, change: 'row' },
} satisfies Record<string, View>
type Scene = keyof typeof scenes
const names = Object.keys(scenes) as Scene[]

const middle = (times: number[]) => [...times].sort((a, b) => a - b)[times.length >> 1]!.toFixed(2)
const timed = (commit: () => void) => {
  const began = performance.now()
  flushSync(commit)
  return performance.now() - began
}

/** Drawn again by its own letters alone. */
const Field = memo(function Field({ index, named }: { index: number; named: string }) {
  const [text, setText] = useState('')
  const [id, label, hint] = [`field-${index}`, `label-${index}`, `hint-${index}`]
  const name = `Field ${index}`
  const input = { value: text, onInput: (event: { currentTarget: { value: string } }) => typed(event.currentTarget.value, setText), style: { height: 30, width: 160, backgroundColor: 'gold' } }
  if (named === 'aria-label') return <input {...input} aria-label={name} />
  if (named.startsWith('cell-')) return <input {...input} aria-label={name} aria-describedby={named} />
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <label id={label} htmlFor={named === 'label' ? id : undefined}>{name}</label>
      <input
        {...input}
        {...(named === 'label' ? { id } : named === 'aria-describedby' ? { 'aria-label': name, 'aria-describedby': hint } : { 'aria-labelledby': label, 'aria-describedby': hint })}
      />
      <span id={hint}>{`Hint ${index}`}</span>
    </div>
  )
})

const letters: number[] = []
const taps: number[] = []
let told = () => {}
function typed(value: string, setText: (value: string) => void) {
  letters.push(timed(() => setText(value)))
  setTimeout(() => told(), 300)
}

/** Times 60 commits of each scene, then stays on the first for letters and taps, and says the middle of each on the page. */
export default function Names() {
  const [scene, setScene] = useState<Scene>('form')
  const [count, setCount] = useState(0)
  const [said, setSaid] = useState<string[]>([])
  const hears = useRef(false)
  const { fields, named, ids, change, labels }: View = scenes[scene]
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const lines: string[] = []
    const run = (at: number, times: number[]) => {
      times.push(timed(() => setCount((last) => last + 1)))
      if (times.length < COMMITS) timer = setTimeout(run, 30, at, times)
      else {
        lines.push(`${names[at]}: ${middle(times.slice(FIRST))} ms`)
        const next = at + 1
        setScene(names[next] ?? 'form')
        if (next < names.length) timer = setTimeout(run, 1000, next, [])
        else {
          setSaid(lines)
          hears.current = true
          told = () => setSaid([...lines, `letters ${letters.length}: ${letters.length ? middle(letters) : '-'} ms`, `taps ${taps.length}: ${taps.length ? middle(taps) : '-'} ms`])
          setTimeout(told, 1000)
        }
      }
    }
    timer = setTimeout(run, 1500, 0, [])
    return () => clearTimeout(timer)
  }, [])
  const tap = () => {
    taps.push(timed(() => setCount((last) => last + 1)))
    setTimeout(() => told(), 300)
  }
  return (
    <main style={{ height: '100dvh', overflowY: 'auto', padding: '60px 16px', backgroundColor: 'white', color: 'black', fontSize: 14 }}>
      <button onClick={tap} style={{ width: 160, height: 40, backgroundColor: 'gold' }}>Tap beside</button>
      <p style={{ width: 200, height: 20 }}>{change === 'text' ? `count ${count}` : 'count'}</p>
      <p data-testid="said" style={{ height: 240, fontSize: 11, whiteSpace: 'pre-line' }}>{said.join('\n')}</p>
      {change === 'row' && count % 2 ? <div key="row" style={{ height: 20 }} /> : null}
      <div key={scene}>
        {numbers(fields).map((index) => <Field key={index} index={index} named={named === 'a new one' ? `cell-${(count * fields + index) % 400}-0` : named} />)}
        {numbers(400).map((row) => (
          <div key={row} id={ids ? `row-${row}` : undefined} style={{ display: 'flex', height: 20 }}>
            {numbers(4).map((cell) => labels
              ? <label key={cell} htmlFor={`other-${row}-${cell}`} style={{ width: 20, height: 16, backgroundColor: 'lavender' }} />
              : <div key={cell} id={ids ? `cell-${row}-${cell}` : undefined} style={{ width: 20, height: 16, backgroundColor: 'lavender' }} />)}
          </div>
        ))}
      </div>
    </main>
  )
}
