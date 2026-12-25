import { Link } from 'one'
import { useEffect } from 'react'
import { report } from './platform'

/** What each group of pages shows, with the addresses of the pages. */
const groups: readonly { readonly shows: string; readonly pages: readonly string[]; readonly routes?: readonly ('/fling' | '/far' | `/far?${string}`)[] }[] = [
  { shows: 'Forms', pages: ['fields', 'fields-wrong', 'checks', 'sliders', 'sliders-drawn', 'labelled', 'note'] },
  { shows: 'Boxes with a border', pages: ['bordered'] },
  { shows: 'Pictures', pages: ['drawings', 'photos'] },
  { shows: 'State set in every animation frame', pages: ['count', 'pushed', 'counters', 'chart', 'dragged'] },
  { shows: 'A promise made in a commit', pages: ['settled'] },
  { shows: 'A render of 20 ms', pages: ['slow', 'slow-beside-finger'] },
  { shows: 'A list scrolled below frosted glass', pages: ['header', 'bars', 'backdrop', 'bars-still', 'backdrop-still'] },
  { shows: 'A long list that comes and goes', pages: ['rows', 'rows-still', 'search', 'article'] },
  { shows: 'Buttons', pages: ['buttons'] },
  { shows: 'A box that grows above a list', pages: ['grows'] },
  { shows: 'Small changes beside many elements', pages: ['selected', 'texts', 'colors'] },
  { shows: 'Icons', pages: ['icons', 'tinted'] },
  { shows: 'Cards that rise with their shadows', pages: ['raised'] },
  { shows: 'Lists to fling', pages: [], routes: ['/fling', '/far', '/far?move=jump', '/far?move=smooth'] },
]

export function Menu() {
  useEffect(() => void report({ ready: 'menu' }), [])
  return (
    <main className="menu">
      {groups.map(({ shows, pages, routes = [] }) => (
        <section key={shows}>
          <h2 className="shows">{shows}</h2>
          {pages.map((name) => (
            <Link className="page" href={`/?only=${name}` as const} key={name}>
              {name}
            </Link>
          ))}
          {routes.map((route) => (
            <Link className="page" href={route} key={route}>
              {route.slice(1)}
            </Link>
          ))}
        </section>
      ))}
    </main>
  )
}
