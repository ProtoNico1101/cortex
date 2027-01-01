import { expect, mock, test } from 'claude-code/testing'

import { INK, problems, theme } from '../hooks/look'
import { ageOf, coreOf, describe, doing, growthOf, MOONS, neuronsAt, NEURONS, NEW_STORY, pack, QUIET, regionOf, short, skyOf, storyOf, untilOf } from '../hooks/mind'
import { buildScene } from '../hooks/scene'

const NOW = Date.UTC(2026, 11, 30, 12)

test('each kind of work has its region', () => {
  expect(['Read', 'Edit', 'Bash', 'PowerShell', 'WebSearch', 'mcp__x__y'].map(regionOf)).toEqual(['read', 'write', 'run', 'run', 'web', 'web'])
  expect(regionOf('Agent')).toBeUndefined()
})

test('the brain only grows as context fills, from a seed to every neuron', () => {
  let last = 0
  for (let p = 0; p <= 100; p++) {
    expect(growthOf(p) >= last).toBe(true)
    last = growthOf(p)
  }
  expect(growthOf(100)).toBe(1)
  expect(growthOf(140)).toBe(1)
  expect(growthOf(undefined)).toBe(0.05)
  expect(growthOf(Number.NaN)).toBe(0.05)
  expect(neuronsAt(1)).toBe(NEURONS)
  expect(neuronsAt(0.05) > 20 && neuronsAt(0.05) < 120).toBe(true)
})

test('the core always grows and never finishes by itself', () => {
  let last = 0
  for (const xp of [0, 1, 10, 100, 1e3, 1e4, 1e6, 1e9, 1e15]) {
    const c = coreOf({ xp, since: 0 })
    expect(c > last && c < 0.92).toBe(true)
    last = c
  }
  expect(coreOf({ xp: 1, since: 0, done: { at: 0, reasons: '' } })).toBe(1)
})

test('words for people', () => {
  expect([950, 12_345, 999_600, 1_250_000].map(short)).toEqual(['950', '12k', '1M', '1.3M'])
  expect([1, 60_000, 3_600_000, 86_399_999, 90_000_000].map(untilOf)).toEqual(['1m', '1m', '1h 00m', '1d 0h', '1d 1h'])
  expect(doing({ ...QUIET, hum: 1 })).toBe('thinking')
  expect(doing({ ...QUIET, hum: 1, read: 1, agents: 2 })).toBe('reading + 2 helpers')
  expect(describe({}, { xp: 3, since: NOW }, QUIET, NEW_STORY).includes('no context figure yet')).toBe(true)
  const long = describe({ percent: 9 }, { xp: 3, since: NOW }, QUIET, { turns: 1, folds: 8 })
  expect(long.includes('1 turn,') && long.includes('8 memories folded away (6 of them in orbit)')).toBe(true)
})

test('a chat only gets older, through every hour of the sky, and a damaged story is a new one', () => {
  const hours: string[] = []
  let last = -1
  for (let turns = 0; turns < 200; turns++) {
    const a = ageOf({ turns, folds: 0 })
    expect(a > last && a < 1).toBe(true)
    last = a
    if (hours.at(-1) !== skyOf(a)) hours.push(skyOf(a))
  }
  expect(hours).toEqual(['dawn', 'day', 'dusk', 'night', 'aurora'])
  expect(ageOf({ turns: 5, folds: 1 }) > ageOf({ turns: 5, folds: 0 })).toBe(true)
  for (const bad of [null, 'x', {}, { turns: -4, folds: Number.NaN }, { turns: '9' }]) expect(storyOf(bad)).toEqual(NEW_STORY)
  expect(storyOf({ turns: 3, folds: 2 })).toEqual({ turns: 3, folds: 2 })
})

test('two numbers in one survive the 10 bits the app keeps', () => {
  for (const top of [7, 5]) for (let whole = 0; whole < top; whole++) for (let share = 0; share <= 1; share += 0.01) {
    const sent = (Math.round((pack(whole, share) / top) * 1023) / 1023) * top
    expect(Math.floor(sent)).toBe(whole)
    expect(Math.abs((sent % 1 - 0.05) / 0.85 - share) < 0.006).toBe(true)
  }
})

