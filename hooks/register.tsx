import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionCompactResult } from 'claude-code'

import type { Context, Festive, Pet, Region, Scene, SceneKind, Size, View } from '../types'
import { REGIONS, dateText, festivalById, festivalFrom, festivalOn, nextOf, regionFrom, regionHere, today, upcoming } from './festivals'
import type { Occasion } from './festivals'
import { lookOf } from './festive'
import { STAGE_HEIGHT, lengthOf, stage } from './scene'
import type { Mood, Place, Stage, StageInput } from './scene'

type Engine = EngineInterface
type Action = 'pet' | 'feed' | 'play' | 'dance' | 'celebrate'

const START: Pet = {
  name: 'Clawd',
  happiness: 70,
  fullness: 70,
  xp: 0,
  isAsleep: false,
  lastSeen: 0,
}

const pet = atom({ plugin: 'prompt-pet', key: 'pet' } as const, START)
const scene = atom({ plugin: 'prompt-pet', key: 'scene' } as const, { kind: 'idle', say: '', nonce: 0 } as Scene)
const tool = atom({ plugin: 'prompt-pet', key: 'tool' } as const, '')
const view = atom({ plugin: 'prompt-pet', key: 'view' } as const, { size: 'medium', shown: 'room' } as View)
const festive = atom({ plugin: 'prompt-pet', key: 'festive' } as const, { region: 'auto', isOn: true } as Festive)
const preview = atom({ plugin: 'prompt-pet', key: 'preview' } as const, '')
const context = atom({ plugin: 'prompt-pet', key: 'context' } as const, { used: 0, isCompacting: false } as Context)
const isPicking = atom({ plugin: 'prompt-pet', key: 'isPicking' } as const, false)

const STORE_KEY = 'pet'
const FESTIVE_KEY = 'festive'
const VIEW_KEY = 'view'
const MINUTE = 60_000

// From here on the pet also offers a nap that compacts the conversation.
const COMPACT_FROM = 25
// What it says as each further quarter of the window fills up.
const QUARTER_SAY = ['', 'a quarter full… nap?', 'half full… nap?', 'three quarters full… nap?', '']

const SIZES: Size[] = ['small', 'medium', 'large']
const SCALE: Record<Size, number> = { small: 0.6, medium: 1, large: 1.5 }
const SHOWN: View['shown'][] = ['room', 'button', 'nothing']

const MOOD_SAY: Record<Mood, string> = { hungry: 'hungry…', sleepy: 'sleepy… nap?', bored: 'play with me?', fine: '' }

const ART = [' ▐▛███▜▌', '▝▜█████▛▘', '  ▘▘ ▝▝']

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)))
const drain = (v: number, drop: number, floor: number) => clamp(Math.max(Math.min(v, floor), v - drop))
const level = (xp: number) => 1 + Math.floor(xp / 40)
const bar = (v: number) => '▰'.repeat(Math.round(v / 20)) + '▱'.repeat(5 - Math.round(v / 20))
const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)]!

// Its energy is what is left of the conversation's context window.
const energyOf = (c: Context) => clamp(100 - c.used)

function moodOf(p: Pet, energy: number): Mood {
  if (energy < 25) {
    return 'sleepy'
  }
  if (p.fullness < 25) {
    return 'hungry'
  }
  if (p.happiness < 25) {
    return 'bored'
  }

  return 'fine'
}

function restore(saved: unknown): Pet {
  const from = typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {}
  const num = (key: keyof Pet, fallback: number) => (typeof from[key] === 'number' ? (from[key] as number) : fallback)

  return {
    name: typeof from.name === 'string' && from.name !== '' ? from.name : START.name,
    happiness: clamp(num('happiness', START.happiness)),
    fullness: clamp(num('fullness', START.fullness)),
    xp: Math.max(0, Math.floor(num('xp', 0))),
    isAsleep: from.isAsleep === true,
    lastSeen: num('lastSeen', 0),
  }
}

