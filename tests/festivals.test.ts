import { describe, expect, test } from 'claude-code/testing'

import { FESTIVALS, dateText, festivalById, festivalFrom, festivalOn, nextOf, regionFrom, regionOf } from '../hooks/festivals'

const day = (text: string) => Date.parse(`${text}T00:00:00Z`) / 86_400_000
const first = (id: string, year: number) => festivalById(id)!.when(year).map(([start]) => new Date(start * 86_400_000).toISOString().slice(0, 10))

describe('dates', () => {
  // Published dates, from calendars other than the ones the mod reads.
  const known: [string, number, string][] = [
    ['easter', 2027, '2027-03-26'],
    ['easter', 2028, '2028-04-14'],
    ['easter', 2030, '2030-04-19'],
    ['orthodox-easter', 2026, '2026-04-12'],
    ['orthodox-easter', 2027, '2027-05-02'],
    ['orthodox-easter', 2028, '2028-04-16'],
    ['maslenitsa', 2027, '2027-03-08'],
    ['carnival', 2027, '2027-02-06'],
    ['thanksgiving', 2027, '2027-11-25'],
    ['thanksgiving', 2028, '2028-11-23'],
    ['midsummer', 2027, '2027-06-25'],
    ['oktoberfest', 2027, '2027-09-18'],
    ['lunar-new-year', 2027, '2027-02-06'],
    ['lunar-new-year', 2028, '2028-01-26'],
    ['mid-autumn', 2027, '2027-09-15'],
    ['dragon-boat', 2028, '2028-05-28'],
    ['ramadan', 2027, '2027-02-08'],
    ['eid', 2027, '2027-03-09'],
    ['eid-adha', 2027, '2027-05-16'],
    ['hanukkah', 2027, '2027-12-25'],
    ['purim', 2027, '2027-03-23'],
    ['nowruz', 2027, '2027-03-21'],
    ['vesak', 2027, '2027-05-20'],
    ['loy-krathong', 2027, '2027-11-13'],
    ['diwali', 2027, '2027-10-29'],
    ['holi', 2027, '2027-03-22'],
    ['matariki', 2027, '2027-06-25'],
    ['enkutatash', 2027, '2027-09-12'],
    ['enkutatash', 2026, '2026-09-11'],
  ]
  for (const [id, year, date] of known) {
    test(`${id} ${year}`, () => {
      expect(first(id, year)).toContain(date)
    })
  }

  test('every festival falls in every year of the tables, once or twice', () => {
    for (const festival of FESTIVALS) {
      for (let year = 2027; year <= 2035; year += 1) {
        const count = festival.when(year).length
        expect(`${festival.id} ${year} ${count > 0 && count < 3}`).toBe(`${festival.id} ${year} true`)
      }
    }
  })
})

describe('what is on', () => {
  const at = (date: string, region: Parameters<typeof festivalOn>[1]) => {
    const found = festivalOn(day(date), region)

    return found && `${found.festival.id} ${found.phase}`
  }

  test('the same day differs by region', () => {
    expect(at('2026-12-28', 'south-asia')).toBe('new-year before')
    expect(at('2026-12-28', 'russia')).toBe('new-year-russia before')
    expect(at('2026-12-28', 'east-asia')).toBe('shogatsu before')
    expect(at('2026-12-28', 'north-america')).toBe('kwanzaa on')
    expect(at('2026-12-31', 'north-america')).toBe('new-year on')
    expect(at('2027-01-01', 'south-asia')).toBe('new-year on')
    expect(at('2027-10-29', 'south-asia')).toBe('diwali on')
    expect(at('2027-10-29', 'southeast-asia')).toBe('deepavali on')
    expect(at('2027-10-29', 'europe')).toBe('halloween before')
    expect(at('2027-07-20', 'africa')).toBeUndefined()
  })

  test('a short festival wins over the long one around it', () => {
    expect(at('2027-02-10', 'middle-east')).toBe('ramadan on')
    expect(at('2027-02-07', 'southeast-asia')).toBe('lunar-new-year on')
    expect(at('2027-06-24', 'south-america')).toBe('inti-raymi on')
  })

  test('the next date of a festival, and which day of it this is', () => {
    expect(dateText(day('2026-12-28') + nextOf(festivalById('holi')!, day('2026-12-28'))!.inDays)).toBe('22 Mar')
    expect(nextOf(festivalById('hanukkah')!, day('2027-12-27'))?.nth).toBe(3)
  })
})

test('regions from time zones and from words', () => {
  const zones = {
    'Asia/Kolkata': 'south-asia', 'Asia/Calcutta': 'south-asia', 'Asia/Bangkok': 'southeast-asia', 'Asia/Tokyo': 'east-asia', 'Asia/Dubai': 'middle-east',
    'Africa/Cairo': 'middle-east', 'Africa/Lagos': 'africa', 'Europe/London': 'europe', 'Europe/Stockholm': 'nordic', 'Atlantic/Reykjavik': 'nordic',
    'Europe/Moscow': 'russia', 'Asia/Almaty': 'russia', 'America/New_York': 'north-america', 'America/Mexico_City': 'latin-america', 'America/Sao_Paulo': 'south-america',
    'America/Argentina/Buenos_Aires': 'south-america', 'America/Indiana/Knox': 'north-america', 'Pacific/Auckland': 'oceania', 'Pacific/Honolulu': 'north-america', UTC: 'world',
  }
  for (const [zone, region] of Object.entries(zones)) {
    expect(`${zone} ${regionOf(zone)}`).toBe(`${zone} ${region}`)
  }
  expect(regionFrom('Nordic')).toBe('nordic')
  expect(regionFrom('south east asia')).toBe('southeast-asia')
  expect(regionFrom('India')).toBe('south-asia')
  expect(regionFrom('middle east')).toBe('middle-east')
  expect(regionFrom('mars')).toBeUndefined()
})

test('festivals from words, the person’s own region first', () => {
  expect(festivalFrom('christmas', 'oceania')?.id).toBe('christmas-summer')
  expect(festivalFrom('christmas', 'europe')?.id).toBe('christmas')
  expect(festivalFrom('dia de muertos', 'europe')?.id).toBe('muertos')
  expect(festivalFrom('durga puja', 'south-asia')?.id).toBe('navratri')
  expect(festivalFrom('eid', 'southeast-asia')?.id).toBe('hari-raya')
  expect(festivalFrom('nonsense', 'europe')).toBeUndefined()
})
