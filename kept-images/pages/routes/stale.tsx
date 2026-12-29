import { Filled } from '../filled'

// Pictures their server lets anyone keep for five minutes, and answers with a 304 after that.
const folder = 'https://raw.githubusercontent.com/jdecked/twemoji/v15.1.0/assets/72x72'
const sources = Array.from({ length: 24 }, (_, index) => `${folder}/${(0x1f600 + index).toString(16)}.png`)

export default function Stale() {
  return <Filled page="stale" sources={sources} size={48} />
}
