import { useSearchParams } from 'one'
import { Flush } from '../components/Flush'
import { Form } from '../components/Form'

/** Runs the page `only` names. Each line of a run carries the `run` its address gives it. */
export default function Index() {
  const search = useSearchParams()
  const [only, run] = [search.get('only'), search.get('run')]
  return only === 'form' ? <Form key={run} run={run} /> : <Flush key={run} run={run} />
}
