import { ScrollView } from 'react-native'
import { fill, rows, useReady } from '../components/List'

/** A list nothing follows. */
export default function Plain() {
  useReady('plain')
  return <ScrollView style={fill}>{rows}</ScrollView>
}
