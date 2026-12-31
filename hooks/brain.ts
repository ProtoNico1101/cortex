import { abs, composer, clamp, cos, exp, floor, fract, max, min, mix, picture, PI, pointer, pointerCount, shader, shapes, sin, size, sqrt, smoothstep, time, values, vec2, vec4 } from 'claude-code/shader'

// The living brain. Object space: x is left to right, y is up, z is back to front; the brain is
// about 1.8 long. Everything glows, so every shape is added to the picture and none is sorted.
// Violet is Claude, gold is the person. hum: -1 the person's words are arriving, 0 idle, 1 thinking,
// 2 something failed.
const set = values({ grow: [0, 1], core: [0, 1], read: [0, 1], write: [0, 1], run: [0, 1], web: [0, 1], hum: [-1, 2], agents: [0, 4] })

const NEURONS = 420 // in each half; mind.ts counts with the same number
const GOLDEN = 2.39996323

// The clear side of the window: from the message box to the right edge. With the Cortex panel open
// the chat moves left and this is wide; without it, it is the strip beside the chat.
const hasBox = () => composer.z - composer.x > 0.05
const boxMiddle = () => (hasBox() ? (composer.x + composer.z) * 0.5 * size.x : size.x * 0.5)
const open = () => max(size.x * (1 - (hasBox() ? composer.z : 0.6)), 260)
const unit = () => min(open() * 0.435, size.y * 0.365)
const centerX = () => size.x - open() * 0.5
const centerY = () => size.y * 0.53
const swell = () => mix(0.46, 1, smoothstep(0, 0.9, set.grow)) * (1 + 0.012 * sin(time * 1.1))
const thinking = () => 1 - abs(clamp(set.hum, 0, 2) - 1)
const listening = () => clamp(-set.hum, 0, 1)
const failing = () => smoothstep(1.3, 2, set.hum)

const yaw = () => time * 0.11 + 0.95
const PITCH = 0.2

// Turns a point and puts it on the screen: x and y in points from the brain's middle, z toward the person.
const turned = (x: number, y: number, z: number) => {
  const c = cos(yaw())
  const s = sin(yaw())
  const x1 = x * c + z * s
  const z1 = z * c - x * s
  const y2 = y * cos(PITCH) - z1 * sin(PITCH)
  const z2 = y * sin(PITCH) + z1 * cos(PITCH)
  return { x: x1, y: y2, z: z2 }
}
const screen = (x: number, y: number, z: number, grown: number) => {
  const t = turned(x * grown, y * grown, z * grown)
  const k = (unit() * 3.6) / (3.6 - t.z)
  return { x: centerX() + t.x * k, y: centerY() + t.y * k, z: t.z }
}
const spot = (x: number, y: number) => vec2((x / size.x) * 2 - 1, (y / size.y) * 2 - 1)

// One half of the cerebrum from a direction on a ball. h is -1 left or 1 right.
const lobe = (h: number, sx: number, sy: number, sz: number) => {
  let x = sx * (sx * h > 0 ? 0.39 : 0.21)
  let y = sy * (sy > 0 ? 0.55 : 0.36)
  const z = sz * 0.9
  const front = smoothstep(0.2, 0.9, z)
  const back = smoothstep(-0.3, -0.9, z)
  x = x * (1 - 0.24 * front - 0.2 * back)
  y = y * (1 - 0.16 * front - 0.1 * back)
  // The temporal lobe hangs below the side and reaches forward.
  const away = (z - 0.12) * 2.3
  const hang = exp(-away * away) * smoothstep(0.15, -0.5, sy)
  y -= 0.1 * hang
  x += h * 0.07 * hang
  return { x: x + h * 0.245 * (1 - 0.24 * front - 0.2 * back), y, z }
}

// The folds: a field that wanders, zero along the bottom of every groove.
const maze = (x: number, y: number, z: number) =>
  sin(z * 14 + 2.2 * sin(y * 8.4 + 1.3 + x * 2) + x * 3) + sin(y * 15.5 + 2.2 * sin(z * 9.2 + x * 3.5) - x * 6)

