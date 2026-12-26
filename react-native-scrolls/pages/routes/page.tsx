import { List } from '../components/List'

/** A list that rests on whole pages, whose glide React Native steps by an animator of its own. */
export default function Page() {
  return <List name="page" paging />
}
