import { Filled } from '../filled'

// Photos of 16 MB each once decoded: what waits, what is decoded side by side and what the cache keeps.
const sources = Array.from({ length: 24 }, (_, index) => `https://picsum.photos/seed/one-large-${index}/2000`)

export default function Large() {
  return <Filled page="large" sources={sources} size={48} />
}
