import { Link } from 'one'
import { useEffect } from 'react'
import { pages } from './pages'
import { report } from './platform'

export function Menu() {
  useEffect(() => void report({ ready: 'menu' }), [])
  return (
    <main className="menu">
      {Object.keys(pages).map((name) => (
        <Link className="page" href={`/?only=${name}` as const} key={name}>
          {name}
        </Link>
      ))}
    </main>
  )
}
