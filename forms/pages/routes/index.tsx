import { useSearchParams } from 'one'
import { Menu } from '../components/Menu'
import { Run } from '../components/Run'

/** Runs the pages `only` names, comma-separated, or lists them all. Each line of a run carries the `run` its address gives it. */
export default function Index() {
  const search = useSearchParams()
  const [only, run] = [search.get('only'), search.get('run')]
  return only === null ? <Menu /> : <Run key={`${only} ${run}`} names={only} run={run} />
}
