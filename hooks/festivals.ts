import type { Region } from '../types'

// Which festival is on, where and when. Moving dates are worked out on this
// computer: Easter by arithmetic, lunar, Islamic, Hebrew and Persian dates by
// the calendars built into the engine. Hindu dates and Matariki are tables.

export const REGIONS: Record<Region, string> = {
  'south-asia': 'South Asia',
  'southeast-asia': 'Southeast Asia',
  'east-asia': 'East Asia',
  'middle-east': 'Middle East & North Africa',
  africa: 'Africa',
  europe: 'Europe',
  nordic: 'Nordic countries',
  russia: 'Russia & neighbours',
  'north-america': 'North America',
  'latin-america': 'Latin America',
  'south-america': 'South America',
  oceania: 'Oceania',
  world: 'Whole world',
}

/** First and last day, as whole days since 1970. */
type Span = readonly [first: number, last: number]
type When = (year: number) => Span[]

export type Festival = {
  id: string
  mark: string
  name: string
  hello: string
  regions: readonly Region[]
  when: When
  /** Days the room dresses up before, and stays dressed after. */
  lead: number
  trail: number
}

// ---- dates ----------------------------------------------------------------

const DAY = 86_400_000
const dayOf = (year: number, month: number, day: number) => Math.round(Date.UTC(year, month - 1, day) / DAY)

/** Today where the person is, as whole days since 1970. */
export function today(now: number) {
  const d = new Date(now)

  return dayOf(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

const from = (first: number, length: number): Span[] => [[first, first + length - 1]]
const fixed =
  (month: number, day: number, length = 1): When =>
  year =>
    from(dayOf(year, month, day), length)

type Lunar = 'islamic-umalqura' | 'chinese' | 'hebrew' | 'persian'

const years = new Map<string, Map<string, number[]>>()

// Every day of a year by its date in another calendar: '1/1', or '25 Kislev'.
function inCalendar(calendar: Lunar, year: number) {
  const key = `${calendar}-${year}`
  let days = years.get(key)
  if (days === undefined) {
    days = new Map()
    const format = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    })
    for (let day = dayOf(year, 1, 1); day < dayOf(year + 1, 1, 1); day += 1) {
      const text = format.format(new Date(day * DAY))
      const date = calendar === 'hebrew' ? text.replace(/ \d+$/, '') : text.split('/').slice(0, 2).join('/')
      days.set(date, [...(days.get(date) ?? []), day])
    }
    years.set(key, days)
  }

  return days
}

const lunar =
  (calendar: Lunar, date: string, length = 1): When =>
  year =>
    (inCalendar(calendar, year).get(date) ?? []).map(day => [day, day + length - 1] as const)

// Purim is in the second Adar where the Hebrew year has two.
const purim: When = year => {
  const days = inCalendar('hebrew', year)

  return (days.get('14 Adar II') ?? days.get('14 Adar') ?? []).slice(-1).map(day => [day, day] as const)
}

// Thai lunar months slip against the Chinese ones, so: November's full moon.
const novemberMoon: When = year =>
  [...inCalendar('chinese', year)]
    .filter(([date]) => date.endsWith('/16'))
    .flatMap(([, days]) => days)
    .filter(day => day >= dayOf(year, 11, 1) && day <= dayOf(year, 11, 30))
    .slice(0, 1)
    .map(day => [day, day + 1] as const)

const easter =
  (offset = 0, length = 1): When =>
  year => {
    const a = year % 19
    const b = Math.floor(year / 100)
    const c = year % 100
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
    const m = Math.floor((a + 11 * h + 22 * l) / 451)
    const n = h + l - 7 * m + 114

    return from(dayOf(year, Math.floor(n / 31), (n % 31) + 1) + offset, length)
  }

const orthodoxEaster =
  (offset = 0, length = 1): When =>
  year => {
    const d = (19 * (year % 19) + 15) % 30
    const n = d + ((2 * (year % 4) + 4 * (year % 7) - d + 34) % 7) + 114

    return from(dayOf(year, Math.floor(n / 31), (n % 31) + 1) + 13 + offset, length)
  }