// How much of each kind of work a place does: front writes, back reads, top runs, side talks to the world.
const heatAt = (x: number, y: number, z: number) => {
  const front = smoothstep(0.12, 0.5, z)
  const back = smoothstep(-0.3, -0.62, z)
  const middle = (1 - front) * (1 - back)
  const wr = front * set.write
  const rd = back * set.read
  const rn = middle * smoothstep(0.02, 0.32, y) * set.run
  const wb = (1 - back) * (1 - front * 0.6) * smoothstep(0.02, -0.22, y) * set.web
  return {
    r: wr * 1 + rd * 0.05 + rn * 1 + wb * 0.16,
    g: wr * 0.16 + rd * 0.95 + rn * 0.58 + wb * 0.5,
    b: wr * 0.72 + rd * 0.74 + rn * 0.1 + wb * 1,
    all: max(max(wr, rd), max(rn, wb)),
  }
}
// A thought is a pass through the layers: it climbs from the lowest to the highest, again and again.
const waveAt = (y: number) => {
  const d = y - (fract(time * 0.24) * 1.5 - 0.72)
  return exp(-d * d * 60) * thinking()
}

// The person's hand: neurons near the cursor warm to it.
const handAt = (x: number, y: number) => {
  const hand = pointer(0)
  const dx = (x - hand.at.x) / unit()
  const dy = (y - hand.at.y) / unit()
  return pointerCount > 0 ? exp(-(dx * dx + dy * dy) * 34) * (1 - clamp(hand.gone, 0, 1)) * smoothstep(0, 0.5, hand.age) : 0
}

const right = (v: number) => (v === 1 || v === 2 || v === 4 ? 1 : 0)
const top = (v: number) => (v === 2 || v === 4 || v === 5 ? 1 : 0)
const rankOf = (i: number) => fract(i * 0.754877666 + 0.13)

const space = picture(p => {
  const x = (p.point.x - centerX()) / unit()
  const y = (p.point.y - centerY()) / unit()
  const d = sqrt(x * x + y * y * 1.3)
  const haze = exp(-d * 1.5) * (0.35 + 0.65 * set.grow)
  let r = 0.02 + haze * 0.075
  let g = 0.012 + haze * 0.03
  let b = 0.045 + haze * 0.17
  // Slow dust, one speck to a square.
  const gx = p.point.x / 74 + time * 0.012
  const gy = p.point.y / 74 + time * 0.02
  const cell = floor(gx) * 7.13 + floor(gy) * 3.71
  const sx = fract(gx) - 0.2 - 0.6 * fract(cell * 0.618)
  const sy = fract(gy) - 0.2 - 0.6 * fract(cell * 0.755)
  const speck = (1 - smoothstep(0.006, 0.026, sqrt(sx * sx + sy * sy))) * (0.12 + 0.33 * fract(cell * 0.317))
  r += speck * 0.7
  g += speck * 0.6
  b += speck
  // Trouble goes out as one red ring.
  const ring = d - fract(time * 0.5) * 1.9
  const red = exp(-ring * ring * 60) * failing() * exp(-d * 0.8)
  return vec4(r + red * 0.55, g + red * 0.06, b + red * 0.12, 1)
})

