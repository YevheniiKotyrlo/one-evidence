import { useState } from 'react'

export function Slider(props: {
  name: string
  look?: string
  input?: string
  start?: number
  disabled?: boolean
  drawn?: boolean
}) {
  const { name, look = '', input, start = 40, disabled, drawn } = props
  const [value, setValue] = useState(start)
  return (
    <>
      <p>
        {name}: {value}
      </p>
      <div className={`slider ${look}`}>
        {look === 'covered' && <div className="track" />}
        <input
          type="range"
          className={input}
          aria-label={name}
          disabled={disabled}
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
        />
        {drawn && <div className="thumb" style={{ left: `calc((100% - 32px) * ${value / 100})` }} />}
      </div>
    </>
  )
}
