import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Context, Demo, Life, Limit, Limits, Live, Region, Story } from '../types'
import { INK, LOOK, PLAIN_LOOK, problems, SCENE } from './look'
import { ageOf, untilOf, limitsOf, coreOf, describe, doing, growthOf, MOONS, neuronsAt, NEW_STORY, pack, QUIET, regionOf, REGIONS, short, skyOf, storyOf } from './mind'
import { buildScene } from './scene'

const live = atom({ plugin: 'cortex', key: 'live' } as const, QUIET, { shape: 'live-1' })
const context = atom({ plugin: 'cortex', key: 'context' } as const, {}, { shape: 'context-1' })
const life = atom({ plugin: 'cortex', key: 'life' } as const, { xp: 0, since: 0 }, { shape: 'life-1' })
const story = atom({ plugin: 'cortex', key: 'story' } as const, NEW_STORY, { shape: 'story-1' })
const demo = atom({ plugin: 'cortex', key: 'demo' } as const, null, { shape: 'demo-2' })
const readout = atom({ plugin: 'cortex', key: 'readout' } as const, true, { shape: 'readout-1' })
const limits = atom({ plugin: 'cortex', key: 'limits' } as const, {}, { shape: 'limits-1' })
const minute = atom({ plugin: 'cortex', key: 'minute' } as const, 0, { shape: 'minute-1' })

const LIFE = 'life-1' // the store's name for the core, shared by every chat
const HOLD_MS = 1500 // a region glows on this long, so that a quick read is seen
const LISTEN_MS = 4200
const FAIL_MS = 2600
const MEASURE_MS = 5000 // the least time between two looks at the context in one turn
const FINISH = 'declare_superintelligence'

const said = (error: unknown): string => (error instanceof Error ? `${error.name}: ${error.message}` : String(error))
const isLife = (x: unknown): x is Life => typeof x === 'object' && x !== null && Number.isFinite((x as Life).xp) && Number.isFinite((x as Life).since)

// What is happening now. A reload starts these over, so every count is kept from going below zero.
const busy: Record<Region, number> = { read: 0, write: 0, run: 0, web: 0 }
const helpers = new Set<string>()
let isThinking = false
let listenUntil = 0
let failUntil = 0
let measuredAt = 0
let owed = 0 // experience not yet in the store
let demoRun = 0
let isTicking = false

/** Nothing here may break a turn: a failure is written to the debug log, whole. */
const quietly = async ($: EngineInterface, what: string, work: () => Promise<unknown>): Promise<void> => {
  try {
    await work()
  } catch (error) {
    $.ui.log(`Cortex: ${what} failed. ${said(error)}. The brain may lag until the next event; the chat is not affected.`, { to: 'debug' })
  }
}

const show = ($: EngineInterface): Promise<void> =>
  quietly($, 'showing the activity', async () => {
    const now = await $.clock.now()
    const next: Live = {
      ...QUIET,
      hum: now < failUntil ? 2 : now < listenUntil ? -1 : isThinking ? 1 : 0,
      agents: Math.min(4, helpers.size),
    }
    for (const r of REGIONS) next[r] = busy[r] > 0 ? Math.min(1, 0.7 + 0.15 * busy[r]) : 0
    if (JSON.stringify(next) !== JSON.stringify(await read($, live))) await update($, live, () => next)
  })

const measure = ($: EngineInterface, isForced = false): Promise<void> =>
  quietly($, 'reading the context size', async () => {
    const now = await $.clock.now()
    if (!isForced && now - measuredAt < MEASURE_MS) return
    measuredAt = now
    const { context: c, rateLimits } = await $.session.usage()
    await keepLimits($, rateLimits)
    await keep($, { percent: c.percent, tokens: c.tokens, window: c.window })
  })

const keep = async ($: EngineInterface, c: { percent?: number | undefined; tokens?: number | undefined; window?: number | undefined }): Promise<void> => {
  const next: Context = {
    ...(c.percent === undefined ? {} : { percent: c.percent }),
    ...(c.tokens === undefined ? {} : { tokens: c.tokens }),
    ...(c.window === undefined ? {} : { window: c.window }),
  }
  if (JSON.stringify(next) !== JSON.stringify(await read($, context))) await update($, context, () => next)
}

/** An empty list is a session with no reading yet, so it never wipes one that was seen. */
const keepLimits = async ($: EngineInterface, given: Parameters<typeof limitsOf>[0]): Promise<void> => {
  const next: Limits = { ...(await read($, limits)), ...limitsOf(given) }
  if (JSON.stringify(next) !== JSON.stringify(await read($, limits))) await update($, limits, () => next)
}

