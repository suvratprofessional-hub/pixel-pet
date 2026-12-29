import type { SceneKind } from '../types'
import { FESTIVE_CSS } from './festive'
import type { Look } from './festive'

// The pet's little room as one SVG. Every motion of a scene is a plain
// function of time, sampled into SMIL tracks, so the desktop plays it with no
// script; everything the mouse does (gaze, pats, tickles, boops, the toys) is
// CSS, so it reacts at once.

export type Stage = SceneKind | 'work'
export type Mood = 'fine' | 'hungry' | 'sleepy' | 'bored'
export type Place = 'center' | 'bed' | 'desk'

type Eyes = 'open' | 'blink' | 'happy' | 'closed' | 'squint' | 'xx' | 'wide' | 'heart' | 'star'
type Mouth = 'w' | 'grin' | 'o' | 'flat' | 'none'
type Legs = 'A' | 'B' | 'tuck'
type Arms = 'down' | 'up' | 'L' | 'R'
type Hat = 'none' | 'nightcap' | 'party' | 'headphones' | 'glasses'

type Pose = {
  x: number
  y: number
  rot?: number
  sx?: number
  sy?: number
  legs?: Legs
  arms?: Arms
  eyes?: Eyes
  mouth?: Mouth
  cheeks?: boolean
  hat?: Hat
  look?: number
}

type Spot = { x: number; y: number; o?: number; s?: number }
type Prop = { shape: string; at: (t: number) => Spot }

type Phase = {
  dur: number
  pose: (t: number) => Pose
  props?: Prop[]
  talk?: (t: number) => boolean
}

type Act = { intro?: Phase; main: Phase; isLoop: boolean; isThinking?: boolean; isPropsBehind?: boolean }

type Room = { width: number; center: number; plant: number; bed: number; ball: number; desk: number; mug: number }

const P = 2.5
const HEIGHT = 124
const FLOOR = 116
const FPS = 20
const INK = '#1F1E1D'
const PAL: Record<string, string> = { h: '#EC9675', O: '#D87656', s: '#B85E43', l: '#C96A4E', f: '#A85238' }

// ---- motion helpers -------------------------------------------------------

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, s: number) => a + (b - a) * s
const ease = (s: number) => {
  const c = clamp01(s)

  return c * c * (3 - 2 * c)
}
const span = (t: number, t0: number, t1: number) => (t1 > t0 ? clamp01((t - t0) / (t1 - t0)) : Number(t >= t1))
const within = (t: number, t0: number, t1: number) => t >= t0 && t < t1
const hop = (t: number, t0: number, d: number, h: number) => {
  const s = (t - t0) / d

  return s <= 0 || s >= 1 ? 0 : -4 * h * s * (1 - s)
}
const bump = (t: number, t0: number, d: number) =>
  within(t, t0, t0 + d) ? Math.sin((Math.PI * (t - t0)) / d) : 0
const fade = (t: number, t0: number, t1: number, edge = 0.2) =>
  Math.min(span(t, t0, t0 + edge), 1 - span(t, t1 - edge, t1))
const step = (t: number): Legs => (Math.floor(t * 8) % 2 === 0 ? 'A' : 'B')
const blink = (t: number, eyes: Eyes = 'open'): Eyes => (t % 3.3 > 3.14 ? 'blink' : eyes)
const flap = (t: number, every: number): Arms => (Math.floor(t / every) % 2 === 0 ? 'L' : 'R')
const bob = (t: number) => -Math.abs(Math.sin(t * Math.PI * 4)) * 1.5

type Leg = [t0: number, t1: number, x0: number, x1: number]

function walk(t: number, legs: Leg[]) {
  const leg = legs.find(([t0, t1]) => t >= t0 && t < t1) ?? legs[legs.length - 1]!
  const [t0, t1, x0, x1] = leg

  return { x: lerp(x0, x1, span(t, t0, t1)), dir: Math.sign(x1 - x0) }
}

function feet(y: number, moving: boolean, t: number): Legs {
  if (y < -2) {
    return 'tuck'
  }

  return moving ? step(t) : 'A'
}

// ---- the room -------------------------------------------------------------

function roomFor(width: number): Room {
  return { width, center: width / 2, plant: 24, bed: 96, ball: 158, desk: width - 98, mug: width - 40 }
}

const placeX = (room: Room, place: Place) => {
  if (place === 'bed') {
    return room.bed - room.center
  }
  if (place === 'desk') {
    return room.desk - 56 - room.center
  }

  return 0
}

// ---- shapes ---------------------------------------------------------------

const n = (v: number) => String(Math.round(v * 100) / 100)

function paint(rows: string[], col0: number, row0: number) {
  let out = ''
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const c = row[x]!
      const color = PAL[c]
      if (color === undefined) {
        x += 1
        continue
      }
      let end = x
      while (row[end] === c) {
        end += 1
      }
      // A hair of overlap so neighbouring runs never show a seam.
      out += `<rect x="${n((col0 + x) * P)}" y="${n((row0 + y) * P)}" width="${n((end - x) * P + 0.3)}" height="${n(P + 0.3)}" fill="${color}"/>`
      x = end
    }
  })

  return out
}

const BODY = paint(
  [
    '.hhhhhhhhhhhhhh.',
    'hhOOOOOOOOOOOOOO',
    'hOOOOOOOOOOOOOOO',
    'hOOOOOOOOOOOOOOO',
    'hOOOOOOOOOOOOOOO',
    'hOOOOOOOOOOOOOOO',
    'OOOOOOOOOOOOOOOO',
    'OOOOOOOOOOOOOOOs',
    'OOOOOOOOOOOOOOOs',
    'OOOOOOOOOOOOOOOs',
    'sOOOOOOOOOOOOOss',
    '.ssssssssssssss.',
  ],
  4,
  0,
)
const ARM_L = (row: number) => paint(['.hhh', 'hOOO', 'OOOO', '.sss'], 0, row)
const ARM_R = (row: number) => paint(['hhh.', 'OOOs', 'OOOs', 'sss.'], 20, row)
const LEG = { full: ['ll', 'll', 'll', 'ff'], lifted: ['ll', 'll', 'ff'], tuck: ['ll', 'ff'] }
const LEG_X = [4, 8, 14, 18]
const LEGS: Record<Legs, string> = {
  A: LEG_X.map(x => paint(LEG.full, x, 12)).join(''),
  B: LEG_X.map((x, i) => paint(i % 2 === 0 ? LEG.lifted : LEG.full, x, 12)).join(''),
  tuck: LEG_X.map(x => paint(LEG.tuck, x, 12)).join(''),
}

const EYE_X = [17.5, 42.5]
const EYE_Y = 8.75
const line = (width: number) =>
  `fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`
const HEART_PATH = 'M0,3.4 C-5.6,-0.9 -2.8,-5.6 0,-2.4 C2.8,-5.6 5.6,-0.9 0,3.4Z'
const STAR_PATH = 'M0,-4.4 L1.3,-1.3 L4.4,0 L1.3,1.3 L0,4.4 L-1.3,1.3 L-4.4,0 L-1.3,-1.3Z'

function eye(kind: Eyes, x: number, isLeft: boolean) {
  const y = EYE_Y
  switch (kind) {
    case 'open':
      return (
        `<rect x="${n(x - 2.5)}" y="${n(y - 3.75)}" width="5" height="7.5" rx="2.2" fill="${INK}"/>` +
        `<circle cx="${n(x - 0.9)}" cy="${n(y - 1.6)}" r="1.25" fill="#FFF"/><circle cx="${n(x + 1.1)}" cy="${n(y + 1.8)}" r=".55" fill="#FFF"/>`
      )
    case 'blink':
      return `<rect x="${n(x - 2.6)}" y="${n(y + 1.4)}" width="5.2" height="1.6" rx=".8" fill="${INK}"/>`
    case 'wide':
      return (
        `<rect x="${n(x - 3)}" y="${n(y - 4.8)}" width="6" height="9.6" rx="2.8" fill="${INK}"/>` +
        `<circle cx="${n(x - 1.1)}" cy="${n(y - 2.1)}" r="1.6" fill="#FFF"/><circle cx="${n(x + 1.3)}" cy="${n(y + 2.4)}" r=".7" fill="#FFF"/>`
      )
    case 'squint':
      return `<rect x="${n(x - 2.6)}" y="${n(y - 0.2)}" width="5.2" height="3" rx="1.3" fill="${INK}"/>`
    case 'happy':
      return `<path d="M${n(x - 3.2)},${n(y + 1.8)} Q${n(x)},${n(y - 3.8)} ${n(x + 3.2)},${n(y + 1.8)}" ${line(2)}/>`
    case 'closed':
      return `<path d="M${n(x - 3.2)},${n(y - 0.4)} Q${n(x)},${n(y + 3.6)} ${n(x + 3.2)},${n(y - 0.4)}" ${line(1.8)}/>`
    case 'xx': {
      const d = isLeft ? 1 : -1

      return `<path d="M${n(x - 2.4 * d)},${n(y - 3)} L${n(x + 2.4 * d)},${n(y)} L${n(x - 2.4 * d)},${n(y + 3)}" ${line(1.8)}/>`
    }
    case 'heart':
      return `<path transform="translate(${n(x)},${n(y)}) scale(1.05)" d="${HEART_PATH}" fill="#E5484D"/><circle cx="${n(x - 1.8)}" cy="${n(y - 1.6)}" r=".8" fill="#FFF" opacity=".8"/>`
    case 'star':
      return `<path transform="translate(${n(x)},${n(y)}) scale(1.1)" d="${STAR_PATH}" fill="${INK}"/><circle cx="${n(x)}" cy="${n(y)}" r=".8" fill="#FFD166"/>`
  }
}