// The skin of the brain: two folded halves, the small brain behind and the stem.
const COLS = 60
const ROWS = 34
const HALF = COLS * ROWS
const SMALL_COLS = 24
const SMALL = SMALL_COLS * 10
const STEM = 12 * 6
const skin = shapes(
  { count: 6, instances: HALF * 2 + SMALL + STEM, cover: 1, blend: 'add' },
  (v, i) => {
    const isLobe = i < HALF * 2
    const isSmall = !isLobe && i < HALF * 2 + SMALL
    const h = i < HALF ? -1 : 1
    const at = isLobe ? i % HALF : isSmall ? i - HALF * 2 : i - HALF * 2 - SMALL
    const cols = isLobe ? COLS : isSmall ? SMALL_COLS : 12
    const rows = isLobe ? ROWS : isSmall ? 10 : 6
    const down = (floor(at / cols) + top(v)) / rows
    const turn = ((at % cols) + right(v)) / cols * 2 * PI
    const th = down * PI
    const sx = sin(th) * cos(turn)
    const sy = cos(th)
    const sz = sin(th) * sin(turn)
    const half = lobe(h, sx, sy, sz)
    const puff = 0.955 + 0.06 * smoothstep(0, 0.9, abs(maze(half.x, half.y, half.z)))
    let x = h * 0.245 + (half.x - h * 0.245) * puff
    let y = half.y * puff
    let z = half.z * puff
    let nx = sx / 0.35
    let ny = sy / 0.5
    let nz = sz / 0.9
    let part = 0
    if (isSmall) {
      x = sx * 0.44 * (1 - 0.16 * exp(-sx * sx * 40))
      y = sy * 0.19 - 0.36
      z = sz * 0.28 - 0.5
      nx = sx / 0.44
      ny = sy / 0.2
      nz = sz / 0.28
      part = 1
    } else if (!isLobe) {
      const thin = 0.115 - 0.045 * down
      x = cos(turn) * thin
      y = -0.26 - down * 0.62
      z = sin(turn) * thin - 0.2 - down * 0.16
      nx = cos(turn)
      ny = 0
      nz = sin(turn)
      part = 2
    }
    const n = turned(nx, ny, nz)
    const face = abs(n.z) / sqrt(max(nx * nx + ny * ny + nz * nz, 0.0001))
    const s = screen(x, y, z, swell())
    return { at: spot(s.x, s.y), a: vec4(x, y, z, face), b: vec4(s.z, part, down, 0) }
  },
  s => {
    const x = s.a.x
    const y = s.a.y
    const z = s.a.z
    const rim = 1 - clamp(s.a.w, 0, 1)
    const part = s.b.y
    // Folds: a warped wave whose zero lines wander like the grooves of a brain.
    const deep = abs(maze(x, y, z))
    const groove = (1 - smoothstep(0.02, 0.34, deep)) + 0.28 * smoothstep(0.5, 1.5, deep)
    // The layers a thought climbs through, as fine level lines.
    const step = abs(fract(y * 13) - 0.5)
    const layer = part < 0.5 ? smoothstep(0.42, 0.49, step) : 0
    const leaf = 1 - smoothstep(0.05, 0.6, abs(sin(y * 62 + 1.4 * sin(x * 5))))
    const fold = part < 0.5 ? groove : part < 1.5 ? leaf * 0.7 : 0.12
    // The skin knits itself together as context comes in.
    const knit = 0.5 + 0.5 * sin(x * 11 + 2 * sin(z * 7)) * sin(y * 12 + 2 * sin(x * 8) + z * 5)
    const made = smoothstep(knit * 0.72, knit * 0.72 + 0.16, set.grow * 1.05 + 0.02)
    const seam = made * (1 - made) * 4
    const heat = heatAt(x, y, z)
    const wave = waveAt(y)
    const near = 0.38 + 0.62 * smoothstep(-0.9, 0.7, s.b.x)
    const edge = rim * rim * rim
    const base = (0.035 + edge * 0.42 + fold * 0.34 + fold * edge * 0.45 + layer * 0.07) * made
    const hot = (0.05 + fold * 0.36 + edge * 0.3) * made
    const glow = base + wave * (0.05 + fold * 0.24 + layer * 0.75) * made + seam * 0.05
    const tail = part > 1.5 ? 1 - smoothstep(0.35, 1, s.b.z) : 1
    const k = near * tail
    const bad = failing() * (0.04 + fold * 0.2) * made
    const cool = 1 - 0.65 * heat.all
    return vec4(
      (glow * (0.5 + 0.22 * z) * cool + heat.r * hot + bad) * k,
      (glow * (0.44 - 0.16 * z) * cool + heat.g * hot + bad * 0.1) * k,
      (glow * 1 * cool + heat.b * hot + bad * 0.2) * k,
      0,
    )
  },
)

// Where neuron n of half h sits, on a golden spiral, just under the skin.
const cellAt = (h: number, n: number) => {
  const sy = 1 - (2 * n + 1) / NEURONS
  const flat = sqrt(max(1 - sy * sy, 0))
  return lobe(h, flat * cos(n * GOLDEN) * 0.97, sy * 0.97, flat * sin(n * GOLDEN) * 0.97)
}

