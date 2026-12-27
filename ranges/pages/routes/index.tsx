import { useSearchParams } from 'one'
import { pages } from '../components/pages'

/** The page that `only` names. */
export default function Index() {
  const Page = pages[useSearchParams().get('only') ?? 'ranges']
  return <main className="stage">{Page ? <Page /> : null}</main>
}
