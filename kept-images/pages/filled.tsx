import { useRef, useState } from 'react'
import { received } from './received'

/** A page of pictures that says in the log, as `filled {...}`, how long after its first render the first and the last ended, and what the app received from the network since then. */
export function Filled({ page, sources, size }: { page: string; sources: readonly string[]; size: number }) {
  const [started] = useState(() => ({ at: Date.now(), received: received() }))
  const ended = useRef({ all: 0, loaded: 0 })
  const [loaded, setLoaded] = useState(0)
  const end = (isLoaded: boolean) => {
    ended.current.all += 1
    if (isLoaded) setLoaded((ended.current.loaded += 1))
    if (ended.current.all === 1 || ended.current.all === sources.length)
      console.error(`filled ${JSON.stringify({ page, ended: ended.current.all, of: sources.length, loaded: ended.current.loaded, ms: Date.now() - started.at, received: received() - started.received })} end`)
  }
  return (
    <main style={{ backgroundColor: 'white', color: 'black', height: '100dvh', padding: '64px 16px' }}>
      <p>{loaded} of {sources.length} loaded</p>
      {sources.map((source) => (
        <img key={source} src={source} alt="" width={size} height={size} onLoad={() => end(true)} onError={() => end(false)} />
      ))}
    </main>
  )
}