// The first given weekday (0 is Sunday) on or after a date.
const weekday =
  (month: number, day: number, which: number, length = 1): When =>
  year => {
    const start = dayOf(year, month, day)

    return from(start + ((which - ((start + 4) % 7) + 7) % 7), length)
  }

const table =
  (dates: Record<number, string>, length = 1): When =>
  year => {
    const [month, day] = (dates[year] ?? '').split('-').map(Number)

    return month && day ? from(dayOf(year, month, day), length) : []
  }

const DIWALI = { 2026: '11-08', 2027: '10-29', 2028: '10-17', 2029: '11-05', 2030: '10-26', 2031: '11-14', 2032: '11-02', 2033: '10-22', 2034: '11-10', 2035: '10-30' }
const HOLI = { 2026: '03-04', 2027: '03-22', 2028: '03-11', 2029: '03-01', 2030: '03-20', 2031: '03-09', 2032: '03-27', 2033: '03-16', 2034: '03-05', 2035: '03-24' }
const RAKHI = { 2026: '08-28', 2027: '08-17', 2028: '08-05', 2029: '08-23', 2030: '08-13', 2031: '08-02', 2032: '08-20', 2033: '08-10', 2034: '08-29', 2035: '08-18' }
const GANESH = { 2026: '09-14', 2027: '09-04', 2028: '08-23', 2029: '09-11', 2030: '09-01', 2031: '09-20', 2032: '09-08', 2033: '08-28', 2034: '09-16', 2035: '09-05' }
const NAVRATRI = { 2026: '10-11', 2027: '10-01', 2028: '09-19', 2029: '10-08', 2030: '09-28', 2031: '10-17', 2032: '10-05', 2033: '09-24', 2034: '10-13', 2035: '10-02' }
const MATARIKI = { 2026: '07-10', 2027: '06-25', 2028: '07-14', 2029: '07-06', 2030: '06-21', 2031: '07-11', 2032: '07-02', 2033: '06-24', 2034: '07-07', 2035: '06-29' }

// Ethiopia's new year moves a day in the September before a leap year.
const enkutatash: When = year => from(dayOf(year, 9, (year + 1) % 4 === 0 ? 12 : 11), 1)

// ---- the festivals --------------------------------------------------------

const SA = 'south-asia'
const SE = 'southeast-asia'
const EA = 'east-asia'
const ME = 'middle-east'
const AF = 'africa'
const EU = 'europe'
const NO = 'nordic'
const RU = 'russia'
const NA = 'north-america'
const LA = 'latin-america'
const SO = 'south-america'
const OC = 'oceania'
const W = 'world'

const on = (
  id: string,
  mark: string,
  name: string,
  hello: string,
  regions: readonly Region[],
  when: When,
  lead = 3,
  trail = 1,
): Festival => ({ id, mark, name, hello, regions, when, lead, trail })

