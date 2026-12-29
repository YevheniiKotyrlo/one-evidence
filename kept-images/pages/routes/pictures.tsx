// The page of #1749.
const folder = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72'
const pictures = Array.from({ length: 24 }, (_, index) => `${folder}/${(0x1f600 + index).toString(16)}.png`)

export default function Pictures() {
  return (
    <main style={{ backgroundColor: 'white', color: 'black', height: '100dvh', padding: '96px 24px' }}>
      <p>24 pictures belong below</p>
      {pictures.map((picture) => (
        <img key={picture} src={picture} alt="" width={40} height={40} />
      ))}
    </main>
  )
}
