const folder = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72'

/** Six pictures anyone may keep for a year. */
export const after = Array.from({ length: 6 }, (_, index) => `${folder}/${(0x1f610 + index).toString(16)}.png`)
