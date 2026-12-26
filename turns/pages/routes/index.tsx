import { useSearchParams } from 'one'
import { Menu } from '../components/Menu'
import { Run } from '../components/Run'
import { areTransitions, Transitions } from '../components/Transitions'

/** Runs the pages `only` names, comma-separated, or lists those of speed-pages. Each line of a run carries the `run` its address gives it. */
export default function Index() {
  const search = useSearchParams()
  const [only, run] = [search.get('only'), search.get('run')]
  if (only === null) return <Menu />
  const Pages = areTransitions(only) ? Transitions : Run
  return <Pages key={`${only} ${run}`} names={only} run={run} />
}