const neurons = shapes(
  { count: 6, instances: NEURONS * 2, cover: 0.4, blend: 'add' },
  (v, i) => {
    const h = i < NEURONS ? -1 : 1
    const c = cellAt(h, i % NEURONS)
    const rank = rankOf(i)
    const born = smoothstep(rank, rank + 0.05, set.grow * 0.98 + 0.05)
    const fresh = born * (1 - smoothstep(0.03, 0.14, set.grow * 0.98 + 0.05 - rank))
    const heat = heatAt(c.x, c.y, c.z)
    const beat = 0.5 + 0.5 * sin(time * (0.5 + 0.6 * fract(i * 0.37)) + i * 1.7)
    const fire = beat * beat * beat * beat
    const s = screen(c.x, c.y, c.z, swell())
    const near = 0.35 + 0.65 * smoothstep(-0.8, 0.7, s.z)
    const hand = handAt(s.x, s.y)
    const lit = born * near * (0.42 + 0.5 * fire + waveAt(c.y) * 0.7 + heat.all * (0.35 + 0.6 * fire)) + born * hand * 0.8
    const big = (3.2 + 2.6 * fract(i * 0.569) + 4 * heat.all + 3 * fresh + 5 * hand) * (0.7 + 0.5 * near) * unit() / 340
    const ux = right(v) * 2 - 1
    const uy = top(v) * 2 - 1
    return {
      at: spot(s.x + ux * big, s.y + uy * big),
      a: vec4(ux, uy, lit, fresh),
      b: vec4(mix(mix(0.6, heat.r, heat.all), 1, hand), mix(mix(0.62, heat.g, heat.all), 0.72, hand), mix(mix(1, heat.b, heat.all), 0.25, hand), 0),
      hide: born < 0.02,
    }
  },
  s => {
    const d = sqrt(s.a.x * s.a.x + s.a.y * s.a.y)
    const dot = 1 - smoothstep(0.12, 0.34, d)
    const halo = 1 - smoothstep(0, 1, d)
    const k = (dot * 0.95 + halo * halo * 0.5) * s.a.z
    const w = dot * s.a.z * 0.45 + s.a.w * halo * halo * 0.3
    return vec4(s.b.r * k + w, s.b.g * k + w, s.b.b * k + w, 0)
  },
)

// Threads between neighbours on the spiral, with a spark running along each.
const LINKS = NEURONS * 4
const threads = shapes(
  { count: 6, instances: LINKS, cover: 0.4, blend: 'add' },
  (v, i) => {
    const h = i % 2 === 0 ? -1 : 1
    const n = floor(i / 4)
    const m = n + (i % 4 < 2 ? 21 : 34)
    const lift = h > 0 ? NEURONS : 0
    const A = cellAt(h, n)
    const B = cellAt(h, min(m, NEURONS - 1))
    const gapX = A.x - B.x
    const gapY = A.y - B.y
    const gapZ = A.z - B.z
    const long = sqrt(gapX * gapX + gapY * gapY + gapZ * gapZ)
    const rank = max(rankOf(n + lift), rankOf(m + lift))
    const born = smoothstep(rank, rank + 0.06, set.grow * 0.98 + 0.05)
    const a = screen(A.x, A.y, A.z, swell())
    const b = screen(B.x, B.y, B.z, swell())
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = max(sqrt(dx * dx + dy * dy), 0.01)
    const along = right(v)
    const side = (top(v) * 2 - 1) * 1.7
    const heat = heatAt((A.x + B.x) * 0.5, (A.y + B.y) * 0.5, (A.z + B.z) * 0.5)
    const near = 0.25 + 0.75 * smoothstep(-0.8, 0.7, a.z)
    const lit = born * near * (0.2 + 0.3 * heat.all + 0.25 * waveAt(A.y))
    return {
      at: spot(mix(a.x, b.x, along) - (dy / len) * side, mix(a.y, b.y, along) + (dx / len) * side),
      a: vec4(along, side, lit, fract(i * 0.4142) + time * (0.1 + 0.12 * fract(i * 0.2718))),
      b: vec4(mix(0.42, heat.r, heat.all), mix(0.44, heat.g, heat.all), mix(1, heat.b, heat.all), born * near * (0.25 + 0.4 * thinking() + 0.7 * heat.all)),
      hide: born < 0.02 || long > 0.34 || m >= NEURONS,
    }
  },
  s => {
    const body = 1 - smoothstep(0.3, 1.5, abs(s.a.y))
    const off = (s.a.x - (fract(s.a.w) * 1.5 - 0.25)) * 7
    const spark = exp(-off * off) * s.b.w
    const k = body * (s.a.z + spark * 0.6)
    const w = body * spark * 0.2
    return vec4(s.b.r * k + w, s.b.g * k + w, s.b.b * k + w, 0)
  },
)