function labelFor(name: string) {
  if (name === 'Bash' || name === 'PowerShell') {
    return 'running stuff…'
  }
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(name)) {
    return 'writing code…'
  }
  if (['Read', 'Grep', 'Glob'].includes(name)) {
    return 'reading…'
  }
  if (name.startsWith('Web') || name.includes('Browser')) {
    return 'browsing…'
  }
  if (name === 'Agent' || name === 'Task') {
    return 'calling friends…'
  }

  return 'working…'
}

// Writes the pet, keeps it for the next session, and says when it levelled.
async function change($: Engine, fn: (p: Pet) => Pet) {
  const now = await $.clock.now()
  const before = await read($, pet)
  const after = await update($, pet, p => ({ ...fn(p), lastSeen: now }))
  await $.store.set(STORE_KEY, after)
  if (level(after.xp) > level(before.xp) && (await read($, view)).shown === 'room') {
    $.ui.toast(`${after.name} reached level ${level(after.xp)}!`)
  }
}

async function show($: Engine, kind: SceneKind, say: string) {
  // Read before the write: that draws the scene, and moves the pet along.
  const seconds = lengthOf({ kind, width: drawn.width, from: placeAfter(drawn.kind) })
  const shown = await update($, scene, s => ({ kind, say, nonce: s.nonce + 1 }))
  if (seconds !== undefined) {
    $.clock.after(Math.round(seconds * 1000) + 150, () => void settle($, shown.nonce))
  }
}

// Back to idling (or sleeping) once an act is over, unless a newer one began.
async function settle($: Engine, nonce: number) {
  const p = await read($, pet)
  await update($, scene, (s): Scene => (s.nonce === nonce ? { kind: p.isAsleep ? 'sleep' : 'idle', say: '', nonce: s.nonce + 1 } : s))
}

// ---- energy: the context window --------------------------------------------

// The window the fill is measured against, as /context has it: the model's own,
// or a smaller one that the conversation is compacted at.
let limit = { window: 0, tokens: 0 }

async function measure($: Engine) {
  let now = (await $.session.usage()).context
  if (now.tokens === undefined || now.window !== limit.window) {
    now = (await $.session.usage({ breakdown: 'summary' })).context
    limit = { window: now.window, tokens: now.breakdown?.rawMaxTokens || now.window }
  }
  await fill($, now.tokens ?? now.breakdown?.totalTokens ?? 0)
}

// The quarters of the window in use when last measured; none before that, so
// that a resumed conversation does not open with a yawn.
let quarters: number | undefined

async function fill($: Engine, tokens: number) {
  const used = limit.tokens > 0 ? clamp((tokens / limit.tokens) * 100) : 0
  const now = await update($, context, c => (c.used === used ? c : { ...c, used }))
  const before = quarters
  quarters = Math.floor(used / 25)
  const say = QUARTER_SAY[quarters]
  if (say && before !== undefined && quarters > before && !now.isCompacting && !(await read($, pet)).isAsleep) {
    await show($, 'tired', say)
  }
}

// The pet sleeps for as long as the conversation is being compacted, whoever asked for it.
async function sleepWhile($: Engine, compact: () => Promise<SessionCompactResult>) {
  if ((await read($, context)).isCompacting) {
    return compact()
  }
  await update($, context, c => ({ ...c, isCompacting: true }))
  await change($, x => ({ ...x, isAsleep: true }))
  await show($, 'sleep', '')
  let isRested = false
  try {
    const result = await compact()
    isRested = result.skip === undefined
    if (result.skip === undefined && result.tokensAfter !== undefined) {
      await fill($, result.tokensAfter)
    } else {
      // Not told the new size: read it once the summary has taken its place.
      $.clock.after(1000, () => void measure($).catch(() => undefined))
    }

    return result
  } finally {
    await update($, context, c => ({ ...c, isCompacting: false }))
    await change($, x => ({ ...x, isAsleep: false }))
    await show($, 'wake', isRested ? 'good morning!' : "couldn't sleep…")
  }
}

