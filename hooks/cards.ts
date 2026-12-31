// The message cards, drawn. A corner is 24 points, so a one-line message still fits two and never stretches; the edges between do.
type Path = { d: string; color: `#${string}` }
type Card = { viewBox: number; slice: number; paths: readonly Path[] }
const dot = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const box = (x: number, y: number, x2: number, y2: number, r: number): string =>
  `M${x + r} ${y}H${x2 - r}A${r} ${r} 0 0 1 ${x2} ${y + r}V${y2 - r}A${r} ${r} 0 0 1 ${x2 - r} ${y2}H${x + r}A${r} ${r} 0 0 1 ${x} ${y2 - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`

export const YOURS = '#1b1407'
export const MINE = '#0c0920'

/** The person's: a nerve down the side that faces the brain, with an ending at each corner. */
export const yourCard: Card = {
  viewBox: 96,
  slice: 24,
  paths: [
    { d: box(1, 1, 90, 95, 15), color: '#8a6a2c' },
    { d: box(2.2, 2.2, 88.8, 93.8, 14), color: YOURS },
    { d: 'M87.4 14H90.6V82H87.4Z', color: '#ffc861' },
    { d: dot(89, 15, 6.5), color: '#ffc86140' },
    { d: dot(89, 81, 6.5), color: '#ffc86140' },
    { d: dot(89, 15, 3.6), color: '#ffe2a3' },
    { d: dot(89, 81, 3.6), color: '#ffe2a3' },
  ],
}

/** Claude's: a stack of cells on the side that faces the brain. */
export const myCard: Card = {
  viewBox: 96,
  slice: 24,
  paths: [
    { d: box(1, 1, 90, 95, 9), color: '#4d4194' },
    { d: box(2.2, 2.2, 88.8, 93.8, 8), color: MINE },
    { d: 'M88.2 22H90.8V74H88.2Z', color: '#a493ff' },
    ...[8, 13, 18, 74, 79, 84].map((y, i): Path => ({ d: `M86 ${y}H95V${y + 3.5}H86Z`, color: i === 1 || i === 4 ? '#d8d0ff' : '#8b78ff' })),
  ],
}
