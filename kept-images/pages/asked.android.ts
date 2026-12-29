import { StrictMode, StrictMode_ThreadPolicy_Builder } from 'one/android/android.os'
import { URL as JavaURL } from 'one/android/java.net'
import { Scanner } from 'one/android/java.util'
import { received } from './received'

/** Reads a text with a request the app itself makes with Android's client, and answers how many bytes came over the network for it. */
export const asked = (address: string) => {
  StrictMode.setThreadPolicy(new StrictMode_ThreadPolicy_Builder().permitNetwork().build())
  const before = received()
  const body = new Scanner(new JavaURL(address).openStream())
  while (body.hasNextLine()) body.nextLine()
  body.close()
  return received() - before
}
