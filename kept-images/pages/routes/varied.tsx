import { Filled } from '../filled'

// Six answers anyone may keep for ten minutes, whose server writes its `Vary: accept-encoding` in lower case. They are no images, so each ends in an error.
const sources = Array.from({ length: 6 }, (_, index) => `https://httpbin.org/response-headers?vary=accept-encoding&cache-control=max-age%3D600&answer=${index}`)

export default function Varied() {
  return <Filled page="varied" sources={sources} size={48} />
}
