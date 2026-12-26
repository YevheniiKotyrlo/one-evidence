import { useEffect, useRef, type ComponentRef } from 'react'
import { type ScrollView } from 'react-native'
import { List } from '../components/List'

/** A list a script takes 1500 dp on and back again, over and over. */
export default function Command() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  useEffect(() => {
    let far = false
    const timer = setInterval(() => {
      far = !far
      scroll.current?.scrollTo({ y: far ? 1500 : 200, animated: true })
    }, 600)
    return () => clearInterval(timer)
  }, [])
  return <List name="command" scroll={scroll} />
}
