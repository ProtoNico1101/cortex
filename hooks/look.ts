import type { ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { MINE, myCard, yourCard, YOURS } from './cards'
import { makeColors } from './make-colors.js'

export const SCENE = 'cortex'
export const INK = {
  violet: '#a493ff', gold: '#ffc861', teal: '#35e6cf', magenta: '#ff5fc4', amber: '#ffab45', blue: '#4db8ff', red: '#ff6b7a',
  text: '#ece8ff', soft: '#b9b2dc', dim: '#8f87b8', line: '#3a3168', panel: '#0a0719',
} as const

export const { theme, problems } = makeColors({
  label: 'Cortex',
  only: 'dark',
  roles: { accent: '#8b78ff', danger: '#ff5d73', success: '#3ddcae', warning: '#ffb347', pro: '#ff6ac6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07050f',
        'surface-1': '#0c0918',
        'surface-2': '#120e22',
        'surface-3': '#17122b',
        'text-primary': '#ece8ff',
        'text-secondary': '#c3bce2',
        'text-muted': '#9f97c4',
      },
    },
  },
})

const card: ThemeMessageRule = { color: INK.text, padding: 14, paddingX: 22 }

const style: ThemeStyle = {
  Text: { fontSize: 14, lineHeight: 23 },
  Heading: { fontWeight: 'semibold', color: '#c5b8ff', letterSpacing: 0.4 },
  // The person is gold, with nerve endings toward the brain. Claude is violet, with cells toward it.
  UserMessage: { ...card, backgroundColor: YOURS, fill: { vector: yourCard }, shadow: { y: 0, blur: 22, color: '#ffc86130' } },
  AssistantMessage: { ...card, backgroundColor: MINE, fill: { vector: myCard }, shadow: { y: 0, blur: 26, color: '#8b78ff2e' } },
  ToolUse: { color: INK.soft, fontFamily: ['mono'], backgroundColor: '#0a0719e8', borderColor: '#2b2450', borderWidth: 1, radius: 9, paddingX: 10, paddingY: 4 },
}

// A low hum with a rare spark, and soft bells. Silent until the person presses the speaker.
const sound: ThemeSound = {
  ambience: {
    reverb: 0.6,
    layers: [
      { wave: 'sine', notes: ['A1', 'E2'], drone: true, gain: 0.22, tremolo: { hz: 0.08, depth: 0.5 } },
      { wave: 'triangle', notes: ['A2', 'B2'], drone: true, gain: 0.07, filter: { type: 'lowpass', hz: 220, to: 520 } },
      { wave: 'bell', notes: ['A4', 'B4', 'E5', 'F#5'], scatter: 0.08, gain: 0.05, release: 3 },
    ],
  },
  cues: {
    send: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['E4', 'B4'], step: 0.09, gain: 0.3, release: 0.7 }] },
    tool: { layers: [{ wave: 'sine', notes: ['B5'], gain: 0.07, attack: 0.01, release: 0.14 }] },
    compact: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['E4', 'B3', 'E3'], step: 0.22, gain: 0.25, release: 1.4 }] },
    done: { reverb: 0.5, layers: [{ wave: 'bell', notes: ['A4', 'E5'], step: 0.13, gain: 0.25, release: 1.4 }] },
    ask: { reverb: 0.3, layers: [{ wave: 'bell', notes: ['E5', 'E5'], step: 0.2, gain: 0.28, release: 0.8 }] },
    error: { layers: [{ wave: 'triangle', notes: ['D3'], glide: -3, gain: 0.3, release: 0.7 }] },
  },
}

export const PLAIN_LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: SCENE, glass: { blur: 1, tint: '#07050f', opacity: 0.3 } },
}
export const LOOK: ThemeSetArgs = { ...PLAIN_LOOK, style, sound }