const eyes = (kind: Eyes) => eye(kind, EYE_X[0]!, true) + eye(kind, EYE_X[1]!, false)

const MOUTH: Record<Mouth, string> = {
  w: `<path d="M26.6,15.4 Q28.3,18 30,15.7 Q31.7,18 33.4,15.4" ${line(1.4)}/>`,
  grin:
    '<path d="M26.4,15 Q30,21.6 33.6,15 Z" fill="#5A1F17"/>' +
    '<path d="M28.2,18.5 Q30,17.1 31.8,18.5 Q30,20.2 28.2,18.5Z" fill="#F08A8A"/>',
  o: '<ellipse cx="30" cy="17" rx="1.9" ry="2.3" fill="#5A1F17"/>',
  flat: `<path d="M27.6,16.4 L32.4,16.4" ${line(1.4)}/>`,
  none: '',
}

const CHEEKS = '<g fill="#FF8FA3" opacity=".6"><ellipse cx="11.6" cy="15.4" rx="3.2" ry="1.8"/><ellipse cx="48.4" cy="15.4" rx="3.2" ry="1.8"/></g>'

const HATS: Record<Hat, string> = {
  none: '',
  glasses:
    `<g fill="#FFFFFF" fill-opacity=".18" stroke="${INK}" stroke-width="1.3"><circle cx="17.5" cy="8.8" r="5.3"/><circle cx="42.5" cy="8.8" r="5.3"/></g>` +
    `<path d="M22.8,8 Q30,5.4 37.2,8 M12.2,7.6 L9.6,6.6 M47.8,7.6 L50.4,6.6" ${line(1.3)}/>`,
  party:
    '<g transform="rotate(-8 30 0)"><path d="M21,1.6 L30,-19 L39,1.6Z" fill="#8B7CF6"/>' +
    '<path d="M24.3,-6 L35.7,-6 M26.6,-11.5 L33.4,-11.5" stroke="#FFD166" stroke-width="1.6"/>' +
    '<circle cx="30" cy="-19.6" r="2.9" fill="#FFC94D"/></g>',
  nightcap:
    '<path d="M14,2 C16,-11 36,-17 48,-9 C52,-6 55,-3 57,1 C52,-3 48,-3 46,2Z" fill="#5B7BD5"/>' +
    '<path d="M24,-9 C30,-12 38,-12 44,-9" stroke="#8FA6E8" stroke-width="1.6" fill="none"/>' +
    '<rect x="12" y="-0.6" width="36" height="4.6" rx="2.3" fill="#F2F2F2"/><circle cx="57" cy="1.6" r="3.2" fill="#F2F2F2"/>',
  headphones:
    '<path d="M9,11 Q9,-9 30,-9 Q51,-9 51,11" fill="none" stroke="#5B647C" stroke-width="2.8"/>' +
    '<rect x="4.4" y="5" width="7.2" height="12.5" rx="3.2" fill="#E5484D"/><rect x="48.4" y="5" width="7.2" height="12.5" rx="3.2" fill="#E5484D"/>',
}

const HEART = `<path d="${HEART_PATH}" fill="#E5484D"/><ellipse cx="-1.9" cy="-1.5" rx="1" ry=".7" fill="#FFF" opacity=".7"/>`
const COOKIE =
  '<circle r="8" fill="#C98B4E" stroke="#9A6532" stroke-width="1.2"/>' +
  '<g fill="#4A2E17"><rect x="-4.2" y="-3.6" width="2.4" height="2.4" rx=".6"/><rect x="1.8" y="-1.8" width="2.4" height="2.4" rx=".6"/><rect x="-1.2" y="2.4" width="2.4" height="2.4" rx=".6"/></g>'
const TENNIS =
  '<circle r="6" fill="#CFE04A" stroke="#93A52C" stroke-width="1"/>' +
  '<path d="M-4.4,-3.8 Q0,0 -4.4,3.8 M4.4,-3.8 Q0,0 4.4,3.8" fill="none" stroke="#F4F9DA" stroke-width="1.1"/>'
const NOTES = ['♪', '♫'].map(ch => `<text text-anchor="middle" dy="5" font-size="15" fill="#8B7CF6">${ch}</text>`)
const ZED = '<text text-anchor="middle" dy="4" font-size="13" font-weight="700" fill="#7FA7FF">z</text>'
const SPARK = `<path d="${STAR_PATH}" transform="scale(1.3)" fill="#FFC94D"/>`
const CRUMB = '<rect x="-1.2" y="-1.2" width="2.4" height="2.4" rx=".5" fill="#A86B33"/>'
const SWEAT = '<path d="M0,-5 Q4,0.6 0,3.8 Q-4,0.6 0,-5Z" fill="#69B7FF"/>'
const HAND =
  '<g fill="#F3D2B3" stroke="#B98A66" stroke-width="1.1"><rect x="-13" y="-9" width="26" height="14" rx="6.5"/><rect x="8" y="-3" width="8" height="6.4" rx="3.2"/></g>'

// ---- the acts -------------------------------------------------------------

// The walk from where the pet was to where a scene wants it.
function stroll(from: number, to: number, hat: Hat = 'none', landY = 0): Phase | undefined {
  const distance = Math.abs(to - from)
  if (distance < 1 && landY === 0) {
    return undefined
  }
  const walking = Math.max(0.4, Math.round((distance / 85) * 20) / 20)
  const dur = walking + (landY === 0 ? 0 : 0.35)

  return {
    dur,
    pose: t => {
      const isLanding = t >= walking
      const y = isLanding ? lerp(0, landY, span(t, walking, dur)) + hop(t, walking, 0.35, 8) : bob(t)

      return {
        x: lerp(from, to, span(t, 0, walking)),
        y,
        legs: feet(y, !isLanding, t),
        arms: 'down',
        eyes: blink(t),
        mouth: 'w',
        look: Math.sign(to - from),
        hat,
      }
    },
  }
}

function idle(reach: number, mood: Mood): Act {
  const legs: Leg[] = [
    [0, 4, 0, reach],
    [4, 6, reach, reach],
    [6, 14, reach, -reach],
    [14, 16, -reach, -reach],
    [16, 20, -reach, 0],
  ]
  const moodMouth: Record<Mood, Mouth> = { fine: 'w', hungry: 'o', sleepy: 'flat', bored: 'flat' }

  return {
    isLoop: true,
    main: {
      dur: 20,
      talk: t => within(t, 4.2, 6) || within(t, 14.2, 16),
      pose: t => {
        const { x, dir } = walk(t, legs)
        const y = dir !== 0 ? bob(t) : hop(t, 4.9, 0.45, 10) + hop(t, 15.1, 0.45, 10)
        let look = dir
        if (dir === 0) {
          look = within(t, 4, 5) || within(t, 15, 16) ? -1 : 1
        }

        return {
          x,
          y,
          legs: feet(y, dir !== 0, t),
          arms: y < -2 ? 'up' : 'down',
          eyes: blink(t, mood === 'sleepy' ? 'squint' : 'open'),
          mouth: moodMouth[mood],
          look,
        }
      },
    },
  }
}

