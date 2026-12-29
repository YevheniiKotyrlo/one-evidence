import { CookieHandler, CookieManager, URI } from 'one/android/java.net'
import { HashMap } from 'one/android/java.util'

let manager: CookieManager

/** Has the app keep and send cookies, as an app with a sign-in does. */
export const signedIn = () => {
  manager = new CookieManager()
  CookieHandler.setDefault(manager)
}

/** The cookies a request of the address is sent with now. */
export const cookies = (address: string) => manager.get(new URI(address), new HashMap()).toString()
