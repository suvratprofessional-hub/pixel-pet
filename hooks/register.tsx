import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Pet, Scene, SceneKind } from '../types'
import { STAGE_HEIGHT, stage } from './scene'
import type { Mood, Place, Stage } from './scene'

type Engine = EngineInterface
type Action = 'pet' | 'feed' | 'play' | 'dance' | 'nap'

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

const STORE_KEY = 'pet'
const MINUTE = 60_000

// How long each act plays before the pet goes back to what it was doing.
const LENGTH: Partial<Record<SceneKind, number>> = {
  pet: 3400,
  feed: 3600,
  refuse: 2600,
  play: 4200,
  tired: 2400,
  dance: 4000,
  wake: 2200,
  cheer: 2600,
}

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
  const shown = await update($, scene, s => ({ kind, say, nonce: s.nonce + 1 }))
  const ms = LENGTH[kind]
  if (ms !== undefined) {
    $.clock.after(ms + 150, () => void settle($, shown.nonce))
  }
}

// Back to idling (or sleeping) once an act is over, unless a newer one began.
async function settle($: Engine, nonce: number) {
  const p = await read($, pet)
  await update($, scene, s =>
    s.nonce === nonce ? { kind: p.isAsleep ? 'sleep' : 'idle', say: '', nonce: s.nonce + 1 } : s,
  )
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
let drawn = { key: '', kind: 'idle' as Stage, from: 'center' as Place }

function startFor(kind: Stage, nonce: number): Place {
  const key = `${kind}-${nonce}`
  if (key !== drawn.key) {
    const from: Place = drawn.kind === 'sleep' ? 'bed' : drawn.kind === 'work' ? 'desk' : 'center'
    drawn = { key, kind, from }
  }

  return drawn.from
}

function stageFor(s: Scene, p: Pet, label: string, isWorking: boolean): { kind: Stage; say: string } {
  if (s.kind !== 'idle') {
    return s
  }
  if (isWorking && !p.isAsleep) {
    return { kind: 'work', say: '' }
  }

  return { kind: 'idle', say: s.say || MOOD_SAY[moodOf(p)] }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pet',
      description: 'Pet your Claude pet, or show, hide, rename it, or check its stats',
      argumentHint: '[show|hide|name <name>|stats]',
    })
    const now = await $.clock.now()
    const base = restore(await $.store.get(STORE_KEY))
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
    $.clock.every(MINUTE, () => void tick($))

    // A reload keeps the session's state: greet only on a fresh start.
    if ((await read($, scene)).nonce === 0) {
      await show($, loaded.isAsleep ? 'sleep' : 'cheer', loaded.isAsleep ? '' : 'hi there!')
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
      default:
        return { text: 'Usage: /pet [show|hide|name <name>|stats]' }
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
    const shown = stageFor(s, p, label, e.props.isWorking)
    const { Box, Text, Button } = $.ui.resolve(e)

    let picture = (
      <Box flexDirection="row" gap={2} alignItems="center">
        <Box flexDirection="column">
          {ART.map(line => (
            <Text color="claude">{line}</Text>
          ))}
        </Box>
        <Text dimColor>{shown.kind === 'sleep' ? 'z z z…' : shown.kind === 'work' ? label || 'thinking…' : shown.say}</Text>
      </Box>
    )
    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve({ ...e, surface: 'desktop' as const })
      const width = Math.round(Math.min(760, Math.max(420, e.props.bodyColumns * 7)))
      const from = startFor(shown.kind, s.nonce)
      picture = (
        <Svg
          source={stage({ ...shown, nonce: s.nonce, width, mood: moodOf(p), from })}
          alt={`${p.name}, your Claude pet, in its room${shown.say ? `, says "${shown.say}"` : ''}`}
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
        </Box>
      </Box>
    )
  })
}
