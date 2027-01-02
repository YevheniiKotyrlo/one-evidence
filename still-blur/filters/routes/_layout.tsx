import { Stack } from 'one'

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="over" options={{ presentation: 'transparentModal' }} />
    </Stack>
  )
}
