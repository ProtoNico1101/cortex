/** The kinds of work, one to a region of the brain. */
export type Region = 'read' | 'write' | 'run' | 'web'

/** What the brain shows right now. */
export type Live = Record<Region, number> & {
  /** -1 the person's words are arriving, 0 idle, 1 thinking, 2 something failed. */
  hum: number
  /** Helper agents at work, 0 to 4. */
  agents: number
}

/** How full this chat is. `percent` is absent until the first answer. */
export type Context = { percent?: number; tokens?: number; window?: number }

/** One usage window of the person's plan. */
export type Limit = {
  percent: number
  /** Milliseconds since the epoch. */
  resetsAt?: number
}
export type Limits = { five?: Limit; week?: Limit }

/** What this chat has been through. It stays with the chat: a compaction adds to it and never empties it. */
export type Story = {
  turns: number
  /** Compactions. Each one is a memory in orbit. */
  folds: number
}

/** The core's life, the same in every chat. */
export type Life = {
  xp: number
  /** Milliseconds since the epoch when it was first lit. */
  since: number
  /** Set once, by Claude alone. */
  done?: { at: number; reasons: string }
}

/** A rehearsal that stands in for the real figures while it plays. */
export type Demo = { live: Live; percent: number; story: Story }

declare module 'claude-code' {
  interface PluginState {
    cortex: {
      live: Shaped<Live>
      context: Shaped<Context>
      life: Shaped<Life>
      story: Shaped<Story>
      demo: Shaped<Demo | null>
      readout: Shaped<boolean>
      limits: Shaped<Limits>
      /** The time the bar counts down from, moved on once a minute. */
      minute: Shaped<number>
    }
  }
}
