import { useSearchParams } from 'one'
import { useEffect, useRef } from 'react'
import { range } from '../components/pages'
import { report } from '../components/platform'

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
const ROW = 64

/**
 * A list of 400 rows in two dark colors on white, so whatever a film shows white in it is a row that is not drawn yet.
 * `move` takes it from end to end six times, at once with `jump` and with the platform's own animation with `smooth`.
 */
export default function Far() {
  const move = useSearchParams().get('move')
  const list = useRef<HTMLElement>(null)

  useEffect(() => {
    let ended = false
    const run = async () => {
      await wait(1500)
      await report({ ready: 'far' })
      for (let step = 1; step <= 6 && !ended && move !== null; step += 1) {
        const top = step % 2 === 1 ? 400 * ROW : 0
        if (move === 'jump') list.current?.scrollTo(0, top)
        else list.current?.scrollTo({ top, behavior: 'smooth' })
        await wait(1200)
      }
    }
    void run()
    return () => {
      ended = true
    }
  }, [move])

  return (
    <main ref={list} style={{ position: 'absolute', inset: 0, overflowY: 'auto', backgroundColor: '#ffffff' }}>
      {range(400).map((at) => (
        <div key={at} style={{ display: 'flex', alignItems: 'center', height: ROW, backgroundColor: at % 2 === 0 ? '#003f5c' : '#2f7f9f' }}>
          <span style={{ width: 40, height: 40, borderRadius: 20, marginLeft: 12, marginRight: 12, backgroundColor: '#ffa600' }} />
          <p style={{ margin: 0, color: '#ffa600' }}>Row {at + 1}</p>
        </div>
      ))}
    </main>
  )
}
