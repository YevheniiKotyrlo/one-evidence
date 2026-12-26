import { Head, Slot } from 'one'

export default function Layout() {
  return (
    <>
      <Head>
        <title>One speed</title>
        <meta content="width=device-width, initial-scale=1" name="viewport" />
      </Head>
      <Slot />
    </>
  )
}
