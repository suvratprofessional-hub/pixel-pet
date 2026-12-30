import type { On, SessionContextUsage, SessionMessage } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'prompt-pet',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 90,
    scroll: { offset: 0, bodyRows: 19 },
    view: {},
  },
} as const

const TALK = [{ role: 'user', text: 'What we did so far', toolUses: [] }] as unknown as SessionMessage[]
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const
const scenes = (source: unknown) => String(source).match(/data-scene="([a-z]+)-/)?.[1]

// A window of 200,000 tokens that is compacted at 160,000.
function beneath(on: On, tokens: number | undefined) {
  const world = { tokens, asked: 0 }
  const clock = mock.clock(on)
  mock.store(on, { pet: { name: 'Clawd', happiness: 60, fullness: 60, energy: 3, xp: 0, isAsleep: false, lastSeen: 0 } })
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', (_, e) => {
    const context = { window: 200_000, tokens: world.tokens, ...(e.breakdown ? { breakdown: { rawMaxTokens: 160_000, totalTokens: world.tokens ?? 8_000 } } : {}) }

    return { value: { startedAt: 0, rateLimits: [], context: context as unknown as SessionContextUsage } }
  })

  return { world, clock }
}

test('energy is what is left of the context window, and runs down as it fills', async ($, on) => {
  const { world } = beneath(on, undefined)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const energy = async (left: number) => {
    const boxes = await ui.findAll({ type: 'Box' })
    expect(boxes.some(box => box.props.width === `${left}%` && box.props.backgroundColor === '#4C93CC')).toBe(true)
  }
  const fill = async (tokens: number) => {
    world.tokens = tokens
    await $.session.measure({ context: { window: 200_000, tokens }, rateLimits: [], changed: ['context'] })
  }

  await energy(95)
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
  await fill(80_000)
  await energy(50)
  expect((await ui.find({ key: 'nap' }))?.props.label).toBe('Nap')
  expect((await ui.find({ key: 'compact' }))?.props.label).toBe('Nap and compact')
  await fill(150_000)
  await energy(6)
  await ui.press({ key: 'play' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('tired')
  const { text } = await $.command.run({ command: 'pet', args: 'stats', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 90 } })
  expect(text).toContain('energy 6/100 (94% of the context window is in use)')
  await ui.unmount()
})

test('a nap compacts a full conversation, asleep until it is done, and refills energy', async ($, on) => {
  const { world, clock } = beneath(on, 144_000)
  let finish = () => {}
  on('session.compact', async () => {
    world.asked += 1
    await new Promise<void>(resolve => (finish = resolve))

    return { messages: TALK, tokensBefore: 144_000, tokensAfter: 16_000 }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const pressed = ui.press({ key: 'compact' })
  for (let i = 0; i < 50 && world.asked === 0; i += 1) {
    await clock.settle()
  }
  expect(world.asked).toBe(1)
  const other = await $.ui.mount({ ...BAND, requestId: 'other', surface: 'desktop' })
  expect(scenes((await other.find({ type: 'Svg' }))?.props.source)).toBe('sleep')
  expect(await other.find({ type: 'Text', text: /Napping while/ })).toBeDefined()
  expect(await other.find({ key: 'nap' })).toBeUndefined()
  await other.unmount()

  finish()
  await pressed
  expect(world.asked).toBe(1)
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('wake')
  expect((await ui.findAll({ type: 'Box' })).some(box => box.props.width === '90%')).toBe(true)
  expect((await ui.find({ key: 'nap' }))?.props.label).toBe('Nap')
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
  await ui.unmount()
})

test('a plain nap never compacts, and a compacting one waits for Claude to finish', async ($, on) => {
  const { world } = beneath(on, 144_000)
  on('session.compact', () => {
    world.asked += 1

    return { messages: TALK }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'nap' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('sleep')
  expect(await ui.find({ key: 'compact' })).toBeUndefined()
  await ui.press({ key: 'nap' })
  await ui.unmount()

  const busy = await $.ui.mount({ ...BAND, props: { ...BAND.props, isWorking: true }, surface: 'desktop' })
  await busy.press({ key: 'compact' })
  expect(scenes((await busy.find({ type: 'Svg' }))?.props.source)).toBe('tired')
  expect(world.asked).toBe(0)
  await busy.unmount()
})

test('a compaction that does not happen says so, and the pet is up again', async ($, on) => {
  const { world } = beneath(on, 144_000)
  const toasts: string[] = []
  on('ui.toast', (_, e) => {
    toasts.push(JSON.stringify(e))

    return { value: undefined }
  })
  on('session.compact', () => {
    world.asked += 1
    if (world.asked === 1) {
      return { skip: 'on hold' }
    }
    throw new Error('a turn is running')
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'compact' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('wake')
  expect(toasts.join()).toContain('on hold')
  expect(await ui.find({ key: 'compact' })).toBeDefined()
  await ui.unmount()
})

test('/compact and the engine\'s own compaction are naps too; one computed ahead is not', async ($, on) => {
  const { world } = beneath(on, 144_000)
  on('session.compact', () => {
    world.asked += 1

    return { messages: TALK, tokensAfter: 32_000 }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const scene = async () => scenes((await ui.find({ type: 'Svg' }))?.props.source)

  await $.session.compact({ trigger: 'precompute', messages: TALK })
  expect(await scene()).toBe('cheer')
  expect(await ui.find({ key: 'compact' })).toBeDefined()
  await $.session.compact({ trigger: 'auto', messages: TALK, agentId: 'helper' })
  expect(await scene()).toBe('cheer')
  await $.session.compact({ trigger: 'manual', messages: TALK })
  expect(await scene()).toBe('wake')
  expect((await ui.findAll({ type: 'Box' })).some(box => box.props.width === '80%')).toBe(true)
  expect(world.asked).toBe(3)
  await ui.unmount()
})

test('the pet asks for a nap as each quarter fills, once, and not on opening a full conversation', async ($, on) => {
  const { world, clock } = beneath(on, 60_000)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const after = async (tokens: number) => {
    await clock.advance(5000)
    world.tokens = tokens
    await $.session.measure({ context: { window: 200_000, tokens }, rateLimits: [], changed: ['context'] })
    const svg = await ui.find({ type: 'Svg' })

    return [scenes(svg?.props.source), String(svg?.props.alt).match(/says "(.*)"/)?.[1]]
  }

  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('cheer')
  expect((await after(70_000))[0]).toBe('idle')
  expect(await after(82_000)).toEqual(['tired', 'half full… nap?'])
  expect((await after(90_000))[0]).toBe('idle')
  expect(await after(124_000)).toEqual(['tired', 'three quarters full… nap?'])
  await ui.unmount()
})
