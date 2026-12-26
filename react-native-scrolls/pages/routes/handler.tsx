import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { fill, header, rows, useReady } from '../components/List'

/** A header the page itself holds at the top, by state its scroll handler sets. */
export default function Handler() {
  const [top, setTop] = useState(0)
  useReady('handler')
  return (
    <ScrollView onScroll={(event) => setTop(event.nativeEvent.contentOffset.y)} scrollEventThrottle={1} style={fill}>
      <View style={[header, { transform: [{ translateY: top }] }]} />
      {rows}
    </ScrollView>
  )
}
