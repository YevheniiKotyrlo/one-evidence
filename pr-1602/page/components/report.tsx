/** Hands the run one line, which the app logs: console.error is the method Android's runtime logs. */
export async function report(entry: Readonly<Record<string, unknown>>) {
  console.error(`speed ${JSON.stringify(entry)}`)
}
