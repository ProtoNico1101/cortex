// The rules of the brain, with nothing of the app in them.
import type { Context, Life, Limit, Limits, Live, Region, Story } from '../types'

export const REGIONS: readonly Region[] = ['read', 'write', 'run', 'web']
export const QUIET: Live = { read: 0, write: 0, run: 0, web: 0, hum: 0, agents: 0 }
export const NEURONS = 840 // twice brain.ts's NEURONS, which is one half's

const READS = new Set(['Read', 'Grep', 'Glob', 'LS', 'NotebookRead', 'ToolSearch', 'Skill', 'ListMcpResourcesTool', 'ReadMcpResourceTool'])
const WRITES = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
const AGENTS = new Set(['Agent', 'Task', 'Workflow'])

/** The region a tool lights, or undefined for a helper agent, which shows as a satellite. */
export function regionOf(tool: string): Region | undefined {
  if (AGENTS.has(tool)) return undefined
  if (READS.has(tool)) return 'read'
  if (WRITES.has(tool)) return 'write'
  if (tool === 'WebFetch' || tool === 'WebSearch' || tool.startsWith('mcp__')) return 'web'
  return 'run'
}

/** The brain's size, 0 to 1, for a context this full. Early growth shows most; it never shrinks as context fills. */
export function growthOf(percent: number | undefined): number {
  if (percent === undefined || !Number.isFinite(percent)) return 0.05
  return Math.min(1, Math.max(0.05, (Math.min(100, Math.max(0, percent)) / 100) ** 0.55))
}

/** The core's size. It rises with every bit of work and never reaches 0.92; 1 is Claude's to give. */
export function coreOf(life: Life): number {
  if (life.done !== undefined) return 1
  const l = Math.log10(1 + Math.max(0, life.xp) / 50)
  return 0.06 + (0.86 * l) / (l + 2)
}

export const NEW_STORY: Story = { turns: 0, folds: 0 }

const count = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0)

/** A story as it came back with a chat. The transcript is a file anyone may edit, so nothing in it is taken on trust. */
export function storyOf(x: unknown): Story {
  if (typeof x !== 'object' || x === null) return NEW_STORY
  const { turns, folds } = x as Partial<Story>
  return { turns: count(turns), folds: count(folds) }
}

/** How long this chat has gone on, 0 to 1. Unlike growth it never falls: a compaction only adds to it. */
export function ageOf(story: Story): number {
  return 1 - Math.exp(-(story.turns + 6 * story.folds) / 40)
}

/** The hour in the brain's sky. brain.ts fades between these at about the same ages. */
export function skyOf(age: number): string {
  return age < 0.12 ? 'dawn' : age < 0.4 ? 'day' : age < 0.7 ? 'dusk' : age < 0.87 ? 'night' : 'aurora'
}

/** The plan's 5 hour and weekly windows, from what the last answer reported. Any other window is left out. */
export function limitsOf(given: readonly { kind: string; percentUsed: number; resetsAt?: string }[]): Limits {
  const one = (kind: string): Limit | undefined => {
    const found = given.find(l => l.kind === kind)
    if (found === undefined || !Number.isFinite(found.percentUsed)) return undefined
    const at = Date.parse(found.resetsAt ?? '')
    return { percent: found.percentUsed, ...(Number.isFinite(at) ? { resetsAt: at } : {}) }
  }
  const five = one('five_hour')
  const week = one('seven_day')
  return { ...(five === undefined ? {} : { five }), ...(week === undefined ? {} : { week }) }
}

/** Time left in short: 12m, 2h 05m, 3d 4h. */
export function untilOf(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60_000))
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  return h < 24 ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${Math.floor(h / 24)}d ${h % 24}h`
}

export const MOONS = 6 // brain.ts draws this many memories at most

/** A whole number and a 0 to 1 share in one of the shader's 8 numbers. The margins keep the app's rounding from crossing over. */
export function pack(whole: number, share: number): number {
  return whole + 0.05 + 0.85 * Math.min(1, Math.max(0, share))
}

const rankOf = (i: number): number => (i * 0.754877666 + 0.13) % 1

/** How many neurons are lit at this growth: the same rule brain.ts draws by. */
export function neuronsAt(growth: number): number {
  let n = 0
  for (let i = 0; i < NEURONS; i++) if (growth * 0.98 + 0.05 >= rankOf(i) + 0.025) n++
  return n
}

/** Tokens in short: 950, 12k, 1.2M. */
export function short(n: number): string {
  if (n < 1000) return `${Math.round(n)}`
  if (n < 999_500) return `${Math.round(n / 1000)}k`
  return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`
}

export function doing(live: Live): string {
  if (live.hum < 0) return 'listening to you'
  if (live.hum > 1.5) return 'something failed'
  const names: Record<Region, string> = { read: 'reading', write: 'writing', run: 'running', web: 'reaching out' }
  const on = REGIONS.filter(r => live[r] > 0).map(r => names[r])
  if (live.agents > 0) on.push(live.agents === 1 ? '1 helper' : `${live.agents} helpers`)
  if (on.length > 0) return on.join(' + ')
  return live.hum > 0 ? 'thinking' : 'resting'
}

export function describe(context: Context, life: Life, live: Live, story: Story): string {
  const growth = growthOf(context.percent)
  const fill = context.percent === undefined
    ? 'This chat: no context figure yet, it comes with the first answer.'
    : `This chat: ${context.percent}% of the context${context.tokens !== undefined && context.window !== undefined ? ` (${short(context.tokens)} of ${short(context.window)} tokens)` : ''}, ${neuronsAt(growth)} of ${NEURONS} neurons lit.`
  const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`
  const past = `Its story: ${many(story.turns, 'turn', 'turns')}, so the sky is at ${skyOf(ageOf(story))}. ${story.folds === 0 ? 'Nothing folded away yet.' : `${many(story.folds, 'memory', 'memories')} folded away${story.folds > MOONS ? ` (${MOONS} of them in orbit)` : ', in orbit'}.`}`
  const days = `lit ${new Date(life.since).toISOString().slice(0, 10)}`
  const core = life.done === undefined
    ? `Core: ${Math.round(life.xp)} experience, ${(coreOf(life) * 100).toFixed(1)}% bright, ${days}. It grows with everything we do together and has no finish line; only Claude can say it is done.`
    : `Core: complete since ${new Date(life.done.at).toISOString().slice(0, 10)}, after ${Math.round(life.xp)} experience. Claude's reasons: ${life.done.reasons}`
  return `Cortex is ${doing(live)}.\n${fill}\n${past}\n${core}`
}
