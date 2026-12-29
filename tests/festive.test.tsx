import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'

import { FESTIVALS, REGIONS } from '../hooks/festivals'
import { lookOf } from '../hooks/festive'
import { stage } from '../hooks/scene'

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

// The app refuses a drawing past this many characters.
const LIMIT = 131_072

describe('every festival has a look that draws, within the limit, at the widest', () => {
  for (const festival of FESTIVALS) {
    test(festival.id, () => {
      const source = stage({ kind: 'celebrate', say: festival.hello, nonce: 1, width: 760, mood: 'fine', from: 'desk', look: lookOf(festival.id, 8) })
      expect(lookOf(festival.id)).toBeDefined()
      expect(source.length).toBeLessThan(LIMIT)
      expect(/NaN|undefined|\[object/.test(source)).toBe(false)
      expect(source.split('<g').length).toBe(source.split('</g>').length)
    })
  }
})

const noon = (date: string) => new Date(`${date}T12:00:00`).getTime()

function beneath(on: On, date: string, region: string) {
  const clock = mock.clock(on, { now: noon(date) })
  mock.store(on, { festive: { region, isOn: true } })
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  return clock
}

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('the same day dresses the room by region', async ($, on) => {
  beneath(on, '2027-10-29', 'south-asia')
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Happy Diwali!/ })).toBeDefined()
  expect(String((await ui.find({ type: 'Svg' }))?.props.alt)).toContain('dressed for Diwali')

  await ui.press({ key: 'festivals' })
  for (const region of Object.keys(REGIONS)) {
    await ui.select({ key: 'region', value: region })
    expect(((await ui.find({ key: 'festival' }))?.props.options as unknown[]).length).toBeLessThan(65)
  }
  await ui.select({ key: 'region', value: 'europe' })
  expect(await ui.find({ type: 'Text', text: /Halloween in 2 days/ })).toBeDefined()
  await ui.unmount()
})

test('an ordinary day is the ordinary room', async ($, on) => {
  beneath(on, '2027-07-20', 'africa')
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ key: 'celebrate' })).toBeUndefined()
  expect(String((await ui.find({ type: 'Svg' }))?.props.alt)).toBe('Clawd, your Claude pet, in its room, says "hi there!"')
  await ui.unmount()
})

test('a festival can be tried, followed again, and turned off', async ($, on) => {
  const clock = beneath(on, '2026-12-28', 'south-asia')
  await $.session.start(START)
  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /New Year in 3 days/ })).toBeDefined()
    await ui.press({ key: 'festivals' })
    await ui.select({ key: 'festival', value: 'holi' })
    expect(await ui.find({ type: 'Text', text: /Holi \(picked by you\)/ })).toBeDefined()
    await ui.press({ key: 'celebrate' })
    await clock.advance(8000)
    await ui.select({ key: 'festival', value: 'off' })
    expect(await ui.find({ key: 'celebrate' })).toBeUndefined()
    await ui.select({ key: 'festival', value: 'auto' })
    expect(await ui.find({ type: 'Text', text: /New Year in 3 days/ })).toBeDefined()
    await ui.press({ key: 'festivals' })
    await ui.unmount()
  }
})

test('the commands say and do the same', async ($, on) => {
  beneath(on, '2026-12-28', 'south-asia')
  await $.session.start(START)
  const run = async (args: string) => (await $.command.run({ command: 'pet', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 90 } })).text ?? ''
  expect(await run('festival')).toContain('Sankranti, Pongal & Lohri: 13 Jan (in 16 days)')
  expect(await run('region nordic')).toContain('Nordic countries')
  expect(await run('region narnia')).toContain('No region here is called "narnia"')
  expect(await run('festival midsummer')).toContain('Glad midsommar!')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'festivals' })
  await run('festival holi')
  expect((await ui.find({ key: 'festival' }))?.props.value).toBe('holi')
  await ui.unmount()
  expect(await run('festival auto')).toContain('follows the festivals of Nordic countries')
  expect(await run('festival nonsense')).toContain('No festival here is called "nonsense"')
  expect(await run('region auto')).toContain('from your time zone')
})

test('a saved setting from nowhere falls back to automatic', async ($, on) => {
  mock.clock(on, { now: noon('2026-12-28') })
  mock.store(on, { festive: { region: 'atlantis', isOn: 'yes' }, pet: 'junk' })
  on('command.register', () => ({ value: { command: 'pet' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'festivals' })
  expect((await ui.find({ key: 'region' }))?.props.value).toBe('auto')
  await ui.unmount()
})
