// The brain as a still picture, for a person who asked for less motion and for phones. It is
// brain.ts's shape seen from its first angle, so change both together.
const HALF = 420
const GOLDEN = 2.39996323
const X = 1170
const Y = 445
const UNIT = 305

const step = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function cell(h: number, n: number, size: number): readonly [x: number, y: number] {
  const sy = 1 - (2 * n + 1) / HALF
  const flat = Math.sqrt(Math.max(0, 1 - sy * sy))
  const sx = flat * Math.cos(n * GOLDEN)
  const z = flat * Math.sin(n * GOLDEN) * 0.9
  const taper = 1 - 0.24 * step(0.2, 0.9, z) - 0.2 * step(-0.3, -0.9, z)
  const x = (sx * (sx * h > 0 ? 0.39 : 0.21) + h * 0.245) * taper
  const y = sy * (sy > 0 ? 0.55 : 0.36) * (1 - 0.16 * step(0.2, 0.9, z))
  const c = Math.cos(0.95)
  const s = Math.sin(0.95)
  const z1 = z * c - x * s
  const k = (UNIT * size * 3.6) / (3.6 - (y * Math.sin(0.2) + z1 * Math.cos(0.2)) * size)
  return [Math.round(X + (x * c + z * s) * k), Math.round(Y - (y * Math.cos(0.2) - z1 * Math.sin(0.2)) * k)]
}

const kept = new Map<string, string>()

/** Growth, core and age are 0 to 1, moons a whole number. Drawn once for each twentieth of the growth and core, and each fifth of the age. */
export function buildScene(growth: number, core: number, age = 0, moons = 0): string {
  const g = Math.round(growth * 20) / 20
  const c = Math.round(core * 20) / 20
  const a = Math.round(age * 5) / 5
  const key = `${g}/${c}/${a}/${moons}`
  const had = kept.get(key)
  if (had !== undefined) return had

  const size = 0.46 + 0.54 * step(0, 0.9, g)
  let dim = ''
  let bright = ''
  let threads = ''
  for (let i = 0; i < HALF * 2; i++) {
    if ((i * 0.754877666 + 0.13) % 1 > g * 0.98 + 0.05) continue
    const h = i < HALF ? -1 : 1
    const n = i % HALF
    const [x, y] = cell(h, n, size)
    if (i % 4 === 0) bright += `M${x} ${y}h0`
    else dim += `M${x} ${y}h0`
    if (n + 21 < HALF && ((i + 21) * 0.754877666 + 0.13) % 1 <= g * 0.98 + 0.05) {
      const [x2, y2] = cell(h, n + 21, size)
      if (Math.hypot(x2 - x, y2 - y) < 110) threads += `M${x} ${y}L${x2} ${y2}`
    }
  }
  // The hour of the sky: dusk is warm and low, night has stars, and the aurora comes last.
  const dusk = step(0.25, 0.55, a) * (1 - step(0.6, 0.85, a))
  const night = step(0.55, 0.85, a)
  let stars = ''
  for (let i = 0; i < Math.round(120 * night); i++) stars += `M${Math.round((i * 0.618034 % 1) * 1512)} ${Math.round((i * 0.754878 % 1) * 945)}h0`
  const sky =
    (dusk > 0 ? `<rect y="380" width="1512" height="565" fill="url(#dusk)" opacity="${dusk.toFixed(2)}"/>` : '') +
    (stars === '' ? '' : `<path d="${stars}" fill="none" stroke="#cfd6ff" stroke-opacity="0.45" stroke-width="1.8" stroke-linecap="round"/>`) +
    (a > 0.85 ? '<path d="M0 330C260 210 480 390 760 300S1260 210 1512 320V40C1260 0 1000 120 760 60S260 0 0 90Z" fill="url(#north)"/>' : '')
  let orbit = ''
  for (let i = 0; i < moons; i++) {
    const turn = i * 1.047 + 0.6
    orbit += `<circle cx="${Math.round(X + Math.cos(turn) * 275)}" cy="${Math.round(Y - Math.sin(turn) * 300)}" r="22" fill="url(#${i % 2 === 0 ? 'you' : 'me'})"/>`
  }
  const r = Math.round(16 + 34 * c)
  const picture =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1512 945" preserveAspectRatio="xMidYMid slice">' +
    '<defs><radialGradient id="haze"><stop offset="0" stop-color="#2a1a66" stop-opacity="0.8"/><stop offset="1" stop-color="#07050f" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="you"><stop offset="0" stop-color="#fff6de"/><stop offset="0.3" stop-color="#ffc861" stop-opacity="0.8"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="me"><stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="#a493ff" stop-opacity="0.8"/><stop offset="1" stop-color="#a493ff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a1f45" stop-opacity="0"/><stop offset="1" stop-color="#5a1f45" stop-opacity="0.5"/></linearGradient>' +
    '<linearGradient id="north" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4bd8" stop-opacity="0"/><stop offset="0.6" stop-color="#6a52d0" stop-opacity="0.22"/><stop offset="1" stop-color="#35e6a8" stop-opacity="0.26"/></linearGradient></defs>' +
    `<rect width="1512" height="945" fill="#07050f"/>${sky}<ellipse cx="${X}" cy="${Y}" rx="560" ry="430" fill="url(#haze)"/>` +
    `<ellipse cx="${X}" cy="${Y + 40}" rx="330" ry="92" fill="none" stroke="#7f78d8" stroke-opacity="0.4" stroke-width="3" stroke-dasharray="5 4" transform="rotate(-8 ${X} ${Y + 40})"/>` +
    `<path d="${threads}" fill="none" stroke="#7a6bff" stroke-opacity="0.38" stroke-width="1"/>` +
    `<path d="${dim}" fill="none" stroke="#8f86ff" stroke-width="3.2" stroke-linecap="round"/>` +
    `<path d="${bright}" fill="none" stroke="#e6e0ff" stroke-width="4.4" stroke-linecap="round"/>` +
    `<circle cx="${X + r * 0.55}" cy="${Y - 5}" r="${r * 1.5}" fill="url(#you)"/><circle cx="${X - r * 0.55}" cy="${Y + 5}" r="${r * 1.5}" fill="url(#me)"/>${orbit}</svg>`
  if (kept.size > 12) kept.clear()
  kept.set(key, picture)
  return picture
}