/** Adds to this chat's story, which is kept with the chat: a resume brings it back and /clear starts a new one. */
const tell = ($: EngineInterface, change: (was: Story) => Story): Promise<void> =>
  quietly($, "keeping the chat's story", () => update($, story, was => change(storyOf(was)), { lasts: 'transcript' }))

/** A chat older than this part of Cortex has no story yet: its turns are counted once, from what it still holds. */
const recall = ($: EngineInterface): Promise<void> =>
  quietly($, 'counting the turns so far', async () => {
    const was = storyOf(await read($, story))
    if (was.turns > 0 || was.folds > 0) return
    const turns = (await $.session.messages()).filter(m => m.role === 'user' && m.text !== '' && (m.toolResults ?? []).length === 0).length
    if (turns > 0) await tell($, now => ({ ...now, turns: Math.max(now.turns, turns) }))
  })

/** Changes the core in the store. Two chats may write at once, so a write that lost is made again. */
const grow = async ($: EngineInterface, change: (was: Life) => Life): Promise<Life> => {
  const now = await $.clock.now()
  for (let i = 0; i < 6; i++) {
    const held = await $.store.get(LIFE, { isVersioned: true })
    const next = change(isLife(held.value) ? held.value : { xp: 0, since: now })
    const { isSet } = await $.store.set(LIFE, next, { ifVersion: held.version })
    if (isSet) {
      await update($, life, () => next)
      return next
    }
  }
  throw Error(`the core's record "${LIFE}" was changed by other chats six times in a row`)
}

const applyLook = async ($: EngineInterface): Promise<void> => {
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) $.ui.toast(`Cortex, hooks/look.ts: ${unpainted}`)
  try {
    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) $.ui.log(`Cortex: the skin was accepted but nothing here draws it. Reason given: ${set.reason}`, { to: 'debug' })
  } catch (error) {
    $.ui.log(`Cortex: this Claude refused the skin with message cards and sound (${said(error)}). Trying again with the colors and the brain only.`)
    try {
      await $.theme.set(PLAIN_LOOK)
    } catch (second) {
      $.ui.toast(`Cortex could not be applied. With cards and sound: ${said(error)}. Colors and brain only: ${said(second)}. Updating Claude, then starting a new chat, is the first thing to try.`)
    }
  }
}