test('the small dots are as bright as the brain, and words on those colors stay readable', () => {
  const dark = theme.inputs.dark ?? {}
  expect([dark['role-accent-fill'], dark['role-success-fill'], dark['role-warning-fill'], dark['role-danger-fill']])
    .toEqual([INK.violet, INK.teal, INK.gold, INK.red])
  expect(problems.filter(p => /^on-(accent|success|warning|danger) /.test(p))).toEqual([])
})

test('the desktop will paint the colors and the still picture fits', () => {
  expect(problems.filter(p => p.startsWith("Desktop won't"))).toEqual([])
  const svg = buildScene(1, 1, 1, MOONS)
  expect(svg.length < 55_000).toBe(true)
  expect(svg.includes('NaN')).toBe(false)
})

type On = Parameters<Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>>[1]
const BAR = { plugin: 'cortex', component: 'AbovePrompt', requestId: 'a', surface: 'desktop', props: { hasSurvey: false, isCollapsed: false, isWorking: true } } as never
const SHADER = { plugin: 'cortex', component: 'Backdrop', requestId: 'b', surface: 'desktop', props: { scene: 'cortex', plugin: 'cortex', glass: false } } as const

/** Stands in for the app. `fill` is the context's percentage; `tool` answers a call. */
function app(on: On, fill: { percent?: number; said?: number; limits?: readonly unknown[] }, tool: () => unknown = () => ({ result: {} })): { errors: string[]; opened: string[] } {
  const errors: string[] = []
  const opened: string[] = []
  on('command.register', () => ({ value: { command: 'cortex' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__cortex__declare_superintelligence' } }))
  on('ui.log', (_, e) => { errors.push(JSON.stringify(e)); return { value: undefined } })
  on('ui.open', (_, e) => { opened.push(`${e.id} ${String(e.backgroundColor)}`); return { value: { isPlaced: true } } })
  on('ui.close', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'b' } }))
  on('session.usage', () => ({ value: { startedAt: NOW, rateLimits: fill.limits ?? [], context: { window: 1_000_000, ...(fill.percent === undefined ? {} : { percent: fill.percent, tokens: fill.percent * 10_000 }) } } }) as never)
  on('session.messages', () => ({ value: Array.from({ length: fill.said ?? 0 }, () => ({ role: 'user', text: 'hi', toolUses: [] })) }) as never)
  on('session.compact', (_, e) => (e.instructions === 'no' ? { skip: 'no' } : { messages: e.messages }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', () => tool() as never)
  return { errors, opened }
}

test('a chat: words arrive, a tool lights its region, then all is quiet and the core has grown', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  const fill = { percent: 25 }
  const { errors } = app(on, fill)
  const values = async (): Promise<Record<string, number>> => {
    const ui = await $.ui.mount(SHADER)
    const v = (await ui.find({ type: 'Shader' }))?.props as unknown as { values: Record<string, number> }
    await ui.unmount()
    return v.values
  }
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const before = await values()
  expect(Math.round((before['grow'] ?? 0) * 100)).toBe(47)
  expect(before['hum']).toBe(0)

  await $.turn.start({ text: 'hello', turnId: 't' })
  expect((await values())['hum']).toBe(-1)
  await clock.advance(5000)
  expect((await values())['hum']).toBe(1)

  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect((await values())['run']! > 0.5).toBe(true)
  await clock.advance(2000)
  expect((await values())['run']).toBe(0)

  await $.turn.complete({ turnId: 't', text: '', reason: 'answer' } as never)
  const after = await values()
  expect(after['hum']).toBe(0)
  expect(after['foldsCore']! > before['foldsCore']!
    && after['agentsAge']! > before['agentsAge']!).toBe(true)
  expect(errors).toEqual([])
})

test('a refused tool shows red, and a Stop leaves nothing glowing', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  app(on, {}, () => ({ deny: 'no' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ text: '', turnId: 't' })
  await $.tool.call({ tool: 'Read', file_path: '/x' })
  let ui = await $.ui.mount(BAR)
  expect(await ui.find({ type: 'Text', text: /something failed/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^waiting$/ })).toBeDefined()
  await ui.unmount()
  await clock.advance(4000)
  await $.session.state({ status: 'idle' })
  ui = await $.ui.mount(BAR)
  expect(await ui.find({ type: 'Text', text: /resting/ })).toBeDefined()
  await ui.unmount()
})

test('only a call with real reasons completes the core', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.store(on)
  app(on, {})
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const core = async (): Promise<number> => {
    const ui = await $.ui.mount(SHADER)
    const v = (await ui.find({ type: 'Shader' }))?.props as unknown as { values: Record<string, number> }
    await ui.unmount()
    return ((v.values['foldsCore'] ?? -1) - 0.05) / 0.85
  }
  const call = (reasons: string) => $.tool.run({ tool: 'mcp__cortex__declare_superintelligence', reasons } as never) as Promise<{ deny?: string }>
  expect((await call('because')).deny?.includes('at least 80')).toBe(true)
  expect(await core() < 0.92).toBe(true)
  expect((await call('x'.repeat(90))).deny).toBeUndefined()
  expect(Math.abs(await core() - 1) < 1e-9).toBe(true)
})

test('the bar shows the usage windows, counts down, and drops a figure past its reset; no panel opens', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  mock.store(on)
  const fill: Parameters<typeof app>[1] = { percent: 40, limits: [] }
  const { errors, opened } = app(on, fill)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const has = async (text: RegExp): Promise<boolean> => {
    const ui = await $.ui.mount(BAR)
    const found = await ui.find({ type: 'Text', text })
    await ui.unmount()
    return found !== undefined
  }
  expect(await has(/no reading yet/)).toBe(true)
  const iso = (ms: number) => new Date(NOW + ms).toISOString()
  const rateLimits = [{ kind: 'five_hour', percentUsed: 73.4, resetsAt: iso(125 * 60_000) }, { kind: 'seven_day', percentUsed: 12, resetsAt: iso(76 * 3_600_000) }]
  await $.session.measure({ context: { window: 1_000_000, percent: 40, tokens: 400_000 }, rateLimits, changed: ['rateLimits'] } as never)
  expect(await has(/^73%$/) && await has(/resets in 2h 05m/) && await has(/^12%$/) && await has(/resets in 3d 4h/) && await has(/400k\/1M/)).toBe(true)
  await clock.advance(60 * 60_000)
  expect(await has(/resets in 1h 05m/)).toBe(true)
  // A session with no reading of its own keeps the last one.
  await $.session.measure({ context: { window: 1_000_000, percent: 40, tokens: 400_000 }, rateLimits: [], changed: ['context'] } as never)
  expect(await has(/^73%$/)).toBe(true)
  await clock.advance(66 * 60_000)
  expect(await has(/just reset/) && !(await has(/^73%$/))).toBe(true)
  expect(opened).toEqual([])
  expect(errors).toEqual([])
})