function petting(from: number): Act {
  const patting = (t: number) => (within(t, 0.4, 1.45) ? Math.abs(Math.sin(((t - 0.4) / 0.35) * Math.PI)) : 1)
  const hearts = [-62, 62, -78].map((dx, i): Prop => {
    const t0 = 1.4 + i * 0.25

    return {
      shape: HEART,
      at: t => {
        const s = (t - t0) / 1.3
        if (s < 0 || s > 1) {
          return { x: 30 + dx, y: -4, o: 0 }
        }

        return { x: 30 + dx + 3 * Math.sin(s * 6), y: -4 - 36 * s, o: fade(s, 0, 1, 0.25), s: 0.8 + 0.4 * Math.min(1, s * 4) }
      },
    }
  })
  const hand: Prop = {
    shape: HAND,
    at: t => {
      let y = -5 - 7 * (1 - patting(t))
      if (t < 0.4) {
        y = lerp(-64, -5, ease(t / 0.4))
      } else if (t >= 1.45) {
        y = lerp(-5, -64, ease(span(t, 1.45, 1.8)))
      }

      return { x: 30, y, o: fade(t, 0, 1.8, 0.15) }
    },
  }

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 3.4,
      talk: t => t > 1.6,
      props: [hand, ...hearts],
      pose: t => {
        const press = 1 - patting(t)
        const wiggle = within(t, 1.8, 3) ? 8 * Math.sin((t - 1.8) * Math.PI * 6) * (1 - span(t, 1.8, 3)) : 0
        const y = hop(t, 3, 0.35, 8)

        return {
          x: 0,
          y,
          rot: wiggle,
          sx: 1 + 0.06 * press,
          sy: 1 - 0.1 * press,
          legs: feet(y, false, t),
          arms: within(t, 1.8, 3) ? flap(t, 0.2) : y < -2 ? 'up' : 'down',
          eyes: t < 0.4 ? 'open' : t < 3 ? 'heart' : 'happy',
          mouth: t < 1.8 ? 'w' : 'grin',
          cheeks: t >= 0.4,
        }
      },
    },
  }
}

function cookieFall(t: number) {
  if (t < 0.5) {
    return lerp(-50, 32, (t / 0.5) ** 2)
  }

  return 32 + hop(t, 0.5, 0.25, 6)
}

function feeding(from: number, treat: string): Act {
  const bites = [1.5, 2, 2.5]
  const cookie: Prop = {
    shape: treat,
    at: t => {
      const left = bites.filter(b => t >= b).length

      return { x: 90, y: cookieFall(t), o: left < 3 ? Math.min(1, t * 10) : 0, s: [1, 0.72, 0.45, 0.01][left] }
    },
  }
  const crumbs = bites.flatMap(b =>
    [-1, 0, 1].map((k): Prop => ({
      shape: CRUMB,
      at: t => {
        const u = t - b
        if (u < 0 || u > 0.45) {
          return { x: 80, y: 28, o: 0 }
        }

        return { x: 80 + k * 11 * (u / 0.45), y: 28 - 22 * u + 72 * u * u, o: 1 - u / 0.45 }
      },
    })),
  )
  const legs: Leg[] = [
    [0, 0.6, 0, 0],
    [0.6, 1.1, 0, 16],
    [1.1, 2.7, 16, 16],
    [2.7, 3.2, 16, 0],
    [3.2, 3.6, 0, 0],
  ]

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 3.6,
      talk: t => t > 1.5,
      props: [cookie, ...crumbs],
      pose: t => {
        const { x, dir } = walk(t, legs)
        const y = hop(t, 3.2, 0.35, 9)
        let eyes: Eyes = blink(t)
        if (within(t, 0.3, 0.6)) {
          eyes = 'wide'
        } else if (t >= 1.45) {
          eyes = 'happy'
        }

        return {
          x,
          y,
          rot: bites.reduce((sum, b) => sum + 12 * bump(t, b - 0.08, 0.22), 0),
          legs: feet(y, dir !== 0, t),
          arms: y < -2 ? 'up' : 'down',
          eyes,
          mouth: bites.some(b => within(t, b - 0.14, b + 0.04)) || within(t, 0.3, 0.6) ? 'o' : 'w',
          cheeks: t >= 1.45,
          look: dir !== 0 ? dir : t < 2.7 ? 1 : 0,
        }
      },
    },
  }
}

function refusing(from: number, treat: string): Act {
  const cookie: Prop = { shape: treat, at: t => ({ x: 90, y: cookieFall(t), o: fade(t, 0, 2.3, 0.1) }) }
  const sweat: Prop = { shape: SWEAT, at: t => ({ x: 56, y: 3 + 7 * span(t, 0.7, 2), o: fade(t, 0.7, 2.1) }) }

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 2.6,
      talk: t => t > 0.6,
      props: [cookie, sweat],
      pose: t => {
        const shaking = within(t, 0.6, 1.8)

        return {
          x: shaking ? 3.5 * Math.sin((t - 0.6) * Math.PI * 12) : 0,
          y: 0,
          legs: 'A',
          arms: 'down',
          eyes: shaking ? 'xx' : blink(t),
          mouth: 'flat',
          look: t < 0.6 ? 1 : 0,
        }
      },
    },
  }
}

function playing(width: number, from: number): Act {
  const ground = 34
  const enter = width / 2 + 45
  const ball: Prop = {
    shape: TENNIS,
    at: t => {
      if (t < 1.5) {
        let y = ground - (ground + 26) * (1 - (1 - span(t, 1.05, 1.5)) ** 2)
        if (t < 0.5) {
          y = -14 + (ground + 14) * (t / 0.5) ** 2
        } else if (t < 1.05) {
          const s = (t - 0.5) / 0.55
          y = ground - 34 * 4 * s * (1 - s)
        }

        return { x: lerp(enter, 80, t / 1.5), y }
      }
      if (t < 2.4) {
        const s = (t - 1.5) / 0.9

        return { x: lerp(80, -50, s), y: -26 - 100 * s * (1 - s) }
      }
      const s = span(t, 2.4, 3.2)

      return { x: lerp(-50, -140, s), y: -26 + (ground + 26) * s * s, o: 1 - span(t, 3, 3.3) }
    },
  }
  const legs: Leg[] = [
    [0, 0.3, 0, 0],
    [0.3, 1.1, 0, 50],
    [1.1, 2.6, 50, 50],
    [2.6, 3.6, 50, 0],
    [3.6, 4.2, 0, 0],
  ]

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 4.2,
      talk: t => t > 1.6,
      props: [ball],
      pose: t => {
        const { x, dir } = walk(t, legs)
        const y = hop(t, 1.25, 0.5, 20) + hop(t, 3.7, 0.4, 9)
        let eyes: Eyes = blink(t)
        if (t < 0.3) {
          eyes = 'wide'
        } else if (within(t, 1.5, 2.6)) {
          eyes = 'happy'
        }
        let arms: Arms = 'down'
        if (y < -2) {
          arms = 'up'
        } else if (within(t, 1.75, 2.5)) {
          arms = flap(t, 0.2)
        }
        let mouth: Mouth = 'w'
        if (t < 1.5) {
          mouth = 'o'
        } else if (t < 2.6) {
          mouth = 'grin'
        }

        return {
          x,
          y,
          legs: feet(y, dir !== 0, t),
          arms,
          eyes,
          mouth,
          cheeks: within(t, 1.5, 2.6),
          look: t < 1.5 ? 1 : t < 3.6 ? -1 : 0,
        }
      },
    },
  }
}

function tired(from: number): Act {
  const sweat: Prop = { shape: SWEAT, at: t => ({ x: 56, y: 2 + 7 * span(t, 0.3, 2), o: fade(t, 0.3, 2) }) }

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 2.4,
      talk: t => t > 0.3,
      props: [sweat],
      pose: t => {
        const sag = Math.sin(Math.PI * span(t, 0.2, 1.4))

        return { x: 0, y: 0, sx: 1 + 0.05 * sag, sy: 1 - 0.1 * sag, legs: 'A', arms: 'down', eyes: 'squint', mouth: 'flat' }
      },
    },
  }
}

