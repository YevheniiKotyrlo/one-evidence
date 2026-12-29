import { TrafficStats } from 'one/android/android.net'
import { Process } from 'one/android/android.os'

/** The bytes the app has received from the network since the phone started. */
export const received = () => Number(TrafficStats.getUidRxBytes(Process.myUid()))
