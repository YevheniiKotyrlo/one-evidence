export const lightened = 2000
export const settled = 1000
export const watched = 5000
export const read = 1000

export const rest = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds))

export function Row({ id }: { id: number }) {
  return (
    <div className="row">
      <div className="picture" />
      <div className="words">
        <div>Customer {id}</div>
        <div className="line">Haircut and a beard trim, {9 + (id % 9)}:30</div>
      </div>
      <div>€{20 + id}</div>
    </div>
  )
}

export function Rows({ count, from }: { count: number; from: number }) {
  return Array.from({ length: count }, (_, row) => <Row key={row} id={from + row} />)
}

export function Sheet({ name }: { name: string }) {
  return (
    <div className="sheet">
      <p style={{ margin: 0, padding: 16 }}>{name}</p>
      <div className="scrolls">
        <Rows count={20} from={100} />
      </div>
    </div>
  )
}
