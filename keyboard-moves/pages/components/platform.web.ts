/** A browser renders React before the frame that draws it, so the second frame from there starts once a change is drawn. */
export const FRAMES_UNTIL_DRAWN = 2

/** Posts a line to the port after the page's own, where whoever serves the page may listen, and logs it. */
export async function report(line: Readonly<Record<string, unknown>>) {
  console.log(`speed ${JSON.stringify(line)}`)
  const address = `http://${location.hostname}:${Number(location.port) + 1}/`
  await fetch(address, { method: 'POST', mode: 'no-cors', body: JSON.stringify(line), signal: AbortSignal.timeout(10_000) }).catch(() => {})
}