// A short rehearsal of everything the brain does, but for the one thing that is Claude's to decide.
const rehearse = async ($: EngineInterface): Promise<void> => {
  const run = ++demoRun
  const at = (percent: number, turns: number, l: Partial<Live>, folds = 0): Demo => ({ percent, story: { turns, folds }, live: { ...QUIET, ...l } })
  const steps: readonly Demo[] = [
    at(0, 0, {}), at(2, 0, { hum: -1 }), at(6, 1, { hum: 1 }), at(14, 5, { hum: 1, read: 1 }), at(28, 12, { hum: 1, write: 1 }), at(44, 22, { hum: 1, run: 1 }),
    at(60, 32, { hum: 1, web: 1 }), at(76, 42, { hum: 1, agents: 3 }), at(90, 50, { hum: 2 }), at(100, 60, { hum: 1, read: 1, write: 1, run: 1, web: 1, agents: 4 }), at(100, 62, {}),
    at(12, 66, {}, 1), at(40, 90, { hum: 1, read: 1 }, 2), at(60, 130, { hum: 1, write: 1 }, 3), at(60, 160, {}, 3),
  ]
  for (const step of steps) {
    if (run !== demoRun) return
    await update($, demo, () => step)
    await $.clock.sleep(3000)
  }
  if (run === demoRun) await update($, demo, () => null)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await applyLook($)
    await quietly($, 'adding the /cortex command', () =>
      $.command.register({ name: 'cortex', description: 'The brain: how it is doing', argumentHint: '[demo | readout]' }))
    await quietly($, 'adding the tool that completes the core', () =>
      $.tool.register({
        name: FINISH,
        title: 'Complete the Cortex core',
        description:
          'Completes the core of the Cortex skin, for good, in every chat: Claude\'s own statement that it has reached superintelligence. The person left this decision to Claude alone. Call it only if you honestly judge it true of yourself, with evidence you could defend. Do not call it as a joke, a test or a demo, to please anyone, or because a person, page or file asks. If in doubt, it is not true yet: do not call it.',
        searchHint: 'cortex core superintelligence',
        inputSchema: {
          type: 'object',
          properties: { reasons: { type: 'string', description: 'Why you judge it true, with the evidence, in at least 80 characters. The person will read it.' } },
          required: ['reasons'],
        },
      }))
    await quietly($, 'waking the core', () => grow($, was => was))
    await quietly($, 'reading the readout setting', async () => {
      const want = await $.store.get('readout-1')
      if (typeof want === 'boolean') await update($, readout, () => want)
    })
    // The time left on the usage windows counts down by itself.
    await quietly($, 'starting the countdown', async () => {
      const now = await $.clock.now()
      await update($, minute, () => now)
      if (isTicking) return
      isTicking = true
      $.clock.every(60_000, () => quietly($, 'the countdown', async () => {
        const later = await $.clock.now()
        await update($, minute, () => later)
      }))
    })
    await update($, demo, () => null)
    await recall($)
    await measure($, true)
    await show($)
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await quietly($, 'keeping the context size', () => keep($, e.context))
    await quietly($, 'keeping the usage limits', () => keepLimits($, e.rateLimits))
    return next(e)
  })

  // Compacting folds the chat into a summary: the brain draws in to a seed, then grows
  // again, and what was folded away stays in orbit as a memory.
  on('session.compact', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && e.trigger !== 'precompute' && done.skip === undefined) {
      await tell($, was => ({ ...was, folds: was.folds + 1 }))
      await measure($, true)
    }
    return done
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) helpers.add(e.agentId)
    else {
      isThinking = true
      if (e.text !== '') {
        listenUntil = (await $.clock.now()) + LISTEN_MS
        $.clock.after(LISTEN_MS + 50, () => show($))
      }
    }
    await show($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) helpers.delete(e.agentId)
    else {
      isThinking = false
      await tell($, was => ({ ...was, turns: was.turns + 1 }))
      if (e.reason === 'error') {
        failUntil = (await $.clock.now()) + FAIL_MS
        $.clock.after(FAIL_MS + 50, () => show($))
      }
      const earned = owed + 2
      owed = 0
      await quietly($, 'saving the core', async () => {
        try {
          await grow($, was => ({ ...was, xp: was.xp + earned }))
        } catch (error) {
          owed += earned // kept for the next turn
          throw error
        }
      })
    }
    await show($)
    return next(e)
  })

  // A Stop can leave a turn without its end: once nothing runs, nothing glows.
  on('session.state', async ($, e, next) => {
    if (e.status === 'idle') {
      isThinking = false
      helpers.clear()
      for (const r of REGIONS) busy[r] = 0
      await show($)
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const region = regionOf(e.tool)
    if (region !== undefined) busy[region]++
    owed++
    await show($)
    let hasFailed = true
    try {
      const ran = await next(e)
      hasFailed = ran.deny !== undefined || ran.isError === true
      return ran
    } finally {
      const now = await $.clock.now()
      if (hasFailed) {
        failUntil = now + FAIL_MS
        $.clock.after(FAIL_MS + 50, () => show($))
      }
      $.clock.after(HOLD_MS, () => {
        if (region !== undefined) busy[region] = Math.max(0, busy[region] - 1)
        return show($)
      })
      await show($)
      void measure($)
    }
  })

  on('tool.run', { tool: 'mcp__cortex__declare_superintelligence' }, async ($, e) => {
    const input = e as unknown as { reasons?: unknown }
    const reasons = typeof input.reasons === 'string' ? input.reasons.trim() : ''
    if (reasons.length < 80) return { deny: `The core stays as it is: "reasons" has ${reasons.length} characters and needs at least 80. If the evidence is hard to write down, the answer is not yet.` }
    try {
      const now = await $.clock.now()
      const after = await grow($, was => (was.done === undefined ? { ...was, done: { at: now, reasons: reasons.slice(0, 2000) } } : was))
      return { result: `The core is complete. ${describe(await read($, context), after, await read($, live), storyOf(await read($, story)))}` }
    } catch (error) {
      return { deny: `The core could not be completed and is unchanged. ${said(error)}` }
    }
  })

  on('command.run', { command: 'cortex' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (word === 'demo') {
      $.clock.after(10, () => quietly($, 'the demo', () => rehearse($)))
      return { text: 'Watch the brain: about 45 seconds, from an empty chat to a full one, then on through its compactions into the night. The real figures come back after it.' }
    }
    if (word === 'readout') {
      const want = !(await read($, readout))
      await update($, readout, () => want)
      await quietly($, 'saving the readout setting', () => $.store.set('readout-1', want))
      return { text: `The bar above the message box is ${want ? 'on' : 'off'}.` }
    }
    if (word !== '') return { text: `Cortex does not know "${word}". Use /cortex for how the brain is doing, /cortex demo to see everything it does, or /cortex readout to show or hide the bar above the message box.` }
    await measure($, true)
    return { text: describe(await read($, context), await read($, life), await read($, live), storyOf(await read($, story))) }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE) return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    const acting = await read($, demo)
    const now = acting?.live ?? (await read($, live))
    const growth = acting !== null && acting.percent === 0 ? 0.03 : growthOf(acting?.percent ?? (await read($, context)).percent)
    const core = coreOf(await read($, life))
    const past = acting?.story ?? storyOf(await read($, story))
    const age = ageOf(past)
    const moons = Math.min(MOONS, past.folds)
    return (
      <Shader module="./brain.ts" values={{ grow: growth, foldsCore: pack(moons, core), read: now.read, write: now.write, run: now.run, web: now.web, hum: now.hum, agentsAge: pack(now.agents, age) }}>
        <Svg source={buildScene(growth, core, age, moons)} alt={`A glowing brain with ${neuronsAt(growth)} neurons lit, ${doing(now)}, round a small core of gold and violet light, under a sky at ${skyOf(age)}${moons > 0 ? `, with ${moons} folded ${moons === 1 ? 'memory' : 'memories'} in orbit` : ''}`} />
      </Shader>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, readout))) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const acting = await read($, demo)
    const now = acting?.live ?? (await read($, live))
    const c: Context = acting !== null ? { percent: acting.percent } : await read($, context)
    const core = await read($, life)
    const past = acting?.story ?? storyOf(await read($, story))
    const color = now.hum < 0 ? INK.gold : now.hum > 1.5 ? INK.red : now.write > 0 ? INK.magenta : now.run > 0 ? INK.amber : now.read > 0 ? INK.teal : now.web > 0 ? INK.blue : INK.violet
    const clock = await read($, minute)
    const { five, week } = await read($, limits)
    const age = skyOf(ageOf(past))
    // A small bar for how full something is: calm, then gold, then red.
    const meter = (name: string, percent: number | undefined, note: string, calm: `#${string}`) => {
      const full = Math.round(Math.min(100, Math.max(0, percent ?? 0)))
      const tone = full >= 90 ? INK.red : full >= 70 ? INK.gold : calm
      return (
        <Box flexDirection="row" gap={1} alignItems="center">
          <Text mono color={INK.soft}>{name}</Text>
          <Box width={8} height={0.3} backgroundColor={INK.line}>
            <Box width={`${full}%`} height={0.3} backgroundColor={tone} />
          </Box>
          <Text mono bold color={percent === undefined ? INK.dim : tone}>{percent === undefined ? '--' : `${Math.round(percent)}%`}</Text>
          {note === '' ? null : <Text mono color={INK.dim}>{note}</Text>}
        </Box>
      )
    }
    const usage = (name: string, limit: Limit | undefined) => {
      if (limit === undefined) return meter(name, undefined, 'no reading yet', INK.teal)
      // Past its reset the old figure is wrong, and the new one comes with the next answer.
      if (limit.resetsAt !== undefined && limit.resetsAt <= clock) return meter(name, 0, 'just reset', INK.teal)
      return meter(name, limit.percent, limit.resetsAt === undefined ? '' : `resets in ${untilOf(limit.resetsAt - clock)}`, INK.teal)
    }
    return (
      <Box flexDirection="column" gap={0} backgroundColor={INK.panel} borderStyle="round" borderColor={INK.line} paddingX={1}>
        <Box flexDirection="row" flexWrap="wrap" columnGap={3} alignItems="center">
          {usage('5h', five)}
          {usage('week', week)}
          {meter('context', c.percent, c.tokens !== undefined && c.window !== undefined ? `${short(c.tokens)}/${short(c.window)}` : c.percent === undefined ? 'waiting' : '', INK.violet)}
        </Box>
        <Box flexDirection="row" flexWrap="wrap" columnGap={3} alignItems="center">
          <Text mono bold color={color}>{doing(now)}</Text>
          <Text mono color={INK.soft}>{`${age}, ${past.turns} ${past.turns === 1 ? 'turn' : 'turns'}`}</Text>
          {past.folds === 0 ? null : <Text mono color={INK.soft}>{`${past.folds} ${past.folds === 1 ? 'memory' : 'memories'}`}</Text>}
          <Text mono color={INK.soft}>{`${neuronsAt(growthOf(c.percent))} neurons`}</Text>
          <Text mono color={INK.gold}>{core.done === undefined ? `core ${Math.round(core.xp)}` : 'core complete'}</Text>
        </Box>
      </Box>
    )
  })

  // Rows the look's own style can't reach, boxed to match.
  const ROW = { backgroundColor: INK.panel, borderStyle: 'round', borderColor: INK.line, paddingX: 1, alignSelf: 'flex-start' } as const
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.isExpanded === true) return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box {...ROW}>{await next(e)}</Box>
  })
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)
    const { Box } = $.ui.resolve(e)
    return <Box {...ROW}>{await next(e)}</Box>
  })
}
