import { Busy } from '../components/Busy'

// enough labels that every other frame callback takes most of a 120 Hz refresh
export default function Page() {
  return <Busy count={60} />
}
