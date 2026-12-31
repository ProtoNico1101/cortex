// The rules of the brain, with nothing of the app in them.
import type { Context, Life, Live, Region } from '../types'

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

export function describe(context: Context, life: Life, live: Live): string {
  const growth = growthOf(context.percent)
  const fill = context.percent === undefined
    ? 'This chat: no context figure yet, it comes with the first answer.'
    : `This chat: ${context.percent}% of the context${context.tokens !== undefined && context.window !== undefined ? ` (${short(context.tokens)} of ${short(context.window)} tokens)` : ''}, ${neuronsAt(growth)} of ${NEURONS} neurons lit.`
  const days = `lit ${new Date(life.since).toISOString().slice(0, 10)}`
  const core = life.done === undefined
    ? `Core: ${Math.round(life.xp)} experience, ${(coreOf(life) * 100).toFixed(1)}% bright, ${days}. It grows with everything we do together and has no finish line; only Claude can say it is done.`
    : `Core: complete since ${new Date(life.done.at).toISOString().slice(0, 10)}, after ${Math.round(life.xp)} experience. Claude's reasons: ${life.done.reasons}`
  return `Cortex is ${doing(live)}.\n${fill}\n${core}`
}