function dancing(from: number): Act {
  const notes = [0.2, 1, 1.8, 2.6].map((t0, i): Prop => ({
    shape: NOTES[i % 2]!,
    at: t => {
      const s = (t - t0) / 1.3
      const side = i % 2 === 0 ? -30 : 30
      if (s < 0 || s > 1) {
        return { x: 30 + side, y: 6, o: 0 }
      }

      return { x: 30 + side + 5 * Math.sin(s * 7), y: 6 - 36 * s, o: fade(s, 0, 1, 0.25) }
    },
  }))

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 4,
      talk: t => t > 0.3,
      props: notes,
      pose: t => {
        const y = hop(t % 0.5, 0.05, 0.4, 9)

        return {
          x: 15 * Math.sin(Math.PI * t),
          y,
          rot: 8 * Math.sin(Math.PI * 2 * t),
          legs: feet(y, false, t),
          arms: flap(t, 0.25),
          eyes: 'happy',
          mouth: 'grin',
          cheeks: true,
          hat: 'headphones',
        }
      },
    },
  }
}

function sleeping(room: Room, from: number): Act {
  const bed = placeX(room, 'bed')
  const zeds = [0, 1, 2].map((i): Prop => ({
    shape: ZED,
    at: t => {
      const u = (((t - (i * 4) / 3) % 4) + 4) % 4
      if (u > 2.6) {
        return { x: 30 + bed + 30, y: -4, o: 0, s: 0.7 }
      }
      const s = u / 2.6

      return { x: 30 + bed + 30 + 12 * s + 2 * Math.sin(s * 8), y: -4 - 30 * s, o: Math.min(1, s * 5, (1 - s) * 4), s: 0.7 + 0.6 * s }
    },
  }))

  return {
    intro: stroll(from, bed, 'nightcap', -5),
    isLoop: true,
    main: {
      dur: 4,
      props: zeds,
      pose: t => {
        const breath = 0.5 - 0.5 * Math.cos((Math.PI * 2 * t) / 4)

        return {
          x: bed,
          y: -5,
          sx: 1 - 0.02 * breath,
          sy: 1 + 0.05 * breath,
          legs: 'tuck',
          arms: 'down',
          eyes: 'closed',
          mouth: breath > 0.7 ? 'o' : 'none',
          hat: 'nightcap',
        }
      },
    },
  }
}

function waking(room: Room): Act {
  const bed = placeX(room, 'bed')
  const away = Math.sign(-bed) * 14
  const walking = Math.max(0.5, Math.abs(bed + away) / 85)
  const done = 1.5 + walking

  return {
    isLoop: false,
    main: {
      dur: done + 0.6,
      talk: t => t > 0.4,
      pose: t => {
        const stretch = Math.sin(Math.PI * span(t, 0.3, 1))
        let x = bed
        let y = -5
        if (within(t, 1.1, 1.5)) {
          x = lerp(bed, bed + away, span(t, 1.1, 1.5))
          y = lerp(-5, 0, span(t, 1.1, 1.5)) + hop(t, 1.1, 0.4, 10)
        } else if (t >= 1.5) {
          x = lerp(bed + away, 0, span(t, 1.5, done))
          y = t < done ? bob(t) : hop(t, done + 0.05, 0.4, 8)
        }
        let eyes: Eyes = blink(t)
        if (t < 0.9) {
          eyes = 'closed'
        } else if (t < 1.1) {
          eyes = 'squint'
        } else if (t >= done) {
          eyes = 'happy'
        }

        return {
          x,
          y,
          sx: 1 - 0.08 * stretch,
          sy: 1 + 0.16 * stretch,
          legs: t < 1.1 || y < -2 ? 'tuck' : feet(y, within(t, 1.5, done), t),
          arms: within(t, 0.3, 1) || y < -2 ? 'up' : 'down',
          eyes,
          mouth: within(t, 0.3, 1) ? 'o' : 'w',
          hat: t < 1.1 ? 'nightcap' : 'none',
          look: within(t, 1.1, done) ? Math.sign(-bed) : 0,
        }
      },
    },
  }
}

function working(room: Room, from: number): Act {
  const desk = placeX(room, 'desk')

  return {
    intro: stroll(from, desk, 'glasses'),
    isLoop: true,
    isThinking: true,
    main: {
      dur: 2.4,
      pose: t => ({
        x: desk,
        y: -Math.abs(Math.sin(t * Math.PI * 2.5)),
        legs: 'A',
        arms: flap(t, 0.15),
        eyes: blink(t),
        mouth: 'w',
        hat: 'glasses',
        look: 1,
      }),
    },
  }
}

function cheering(from: number): Act {
  const sparks = [0.4, 1.1].flatMap((b, burst) =>
    [0, 1, 2, 3, 4, 5].map((k): Prop => {
      const a = ((k * 60 + burst * 30) * Math.PI) / 180

      return {
        shape: SPARK,
        at: t => {
          const u = (t - b) / 0.8
          if (u < 0 || u > 1) {
            return { x: 30, y: 8, o: 0 }
          }
          const r = 10 + 32 * ease(u)

          return { x: 30 + r * Math.cos(a), y: 8 + r * Math.sin(a) * 0.8, o: 1 - u, s: 0.6 + 0.6 * (1 - u) }
        },
      }
    }),
  )

  return {
    intro: stroll(from, 0),
    isLoop: false,
    main: {
      dur: 2.6,
      talk: t => t > 0.2,
      props: sparks,
      pose: t => {
        const y = hop(t, 0.15, 0.55, 22) + hop(t, 0.85, 0.55, 22)
        let arms: Arms = 'down'
        if (y < -2) {
          arms = 'up'
        } else if (within(t, 1.4, 2.2)) {
          arms = flap(t, 0.2)
        }

        return { x: 0, y, legs: feet(y, false, t), arms, eyes: t < 1.6 ? 'star' : 'happy', mouth: 'grin', cheeks: true, hat: 'party' }
      },
    },
  }
}

// Three big hops, throwing whatever the festival throws.
function celebrating(from: number, shapes: readonly string[]): Act {
  const thrown = Array.from({ length: 14 }, (_, i): Prop => {
    const t0 = 0.3 + (i % 3) * 0.72
    const across = ((i * 5) % 14) / 13 - 0.5
    const up = 78 + ((i * 11) % 7) * 7

    return {
      shape: shapes[i % shapes.length]!,
      at: t => {
        const u = t - t0
        if (u < 0 || u > 1.5) {
          return { x: 30, y: 4, o: 0 }
        }

        return { x: 30 + across * 190 * u, y: 4 - up * u + 78 * u * u, o: Math.min(1, u * 8, (1.5 - u) * 3), s: 0.7 + 0.4 * Math.min(1, u * 3) }
      },
    }
  })

  return {
    intro: stroll(from, 0),
    isLoop: false,
    isPropsBehind: true,
    main: {
      dur: 3.8,
      talk: t => t > 0.2,
      props: thrown,
      pose: t => {
        const y = hop(t, 0.15, 0.6, 20) + hop(t, 0.87, 0.6, 20) + hop(t, 1.59, 0.6, 20)

        return {
          x: 0,
          y,
          rot: within(t, 0.15, 2.2) ? 7 * Math.sin(t * Math.PI * 1.4) : 0,
          legs: feet(y, false, t),
          arms: y < -2 ? 'up' : within(t, 2.2, 3.4) ? flap(t, 0.2) : 'down',
          eyes: t < 2.2 ? 'star' : 'happy',
          mouth: 'grin',
          cheeks: true,
          hat: 'party',
        }
      },
    },
  }
}

function actFor(kind: Stage, room: Room, from: number, mood: Mood, look?: Look): Act {
  switch (kind) {
    case 'pet':
      return petting(from)
    case 'feed':
      return feeding(from, look?.treat ?? COOKIE)
    case 'refuse':
      return refusing(from, look?.treat ?? COOKIE)
    case 'play':
      return playing(room.width, from)
    case 'tired':
      return tired(from)
    case 'dance':
      return dancing(from)
    case 'sleep':
      return sleeping(room, from)
    case 'wake':
      return waking(room)
    case 'cheer':
      return cheering(from)
    case 'celebrate':
      return celebrating(from, look?.burst ?? [SPARK, HEART])
    case 'work':
      return working(room, from)
    case 'idle':
      return idle(Math.max(24, Math.min(140, room.width / 2 - 160)), mood)
  }
}

// ---- turning an act into SMIL tracks --------------------------------------

const round4 = (v: number) => String(Math.round(v * 10000) / 10000)

function mainTiming(act: Act) {
  const begin = act.intro ? act.intro.dur : 0

  return `begin="${n(begin)}s" dur="${n(act.main.dur)}s" ${act.isLoop ? 'repeatCount="indefinite"' : 'fill="freeze"'}`
}

