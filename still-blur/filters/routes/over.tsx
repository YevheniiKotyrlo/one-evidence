import { useEffect } from 'react'
import { rest, settled, Sheet, watched } from '../parts'
import '../app.css'

// a screen that lets the one below it through, with the blur in it, so what is behind the blur stands in the stack
export default function Over() {
  useEffect(() => {
    const measure = async () => {
      await rest(settled)
      console.log('[blur] screen-of-a-stack begins')
      // its frames are read more slowly than the other scenes'
      await rest(2 * watched)
      console.log('[blur] screen-of-a-stack ends')
      console.log('[blur] Done')
    }
    void measure()
  }, [])
  return (
    <main style={{ color: 'black', height: '100dvh', overflow: 'hidden', position: 'relative' }}>
      <div style={{ backdropFilter: 'blur(24px)', backgroundColor: 'rgb(0 0 0 / 0.3)', inset: 0, position: 'absolute' }} />
      <Sheet name="screen-of-a-stack" />
    </main>
  )
}
