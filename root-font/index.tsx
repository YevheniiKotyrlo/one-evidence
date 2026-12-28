import { useEffect, useRef, useState } from 'react'
import './index.css'

const ROOT_FONT_SIZE = '32px'

export default function Page() {
  const bar = useRef<HTMLDivElement>(null)
  const [hasRule, setHasRule] = useState(false)
  const [lines, setLines] = useState<string[]>([])
  useEffect(() => {
    const root = document.documentElement
    const read = (way: string) => {
      const width = bar.current?.getBoundingClientRect().width
      const size = root === null ? 'no root' : getComputedStyle(root).fontSize
      setLines((before) => [...before, `${way}: 10rem is ${width} px, the root computes ${size}`])
    }
    const timers = [
      setTimeout(() => read('untouched'), 500),
      setTimeout(() => root?.style.setProperty('font-size', ROOT_FONT_SIZE), 1000),
      setTimeout(() => read('inline style'), 2000),
      setTimeout(() => root?.style.removeProperty('font-size'), 2500),
      setTimeout(() => read('taken off'), 3500),
      setTimeout(() => setHasRule(true), 4000),
      setTimeout(() => read('rule of html'), 5000),
    ]
    return () => timers.forEach(clearTimeout)
  }, [])
  return (
    <div className="root" style={{ color: '#111111', fontSize: 14 }}>
      {hasRule ? <style>{`html { font-size: ${ROOT_FONT_SIZE}; }`}</style> : null}
      <div className="ten" ref={bar} />
      {lines.map((line) => <p key={line}>{line}</p>)}
    </div>
  )
}
