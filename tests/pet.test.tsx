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

const command = (args: string) => ({ command: 'pet', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 90 } }) as const

const scenes = (source: unknown) => String(source).match(/data-scene="([a-z]+)-/)?.[1]

test('the pet greets, eats, refuses a second cookie, and settles back to idle', async ($, on) => {
  const clock = mock.clock(on)
  mock.store(on)
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('cheer')
  expect((await ui.find({ type: 'Text', text: /Clawd/ }))?.text).toContain('level 1')

  await ui.press({ key: 'feed' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('feed')
  expect((await ui.findAll({ type: 'Box' })).some(box => box.props.width === '95%')).toBe(true)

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
  expect((await term.find({ type: 'Text', text: /Pixel/ }))?.text).toContain('level 3')
  expect(await term.find({ type: 'Text', text: '▐▛███▜▌' })).toBeDefined()
  await term.press({ key: 'feed' })
  expect(await term.find({ key: 'feed' })).toBeDefined()
  await term.unmount()
})

test('the room takes three sizes, and none is wider than the column', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const box = async () => {
    const { width, height, source } = (await ui.find({ type: 'Svg' }))!.props
    // The markup must ask for the very box it is given, or it would be cut off.
    const asked = String(source).match(/ width="([\d.]+)" height="([\d.]+)"/)!
    expect(Math.abs(Number(asked[1]) - Number(width)) <= 1 && Math.abs(Number(asked[2]) - Number(height)) <= 1).toBe(true)

    return [width, height]
  }

  expect(await box()).toEqual([630, 124])
  await ui.press({ key: 'bigger' })
  expect(await box()).toEqual([630, 186])
  expect(await ui.find({ key: 'bigger' })).toBeUndefined()
  await ui.press({ key: 'smaller' })
  await ui.press({ key: 'smaller' })
  expect(await box()).toEqual([456, 75])
  expect(await ui.find({ key: 'smaller' })).toBeUndefined()
  await ui.press({ key: 'feed' })
  expect(scenes((await ui.find({ type: 'Svg' }))?.props.source)).toBe('feed')
  expect((await $.command.run(command('size large'))).text).toContain('large')
  expect(await box()).toEqual([630, 186])
  expect((await $.command.run(command('size huge'))).text).toContain('small, medium or large')
  await ui.unmount()
})

test('Hide leaves a button that brings the room back; /pet hide leaves nothing', async ($, on) => {
  mock.clock(on)
  mock.store(on)
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.render', { component: 'AbovePrompt' }, (engine, e) => {
    const { Box } = engine.ui.resolve(e)

    return <Box />
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    await ui.press({ key: 'hide' })
    expect(await ui.find({ key: 'pet' })).toBeUndefined()
    expect((await ui.find({ key: 'show' }))?.props.label).toBe('Show Clawd')
    await ui.press({ key: 'show' })
    expect(await ui.find({ key: 'pet' })).toBeDefined()

    await $.command.run(command('hide'))
    expect(await ui.find({ key: 'show' })).toBeUndefined()
    await $.command.run(command('show'))
    expect(await ui.find({ key: 'pet' })).toBeDefined()
    await ui.unmount()
  }
})

test('size and hiding are remembered by the next session', async ($, on) => {
  mock.clock(on)
  mock.store(on, { view: { size: 'large', shown: 'button' } })
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.press({ key: 'show' })
  expect((await ui.find({ type: 'Svg' }))?.props.height).toBe(186)
  await ui.unmount()
})
