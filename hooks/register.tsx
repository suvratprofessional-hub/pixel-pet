import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Festive, Pet, Region, Scene, SceneKind } from '../types'
import { REGIONS, dateText, festivalById, festivalFrom, festivalOn, nextOf, regionFrom, regionHere, today, upcoming } from './festivals'
import type { Occasion } from './festivals'
import { lookOf } from './festive'
import { STAGE_HEIGHT, lengthOf, stage } from './scene'
import type { Mood, Place, Stage, StageInput } from './scene'

type Engine = EngineInterface
type Action = 'pet' | 'feed' | 'play' | 'dance' | 'nap' | 'celebrate'

const START: Pet = {
  name: 'Clawd',
  happiness: 70,
  fullness: 70,
  energy: 80,
  xp: 0,
  isAsleep: false,
  lastSeen: 0,
}

const pet = atom({ plugin: 'prompt-pet', key: 'pet' } as const, START)
const scene = atom({ plugin: 'prompt-pet', key: 'scene' } as const, { kind: 'idle', say: '', nonce: 0 } as Scene)
const tool = atom({ plugin: 'prompt-pet', key: 'tool' } as const, '')
const isHidden = atom({ plugin: 'prompt-pet', key: 'isHidden' } as const, false)
const festive = atom({ plugin: 'prompt-pet', key: 'festive' } as const, { region: 'auto', isOn: true } as Festive)
const preview = atom({ plugin: 'prompt-pet', key: 'preview' } as const, '')
const isPicking = atom({ plugin: 'prompt-pet', key: 'isPicking' } as const, false)

const STORE_KEY = 'pet'
const FESTIVE_KEY = 'festive'
const MINUTE = 60_000

const MOOD_SAY: Record<Mood, string> = { hungry: 'hungry…', sleepy: 'sleepy…', bored: 'play with me?', fine: '' }

const ART = [' ▐▛███▜▌', '▝▜█████▛▘', '  ▘▘ ▝▝']

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)))
const drain = (v: number, drop: number, floor: number) => clamp(Math.max(Math.min(v, floor), v - drop))
const level = (xp: number) => 1 + Math.floor(xp / 40)
const bar = (v: number) => '▰'.repeat(Math.round(v / 20)) + '▱'.repeat(5 - Math.round(v / 20))
const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)]!