export const FESTIVALS: readonly Festival[] = [
  // New years
  on('new-year', '🎆', 'New Year', 'Happy New Year!', [W, SA, SE, ME, AF, EU, NA, OC], fixed(12, 31, 2), 5, 3),
  on('new-year-nordic', '🎆', 'New Year', 'Gott nytt år!', [NO], fixed(12, 31, 2), 4, 3),
  on('new-year-latin', '🎆', 'Año Nuevo', '¡Feliz Año Nuevo!', [LA, SO], fixed(12, 31, 2), 5, 3),
  on('new-year-russia', '🎄', 'New Year', 'S Novym godom!', [RU], fixed(12, 31, 2), 14, 2),
  on('shogatsu', '🎍', 'New Year (Shōgatsu)', 'Happy New Year!', [EA], fixed(1, 1, 3), 5, 2),
  on('old-new-year', '❄️', 'Old New Year', 'Happy Old New Year!', [RU], fixed(1, 13, 2), 2, 0),
  on('lunar-new-year', '🧧', 'Lunar New Year', 'Happy Lunar New Year!', [W, SE, EA], lunar('chinese', '1/1', 5), 7, 2),
  on('nowruz', '🌱', 'Nowruz', 'Nowruz Mubarak!', [ME, RU], lunar('persian', '1/1', 4), 7, 9),
  on('songkran', '💦', 'Songkran & Southeast Asian New Year', 'Sawasdee pi mai!', [SE], fixed(4, 13, 3), 4, 1),
  on('enkutatash', '🌼', 'Enkutatash (Ethiopian New Year)', 'Melkam Addis Amet!', [AF], enkutatash, 4, 1),
  on('matariki', '✨', 'Matariki (Māori New Year)', 'Mānawatia a Matariki!', [OC], table(MATARIKI), 4, 2),

  // South Asia
  on('sankranti', '🪁', 'Sankranti, Pongal & Lohri', 'Happy Sankranti!', [SA], fixed(1, 13, 3), 4, 1),
  on('holi', '🎨', 'Holi', 'Happy Holi!', [W, SA], table(HOLI), 4, 1),
  on('baisakhi', '🌾', 'Baisakhi & spring new years', 'Happy Baisakhi!', [SA], fixed(4, 13, 3), 3, 1),
  on('rakhi', '🧶', 'Raksha Bandhan', 'Happy Raksha Bandhan!', [SA], table(RAKHI), 4, 0),
  on('ganesh', '🌺', 'Ganesh Chaturthi', 'Happy Ganesh Chaturthi!', [SA], table(GANESH, 10), 3, 0),
  on('navratri', '💃', 'Navratri & Durga Puja', 'Happy Navratri!', [SA], table(NAVRATRI, 10), 2, 1),
  on('diwali', '🪔', 'Diwali', 'Happy Diwali!', [W, SA], table(DIWALI), 7, 2),
  on('deepavali', '🪔', 'Deepavali', 'Happy Deepavali!', [SE], table(DIWALI), 5, 1),

  // The Islamic calendar; the day can differ by one where the moon is sighted
  on('ramadan', '🌙', 'Ramadan', 'Ramadan Kareem!', [ME, SA, SE, AF], lunar('islamic-umalqura', '9/1', 29), 1, 0),
  on('eid', '🌙', 'Eid al-Fitr', 'Eid Mubarak!', [W, ME, SA, AF, RU], lunar('islamic-umalqura', '10/1', 3), 3, 1),
  on('hari-raya', '🌙', 'Hari Raya (Eid al-Fitr)', 'Selamat Hari Raya!', [SE], lunar('islamic-umalqura', '10/1', 3), 3, 2),
  on('eid-adha', '🐑', 'Eid al-Adha', 'Eid Mubarak!', [ME, SA, SE, AF, RU], lunar('islamic-umalqura', '12/10', 4), 3, 0),

  // The Hebrew calendar
  on('hanukkah', '🕎', 'Hanukkah', 'Happy Hanukkah!', [ME, NA], lunar('hebrew', '25 Kislev', 8), 1, 0),
  on('purim', '🎭', 'Purim', 'Chag Purim!', [ME], purim, 3, 0),

  // East and Southeast Asia
  on('lantern-festival', '🏮', 'Lantern Festival', 'Happy Lantern Festival!', [EA], lunar('chinese', '1/15'), 3, 0),
  on('hanami', '🌸', 'Cherry blossom season', 'Happy hanami!', [EA], fixed(3, 25, 14), 2, 2),
  on('dragon-boat', '🐉', 'Dragon Boat Festival', 'Happy Dragon Boat Festival!', [EA], lunar('chinese', '5/5'), 3, 1),
  on('tanabata', '🎋', 'Tanabata', 'Make a wish!', [EA], fixed(7, 7), 5, 0),
  on('mid-autumn', '🥮', 'Mid-Autumn Festival', 'Happy Mid-Autumn!', [EA, SE], lunar('chinese', '8/15'), 5, 1),
  on('vesak', '🪷', 'Vesak', 'Happy Vesak Day!', [SE], lunar('chinese', '4/15'), 3, 1),
  on('loy-krathong', '🪷', 'Loy Krathong & Yi Peng', 'Happy Loy Krathong!', [SE], novemberMoon, 3, 0),

  // Carnival to Easter
  on('valentine', '💘', "Valentine's Day", "Happy Valentine's!", [W, EU, NA], fixed(2, 14), 5, 0),
  on('carnival', '🎭', 'Carnival', 'Carnival time!', [EU, LA, SO], easter(-50, 4), 7, 0),
  on('maslenitsa', '🥞', 'Maslenitsa (pancake week)', 'Happy Maslenitsa!', [RU], orthodoxEaster(-55, 7), 2, 0),
  on('st-patrick', '☘️', "St Patrick's Day", "Happy St Patrick's!", [EU, NA], fixed(3, 17), 4, 0),
  on('easter', '🐣', 'Easter', 'Happy Easter!', [W, EU, NA, AF, OC], easter(-2, 4), 6, 0),
  on('pascua', '🐣', 'Easter', '¡Felices Pascuas!', [LA, SO], easter(-2, 3), 5, 0),
  on('pask', '🐣', 'Easter (Påsk)', 'Glad påsk!', [NO], easter(-3, 5), 6, 0),
  on('orthodox-easter', '🥚', 'Orthodox Easter', 'Happy Easter!', [RU], orthodoxEaster(0, 2), 6, 1),

  // Spring and summer
  on('walpurgis', '🔥', 'Walpurgis Night & Vappu', 'Glad Valborg!', [NO], fixed(4, 30, 2), 3, 0),
  on('may-day', '🌷', 'May Day', 'Happy May Day!', [EU], fixed(5, 1), 3, 0),
  on('africa-day', '🥁', 'Africa Day', 'Happy Africa Day!', [AF], fixed(5, 25), 4, 1),
  on('midsummer', '🌼', 'Midsummer', 'Glad midsommar!', [NO], weekday(6, 19, 5, 2), 5, 1),
  on('st-john', '🔥', "Midsummer & St John's Eve", 'Happy Midsummer!', [EU], fixed(6, 23, 2), 3, 0),
  on('festa-junina', '🌽', 'Festas Juninas', 'Viva São João!', [SO], fixed(6, 12, 18), 4, 0),
  on('inti-raymi', '☀️', 'Inti Raymi (festival of the sun)', 'Happy Inti Raymi!', [SO], fixed(6, 24), 0, 0),
  on('canada-day', '🍁', 'Canada Day', 'Happy Canada Day!', [NA], fixed(7, 1), 2, 0),
  on('july-4', '🎇', 'Fourth of July', 'Happy Fourth!', [NA], fixed(7, 4), 2, 1),
  on('kupala', '🔥', 'Kupala Night', 'Happy Kupala Night!', [RU], fixed(7, 6, 2), 3, 0),
  on('heiva', '🌺', 'Heiva i Tahiti', 'Happy Heiva!', [OC], fixed(7, 4, 16), 1, 0),
  on('crayfish', '🦞', 'Crayfish party season', 'Kräftskiva time!', [NO], fixed(8, 7, 20), 2, 0),
  on('flores', '💐', 'Feria de las Flores', '¡Feliz Feria!', [SO], fixed(8, 1, 10), 3, 0),
  on('new-yam', '🍠', 'New Yam Festival', 'Happy New Yam Festival!', [AF], fixed(8, 8, 8), 2, 0),

  // Autumn
  on('wattle', '💛', 'Wattle Day (first day of spring)', 'Happy Wattle Day!', [OC], fixed(9, 1), 3, 1),
  on('independencia', '🎺', 'Independence fiestas', '¡Viva!', [LA], fixed(9, 15, 2), 4, 0),
  on('fiestas-patrias', '🪁', 'Fiestas Patrias (Chile)', '¡Felices Fiestas!', [SO], fixed(9, 18, 2), 4, 1),
  on('oktoberfest', '🥨', 'Oktoberfest', 'Happy Oktoberfest!', [EU], weekday(9, 16, 6, 16), 2, 0),
  on('halloween', '🎃', 'Halloween', 'Trick or treat!', [W, EU, NA], fixed(10, 31), 10, 0),
  on('muertos', '💀', 'Día de Muertos', '¡Feliz Día de Muertos!', [LA], fixed(11, 1, 2), 7, 0),
  on('thanksgiving', '🦃', 'Thanksgiving', 'Happy Thanksgiving!', [NA], weekday(11, 22, 4), 7, 1),

  // Christmas time
  on('lucia', '🕯️', "St Lucia's Day & Advent", 'Happy Lucia!', [NO], fixed(12, 13), 12, 0),
  on('jul', '🎄', 'Jul', 'God jul!', [NO], fixed(12, 24, 3), 10, 1),
  on('christmas', '🎄', 'Christmas', 'Merry Christmas!', [W, SA, ME, AF, EU, NA], fixed(12, 24, 2), 14, 1),
  on('christmas-east', '🎄', 'Christmas', 'Merry Christmas!', [EA], fixed(12, 24, 2), 14, 0),
  on('christmas-parol', '🌟', 'Christmas', 'Merry Christmas!', [SE], fixed(12, 24, 2), 21, 1),
  on('christmas-summer', '🏖️', 'Summer Christmas', 'Merry Christmas!', [OC], fixed(12, 24, 3), 14, 0),
  on('posadas', '🪅', 'Las Posadas & Navidad', '¡Feliz Navidad!', [LA], fixed(12, 16, 10), 6, 0),
  on('navidad', '🎄', 'Navidad & Natal', '¡Feliz Navidad!', [SO], fixed(12, 24, 2), 14, 0),
  on('kwanzaa', '🕯️', 'Kwanzaa', 'Joyous Kwanzaa!', [NA], fixed(12, 26, 3), 0, 0),
  on('three-kings', '👑', 'Three Kings Day', '¡Feliz Día de Reyes!', [LA], fixed(1, 5, 2), 1, 0),
  on('orthodox-christmas', '⭐', 'Orthodox Christmas', 'S Rozhdestvom!', [RU], fixed(1, 7), 4, 1),
  on('timkat', '☂️', 'Timkat (Ethiopian Epiphany)', 'Melkam Timkat!', [AF], fixed(1, 19), 3, 1),
]