// A short rest, which leaves the conversation as it is.
async function nap($: Engine) {
  const p = await read($, pet)
  if (p.isAsleep) {
    await change($, x => ({ ...x, isAsleep: false }))

    return show($, 'wake', 'good morning!')
  }
  await change($, x => ({ ...x, isAsleep: true }))

  return show($, 'sleep', '')
}

// A nap that compacts the conversation, which frees the window and refills its energy.
async function compactingNap($: Engine, isWorking: boolean) {
  if (isWorking) {
    return show($, 'tired', 'after this one!')
  }
  try {
    const { skip } = await sleepWhile($, () => $.session.compact())
    if (skip !== undefined) {
      $.ui.toast(`The conversation was not compacted: ${skip}`)
    }
  } catch (error) {
    $.ui.toast(`The conversation was not compacted: ${error instanceof Error ? error.message : String(error)}`)
  }
}

async function act($: Engine, what: Action) {
  const p = await read($, pet)
  const now = await read($, context)
  if (now.isCompacting) {
    return
  }
  if (p.isAsleep) {
    await change($, x => ({ ...x, isAsleep: false, happiness: clamp(x.happiness + (what === 'pet' ? 5 : 0)) }))

    return show($, 'wake', what === 'pet' ? 'mm… hi!' : "huh? I'm up!")
  }
  switch (what) {
    case 'celebrate':
      await change($, x => ({ ...x, happiness: clamp(x.happiness + 10), xp: x.xp + 3 }))

      return show($, 'celebrate', (await occasionNow($))?.festival.hello ?? 'hooray!')
    case 'pet':
      await change($, x => ({ ...x, happiness: clamp(x.happiness + 12), xp: x.xp + 2 }))

      return show($, 'pet', pick(['hehe', '♥ ♥ ♥', 'more pats!', 'purr…']))
    case 'feed':
      if (p.fullness >= 90) {
        return show($, 'refuse', "I'm full!")
      }
      await change($, x => ({ ...x, fullness: clamp(x.fullness + 25), happiness: clamp(x.happiness + 3), xp: x.xp + 2 }))

      return show($, 'feed', pick(['nom nom', 'yum!', 'crunchy!']))
    case 'play':
      if (energyOf(now) < 15) {
        return show($, 'tired', 'too tired… nap?')
      }
      await change($, x => ({
        ...x,
        happiness: clamp(x.happiness + 15),
        fullness: clamp(x.fullness - 6),
        xp: x.xp + 5,
      }))

      return show($, 'play', pick(['again! again!', 'got it!', 'wheee!']))
    case 'dance':
      if (energyOf(now) < 10) {
        return show($, 'tired', 'too tired… nap?')
      }
      await change($, x => ({ ...x, happiness: clamp(x.happiness + 8), xp: x.xp + 3 }))

      return show($, 'dance', pick(['♪ la la ♪', 'groovy!', 'watch this!']))
  }
}

// A minute of pet life: hunger creeps up, and a short nap cheers it up.
async function tick($: Engine) {
  await change($, x =>
    x.isAsleep
      ? { ...x, happiness: clamp(x.happiness + 8), fullness: clamp(x.fullness - 1) }
      : {
          ...x,
          fullness: clamp(x.fullness - 2),
          happiness: clamp(x.happiness - (x.fullness < 25 ? 3 : 1)),
        },
  )
  const p = await read($, pet)
  if (p.isAsleep && p.happiness >= 100 && !(await read($, context)).isCompacting) {
    await change($, x => ({ ...x, isAsleep: false }))
    await show($, 'wake', 'good morning!')
  }
}

// Where the last scene left the pet, so the next one walks from there. Kept
// per scene, so a redraw of the same scene draws the very same picture.
let drawn = { key: '', kind: 'idle' as Stage, from: 'center' as Place, width: 640 }

// The last drawing, handed out again while nothing in it changed.
let painted = { key: '', source: '' }