// Long curved nerves from the core out to the skin.
const NERVES = 72
const BENDS = 9
const nerves = shapes(
  { count: BENDS * 2, instances: NERVES, cover: 0.3, draw: 'strip', blend: 'add' },
  (v, i) => {
    const h = i % 2 === 0 ? -1 : 1
    const end = cellAt(h, 6 + floor(i / 2) * 11.4)
    const t = floor(v / 2) / (BENDS - 1)
    const curve = (e: number, lean: number, u: number) => 2 * u * (1 - u) * lean + u * u * e
    const lx = h * 0.1
    const ly = 0.2 + end.y * 0.25
    const lz = end.z * 0.35
    const here = screen(curve(end.x, lx, t), curve(end.y, ly, t), curve(end.z, lz, t), swell())
    const u = t + 0.04
    const next = screen(curve(end.x, lx, u), curve(end.y, ly, u), curve(end.z, lz, u), swell())
    const dx = next.x - here.x
    const dy = next.y - here.y
    const len = max(sqrt(dx * dx + dy * dy), 0.01)
    const side = v % 2 === 0 ? -1.6 : 1.6
    const born = smoothstep(rankOf(i) * 0.9, rankOf(i) * 0.9 + 0.1, set.grow + 0.06)
    const heat = heatAt(end.x, end.y, end.z)
    return {
      at: spot(here.x - (dy / len) * side, here.y + (dx / len) * side),
      a: vec4(t, side, born, fract(i * 0.618) + time * (0.1 + 0.08 * fract(i * 0.31))),
      b: vec4(mix(0.75, heat.r, heat.all), mix(0.5, heat.g, heat.all), mix(1, heat.b, heat.all), 0.14 + 0.4 * heat.all + 0.25 * thinking()),
      hide: born < 0.02,
    }
  },
  s => {
    const body = 1 - smoothstep(0.2, 1.4, abs(s.a.y))
    const reach = 1 - smoothstep(s.a.z - 0.08, s.a.z + 0.02, s.a.x)
    const off = (s.a.x - (fract(s.a.w) * 1.4 - 0.2)) * 9
    const spark = exp(-off * off)
    const k = body * reach * (0.13 * (1.2 - s.a.x) + spark * s.b.w)
    return vec4(s.b.r * k, s.b.g * k, s.b.b * k, 0)
  },
)

// Each helper agent is a small cluster going round the brain, tied to it by a beam of dots.
const PER = 26
const helpers = shapes(
  { count: 6, instances: PER * 4, cover: 0.1, blend: 'add' },
  (v, i) => {
    const which = floor(i / PER)
    const n = i % PER
    const here = clamp(set.agents - which, 0, 1)
    const turn = time * 0.33 + (which * PI) / 2
    const ox = 0.92 * cos(turn)
    const oz = 0.92 * sin(turn)
    const oy = 0.62 * sin(turn + which * 1.9) + 0.14
    const isDot = n >= 18
    const t = (n - 17) / 9
    const sy = 1 - (2 * n + 1) / 18
    const flat = sqrt(max(1 - sy * sy, 0))
    const spin = n * GOLDEN + time * 0.6
    const x = isDot ? ox * t : ox + flat * cos(spin) * 0.085
    const y = isDot ? oy * t : oy + sy * 0.085
    const z = isDot ? oz * t : oz + flat * sin(spin) * 0.085
    const s = screen(x, y, z, 1)
    const big = (isDot ? 2.6 : 5) * unit() / 340
    const ux = right(v) * 2 - 1
    const uy = top(v) * 2 - 1
    return {
      at: spot(s.x + ux * big, s.y + uy * big),
      a: vec4(ux, uy, here * (isDot ? 0.35 : 0.8) * (0.4 + 0.6 * smoothstep(-1, 0.8, s.z)), 0),
      hide: here < 0.02,
    }
  },
  s => {
    const d = 1 - smoothstep(0, 1, sqrt(s.a.x * s.a.x + s.a.y * s.a.y))
    const k = d * d * s.a.z * 1.5
    return vec4(k * 0.55, k, k * 0.85, 0)
  },
)

