// Prints a page of the app, or the notice its three pages share, each with enough text that One gives it a script.
// Usage: node pages.mjs home|about|prices|notice
const name = process.argv[2]
const lines = Array.from({ length: 600 }, (_, index) => `${name} line ${index} of the page's own text`)
const list = `const LINES = ${JSON.stringify(lines, null, 2)}\n`
console.log(name === 'notice' ? `${list}
export function Notice() {
  return <footer>{LINES.map((line) => <p key={line}>{line}</p>)}</footer>
}` : `import { Link } from 'one'
import { Notice } from '../components/notice'

${list}
export default function Page() {
  return (
    <main>
      <nav><Link href="/">home</Link> <Link href="/about">about</Link> <Link href="/prices">prices</Link></nav>
      <h1>${name}</h1>
      {LINES.map((line) => <p key={line}>{line}</p>)}
      <Notice />
    </main>
  )
}`)
