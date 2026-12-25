/** One renders React within the frame that draws it, so the next frame starts once a change is drawn. */
export const FRAMES_UNTIL_DRAWN = 1

/** Logs a line. console.error is the method an app built for release logs on Android. */
export async function report(line: Readonly<Record<string, unknown>>) {
  console.error(`speed ${JSON.stringify(line)}`)
}
