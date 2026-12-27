/** Logs a line, which a script that takes pictures or drags a thumb waits for. console.error is the method an app built for release logs on Android. */
export function report(line: Readonly<Record<string, unknown>>) {
  console.error(`page ${JSON.stringify(line)}`)
}
