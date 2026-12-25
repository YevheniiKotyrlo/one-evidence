import { useSearchParams } from 'one'
import { Drawers } from '../components/Drawers'

/** Opens and closes the drawers `only` names, comma-separated, or lists them all. Each line of a run carries the `run` its address gives it. */
export default function Index() {
  const search = useSearchParams()
  const [only, run] = [search.get('only'), search.get('run')]
  return <Drawers key={`${only} ${run}`} names={only} run={run} />
}
