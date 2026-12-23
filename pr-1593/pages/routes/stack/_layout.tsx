import { Stack } from 'one'

// a native stack takes a covered page's views out of the window and puts them back when the page shows again
export default function Layout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