function paint(input: Omit<StageInput, 'look'>, occasion: Occasion | undefined) {
  const key = JSON.stringify([input, occasion?.festival.id, occasion?.nth])
  if (key !== painted.key) {
    painted = { key, source: stage({ ...input, look: occasion && lookOf(occasion.festival.id, occasion.nth) }) }
  }

  return painted.source
}

const placeAfter = (kind: Stage): Place => (kind === 'sleep' ? 'bed' : kind === 'work' ? 'desk' : 'center')

function startFor(kind: Stage, nonce: number, width: number): Place {
  const key = `${kind}-${nonce}`
  drawn = key === drawn.key ? { ...drawn, width } : { key, kind, from: placeAfter(drawn.kind), width }

  return drawn.from
}

// ---- size and hiding ------------------------------------------------------

// Kept for later sessions too: a pet put away stays away.
async function keepView($: Engine, changed: Partial<View>) {
  await $.store.set(VIEW_KEY, await update($, view, v => ({ ...v, ...changed })))
}

function restoreView(saved: unknown): View {
  const from = typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {}

  return { size: SIZES.find(size => size === from.size) ?? 'medium', shown: SHOWN.find(shown => shown === from.shown) ?? 'room' }
}

// The size a step away, or none at either end.
const sizeBy = (size: Size, step: number): Size | undefined => SIZES[SIZES.indexOf(size) + step]

// A room is drawn 420 to 760 wide and then scaled, so a large one is nearer
// rather than emptier, and never wider than the column.
function fit(size: Size, bodyColumns: number) {
  const shown = Math.min(Math.max(420, bodyColumns * 7), 760 * SCALE[size])
  const width = Math.round(Math.max(420, shown / SCALE[size]))

  return { width, scale: shown / width }
}

async function sizeCommand($: Engine, words: string) {
  const asked = words.trim().toLowerCase()
  const now = (await read($, view)).size
  const step = asked === 'bigger' ? 1 : asked === 'smaller' ? -1 : 0
  const size = step === 0 ? SIZES.find(name => name === asked) : (sizeBy(now, step) ?? now)
  if (size === undefined) {
    return `The room is ${now}. Change it with /pet size small, medium or large.`
  }
  await keepView($, { size, shown: 'room' })

  return `The room is now ${size}.`
}

// ---- festivals ------------------------------------------------------------

type Celebrated = Occasion & { isPicked: boolean }

const regionIn = (settings: Festive): Region => (settings.region === 'auto' ? regionHere() : settings.region)

// What the room is dressed for now: the festival picked by hand, or the calendar's.
async function occasionNow($: Engine): Promise<Celebrated | undefined> {
  const day = today(await $.clock.now())
  const settings = await read($, festive)
  const picked = festivalById(await read($, preview))
  if (picked) {
    const next = nextOf(picked, day)

    return { festival: picked, inDays: next?.inDays ?? 0, nth: next?.phase === 'on' ? next.nth : 1, phase: 'on', isPicked: true }
  }
  const found = settings.isOn ? festivalOn(day, regionIn(settings)) : undefined

  return found && { ...found, isPicked: false }
}

const inDaysText = (days: number) => (days === 1 ? 'tomorrow' : `in ${days} days`)

function festiveText({ festival, inDays, phase, isPicked }: Celebrated, isMarked = true) {
  const text = isPicked
    ? `${festival.name} (picked by you)`
    : phase === 'before'
      ? `${festival.name} ${inDaysText(inDays)}`
      : phase === 'on'
        ? festival.hello
        : festival.name

  return isMarked ? `${festival.mark} ${text}` : text
}

async function keepFestive($: Engine, fn: (f: Festive) => Festive) {
  await $.store.set(FESTIVE_KEY, await update($, festive, fn))
}

function restoreFestive(saved: unknown): Festive {
  const from = typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {}
  const region = typeof from.region === 'string' && from.region in REGIONS ? (from.region as Region) : 'auto'

  return { region, isOn: from.isOn !== false }
}

