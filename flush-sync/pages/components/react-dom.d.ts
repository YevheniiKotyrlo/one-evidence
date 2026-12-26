// One bundles this function and ships no type for it
declare module 'react-dom' {
  export function flushSync<T>(update: () => T): T
}
