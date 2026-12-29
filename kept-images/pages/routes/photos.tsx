import { Filled } from '../filled'

// Small photos, as the issue's page loads them.
const sources = Array.from({ length: 24 }, (_, index) => `https://picsum.photos/seed/one-${index}/200`)

export default function Photos() {
  return <Filled page="photos" sources={sources} size={48} />
}
