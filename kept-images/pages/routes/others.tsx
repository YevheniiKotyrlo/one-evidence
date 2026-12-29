import { useRef, useState } from 'react'
import { asked } from '../asked'
import { received } from '../received'
import { sized } from '../sized'

const picture = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/1f600.png'
const text = 'https://cdn.jsdelivr.net/npm/react@19.1.0/cjs/react.development.js'
const secret = 'https://fastly.picsum.photos/id/905/200/200.jpg?hmac=PxOdpEd_gpj1SeeC1DMysEuacd5-lp9jjs1wfD4ds74'

// After a picture loaded: the app's own request of a text anyone may keep, twice, then a picture asked for with a
// header and shown without one. It says in the log, as `others {...}`, what came over the network for each.
export default function Others() {
  const said = useRef<Record<string, unknown>>({})
  const [isShown, setShown] = useState(false)
  const before = useRef(0)
  const start = () => {
    said.current.app = [asked(text), asked(text)]
    before.current = received()
    sized(secret, { Authorization: 'Bearer one' }, (size) => {
      said.current.sized = size
      setTimeout(() => {
        said.current.withHeader = received() - before.current
        before.current = received()
        setShown(true)
      }, 1500)
    })
  }
  const end = () => {
    said.current.shownWithout = received() - before.current
    console.error(`others ${JSON.stringify(said.current)} end`)
  }
  return (
    <main style={{ backgroundColor: 'white', color: 'black', height: '100dvh', padding: '64px 16px' }}>
      <img src={picture} alt="" width={48} height={48} onLoad={start} />
      {isShown && <img src={secret} alt="" width={200} height={200} onLoad={end} onError={end} />}
    </main>
  )
}
