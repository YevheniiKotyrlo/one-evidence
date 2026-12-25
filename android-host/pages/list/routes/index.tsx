import { useEffect, useRef, type ComponentRef } from 'react'
import { ScrollView, View } from 'react-native'

const LIST = { rows: 20, row: 40, room: 300, tall: 160, wide: 320 } as const
const ROOMS = ['below', 'beside', 'an empty box'] as const
type Room = (typeof ROOMS)[number]

/** How far a list goes whose room after its last row counts. */
const endOf = (room: Room) => LIST.rows * LIST.row + LIST.room - (room === 'beside' ? LIST.wide : LIST.tall)

function RoomyList({ room, onOffset }: { readonly room: Room; readonly onOffset: (offset: number) => void }) {
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const horizontal = room === 'beside'
  useEffect(() => {
    const goes = setTimeout(() => list.current?.scrollToEnd({ animated: false }), 500)
    return () => clearTimeout(goes)
  }, [])
  return (
    <ScrollView
      contentContainerStyle={room === 'below' ? { paddingBottom: LIST.room } : horizontal ? { paddingRight: LIST.room } : undefined}
      horizontal={horizontal}
      onScroll={({ nativeEvent: { contentOffset } }) => onOffset(horizontal ? contentOffset.x : contentOffset.y)}
      ref={list}
      scrollEventThrottle={16}
      style={{ width: LIST.wide, height: LIST.tall, flexGrow: 0, marginBottom: 12, backgroundColor: '#dbeafe' }}
    >
      {Array.from({ length: LIST.rows }, (_, at) => (
        <View key={at} style={{ width: horizontal ? LIST.row : LIST.wide, height: horizontal ? LIST.tall : LIST.row, backgroundColor: at % 2 === 0 ? '#003f5c' : '#2f7f9f' }} />
      ))}
      {room === 'an empty box' ? <View style={{ height: LIST.room }} /> : null}
    </ScrollView>
  )
}

/** Lists with room after their last row, each taken to its end, which say how far they came. */
export default function Padded() {
  const offsets = useRef<Partial<Record<Room, number>>>({})
  useEffect(() => {
    // console.error is the method an app built for release logs on Android
    const tells = setTimeout(
      () => console.error(`speed ${JSON.stringify({ stands: 'padded', lists: ROOMS.map((room) => ({ room, offset: offsets.current[room] ?? 0, end: endOf(room) })) })}`),
      1500,
    )
    return () => clearTimeout(tells)
  }, [])
  return (
    <View style={{ flex: 1, paddingTop: 120, paddingLeft: 24, backgroundColor: '#ffffff' }}>
      {ROOMS.map((room) => (
        <RoomyList
          key={room}
          onOffset={(offset) => {
            offsets.current[room] = offset
          }}
          room={room}
        />
      ))}
    </View>
  )
}