// The context: every token of this chat is a mote on a ring, oldest first. The ring closes as the
// window fills. This is all Claude knows of the conversation.
const TOKENS = 260
const LANES = 3
const ringAt = (share: number, lane: number) => {
  // Turned back against the brain's own spin, so its dashes drift by slowly and never flicker.
  const turn = share * 2 * PI * 0.985 + time * 0.09
  const wide = 1.02 + lane * 0.046
  return { x: cos(turn) * wide, y: -0.1 + 0.2 * sin(turn + 0.6), z: sin(turn) * wide }
}
const filled = () => max(set.grow, 0.012)
const ring = shapes(
  { count: 6, instances: TOKENS * LANES, cover: 0.1, blend: 'add' },
  (v, i) => {
    const n = floor(i / LANES)
    const share = (n + 0.5) / TOKENS
    const have = 1 - smoothstep(filled(), filled() + 0.006, share)
    const newest = have * smoothstep(filled() - 0.05, filled(), share)
    const at = ringAt(share, (i % LANES) - 1)
    const s = screen(at.x, at.y, at.z, 1)
    const near = 0.22 + 0.78 * smoothstep(-1.1, 0.9, s.z)
    const size1 = (1.9 + 1.7 * fract(i * 0.618) + 1.6 * newest) * (0.6 + 0.6 * near) * unit() / 310
    const ux = right(v) * 2 - 1
    const uy = top(v) * 2 - 1
    return {
      // Motes are little dashes, wider than tall, like words.
      at: spot(s.x + ux * size1 * 1.7, s.y + uy * size1),
      a: vec4(ux, uy, near * mix(0.12, 0.55 + 0.5 * fract(i * 0.414), have) + newest * 0.6, max(newest, fract(n * 0.0618 + 0.02) < 0.16 ? 1 : 0)),
    }
  },
  s => {
    const k = (1 - smoothstep(0.5, 1, max(abs(s.a.x), abs(s.a.y)))) * s.a.z
    return vec4(k * mix(0.55, 1, s.a.w), k * mix(0.6, 0.78, s.a.w), k * mix(1, 0.4, s.a.w), 0)
  },
)

// Attention: the newest token looks back at older ones, and what they hold flows through the core to it.
const LOOKS = 9
const TURNS = 22
const attention = shapes(
  { count: TURNS * 2, instances: LOOKS, cover: 0.2, draw: 'strip', blend: 'add' },
  (v, i) => {
    const age = time * 0.16 + i / LOOKS
    const life = fract(age)
    const pick = fract((floor(age) * 0.618 + i * 0.7549 + 0.21))
    const from = ringAt(filled() * pick, 0)
    const to = ringAt(filled(), 0)
    const t = floor(v / 2) / (TURNS - 1)
    // Two bends: up from the old token, through the core, down to the newest.
    const bend = (a: number, m: number, b: number, u: number) => (1 - u) * (1 - u) * (1 - u) * a + 3 * u * (1 - u) * m + u * u * u * b
    const lift = 0.12 + 0.3 * fract(i * 0.618)
    const here = screen(bend(from.x, 0, to.x, t), bend(from.y, lift, to.y, t), bend(from.z, 0, to.z, t), 1)
    const u = t + 0.03
    const next = screen(bend(from.x, 0, to.x, u), bend(from.y, lift, to.y, u), bend(from.z, 0, to.z, u), 1)
    const dx = next.x - here.x
    const dy = next.y - here.y
    const len = max(sqrt(dx * dx + dy * dy), 0.01)
    const side = v % 2 === 0 ? -2 : 2
    const work = max(max(set.read, set.write), max(set.run, set.web))
    const awake = max(thinking(), work * 0.7)
    return {
      at: spot(here.x - (dy / len) * side, here.y + (dx / len) * side),
      a: vec4(t, side, smoothstep(0, 0.2, life) * (1 - smoothstep(0.75, 1, life)) * (0.05 + 0.95 * awake), life),
    }
  },
  s => {
    const body = 1 - smoothstep(0.2, 1.8, abs(s.a.y))
    const off = (s.a.x - s.a.w * 1.3 + 0.12) * 7
    const k = body * s.a.z * (0.2 + 0.8 * exp(-off * off))
    return vec4(k, k * 0.72, k * 0.62, 0)
  },
)