const introTiming = (phase: Phase) => `begin="0s" dur="${n(phase.dur)}s" fill="freeze"`

// Samples at even steps; a run of equal values keeps only its ends.
function smooth(dur: number, sample: (t: number) => string) {
  const count = Math.max(2, Math.round(dur * FPS))
  const all: string[] = []
  for (let i = 0; i <= count; i += 1) {
    all.push(sample((i * dur) / count))
  }
  const values: string[] = []
  const times: string[] = []
  all.forEach((value, i) => {
    const isInner = i > 0 && i < count
    if (isInner && value === all[i - 1] && value === all[i + 1]) {
      return
    }
    values.push(value)
    times.push(round4(i / count))
  })

  return { first: all[0]!, isFixed: values.length === 2 && values[0] === values[1], values, times }
}

// On or off frame by frame, keeping only the changes.
function discrete(dur: number, isOn: (t: number) => boolean) {
  const count = Math.max(1, Math.round(dur * FPS))
  const values: string[] = []
  const times: string[] = []
  for (let i = 0; i < count; i += 1) {
    const value = isOn((i * dur) / count) ? '1' : '0'
    if (value !== values[values.length - 1]) {
      values.push(value)
      times.push(round4(i / count))
    }
  }

  return { first: values[0]!, isFixed: values.length === 1, values, times }
}

type Sampled = { values: string[]; times: string[] }

const animateTransform = (type: string, s: Sampled, timing: string) =>
  `<animateTransform attributeName="transform" type="${type}" values="${s.values.join(';')}" keyTimes="${s.times.join(';')}" ${timing}/>`
const animateOpacity = (s: Sampled, timing: string, isDiscrete: boolean) =>
  `<animate attributeName="opacity"${isDiscrete ? ' calcMode="discrete"' : ''} values="${s.values.join(';')}" keyTimes="${s.times.join(';')}" ${timing}/>`

function poseTransform(act: Act, type: 'translate' | 'rotate' | 'scale', fn: (pose: Pose) => string) {
  const anims: string[] = []
  let first: string | undefined
  if (act.intro) {
    const intro = act.intro
    const s = smooth(intro.dur, t => fn(intro.pose(t)))
    first = s.first
    if (!s.isFixed) {
      anims.push(animateTransform(type, s, introTiming(intro)))
    }
  }
  const main = smooth(act.main.dur, t => fn(act.main.pose(t)))
  first ??= main.first
  if (!main.isFixed || main.first !== first) {
    anims.push(animateTransform(type, main, mainTiming(act)))
  }

  return { attr: `transform="${type}(${first})"`, anim: anims.join('') }
}

// A group shown only while `isOn` holds; '' when it never does.
function layer(act: Act, isOn: (pose: Pose, t: number, isMain: boolean) => boolean, body: string) {
  const anims: string[] = []
  let first: string | undefined
  let isEverOn = false
  if (act.intro) {
    const intro = act.intro
    const s = discrete(intro.dur, t => isOn(intro.pose(t), t, false))
    first = s.first
    isEverOn ||= s.values.includes('1')
    if (!s.isFixed) {
      anims.push(animateOpacity(s, introTiming(intro), true))
    }
  }
  const main = discrete(act.main.dur, t => isOn(act.main.pose(t), t, true))
  first ??= main.first
  isEverOn ||= main.values.includes('1')
  if (!isEverOn) {
    return ''
  }
  if (!main.isFixed || main.first !== first) {
    anims.push(animateOpacity(main, mainTiming(act), true))
  }

  return `<g opacity="${first}">${anims.join('')}${body}</g>`
}

function propMarkup(act: Act, prop: Prop) {
  const timing = mainTiming(act)
  const move = smooth(act.main.dur, t => {
    const spot = prop.at(t)

    return `${n(spot.x)},${n(spot.y)}`
  })
  const size = smooth(act.main.dur, t => n(prop.at(t).s ?? 1))
  const seen = smooth(act.main.dur, t => n(prop.at(t).o ?? 1))
  const isWaiting = act.intro !== undefined
  const moveAnim = move.isFixed ? '' : animateTransform('translate', move, timing)
  const sizeAnim = size.isFixed ? '' : animateTransform('scale', size, timing)
  const seenAnim = seen.isFixed && !isWaiting ? '' : animateOpacity(seen, timing, false)

  return (
    `<g transform="translate(${move.first})" opacity="${isWaiting ? '0' : seen.first}">${moveAnim}${seenAnim}` +
    `<g transform="scale(${size.first})">${sizeAnim}${prop.shape}</g></g>`
  )
}