function moodOf(p: Pet): Mood {
  if (p.fullness < 25) {
    return 'hungry'
  }
  if (p.energy < 20) {
    return 'sleepy'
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
    energy: clamp(num('energy', START.energy)),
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
  if (level(after.xp) > level(before.xp)) {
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

async function act($: Engine, what: Action) {
  const p = await read($, pet)
  if (what === 'nap') {
    await change($, x => ({ ...x, isAsleep: !x.isAsleep }))

    return p.isAsleep ? show($, 'wake', 'good morning!') : show($, 'sleep', '')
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
      if (p.energy < 15) {
        return show($, 'tired', 'too tired…')
      }
      await change($, x => ({
        ...x,
        happiness: clamp(x.happiness + 15),
        energy: clamp(x.energy - 12),
        fullness: clamp(x.fullness - 6),
        xp: x.xp + 5,
      }))

      return show($, 'play', pick(['again! again!', 'got it!', 'wheee!']))
    case 'dance':
      if (p.energy < 10) {
        return show($, 'tired', 'too tired…')
      }
      await change($, x => ({ ...x, happiness: clamp(x.happiness + 8), energy: clamp(x.energy - 6), xp: x.xp + 3 }))

      return show($, 'dance', pick(['♪ la la ♪', 'groovy!', 'watch this!']))
  }
}

// A minute of pet life: hunger creeps up, naps restore energy.
async function tick($: Engine) {
  await change($, x =>
    x.isAsleep
      ? { ...x, energy: clamp(x.energy + 8), fullness: clamp(x.fullness - 1) }
      : {
          ...x,
          energy: clamp(x.energy - 1),
          fullness: clamp(x.fullness - 2),
          happiness: clamp(x.happiness - (x.fullness < 25 ? 3 : 1)),
        },
  )
  const p = await read($, pet)
  if (p.isAsleep && p.energy >= 100) {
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

function festiveText({ festival, inDays, phase, isPicked }: Celebrated) {
  if (isPicked) {
    return `${festival.mark} ${festival.name} (picked by you)`
  }

  return phase === 'before' ? `${festival.mark} ${festival.name} ${inDaysText(inDays)}` : `${festival.mark} ${phase === 'on' ? festival.hello : festival.name}`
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

function stageFor(s: Scene, p: Pet, now: Celebrated | undefined, isWorking: boolean): { kind: Stage; say: string } {
  if (s.kind !== 'idle') {
    return s
  }
  if (isWorking && !p.isAsleep) {
    return { kind: 'work', say: '' }
  }

  const wish = now && (now.phase === 'on' ? now.festival.hello : now.phase === 'before' ? `${inDaysText(now.inDays)}!` : '')

  return { kind: 'idle', say: s.say || MOOD_SAY[moodOf(p)] || (wish ?? '') }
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
    await update($, isHidden, () => false)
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
    ...near.map(({ festival, inDays, phase }) => ({ value: festival.id, label: `${festival.mark} ${festival.name} · ${phase === 'on' ? 'now' : dateText(day + inDays)}` })),
    ...(visitor ? [{ value: visitor.id, label: `${visitor.mark} ${visitor.name}` }] : []),
  ]
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pet',
      description: 'Pet your Claude pet; or show, hide or rename it, see its stats, and pick its festivals',
      argumentHint: '[show|hide|name <name>|stats|festival [name|auto|off]|region [name|auto]|celebrate]',
    })
    const now = await $.clock.now()
    const base = restore(await $.store.get(STORE_KEY))
    const saved = restoreFestive(await $.store.get(FESTIVE_KEY))
    const away = base.lastSeen > 0 ? Math.min(600, Math.max(0, (now - base.lastSeen) / MINUTE)) : 0
    const loaded: Pet = base.isAsleep
      ? { ...base, energy: clamp(base.energy + away * 2), fullness: drain(base.fullness, away * 0.3, 15), lastSeen: now }
      : {
          ...base,
          fullness: drain(base.fullness, away * 0.4, 15),
          happiness: drain(base.happiness, away * 0.25, 20),
          energy: clamp(base.energy + away * 0.5),
          lastSeen: now,
        }
    await update($, pet, () => loaded)
    await $.store.set(STORE_KEY, loaded)
    await update($, festive, () => saved)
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
        await update($, isHidden, () => false)
        if (sub === '') {
          await act($, 'pet')
        }

        return { text: sub === '' ? `You petted ${p.name}.` : `${p.name} is back above the prompt.` }
      case 'hide':
        await update($, isHidden, () => true)

        return { text: `${p.name} is hidden. Run /pet show to bring it back.` }
      case 'name': {
        const name = rest.join(' ').trim().slice(0, 24)
        if (name === '') {
          return { text: 'Usage: /pet name <name>' }
        }
        await change($, x => ({ ...x, name }))
        await update($, isHidden, () => false)
        await show($, 'cheer', `I'm ${name}!`)

        return { text: `Your pet is now called ${name}.` }
      }
      case 'stats':
        return {
          text:
            `${p.name}, level ${level(p.xp)} (${p.xp} xp)${p.isAsleep ? ', asleep' : ''}\n` +
            `happiness ${p.happiness}/100 · fullness ${p.fullness}/100 · energy ${p.energy}/100`,
        }
      case 'celebrate':
      case 'party':
        await update($, isHidden, () => false)
        await act($, 'celebrate')

        return { text: `${p.name} is celebrating!` }
      case 'festival':
      case 'festivals':
        return { text: await festivalCommand($, rest.join(' ')) }
      case 'region':
        return { text: await regionCommand($, rest.join(' ')) }
      default:
        return { text: 'Usage: /pet [show|hide|name <name>|stats|festival [name|auto|off]|region [name|auto]|celebrate]' }
    }
  })

  // Only watches: the call always goes on, whatever the pet's state does.
  on('tool.call', ($, e, next) => {
    if (e.agentId === undefined) {
      const label = labelFor(String(e.tool))
      void update($, tool, t => (t === label ? t : label)).catch(() => undefined)
    }

    return next(e)
  })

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
    if (e.props.hasSurvey || (await read($, isHidden))) {
      return next(e)
    }
    const p = await read($, pet)
    const s = await read($, scene)
    const label = await read($, tool)
    const occasion = await occasionNow($)
    const shown = stageFor(s, p, occasion, e.props.isWorking)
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
      const width = Math.round(Math.min(760, Math.max(420, e.props.bodyColumns * 7)))
      const from = startFor(shown.kind, s.nonce, width)
      picture = (
        <Svg
          source={paint({ kind: shown.kind, say: shown.say, nonce: s.nonce, width, mood: moodOf(p), from }, occasion)}
          alt={`${p.name}, your Claude pet, in its room${occasion ? ` dressed for ${occasion.festival.name}` : ''}${shown.say ? `, says "${shown.say}"` : ''}`}
          width={width}
          height={STAGE_HEIGHT}
          isInteractive
        />
      )
    }

    return (
      <Box flexDirection="column">
        {picture}
        <Box flexDirection="row" columnGap={2} flexWrap="wrap">
          <Text>
            {p.name} <Text dimColor>Lv {level(p.xp)}</Text>
          </Text>
          {occasion && e.surface !== 'terminal' && <Text color="claude">{festiveText(occasion)}</Text>}
          {shown.kind === 'work' && e.surface !== 'terminal' && <Text dimColor>{label || 'thinking…'}</Text>}
          <Text>
            <Text dimColor>happy </Text>
            <Text color="#E5484D">{bar(p.happiness)}</Text>
          </Text>
          <Text>
            <Text dimColor>full </Text>
            <Text color="#C98B4E">{bar(p.fullness)}</Text>
          </Text>
          <Text>
            <Text dimColor>energy </Text>
            <Text color="#4FA3E0">{bar(p.energy)}</Text>
          </Text>
        </Box>
        <Box flexDirection="row" columnGap={1} flexWrap="wrap">
          <Button key="pet" label="Pet" hotkey="p" onPress={() => void act($, 'pet')} />
          <Button key="feed" label="Feed" hotkey="f" onPress={() => void act($, 'feed')} />
          <Button key="play" label="Throw ball" hotkey="b" onPress={() => void act($, 'play')} />
          <Button key="dance" label="Dance" hotkey="d" onPress={() => void act($, 'dance')} />
          <Button key="nap" label={p.isAsleep ? 'Wake up' : 'Nap'} hotkey="n" onPress={() => void act($, 'nap')} />
          {occasion && <Button key="celebrate" label="Celebrate" hotkey="c" onPress={() => void act($, 'celebrate')} />}
          {canPick && <Button key="festivals" label={isOpen ? 'Done' : 'Festivals'} hotkey="v" onPress={() => void update($, isPicking, x => !x)} />}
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
