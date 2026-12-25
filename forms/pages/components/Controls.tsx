import { useEffect, useRef, useState } from 'react'
import { report } from './platform'

const ignore = () => {}
// farther down than what a list keeps ready below its window
const FAR = 2400

/** Controls of each kind that all take another look far below what shows, and are scrolled to then. */
export function Controls() {
  const list = useRef<HTMLDivElement>(null)
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!changed) return setChanged(true)
      list.current?.scrollTo(0, FAR)
      void report({ stands: 'controls' })
    }, 300)
    return () => clearTimeout(timer)
  }, [changed])
  const said = changed ? 'new' : 'old'
  const chosen = changed ? 'second' : 'first'
  const choices = (
    <>
      <option value="first">first choice</option>
      <option value="second">second choice</option>
    </>
  )
  return (
    <div className="list" ref={list}>
      <div style={{ height: FAR }} />
      <div className="controls">
        <input aria-label="Filled" className="field" onChange={ignore} type="text" value={`${said} text`} />
        <input aria-label="Cut off" className="field" onChange={ignore} type="text" value={`${said} text longer than its field`} />
        <input aria-label="Empty" className="field" onChange={ignore} placeholder={`${said} placeholder`} type="text" value="" />
        <input aria-label="Emptied" className="field" onChange={ignore} placeholder="placeholder" type="text" value={changed ? '' : 'old text'} />
        <input aria-label="Disabled" className="field" disabled onChange={ignore} type="text" value={`${said}, disabled`} />
        <input aria-label="From right to left" className="field" onChange={ignore} type="text" value={`${said} שלום`} />
        <textarea aria-label="Note" className="field field-wide" onChange={ignore} rows={3} value={`${said} note,\nits second line\nand its third`} />
        <textarea aria-label="Empty note" className="field field-wide" onChange={ignore} placeholder={`${said} placeholder of a note`} rows={2} value="" />
        <textarea aria-label="Disabled note" className="field field-wide" disabled onChange={ignore} rows={2} value={`${said} note, disabled`} />
        <select aria-label="Choice" className="field" onChange={ignore} value={chosen}>
          {choices}
        </select>
        <select aria-label="Disabled choice" className="field" disabled onChange={ignore} value={chosen}>
          {choices}
        </select>
        <input aria-label="On" checked={changed} onChange={ignore} type="checkbox" />
        <input aria-label="Off" checked={!changed} onChange={ignore} type="checkbox" />
        <input aria-label="On, disabled" checked={changed} disabled onChange={ignore} type="checkbox" />
        <input aria-label="Share" className="share" max={100} min={0} onChange={ignore} type="range" value={changed ? 100 : 0} />
        <input aria-label="Disabled share" className="share" disabled max={100} min={0} onChange={ignore} type="range" value={changed ? 25 : 75} />
      </div>
    </div>
  )
}
