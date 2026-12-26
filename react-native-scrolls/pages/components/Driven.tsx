import { useMemo } from 'react'
import { Animated } from 'react-native'
import { fill, header, rows, useReady } from './List'

/** A header held at the top by an animated value the scroll drives, as a collapsing header is. */
export function Driven({ name, paging = false }: { readonly name: string; readonly paging?: boolean }) {
  const top = useMemo(() => new Animated.Value(0), [])
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: top } } }], { useNativeDriver: true }), [top])
  useReady(name)
  return (
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={1} pagingEnabled={paging} style={fill}>
      <Animated.View style={[header, { transform: [{ translateY: top }] }]} />
      {rows}
    </Animated.ScrollView>
  )
}
