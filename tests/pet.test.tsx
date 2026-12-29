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

const scenes = (source: unknown) => String(source).match(/data-scene="([a-z]+)-/)?.[1]

test('the pet greets, eats, refuses a second cookie, and settles back to idle', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('cheer')
  expect((await ui.find({ type: 'Text', text: /Clawd/ }))?.text).toContain('Lv 1')

  await ui.press({ key: 'feed' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('feed')
  expect((await ui.find({ type: 'Text', text: /^full/ }))?.text).toBe('full ▰▰▰▰▰')

  await ui.press({ key: 'feed' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('refuse')

  await clock.advance(4000)
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('idle')
  await ui.unmount()
})

test('every button plays its scene, and a nap turns the button into Wake up', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  for (const [key, scene] of [['pet', 'pet'], ['play', 'play'], ['dance', 'dance']] as const) {
    await ui.press({ key })
    const svg = await ui.find({ type: 'Svg' })
    expect(scenes(svg?.props.source)).toBe(scene)
    expect(String(svg?.props.source).length).toBeLessThan(131072)
    await clock.advance(5000)
  }

  await ui.press({ key: 'nap' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('sleep')
  expect((await ui.find({ key: 'nap' }))?.props.label).toBe('Wake up')
  await ui.press({ key: 'nap' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('wake')
  await ui.unmount()
})

test('it works along with Claude, and draws on the terminal too', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on, { pet: { name: 'Pixel', happiness: 50, fullness: 50, energy: 50, xp: 85, isAsleep: false, lastSeen: 0 } })
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const busy = await $.ui.mount({ ...BAND, props: { ...BAND.props, isWorking: true }, surface: 'desktop' })
  await busy.press({ key: 'pet' })
  await clock.advance(4000)
  expect(scenes((await busy.find({ type: 'Svg' }))?.props.source)).toBe('work')
  await busy.unmount()

  const term = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await term.find({ type: 'Text', text: /Pixel/ }))?.text).toContain('Lv 3')
  expect(await term.find({ type: 'Text', text: '▐▛███▜▌' })).toBeDefined()
  await term.press({ key: 'feed' })
  expect(await term.find({ key: 'feed' })).toBeDefined()
  await term.unmount()
})
