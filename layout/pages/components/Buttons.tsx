import { useState } from 'react'

const mark = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#10b981"/><path d="M7 12l3 3 7-7" fill="none" stroke="#ffffff" stroke-width="2"/></svg>')}`

/** Buttons the system draws and ones the page does, what each hears of a tap, and what is drawn over and inside them. */
export function Buttons() {
  const [heard, setHeard] = useState('nothing')
  const [taps, setTaps] = useState(0)
  const [styled, setStyled] = useState(false)
  const says = (name: string) => () => setHeard(name)
  return (
    <div className="list">
      <p style={{ margin: 12, height: 20, color: '#111827' }}>{`Heard: ${heard}`}</p>
      <div className="line">
        <button onClick={says('system')}>System</button>
        <button disabled onClick={says('system off')}>
          System off
        </button>
        <input onClick={says('input')} type="button" value="Input" />
      </div>
      <div className="line">
        <button onClick={() => setTaps((count) => count + 1)}>{taps ? `Tapped ${'again '.repeat(taps)}` : 'Grows'}</button>
        <button onClick={says('parts')}>
          <b>Two</b> <i>parts</i>
        </button>
      </div>
      <div className="line">
        <button onClick={says('page')} className="drawn">
          Page
        </button>
        <button disabled onClick={says('page off')} className="drawn" style={{ opacity: 0.4 }}>
          Page off
        </button>
        <button onClick={() => setStyled((was) => !was)} className={styled ? 'drawn' : undefined}>
          Changes
        </button>
      </div>
      <div className="line">
        <button onClick={says('faded')} className="drawn">
          <span style={{ filter: 'grayscale(1)', backgroundColor: '#ef4444', padding: 6 }}>Gray</span>
        </button>
        <button onClick={says('picture')} className="drawn" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img alt="" src={mark} style={{ width: 24, height: 24 }} />
          Picture
        </button>
      </div>
      <div style={{ position: 'relative', height: 72 }}>
        <div className="line">
          {['One', 'Two', 'Three'].map((name) => (
            <button key={name} onClick={says(name)} className="drawn">
              {name}
            </button>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 60, top: 0, width: 150, height: 56, backdropFilter: 'blur(6px)', backgroundColor: 'rgba(255, 255, 255, 0.4)', borderRadius: 12 }} />
      </div>
    </div>
  )
}
