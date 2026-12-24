import { Tabs } from 'one'

export default function Layout() {
  return (
    <Tabs>
      <Tabs.Screen name="rows" options={{ title: 'Rows' }} />
      <Tabs.Screen name="pages" options={{ title: 'Pages' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  )
}
