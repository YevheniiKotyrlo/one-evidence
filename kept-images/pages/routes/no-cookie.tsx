import { answer } from '../answer'
import { Filled } from '../filled'

// The answer of the page `cookie`, asked for at the next launch without a cookie.
export default function NoCookie() {
  return <Filled page="no-cookie" sources={[answer]} size={48} />
}
