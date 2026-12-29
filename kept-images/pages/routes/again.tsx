import { after } from '../after'
import { Filled } from '../filled'

// The six pictures of the page `cancelled`, at the next launch.
export default function Again() {
  return <Filled page="again" sources={after} size={48} />
}