// A pick from the list or the command: a festival's id, 'auto' or 'off'.
async function dressFor($: Engine, choice: string) {
  const isFestival = festivalById(choice) !== undefined
  await update($, preview, () => (isFestival ? choice : ''))
  if (!isFestival) {
    await keepFestive($, f => ({ ...f, isOn: choice !== 'off' }))
  }
  if (isFestival && !(await read($, pet)).isAsleep) {
    await show($, 'celebrate', festivalById(choice)!.hello)
  }
}

const placed = (region: Region) => (region === 'world' ? 'the whole world' : REGIONS[region])

function stageFor(s: Scene, p: Pet, energy: number, now: Celebrated | undefined, isWorking: boolean): { kind: Stage; say: string } {
  if (s.kind !== 'idle') {
    return s
  }
  if (isWorking && !p.isAsleep) {
    return { kind: 'work', say: '' }
  }

  const wish = now && (now.phase === 'on' ? now.festival.hello : now.phase === 'before' ? `${inDaysText(now.inDays)}!` : '')

  return { kind: 'idle', say: s.say || MOOD_SAY[moodOf(p, energy)] || (wish ?? '') }
}

async function festivalCommand($: Engine, words: string) {
  const settings = await read($, festive)
  const region = regionIn(settings)
  const day = today(await $.clock.now())
  const asked = words.trim().toLowerCase()
  if (asked === 'auto' || asked === 'off') {
    await dressFor($, asked)

    return asked === 'off' ? 'Festival decorations are off. Run /pet festival auto to bring them back.' : `The room now follows the festivals of ${placed(region)}.`
  }
  if (asked !== '' && asked !== 'list') {
    const festival = festivalFrom(words, region)
    if (festival === undefined) {
      return `No festival here is called "${words.trim()}". Run /pet festival to see what is coming up.`
    }
    await keepView($, { shown: 'room' })
    await dressFor($, festival.id)

    return `${festival.mark} ${festival.hello} The room is dressed for ${festival.name} until you run /pet festival auto.`
  }
  const now = await occasionNow($)
  const coming = upcoming(day, region)
    .slice(0, 12)
    .map(({ festival, inDays, phase }) => `${festival.mark} ${festival.name}: ${phase === 'on' ? 'now' : `${dateText(day + inDays)} (${inDaysText(inDays)})`}`)

  return [
    `Region: ${REGIONS[region]}${settings.region === 'auto' ? ' (from your time zone)' : ''}${settings.isOn ? '' : '. Decorations are off'}`,
    now ? `Dressed for: ${now.festival.mark} ${now.festival.name}` : 'No festival right now',
    '',
    'Coming up:',
    ...coming,
    '',
    'Dates that follow the moon can differ by a day where you live.',
    'Try any festival with /pet festival <name>.',
  ].join('\n')
}

async function regionCommand($: Engine, words: string) {
  const asked = words.trim().toLowerCase()
  const region = asked === 'auto' ? 'auto' : regionFrom(words)
  if (region === undefined) {
    const current = await read($, festive)
    const list = (Object.keys(REGIONS) as Region[]).map(id => `${id}: ${REGIONS[id]}`)

    return [
      ...(asked === '' ? [] : [`No region here is called "${words.trim()}".`]),
      `Region: ${REGIONS[regionIn(current)]}${current.region === 'auto' ? ' (from your time zone)' : ''}`,
      '',
      ...list,
      '',
      'Change it with /pet region <name>, or /pet region auto.',
    ].join('\n')
  }
  await update($, preview, () => '')
  await keepFestive($, f => ({ ...f, region }))
  const now = await occasionNow($)

  return `Festivals now follow ${placed(region === 'auto' ? regionHere() : region)}${region === 'auto' ? ', from your time zone' : ''}.${now ? ` Dressed for ${now.festival.mark} ${now.festival.name}.` : ''}`
}

const REGION_IDS = Object.keys(REGIONS) as Region[]