export const festivalById = (id: string) => FESTIVALS.find(f => f.id === id)

// ---- what is on -----------------------------------------------------------

/** A festival against one day: `inDays` to its first day, and which day of it this is. */
export type Occasion = { festival: Festival; inDays: number; nth: number; phase: 'before' | 'on' | 'after' }

const yearOf = (day: number) => new Date(day * DAY).getUTCFullYear()

function spans(festival: Festival, day: number) {
  const year = yearOf(day)

  return [year - 1, year, year + 1].flatMap(festival.when)
}

function occasion(festival: Festival, [first, last]: Span, day: number): Occasion {
  const phase = day < first ? 'before' : day > last ? 'after' : 'on'

  return { festival, inDays: first - day, nth: phase === 'on' ? day - first + 1 : phase === 'after' ? last - first + 1 : 1, phase }
}

/** The festival a region dresses up for on a day, if any. */
export function festivalOn(day: number, region: Region): Occasion | undefined {
  const rank = { on: 0, before: 1, after: 2 }
  const found = FESTIVALS.filter(f => f.regions.includes(region)).flatMap(f =>
    spans(f, day)
      .filter(([first, last]) => day >= first - f.lead && day <= last + f.trail)
      .map(span => ({ length: span[1] - span[0], occasion: occasion(f, span, day) })),
  )
  // On its own day before on its way; of two at once, the shorter or the nearer.
  found.sort(
    (a, b) =>
      rank[a.occasion.phase] - rank[b.occasion.phase] ||
      (a.occasion.phase === 'on' ? a.length - b.length : a.occasion.inDays - b.occasion.inDays),
  )

  return found[0]?.occasion
}