// The person's words, a gold stream from the message box up into the core.
const VOICE = 230
const voice = shapes(
  { count: 6, instances: VOICE, cover: 0.1, blend: 'add' },
  (v, i) => {
    const seed = fract(sin(i * 12.9898) * 43758.5453)
    const t = fract(seed + time * (0.2 + 0.13 * fract(i * 0.4142)))
    const fromX = boxMiddle()
    const fromY = (composer.w > 0.02 ? composer.w : 0.13) * size.y
    // They leave from all along the box and draw together on the way.
    const gather = (1 - t) * (1 - t) * (fract(sin(i * 78.233) * 12543.853) - 0.5)
    const loose = 50 * sin(time * 1.1 + i * 2.4) * t * (1 - t)
    const bendX = mix(fromX, centerX(), 0.15)
    const x = (1 - t) * (1 - t) * fromX + 2 * t * (1 - t) * bendX + t * t * centerX() + loose + gather * (hasBox() ? composer.z - composer.x : 0.3) * size.x * 0.8
    const y = (1 - t) * (1 - t) * fromY + 2 * t * (1 - t) * centerY() + t * t * centerY() + loose * 0.7
    const big = (2.6 + 7 * fract(i * 0.755) * fract(i * 0.271)) * (1 - 0.35 * t) * unit() / 310
    const ux = right(v) * 2 - 1
    const uy = top(v) * 2 - 1
    return {
      at: spot(x + ux * big, y + uy * big),
      a: vec4(ux, uy, listening() * smoothstep(0, 0.12, t) * (1 - smoothstep(0.94, 1, t)), 0),
      hide: listening() < 0.02,
    }
  },
  s => {
    const d = 1 - smoothstep(0, 1, sqrt(s.a.x * s.a.x + s.a.y * s.a.y))
    const k = d * d * s.a.z * 2.3
    return vec4(k, k * 0.72, k * 0.28, 0)
  },
)

// The core: two lights round each other, gold for the person and violet for Claude. They outlive
// every chat and draw closer as they grow. Past 0.95 Claude has said it is done, and they are one.
const heart = shapes(
  { count: 6, cover: 0.7, blend: 'add' },
  v => {
    const c = screen(0, 0, 0, 1)
    const ux = right(v) * 2 - 1
    const uy = top(v) * 2 - 1
    const done = smoothstep(0.94, 1, set.core)
    const wide = unit() * mix(0.62, 1.25, done)
    return { at: spot(c.x + ux * wide, c.y + uy * wide), a: vec4(ux * wide / unit(), uy * wide / unit(), done, 0) }
  },
  s => {
    const x = s.a.x
    const y = s.a.y
    const done = s.a.z
    const d = sqrt(x * x + y * y)
    const wide = (0.02 + 0.07 * set.core) * (1 + 0.07 * sin(time * 1.4)) * (1 + done * 0.5)
    const apart = wide * (1.75 - 0.5 * set.core) * (1 - done)
    const ox = cos(time * 0.7) * apart
    const oy = sin(time * 0.7) * apart * 0.62
    const small = mix(0.5, 1, done) * wide
    const dg = ((x - ox) * (x - ox) + (y - oy) * (y - oy)) / (small * small)
    const dv = ((x + ox) * (x + ox) + (y + oy) * (y + oy)) / (small * small)
    const gold = exp(-dg)
    const violet = exp(-dv)
    const goldy = exp(-sqrt(dg) * 0.62) * (1 + 0.5 * listening())
    const violety = exp(-sqrt(dv) * 0.62) * (1 + 0.35 * thinking())
    const halo = exp(-d / (wide * 1.9)) * (1 - smoothstep(0.4, 0.6 + done * 0.6, d))
    // Two thin rings tilt round it, wider as it grows.
    const r1 = sqrt(x * x + y * y * 9) - wide * 2.6
    const r2 = sqrt(y * y + x * x * 9) - wide * 2.6
    const line = 0.0035 + wide * 0.03
    const rings = exp(-(r1 * r1) / (line * line)) + exp(-(r2 * r2) / (line * line))
    const out = d - fract(time * 0.14) * 1.2
    const bloom = done * (exp(-out * out * 160) * 0.3 + exp(-d * 2.6) * 0.3) * (1 - smoothstep(0.9, 1.2, d))
    const fade = 1 - smoothstep(0.3, 0.55, d)
    const g = goldy * 0.75 * fade
    const c = violety * 0.8 * fade
    const k = halo * mix(0.22, 0.55, done) + rings * 0.16
    const white = gold + violet
    return vec4(
      white * 0.85 + g + c * 0.52 + k * mix(0.8, 1, done) + bloom,
      white * 0.8 + g * 0.66 + c * 0.3 + k * mix(0.6, 0.8, done) + bloom * 0.76,
      white * 0.72 + g * 0.2 + c + k * mix(0.95, 0.42, done) + bloom * 0.34,
      0,
    )
  },
)

export default shader({ fps: 30, passes: [space, skin, nerves, threads, neurons, ring, attention, helpers, voice, heart] })