// The region's own festivals by date, and one picked from elsewhere. (The app
// takes at most 64 entries, so not everyone's.)
function festivalOptions(day: number, region: Region, picked: string) {
  const near = upcoming(day, region)
  const visitor = near.some(({ festival }) => festival.id === picked) ? undefined : festivalById(picked)

  return [
    { value: 'auto', label: 'Follow the calendar' },
    { value: 'off', label: 'No decorations' },
    ...near.map(({ festival, inDays, phase }) => ({ value: festival.id, label: `${festival.name}, ${phase === 'on' ? 'now' : dateText(day + inDays)}` })),
    ...(visitor ? [{ value: visitor.id, label: visitor.name }] : []),
  ]
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pet',
      description: 'Pet your Claude pet; or show, hide, resize or rename it, see its stats, and pick its festivals',
      argumentHint: '[show|hide|size [small|medium|large]|name <name>|stats|festival [name|auto|off]|region [name|auto]|celebrate]',
    })
    const now = await $.clock.now()
    const base = restore(await $.store.get(STORE_KEY))
    const saved = restoreFestive(await $.store.get(FESTIVE_KEY))
    const seen = restoreView(await $.store.get(VIEW_KEY))
    const away = base.lastSeen > 0 ? Math.min(600, Math.max(0, (now - base.lastSeen) / MINUTE)) : 0
    const loaded: Pet = base.isAsleep
      ? { ...base, happiness: clamp(base.happiness + away * 2), fullness: drain(base.fullness, away * 0.3, 15), lastSeen: now }
      : {
          ...base,
          fullness: drain(base.fullness, away * 0.4, 15),
          happiness: drain(base.happiness, away * 0.25, 20),
          lastSeen: now,
        }
    await update($, pet, () => loaded)
    await $.store.set(STORE_KEY, loaded)
    await update($, festive, () => saved)
    await update($, view, () => seen)
    await update($, context, c => ({ ...c, isCompacting: false }))
    void measure($).catch(() => undefined)
    $.clock.every(MINUTE, () => void tick($))

    // A reload keeps the session's state: greet only on a fresh start.
    if ((await read($, scene)).nonce === 0) {
      const occasion = await occasionNow($)
      await show($, loaded.isAsleep ? 'sleep' : 'cheer', loaded.isAsleep ? '' : occasion?.phase === 'on' ? occasion.festival.hello : 'hi there!')
    }

    return next(e)
  })

  on('command.run', { command: 'pet' }, async ($, e) => {
    const [sub = '', ...rest] = e.args.trim().split(/\s+/)
    const p = await read($, pet)
    switch (sub.toLowerCase()) {
      case '':
      case 'show':
        await keepView($, { shown: 'room' })
        if (sub === '') {
          await act($, 'pet')
        }

        return { text: sub === '' ? `You petted ${p.name}.` : `${p.name} is back above the prompt.` }
      case 'hide':
        await keepView($, { shown: 'nothing' })

        return { text: `${p.name} is hidden. Run /pet show to bring it back.` }
      case 'size':
        return { text: await sizeCommand($, rest.join(' ')) }
      case 'name': {
        const name = rest.join(' ').trim().slice(0, 24)
        if (name === '') {
          return { text: 'Usage: /pet name <name>' }
        }
        await change($, x => ({ ...x, name }))
        await keepView($, { shown: 'room' })
        await show($, 'cheer', `I'm ${name}!`)

        return { text: `Your pet is now called ${name}.` }
      }
      case 'stats': {
        const now = await read($, context)

        return {
          text:
            `${p.name}, level ${level(p.xp)} (${p.xp} xp)${p.isAsleep ? ', asleep' : ''}\n` +
            `happiness ${p.happiness}/100 · fullness ${p.fullness}/100 · energy ${energyOf(now)}/100 (${now.used}% of the context window is in use)`,
        }
      }
      case 'celebrate':
      case 'party':
        await keepView($, { shown: 'room' })
        await act($, 'celebrate')

        return { text: `${p.name} is celebrating!` }
      case 'festival':
      case 'festivals':
        return { text: await festivalCommand($, rest.join(' ')) }
      case 'region':
        return { text: await regionCommand($, rest.join(' ')) }
      default:
        return { text: 'Usage: /pet [show|hide|size [small|medium|large]|name <name>|stats|festival [name|auto|off]|region [name|auto]|celebrate]' }
    }
  })

  // Only watches: the call always goes on, whatever the pet's state does.
  on('tool.call', ($, e, next) => {
    if (e.agentId === undefined) {
      const label = labelFor(String(e.tool))
      void update($, tool, t => (t === label ? t : label)).catch(() => undefined)
      void measure($).catch(() => undefined)
    }

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await measure($).catch(() => undefined)

    return next(e)
  })

  // Another conversation in this one's place: cleared, resumed or rewound.
  on('session.load', async ($, e, next) => {
    const done = await next(e)
    await measure($).catch(() => undefined)

    return done
  }).catch(($, e, next) => next(e))

  // Whatever compacts the conversation, /compact and the engine itself included, is a nap.
  on('session.compact', ($, e, next) => (e.agentId === undefined && e.trigger !== 'precompute' ? sleepWhile($, () => next(e)) : next(e))).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && e.reason === 'answer') {
      await change($, x => ({ ...x, xp: x.xp + 1 }))
      if (!(await read($, pet)).isAsleep) {
        await show($, 'cheer', pick(['done!', 'nice work!', 'ta-da!']))
      }
    }
    await update($, tool, () => '')

    return done
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { size, shown: visible } = await read($, view)
    if (e.props.hasSurvey || visible === 'nothing') {
      return next(e)
    }
    const p = await read($, pet)
    if (visible === 'button') {
      const { Box, Button } = $.ui.resolve(e)

      return (
        <Box flexDirection="row" justifyContent={e.surface === 'terminal' ? 'flex-start' : 'flex-end'}>
          <Button key="show" label={`Show ${p.name}`} hotkey="h" dimColor onPress={() => void keepView($, { shown: 'room' })} />
        </Box>
      )
    }
    const s = await read($, scene)
    const label = await read($, tool)
    const occasion = await occasionNow($)
    const { used, isCompacting } = await read($, context)
    const energy = energyOf({ used, isCompacting })
    const shown = stageFor(s, p, energy, occasion, e.props.isWorking)
    const settings = await read($, festive)
    const picked = await read($, preview)
    const isOpen = await read($, isPicking)
    const canPick = e.surface !== 'mobile'
    const { Box, Text, Button, Select } = $.ui.resolve(e.surface === 'terminal' ? { ...e, surface: 'terminal' as const } : { ...e, surface: 'desktop' as const })

    let picture = (
      <Box flexDirection="row" gap={2} alignItems="center">
        <Box flexDirection="column">
          {ART.map(line => (
            <Text color="claude">{line}</Text>
          ))}
        </Box>
        <Text dimColor>{shown.kind === 'sleep' ? 'z z z…' : shown.kind === 'work' ? label || 'thinking…' : shown.say}</Text>
        {occasion && <Text color="claude">{festiveText(occasion)}</Text>}
      </Box>
    )
    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve({ ...e, surface: 'desktop' as const })
      const { width, scale } = fit(size, e.props.bodyColumns)
      const from = startFor(shown.kind, s.nonce, width)
      picture = (
        <Svg
          source={paint({ kind: shown.kind, say: shown.say, nonce: s.nonce, width, mood: moodOf(p, energy), from, scale }, occasion)}
          alt={`${p.name}, your Claude pet, in its room${occasion ? ` dressed for ${occasion.festival.name}` : ''}${shown.say ? `, says "${shown.say}"` : ''}`}
          width={Math.round(width * scale)}
          height={Math.ceil(STAGE_HEIGHT * scale)}
          isInteractive
        />
      )
    }

    const isPlain = e.surface === 'terminal'
    const canSize = !isPlain && e.surface !== 'mobile'
    const [smaller, bigger] = [sizeBy(size, -1), sizeBy(size, 1)]
    const meters = [
      { name: 'Happy', value: p.happiness, color: '#D9555A' },
      { name: 'Full', value: p.fullness, color: '#C98B4E' },
      { name: 'Energy', value: energy, color: '#4C93CC' },
    ]

    return (
      <Box flexDirection="column" rowGap={isPlain ? 0 : 0.5}>
        {picture}
        <Box flexDirection="row" columnGap={3} flexWrap="wrap" alignItems="center">
          <Text>
            <Text weight="semibold">{p.name}</Text> <Text dimColor>level {level(p.xp)}</Text>
          </Text>
          {!isPlain && shown.kind === 'work' && <Text dimColor>{label || 'thinking…'}</Text>}
          {!isPlain && shown.kind !== 'work' && occasion && <Text>{festiveText(occasion, false)}</Text>}
          {meters.map(({ name, value, color }) =>
            isPlain ? (
              <Text>
                <Text dimColor>{name.toLowerCase()} </Text>
                <Text color={color}>{bar(value)}</Text>
              </Text>
            ) : (
              <Box flexDirection="row" columnGap={1} alignItems="center">
                <Text dimColor size="footnote">
                  {name}
                </Text>
                <Box width={8} height={0.3} backgroundColor="promptBorder">
                  <Box width={`${value}%`} height={0.3} backgroundColor={color} />
                </Box>
              </Box>
            ),
          )}
        </Box>
        <Box flexDirection="row" columnGap={1} flexWrap="wrap" justifyContent={isPlain ? 'flex-start' : 'space-between'}>
          {isCompacting ? (
            <Text dimColor>Napping while the conversation is compacted…</Text>
          ) : (
            <Box flexDirection="row" columnGap={1} flexWrap="wrap">
              {occasion && <Button key="celebrate" label="Celebrate" hotkey="c" variant="primary" onPress={() => void act($, 'celebrate')} />}
              <Button key="pet" label="Pet" hotkey="p" onPress={() => void act($, 'pet')} />
              <Button key="feed" label="Feed" hotkey="f" onPress={() => void act($, 'feed')} />
              <Button key="play" label="Throw ball" hotkey="b" onPress={() => void act($, 'play')} />
              <Button key="dance" label="Dance" hotkey="d" onPress={() => void act($, 'dance')} />
              <Button key="nap" label={p.isAsleep ? 'Wake up' : 'Nap'} hotkey="n" onPress={() => void nap($)} />
              {used >= COMPACT_FROM && !p.isAsleep && <Button key="compact" label="Nap and compact" hotkey="z" onPress={() => void compactingNap($, e.props.isWorking)} />}
            </Box>
          )}
          <Box flexDirection="row" columnGap={1} flexWrap="wrap">
            {canPick && <Button key="festivals" label={isOpen ? 'Done' : 'Festivals'} hotkey="v" onPress={() => void update($, isPicking, x => !x)} />}
            {canSize && smaller && <Button key="smaller" label="Smaller" hotkey="-" onPress={() => void keepView($, { size: smaller })} />}
            {canSize && bigger && <Button key="bigger" label="Bigger" hotkey="+" onPress={() => void keepView($, { size: bigger })} />}
            <Button key="hide" label="Hide" hotkey="h" onPress={() => void keepView($, { shown: 'button' })} />
          </Box>
        </Box>
        {canPick && isOpen && (
          <Box flexDirection="row" columnGap={2} flexWrap="wrap">
            <Select
              key="region"
              label="Region"
              value={settings.region}
              options={[{ value: 'auto', label: `Automatic (${REGIONS[regionHere()]})` }, ...REGION_IDS.map(id => ({ value: id, label: REGIONS[id] }))]}
              onSelect={value => void regionCommand($, value)}
            />
            <Select
              key="festival"
              label="Festival"
              value={picked || (settings.isOn ? 'auto' : 'off')}
              options={festivalOptions(today(await $.clock.now()), regionIn(settings), picked)}
              onSelect={value => void dressFor($, value)}
            />
          </Box>
        )}
      </Box>
    )
  })
}