/** One festival, wherever it is celebrated, at its nearest coming or running date. */
export function nextOf(festival: Festival, day: number): Occasion | undefined {
  const span = spans(festival, day)
    .filter(([, last]) => last >= day)
    .sort((a, b) => a[0] - b[0])[0]

  return span && occasion(festival, span, day)
}

/** What is coming up in a region, soonest first. */
export function upcoming(day: number, region: Region) {
  return FESTIVALS.filter(f => f.regions.includes(region))
    .map(f => nextOf(f, day))
    .filter(o => o !== undefined)
    .sort((a, b) => a.inDays - b.inDays)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function dateText(day: number) {
  const d = new Date(day * DAY)

  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

// ---- where the person is --------------------------------------------------

const cities = (text: string) => new Set(text.split(' '))
const NORDIC = cities('Stockholm Oslo Copenhagen Helsinki Mariehamn Longyearbyen Jan_Mayen Reykjavik Faroe Faeroe Nuuk Godthab')
const RUSSIA = cities(
  'Moscow Kaliningrad Samara Volgograd Saratov Astrakhan Ulyanovsk Kirov Simferopol Minsk Kyiv Kiev Uzhgorod Zaporozhye Chisinau Tiraspol Belgrade ' +
    'Yekaterinburg Omsk Novosibirsk Barnaul Tomsk Novokuznetsk Krasnoyarsk Irkutsk Chita Yakutsk Khandyga Vladivostok Ust-Nera Magadan Sakhalin Srednekolymsk Kamchatka Anadyr ' +
    'Tbilisi Yerevan Baku Almaty Astana Qostanay Kostanay Qyzylorda Aqtobe Aqtau Atyrau Oral Tashkent Samarkand Bishkek Dushanbe Ashgabat',
)
const SOUTH_ASIA = cities('Kolkata Calcutta Karachi Dhaka Dacca Kathmandu Katmandu Colombo Thimphu Thimbu Maldives')
const SOUTHEAST_ASIA = cities('Bangkok Ho_Chi_Minh Saigon Jakarta Pontianak Makassar Jayapura Singapore Kuala_Lumpur Kuching Manila Phnom_Penh Vientiane Yangon Rangoon Brunei Dili')
const EAST_ASIA = cities('Tokyo Seoul Pyongyang Shanghai Chongqing Harbin Urumqi Kashgar Hong_Kong Macau Macao Taipei Ulaanbaatar Hovd Choibalsan')
const NORTH_AFRICA = cities('Cairo Tripoli Tunis Algiers Casablanca El_Aaiun Khartoum')
const AFRICAN_ISLES = cities('Mauritius Reunion Antananarivo Comoro Mayotte Mahe Cape_Verde St_Helena')
const LATIN = cities(
  'Mexico_City Cancun Merida Monterrey Matamoros Chihuahua Ciudad_Juarez Ojinaga Hermosillo Mazatlan Bahia_Banderas Tijuana Guatemala Belize El_Salvador Tegucigalpa Managua Costa_Rica Panama ' +
    'Havana Jamaica Port-au-Prince Santo_Domingo Puerto_Rico Nassau Grand_Turk Barbados Martinique Guadeloupe Port_of_Spain Curacao Aruba Kralendijk Lower_Princes St_Lucia St_Vincent St_Thomas ' +
    'St_Kitts Tortola Antigua Anguilla Dominica Grenada Montserrat St_Barthelemy Marigot Cayman',
)
const SOUTH_AMERICA = cities(
  'Sao_Paulo Rio_Branco Manaus Cuiaba Campo_Grande Belem Fortaleza Recife Maceio Bahia Araguaina Santarem Porto_Velho Boa_Vista Eirunepe Noronha Bogota Lima La_Paz Caracas Guayaquil Galapagos ' +
    'Santiago Punta_Arenas Coyhaique Easter Asuncion Montevideo Paramaribo Cayenne Guyana Buenos_Aires Cordoba Salta Jujuy Tucuman Catamarca La_Rioja San_Juan Mendoza San_Luis Rio_Gallegos Ushuaia Stanley',
)

/** The region a time zone such as `Asia/Kolkata` lies in; the whole world when it does not say. */
export function regionOf(timeZone: string): Region {
  const [area = '', ...rest] = timeZone.split('/')
  const city = rest[rest.length - 1] ?? ''
  if (NORDIC.has(city)) {
    return 'nordic'
  }
  if (RUSSIA.has(city)) {
    return 'russia'
  }
  switch (area) {
    case 'Europe':
      return city === 'Istanbul' ? 'middle-east' : 'europe'
    case 'Asia':
    case 'Indian':
      if (SOUTH_ASIA.has(city)) {
        return 'south-asia'
      }
      if (SOUTHEAST_ASIA.has(city)) {
        return 'southeast-asia'
      }
      if (EAST_ASIA.has(city)) {
        return 'east-asia'
      }
      if (area === 'Indian') {
        return AFRICAN_ISLES.has(city) ? 'africa' : 'oceania'
      }

      return city === 'Nicosia' || city === 'Famagusta' ? 'europe' : 'middle-east'
    case 'Africa':
      return NORTH_AFRICA.has(city) ? 'middle-east' : 'africa'
    case 'America':
      if (LATIN.has(city)) {
        return 'latin-america'
      }

      return SOUTH_AMERICA.has(city) || rest[0] === 'Argentina' ? 'south-america' : 'north-america'
    case 'Atlantic':
      if (SOUTH_AMERICA.has(city)) {
        return 'south-america'
      }

      return AFRICAN_ISLES.has(city) ? 'africa' : city === 'Bermuda' ? 'north-america' : 'europe'
    case 'Australia':
    case 'Antarctica':
      return 'oceania'
    case 'Pacific':
      return SOUTH_AMERICA.has(city) ? 'south-america' : city === 'Honolulu' ? 'north-america' : 'oceania'
    default:
      return 'world'
  }
}

export function regionHere(): Region {
  try {
    return regionOf(new Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return 'world'
  }
}

const NICKNAMES: Record<string, Region> = {
  india: 'south-asia',
  pakistan: 'south-asia',
  bangladesh: 'south-asia',
  nepal: 'south-asia',
  indian: 'south-asia',
  sea: 'southeast-asia',
  'south east asia': 'southeast-asia',
  thailand: 'southeast-asia',
  indonesia: 'southeast-asia',
  philippines: 'southeast-asia',
  vietnam: 'southeast-asia',
  malaysia: 'southeast-asia',
  singapore: 'southeast-asia',
  china: 'east-asia',
  japan: 'east-asia',
  korea: 'east-asia',
  taiwan: 'east-asia',
  arab: 'middle-east',
  mena: 'middle-east',
  iran: 'middle-east',
  israel: 'middle-east',
  turkey: 'middle-east',
  'north africa': 'middle-east',
  uk: 'europe',
  west: 'europe',
  germany: 'europe',
  france: 'europe',
  spain: 'europe',
  scandinavia: 'nordic',
  sweden: 'nordic',
  norway: 'nordic',
  finland: 'nordic',
  denmark: 'nordic',
  iceland: 'nordic',
  'eastern europe': 'russia',
  'central asia': 'russia',
  ukraine: 'russia',
  kazakhstan: 'russia',
  usa: 'north-america',
  us: 'north-america',
  america: 'north-america',
  canada: 'north-america',
  latin: 'latin-america',
  mexico: 'latin-america',
  caribbean: 'latin-america',
  'central america': 'latin-america',
  brazil: 'south-america',
  argentina: 'south-america',
  chile: 'south-america',
  peru: 'south-america',
  colombia: 'south-america',
  australia: 'oceania',
  'new zealand': 'oceania',
  pacific: 'oceania',
  global: 'world',
  all: 'world',
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** The region a person means by a few words, `undefined` when unclear. */
export function regionFrom(words: string): Region | undefined {
  const asked = plain(words)
  const ids = Object.keys(REGIONS) as Region[]

  return ids.find(id => plain(id) === asked) ?? NICKNAMES[asked] ?? (asked.length > 2 ? ids.find(id => plain(REGIONS[id]).includes(asked)) : undefined)
}

/** The festival a person means, their own region's version first. */
export function festivalFrom(words: string, region: Region): Festival | undefined {
  const asked = plain(words)
  if (asked === '') {
    return undefined
  }
  const says = (f: Festival) => ` ${plain(f.name)} ${plain(f.id)}`.includes(` ${asked}`)
  const own = FESTIVALS.filter(f => f.regions.includes(region))

  return own.find(f => plain(f.id) === asked) ?? own.find(says) ?? FESTIVALS.find(f => plain(f.id) === asked) ?? FESTIVALS.find(says)
}
