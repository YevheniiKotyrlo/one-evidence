type Engine = {
  __peachCall: (name: 'imageRequest', id: number, source: string, headers: string, isPrefetch: boolean) => void
  peachImageRequestFinished?: (id: number, width: number, height: number, error: string | null) => void
}

/** Asks for a picture's size with headers, as React Native's `Image.getSizeWithHeaders` does in an app of One. */
export const sized = (source: string, headers: Record<string, string>, end: (size: string) => void) => {
  const engine = globalThis as unknown as Engine
  const others = engine.peachImageRequestFinished
  const own = 1_000_001
  engine.peachImageRequestFinished = (id, width, height, error) => (id === own ? end(error ?? `${width} x ${height}`) : others?.(id, width, height, error))
  engine.__peachCall('imageRequest', own, source, JSON.stringify(headers), false)
}
