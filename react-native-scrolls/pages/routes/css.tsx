import { rows, useReady } from '../components/List'

/** The same rows in a box the page's own style scrolls, whose view is One's own in this host as well. */
export default function Css() {
  useReady('css')
  return <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflowY: 'auto', backgroundColor: '#ffffff' }}>{rows}</div>
}
