import './form.css'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { report } from './platform'

const FIELDS = ['Name', 'City', 'Phone'] as const

/** Save marks the empty fields inside flushSync and then focuses the first marked one, as a form that leads to its first mistake does. */
export function Form({ run }: { readonly run: string | null }) {
  const [empty, setEmpty] = useState<readonly string[]>([])
  const form = useRef<HTMLFormElement>(null)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    const { left, top, width, height } = form.current!.querySelector('button')!.getBoundingClientRect()
    void report({ run, ready: 'form', at: [(left + width / 2) / innerWidth, top + height / 2, innerWidth] })
  }, [run])

  const save = () => {
    flushSync(() => setEmpty(FIELDS.filter((_, at) => inputs.current[at]?.value === '')))
    const first = inputs.current.findIndex((input) => input?.getAttribute('aria-invalid') === 'true')
    inputs.current[first]?.focus()
    void report({ run, page: 'form', led: FIELDS[first] ?? null })
  }

  return (
    <main className="form-page">
      <h1>Delivery</h1>
      <form ref={form}>
        {FIELDS.map((name, at) => {
          const wrong = empty.includes(name)
          return (
            <label key={name}>
              <span className={wrong ? 'wrong name' : 'name'}>{wrong ? `${name}: fill this in` : name}</span>
              <input ref={(input) => void (inputs.current[at] = input)} name={name} aria-invalid={wrong} className={wrong ? 'wrong field' : 'field'} />
            </label>
          )
        })}
        <button type="button" className="save" onClick={save}>
          Save
        </button>
      </form>
    </main>
  )
}