function escapeText(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// A speech bubble over the pet's head, its tail pointing down at it.
function bubbleShape(text: string) {
  const x = 44
  const width = Math.max(34, [...text].length * 6.2 + 16)

  return (
    `<rect x="${n(x - width / 2)}" y="-40" width="${n(width)}" height="19" rx="9.5" fill="#FFFFFF" stroke="#D9D4CC"/>` +
    `<path d="M${x - 11},-21.6 L${x - 16},-12 L${x - 3},-21.6" fill="#FFFFFF" stroke="#D9D4CC" stroke-linejoin="round"/>` +
    `<rect x="${x - 11.4}" y="-22.6" width="9" height="2" fill="#FFFFFF"/>` +
    `<text x="${x}" y="-26.6" text-anchor="middle" font-size="11" fill="#2B2A28">${escapeText(text)}</text>`
  )
}

const THINKING =
  '<g fill="#FFFFFF" stroke="#D9D4CC"><circle cx="48" cy="-6" r="2"/><circle cx="53" cy="-13" r="3"/>' +
  '<rect x="50" y="-38" width="36" height="19" rx="9.5"/></g>' +
  ['0', '.2', '.4']
    .map(
      (delay, i) =>
        `<circle cx="${59 + i * 7}" cy="-28.5" r="2" fill="#8A8580" opacity=".3"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin="${delay}s" repeatCount="indefinite"/></circle>`,
    )
    .join('')

function sceneBubble(act: Act, say: string) {
  if (act.isThinking) {
    return `<g class="sb" pointer-events="none">${layer(act, (_, __, isMain) => isMain, THINKING)}</g>`
  }
  if (say === '') {
    return ''
  }
  const talk = act.main.talk ?? (() => true)

  return `<g class="sb" pointer-events="none">${layer(act, (_, t, isMain) => isMain && talk(t), bubbleShape(say))}</g>`
}

// ---- what the mouse does --------------------------------------------------

type Reaction = { hit: string; eyes?: Eyes; mouth?: Mouth; cheeks?: boolean; arm?: 'l' | 'r'; bubble: string; motion?: string }

const REACTIONS: Reaction[] = [
  { hit: 'head', eyes: 'happy', mouth: 'w', cheeks: true, bubble: 'head', motion: 'sway 1.1s ease-in-out infinite' },
  { hit: 'belly', eyes: 'happy', mouth: 'grin', cheeks: true, bubble: 'belly', motion: 'giggle .16s linear infinite' },
  { hit: 'feet', eyes: 'xx', mouth: 'grin', cheeks: true, bubble: 'feet' },
  { hit: 'arml', mouth: 'grin', arm: 'l', bubble: 'arm' },
  { hit: 'armr', mouth: 'grin', arm: 'r', bubble: 'arm' },
]

const CSS_BUBBLES: Record<string, string> = {
  head: 'purr~ ♥',
  belly: 'hehe! stop!',
  feet: 'eek, tickles!',
  arm: 'hi there!',
  boop: 'boop!',
  doze: 'zzz… 5 more mins',
}

const all = (prefix: string, targets: string[]) => targets.map(t => `${prefix} ${t}`).join(',')

// Zones that travel with the pet: the one under the pointer says where it looks.
const ZONE_X = [-1600, -150, -70, -24, 24, 70, 150, 1600]
const ZONE_Y = [-300, 0, 28, 400]
const GAZE_X = [-2.6, -1.9, -1, 0, 1, 1.9, 2.6]
const GAZE_Y = [-1.8, 0, 1.4]
const LEAN = [-5, -3, -1.5, 0, 1.5, 3, 5]

function zones() {
  let out = ''
  for (let c = 0; c < 7; c += 1) {
    for (let r = 0; r < 3; r += 1) {
      out += `<rect class="z zc${c} zr${r}" x="${30 + ZONE_X[c]!}" y="${ZONE_Y[r]}" width="${ZONE_X[c + 1]! - ZONE_X[c]!}" height="${ZONE_Y[r + 1]! - ZONE_Y[r]!}"/>`
    }
  }

  return out
}

function interactionCss() {
  let css = ''
  GAZE_X.forEach((dx, c) => {
    css += `.room:has(.zc${c}:hover) .gx{transform:translateX(${dx}px)}.room:has(.zc${c}:hover) .lean{transform:rotate(${LEAN[c]}deg)}`
  })
  GAZE_Y.forEach((dy, r) => {
    css += `.room:has(.zr${r}:hover) .gy{transform:translateY(${dy}px)}`
  })
  css += '.awake .room:has(.zc2:hover,.zc3:hover,.zc4:hover) .cx{opacity:1}'
  for (const [toy, dx] of [['plant', -2.6], ['bed', -2.6], ['ball', -2.6], ['desk', 2.6], ['mug', 2.6]] as const) {
    css += `.room:has(.${toy}:hover) .gx{transform:translateX(${dx}px)}`
  }
  css += '.room:has(.hang:hover) .gy{transform:translateY(-2.2px)}'
  css += '.awake .room:has(.ball:hover) .hov{animation:hop .5s ease-in-out infinite}'
  css += all('.awake .room:has(.ball:hover)', ['.eo', '.mo']) + '{opacity:0}'
  css += all('.awake .room:has(.ball:hover)', ['.ex-wide', '.mx-o']) + '{opacity:1}'

  for (const r of REACTIONS) {
    const on = `.awake .room:has(.hit-${r.hit}:hover)`
    const hide = ['.sb']
    const show = [`.cb-${r.bubble}`]
    if (r.eyes) {
      hide.push('.eo')
      show.push(`.ex-${r.eyes}`)
    }
    if (r.mouth) {
      hide.push('.mo')
      show.push(`.mx-${r.mouth}`)
    }
    if (r.cheeks) {
      show.push('.cx')
    }
    if (r.arm) {
      hide.push(`.a${r.arm}`)
      show.push(`.a${r.arm}x`)
      css += `${on} .a${r.arm}x{animation:wave${r.arm} .42s ease-in-out infinite}`
    }
    css += `${all(on, hide)}{opacity:0}${all(on, show)}{opacity:1}`
    if (r.motion) {
      css += `${on} .hov{animation:${r.motion}}`
    }
  }
  css += '.awake .room:has(.hit-head:hover) .hh{animation:rise 1.2s ease-out infinite}.awake .room:has(.hit-head:hover) .hh2{animation-delay:.6s}'
  css += '.awake .room:has(.hit-feet:hover) .legs{animation:tickle .1s linear infinite}'

  const press = '.awake .room:has(.hit:active)'
  css += `${all(press, ['.sb', '.eo', '.mo', '.ex', '.mx', '.cb', '.alx', '.arx'])}{opacity:0}`
  css += `${all(press, ['.ex-xx', '.mx-o', '.cx', '.cb-boop', '.al', '.ar'])}{opacity:1}`
  css += `${press} .sq{transform:scale(1.14,.82)}${press} .hov{animation:none}${press} .bs{animation:burst .45s ease-out}`

  const doze = '.asleep .room:has(.hit:hover)'
  css += `${doze} .hov{animation:stir 1.2s ease-in-out infinite}`
  css += `${all(doze, ['.sb', '.mo'])}{opacity:0}${all(doze, ['.cb-doze', '.mx-w'])}{opacity:1}`
  css += '.asleep .room:has(.hit:active) .sq{transform:scale(1.08,.9)}'

  return css
}

const BASE_CSS =
  '.z{fill:transparent}.hit{fill:transparent;cursor:pointer}' +
  '.plant,.bed,.ball,.desk,.mug{cursor:pointer}' +
  '.hov,.sq,.lean,.leaves,.cushion,.mugbody{transform-box:fill-box;transform-origin:50% 100%}' +
  '.alx{transform-box:fill-box;transform-origin:100% 100%}.arx{transform-box:fill-box;transform-origin:0 100%}' +
  '.bs,.flower,.roll,.spark{transform-box:fill-box;transform-origin:50% 50%}' +
  '.gx,.gy,.lean{transition:transform .25s ease-out}.sq{transition:transform .1s ease-out}' +
  '.eo,.mo,.al,.ar,.sb,.ex,.mx,.cx,.alx,.arx,.cb{transition:opacity .1s}' +
  '.ex,.mx,.cx,.alx,.arx,.cb,.hh,.bs{opacity:0}' +
  '.plant:hover .leaves{animation:leaf 1s ease-in-out infinite}' +
  '.flower{transform:scale(0);transition:transform .4s ease-in 2.5s}' +
  '.plant:active .flower{transform:scale(1);transition:none}' +
  '.cushion{transition:transform .2s}.bed:hover .cushion{transform:scaleY(.86)}.bed:active .cushion{transform:scaleY(.7)}' +
  '.roll{transition:transform 1.6s cubic-bezier(.4,0,.2,1) 1.5s}' +
  '.ball:hover .roll{transform:translateX(70px) rotate(600deg);transition:transform .9s cubic-bezier(.15,.8,.3,1)}' +
  '.desk:hover .code,.working .code{animation:scroll 2.2s linear infinite}' +
  '.screen{transition:fill .3s}.desk:hover .screen,.working .screen{fill:#203049}' +
  '.spark{transform:scale(0);transition:transform .3s 1.2s}' +
  '.desk:active .spark{transform:scale(1);transition:none}' +
  '.steam{opacity:.45;transition:opacity .3s}.mug:hover .steam{opacity:1}' +
  '.steam path{animation:steam 2.6s ease-out infinite}.steam .s2{animation-delay:1.3s}' +
  '.mugbody{transition:transform .2s}.mug:active .mugbody{transform:rotate(-14deg)}.side:hover .mugbody{animation:leaf .9s ease-in-out infinite}' +
  '@keyframes hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-9px)}}' +
  '@keyframes sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}' +
  '@keyframes giggle{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
  '@keyframes tickle{0%,100%{transform:translateX(-1.2px)}50%{transform:translateX(1.2px)}}' +
  '@keyframes stir{0%,100%{transform:rotate(0)}30%{transform:rotate(-3deg)}70%{transform:rotate(3deg)}}' +
  '@keyframes rise{0%{opacity:0;transform:translateY(3px) scale(.6)}25%{opacity:1}100%{opacity:0;transform:translateY(-16px) scale(1)}}' +
  '@keyframes wavel{0%,100%{transform:rotate(0)}50%{transform:rotate(-24deg)}}' +
  '@keyframes waver{0%,100%{transform:rotate(0)}50%{transform:rotate(24deg)}}' +
  '@keyframes burst{0%{opacity:1;transform:scale(.2)}100%{opacity:0;transform:scale(1.3)}}' +
  '@keyframes scroll{to{transform:translateY(-32px)}}' +
  '@keyframes leaf{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}' +
  '@keyframes steam{0%{opacity:0;transform:translateY(2px)}30%{opacity:.8}100%{opacity:0;transform:translateY(-11px)}}'

// ---- the furniture --------------------------------------------------------

function plant(x: number) {
  const f = FLOOR
  const petals = [0, 72, 144, 216, 288]
    .map(a => `<circle cx="${n(Math.cos((a * Math.PI) / 180) * 3.2)}" cy="${n(Math.sin((a * Math.PI) / 180) * 3.2)}" r="2.6" fill="#FF8FB1"/>`)
    .join('')

  return (
    `<g class="plant"><rect x="${x - 16}" y="${f - 60}" width="32" height="60" fill="transparent"/>` +
    `<g class="leaves"><path d="M${x},${f - 16} C${x - 18},${f - 26} ${x - 16},${f - 42} ${x - 4},${f - 44} C${x - 6},${f - 34} ${x - 4},${f - 24} ${x},${f - 16}Z" fill="#5FAE62"/>` +
    `<path d="M${x},${f - 16} C${x + 18},${f - 24} ${x + 18},${f - 40} ${x + 6},${f - 46} C${x + 6},${f - 34} ${x + 4},${f - 24} ${x},${f - 16}Z" fill="#4E9A52"/>` +
    `<path d="M${x},${f - 16} C${x - 6},${f - 34} ${x - 2},${f - 50} ${x + 2},${f - 54} C${x + 6},${f - 44} ${x + 4},${f - 30} ${x},${f - 16}Z" fill="#6CBF6E"/>` +
    `<g transform="translate(${x + 2},${f - 54})"><g class="flower">${petals}<circle r="2.2" fill="#FFD166"/></g></g></g>` +
    `<path d="M${x - 9},${f} L${x + 9},${f} L${x + 11},${f - 14} L${x - 11},${f - 14}Z" fill="#C46A4A"/>` +
    `<rect x="${x - 12.5}" y="${f - 18}" width="25" height="5" rx="1.6" fill="#D9825F"/></g>`
  )
}

function bed(x: number, [cloth, top, button]: readonly [string, string, string]) {
  const f = FLOOR

  return (
    `<g class="bed"><rect x="${x - 42}" y="${f - 22}" width="84" height="22" fill="transparent"/><g class="cushion">` +
    `<rect x="${x - 40}" y="${f - 12}" width="80" height="12" rx="6" fill="${cloth}"/>` +
    `<rect x="${x - 37}" y="${f - 12}" width="74" height="5" rx="2.5" fill="${top}"/>` +
    [-24, -8, 8, 24].map(dx => `<circle cx="${x + dx}" cy="${f - 4.5}" r="1.3" fill="${button}"/>`).join('') +
    `<ellipse cx="${x - 28}" cy="${f - 13}" rx="10" ry="5" fill="#F3EEE6" stroke="#DCD3C4"/></g></g>`
  )
}

function ball(x: number) {
  const f = FLOOR

  return (
    `<g class="ball"><rect x="${x - 12}" y="${f - 20}" width="24" height="20" fill="transparent"/>` +
    `<g class="roll"><circle cx="${x}" cy="${f - 7.5}" r="7.5" fill="#E5484D"/>` +
    `<path d="M${x - 7.3},${f - 9} Q${x},${f - 4} ${x + 7.3},${f - 9}" stroke="#FFFFFF" stroke-width="2.2" fill="none"/>` +
    `<circle cx="${x - 2.6}" cy="${f - 11}" r="1.6" fill="#FFFFFF" opacity=".7"/></g></g>`
  )
}

function desk(x: number) {
  const f = FLOOR
  const bars = [
    [0, 9, '#7CC4FF'],
    [3, 13, '#FFB86B'],
    [3, 7, '#C792EA'],
    [0, 11, '#9ECE6A'],
    [6, 8, '#7CC4FF'],
    [3, 12, '#FFB86B'],
    [0, 6, '#C792EA'],
    [3, 10, '#9ECE6A'],
  ] as const
  const code = [0, 32]
    .map(offset =>
      bars
        .map(([indent, width, color], i) => `<rect x="${x - 11 + indent}" y="${f - 41 + offset + i * 4}" width="${width}" height="2" rx="1" fill="${color}"/>`)
        .join(''),
    )
    .join('')

  return (
    `<g class="desk"><rect x="${x - 24}" y="${f - 46}" width="48" height="46" fill="transparent"/>` +
    `<rect x="${x - 23}" y="${f - 17}" width="46" height="17" rx="1.6" fill="#B9814F"/>` +
    `<rect x="${x - 23}" y="${f - 11.5}" width="46" height="1.4" fill="#9C6A3F"/><rect x="${x - 23}" y="${f - 5.8}" width="46" height="1.4" fill="#9C6A3F"/>` +
    `<rect x="${x - 21}" y="${f - 17}" width="2.4" height="17" fill="#A8734A"/><rect x="${x + 18.6}" y="${f - 17}" width="2.4" height="17" fill="#A8734A"/>` +
    `<clipPath id="scr"><rect x="${x - 14}" y="${f - 42}" width="28" height="19" rx="1"/></clipPath>` +
    `<rect x="${x - 16}" y="${f - 44}" width="32" height="23.5" rx="2.4" fill="#5B647C"/>` +
    `<rect class="screen" x="${x - 14}" y="${f - 42}" width="28" height="19" rx="1" fill="#1B2433"/>` +
    `<g clip-path="url(#scr)"><g class="code">${code}</g></g>` +
    `<g transform="translate(${x},${f - 32.5})"><g class="spark"><path d="${STAR_PATH}" transform="scale(1.6)" fill="#D87656"/><circle r="1.4" fill="#FFE2D6"/></g></g>` +
    `<circle cx="${x}" cy="${f - 43}" r=".6" fill="#6B7280"/>` +
    `<path d="M${x - 20},${f - 17} L${x + 20},${f - 17} L${x + 17},${f - 20.6} L${x - 17},${f - 20.6}Z" fill="#9BA3B4"/></g>`
  )
}

function mug(x: number) {
  const f = FLOOR

  return (
    `<g class="mug"><rect x="${x - 10}" y="${f - 32}" width="22" height="32" fill="transparent"/>` +
    `<g class="steam" fill="none" stroke="#B9B2A6" stroke-width="1.4" stroke-linecap="round">` +
    `<path d="M${x - 2.5},${f - 17} q-2,-3 0,-6 q2,-3 0,-6"/><path class="s2" d="M${x + 2.5},${f - 17} q-2,-3 0,-6 q2,-3 0,-6"/></g>` +
    `<g class="mugbody"><path d="M${x + 6},${f - 11} q5.5,0 5.5,4 q0,4 -5.5,4" fill="none" stroke="#CFC8BC" stroke-width="2.2"/>` +
    `<rect x="${x - 7}" y="${f - 14}" width="14" height="14" rx="3" fill="#F4F1EA" stroke="#CFC8BC"/>` +
    `<ellipse cx="${x}" cy="${f - 13.2}" rx="5.6" ry="1.5" fill="#7A4A2A"/>` +
    `<path transform="translate(${x},${f - 6.5}) scale(.55)" d="${HEART_PATH}" fill="#D87656"/></g></g>`
  )
}

const BED = ['#6F8FD6', '#93ACE6', '#5A79C2'] as const

// The floor, a woven rug between the ball and the desk, and what the furniture
// casts on them. See-through where it can be, so it sits on any theme.
function ground(room: Room, look?: Look) {
  const f = FLOOR
  const left = Math.max(room.ball + 18, room.center - 176)
  const right = Math.min(room.desk - 32, room.center + 176)
  const [, light] = look?.bed ?? BED
  const rug = look?.rug ?? '#4E9A94'
  const across = (s: number, y: number) => n(left + (right - left) * s + (s - 0.5) * (y - f + 2) * 2.4)
  const band = (from: number, to: number, fill: string) =>
    `<path d="M${across(from, f - 2)},${f - 2} L${across(to, f - 2)},${f - 2} L${across(to, f + 4)},${f + 4} L${across(from, f + 4)},${f + 4}Z" fill="${fill}"/>`
  const fringe = [0, 1].map(end => [f - 1, f + 1, f + 3].map(y => `M${across(end, y)},${y} h${end ? 5 : -5}`).join(' ')).join(' ')
  const cast = [[room.plant + 3, 17], [room.bed, 43], [room.desk, 28], [room.mug + 1, 12]] as const

  return (
    `<rect y="${f - 6}" width="${n(room.width)}" height="${HEIGHT - f + 6}" fill="#94836F" opacity=".2"/>` +
    `<rect y="${f - 6}" width="${n(room.width)}" height="1" fill="#94836F" opacity=".45"/>` +
    `<path d="${fringe}" stroke="${light}" stroke-width="1.2"/>` +
    band(0, 1, rug) +
    [0.035, 0.08, 0.905, 0.95].map(s => band(s, s + 0.015, light)).join('') +
    cast.map(([x, r]) => `<ellipse cx="${n(x)}" cy="${f + 0.6}" rx="${r}" ry="2.4" fill="#000" opacity=".2"/>`).join('')
  )
}

// At a festival its centrepiece stands in for the plant, its small piece for
// the mug: same places, same names, so the pet looks at them the same way.
function furniture(room: Room, look?: Look) {
  const corner = look
    ? `<g class="plant" transform="translate(${room.plant + 4},${FLOOR})"><rect x="-26" y="-66" width="50" height="66" fill="transparent"/>${look.corner}</g>`
    : plant(room.plant)
  const side = look
    ? `<g class="mug side" transform="translate(${room.mug + 2},${FLOOR})"><rect x="-16" y="-32" width="34" height="32" fill="transparent"/><g class="mugbody">${look.side}</g></g>`
    : mug(room.mug)

  return corner + bed(room.bed, look?.bed ?? BED) + ball(room.ball) + desk(room.desk) + side
}

// ---- the pet --------------------------------------------------------------

function petMarkup(act: Act, look?: Look) {
  const phases = act.intro ? [act.intro, act.main] : [act.main]
  const used = <T extends string>(read: (pose: Pose) => T, options: readonly T[]) =>
    options.filter(option =>
      phases.some(phase => {
        const count = Math.max(1, Math.round(phase.dur * FPS))
        for (let i = 0; i <= count; i += 1) {
          if (read(phase.pose((i * phase.dur) / count)) === option) {
            return true
          }
        }

        return false
      }),
    )

  const turn = poseTransform(act, 'rotate', pose => n(pose.rot ?? 0))
  const size = poseTransform(act, 'scale', pose => `${n(pose.sx ?? 1)},${n(pose.sy ?? 1)}`)
  const glance = poseTransform(act, 'translate', pose => `${n((pose.look ?? 0) * 1.5)},0`)
  const arm = (pick: (a: Arms) => boolean, part: string) => layer(act, pose => pick(pose.arms ?? 'down'), part)

  const armsLeft = arm(a => a === 'down' || a === 'R', ARM_L(4)) + arm(a => a === 'up' || a === 'L', ARM_L(0))
  const armsRight = arm(a => a === 'down' || a === 'L', ARM_R(4)) + arm(a => a === 'up' || a === 'R', ARM_R(0))
  const legs = used(pose => pose.legs ?? 'A', ['A', 'B', 'tuck'] as const)
    .map(kind => layer(act, pose => (pose.legs ?? 'A') === kind, LEGS[kind]))
    .join('')
  const smilEyes = used(pose => pose.eyes ?? 'open', ['open', 'blink', 'happy', 'closed', 'squint', 'xx', 'wide', 'heart', 'star'] as const)
    .map(kind => layer(act, pose => (pose.eyes ?? 'open') === kind, eyes(kind)))
    .join('')
  const smilMouth = used(pose => pose.mouth ?? 'w', ['w', 'grin', 'o', 'flat', 'none'] as const)
    .map(kind => layer(act, pose => (pose.mouth ?? 'w') === kind, MOUTH[kind]))
    .join('')
  // The festival's hat stands in for the party hat, and gives way to the others.
  const isBare = (hat: Hat = 'none') => hat === 'none' || hat === 'glasses' || hat === 'party'
  const hats =
    used(pose => pose.hat ?? 'none', ['nightcap', 'party', 'headphones', 'glasses'] as const)
      .filter(kind => kind !== 'party' || !look?.hat)
      .map(kind => layer(act, pose => (pose.hat ?? 'none') === kind, HATS[kind]))
      .join('') + (look?.hat ? layer(act, pose => isBare(pose.hat), look.hat) : '')

  const face =
    `<g ${glance.attr}>${glance.anim}<g class="gx"><g class="gy">` +
    `<g class="eo">${smilEyes}</g>` +
    (['happy', 'xx', 'wide'] as const).map(kind => `<g class="ex ex-${kind}">${eyes(kind)}</g>`).join('') +
    `<g class="co">${layer(act, pose => pose.cheeks === true, CHEEKS)}</g><g class="cx">${CHEEKS}</g>` +
    `<g class="mo">${smilMouth}</g>` +
    (['w', 'grin', 'o'] as const).map(kind => `<g class="mx mx-${kind}">${MOUTH[kind]}</g>`).join('') +
    '</g></g></g>'

  const body =
    `<g shape-rendering="crispEdges">${BODY}` +
    `<g class="al">${armsLeft}</g><g class="ar">${armsRight}</g>` +
    `<g class="alx">${ARM_L(0)}</g><g class="arx">${ARM_R(0)}</g>` +
    `<g class="legs">${legs}</g></g>`

  const burst = [0, 60, 120, 180, 240, 300]
    .map(a => {
      const r = (a * Math.PI) / 180

      return `<g transform="translate(${n(30 + Math.cos(r) * 36)},${n(18 + Math.sin(r) * 26)})"><g class="bs">${SPARK}</g></g>`
    })
    .join('')

  const cssBubbles = Object.entries(CSS_BUBBLES)
    .map(([key, text]) => `<g class="cb cb-${key}" pointer-events="none">${bubbleShape(text)}</g>`)
    .join('')

  return (
    '<g class="pet">' +
    `<g class="hov"><g transform="translate(30,40)"><g ${turn.attr}>${turn.anim}<g ${size.attr}>${size.anim}` +
    `<g transform="translate(-30,-40)"><g class="lean"><g class="sq">${body}${look?.paint ?? ''}${look?.neck ?? ''}${face}${hats}</g></g></g></g></g></g></g>` +
    `<g pointer-events="none"><g transform="translate(56,-6)"><g class="hh">${HEART}</g></g>` +
    `<g transform="translate(6,-10)"><g class="hh hh2">${HEART}</g></g>${burst}</g>` +
    cssBubbles +
    '<rect class="hit hit-head" x="8" y="-8" width="44" height="23"/>' +
    '<rect class="hit hit-belly" x="10" y="15" width="40" height="15"/>' +
    '<rect class="hit hit-feet" x="8" y="30" width="44" height="13"/>' +
    '<rect class="hit hit-arml" x="-6" y="-2" width="16" height="24"/>' +
    '<rect class="hit hit-armr" x="50" y="-2" width="16" height="24"/>' +
    '</g>'
  )
}

// ---- the whole stage ------------------------------------------------------

export type StageInput = {
  kind: Stage
  say: string
  nonce: number
  width: number
  mood: Mood
  from: Place
  look?: Look
  /** How large it is shown, against its own 124 pixels of height. */
  scale?: number
}

export const STAGE_HEIGHT = HEIGHT

/** How long a scene plays, its walk there included; a looping one has no end. */
export function lengthOf({ kind, width, from }: Pick<StageInput, 'kind' | 'width' | 'from'>) {
  const room = roomFor(width)
  const act = actFor(kind, room, placeX(room, from), 'fine')

  return act.isLoop ? undefined : (act.intro?.dur ?? 0) + act.main.dur
}

export function stage({ kind, say, nonce, width, mood, from, look, scale = 1 }: StageInput): string {
  const room = roomFor(width)
  const act = actFor(kind, room, placeX(room, from), mood, look)
  const move = poseTransform(act, 'translate', pose => `${n(pose.x)},${n(pose.y)}`)
  const shadowMove = poseTransform(act, 'translate', pose => `${n(30 + pose.x)},40.6`)
  const shadowSize = poseTransform(act, 'scale', pose => n(1 - Math.min(0.5, -Math.min(0, pose.y) / 44)))
  const actor = `<g ${move.attr}>${move.anim}${petMarkup(act, look)}${sceneBubble(act, say)}</g>`
  const props = `<g pointer-events="none">${(act.main.props ?? []).map(prop => propMarkup(act, prop)).join('')}</g>`
  const origin = `translate(${n(room.center - 30)},${FLOOR - 40})`
  // Scenery the pointer passes through.
  const scenery = (draw?: (width: number) => string) => (draw ? `<g pointer-events="none">${draw(width)}</g>` : '')
  const classes = [kind === 'sleep' ? 'asleep' : 'awake', kind === 'work' ? 'working' : kind === 'celebrate' ? 'partying' : ''].join(' ').trim()

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${HEIGHT}" width="${n(width * scale)}" height="${n(HEIGHT * scale)}" ` +
    `class="${classes}" data-scene="${kind}-${nonce}" font-family="ui-rounded,'Segoe UI',system-ui,sans-serif">` +
    `<style>${BASE_CSS}${interactionCss()}${look ? FESTIVE_CSS : ''}</style>` +
    '<g class="room">' +
    ground(room, look) +
    `<g transform="${origin}"><g ${move.attr}>${move.anim}${zones()}</g>` +
    `<g ${shadowMove.attr}>${shadowMove.anim}<g ${shadowSize.attr}>${shadowSize.anim}<ellipse rx="22" ry="3" fill="#000" opacity=".16"/></g></g></g>` +
    scenery(look?.sky) +
    (look?.hang ? `<g class="hang">${look.hang(width)}</g>` : '') +
    furniture(room, look) +
    scenery(look?.floor) +
    `<g transform="${origin}">${act.isPropsBehind ? props + actor : actor + props}</g>` +
    scenery(look?.air) +
    '</g></svg>'
  )
}
