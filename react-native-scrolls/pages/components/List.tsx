import { useEffect, type ComponentRef, type ReactNode, type RefObject } from 'react'
import { ScrollView, View } from 'react-native'

/** Logs a line. console.error is the method an app built for release logs on Android. */
export const report = (line: Readonly<Record<string, unknown>>) => console.error(`speed ${JSON.stringify(line)}`)

export const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#ffffff' } as const
export const header = { height: 60, backgroundColor: '#ff00ff', zIndex: 1 } as const

/** Rows in two plain colors, against which a film shows whether the header holds still. */
export const rows: ReactNode = Array.from({ length: 400 }, (_, at) => (
  <View key={at} style={{ height: 64, backgroundColor: at % 2 === 0 ? '#003f5c' : '#2f7f9f' }} />
))

/** Says the page stands. */
export const useReady = (name: string) => useEffect(() => report({ ready: name }), [name])

/** React Native's own list under a header it holds at the top. */
export function List({ name, paging = false, scroll }: { readonly name: string; readonly paging?: boolean; readonly scroll?: RefObject<ComponentRef<typeof ScrollView> | null> }) {
  useReady(name)
  return (
    <ScrollView ref={scroll} stickyHeaderIndices={[0]} pagingEnabled={paging} style={fill}>
      <View style={header} />
      {rows}
    </ScrollView>
  )
}
