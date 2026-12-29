import { useState } from 'react'
import { answer } from '../answer'
import { cookies, signedIn } from '../cookies'
import { Filled } from '../filled'

// A server gives the app a cookie, and then an answer that varies by it. It is no image, so its load ends in an error.
export default function Cookie() {
  const [isSignedIn, setSignedIn] = useState(() => {
    signedIn()
    return false
  })
  const end = () => {
    console.error(`sent with ${cookies(answer)}`)
    setSignedIn(true)
  }
  if (isSignedIn) return <Filled page="cookie" sources={[answer]} size={48} />
  return <img src="https://httpbin.org/cookies/set/one/1" alt="" width={20} height={20} onLoad={end} onError={end} />
}
