import { FlatList, Text, View } from 'react-native'
import { fill, useReady } from '../components/List'

const items: readonly number[] = Array.from({ length: 4000 }, (_, at) => at)
const words = ['row', 'mounted', 'as', 'it', 'nears', 'the', 'screen'] as const

function Row({ at }: { readonly at: number }) {
  return (
    <View style={{ height: 64, flexDirection: 'row', alignItems: 'center', backgroundColor: at % 2 === 0 ? '#003f5c' : '#2f7f9f' }}>
      {words.map((word) => (
        <View key={word} style={{ padding: 4 }}>
          <Text style={{ color: '#ffffff', fontSize: 12 }}>{`${word} ${at}`}</Text>
        </View>
      ))}
    </View>
  )
}

/** A list whose rows React mounts as they near the screen, so a fling is a scroll and renders at once. */
export default function Windowed() {
  useReady('windowed')
  return <FlatList style={fill} data={items} keyExtractor={String} getItemLayout={(_, index) => ({ length: 64, offset: 64 * index, index })} renderItem={({ item }) => <Row at={item} />} />
}