test('each compaction leaves a memory, but not a skipped, rehearsed or helper one; an older chat is counted once', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.store(on)
  const { errors } = app(on, { percent: 40, said: 12 })
  const says = async (): Promise<string> => ((await $.command.run({ command: 'cortex', args: '' } as never)) as { text?: string }).text ?? ''
  const start = () => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await start()
  expect((await says()).includes('12 turns') && (await says()).includes('Nothing folded away yet')).toBe(true)
  const compact = (more: object) => $.session.compact({ trigger: 'auto', messages: [{ role: 'user', text: 'hi', toolUses: [] }], ...more } as never)
  await compact({ instructions: 'no' })
  await compact({ trigger: 'precompute' })
  await compact({ agentId: 'a' })
  expect((await says()).includes('Nothing folded away yet')).toBe(true)
  await compact({})
  await compact({})
  await start()
  expect((await says()).includes('12 turns') && (await says()).includes('2 memories folded away, in orbit')).toBe(true)
  const ui = await $.ui.mount(SHADER)
  const v = (await ui.find({ type: 'Shader' }))?.props as unknown as { values: Record<string, number> }
  await ui.unmount()
  expect(Math.floor(v.values['foldsCore'] ?? 0)).toBe(2)
  expect(errors).toEqual([])
})
