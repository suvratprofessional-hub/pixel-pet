// How each festival dresses the room: something hung from the ceiling, a
// centrepiece where the plant stands, a small thing by the desk, things on the
// floor and in the air, an outfit and a treat for the pet. All plain SVG.

export type Look = {
  /** Hung along the top of a room this wide. */
  hang?: (width: number) => string
  /** Behind everything, high up. */
  sky?: (width: number) => string
  /** Drifting over the room. */
  air?: (width: number) => string
  /** Along the floor, behind the pet. */
  floor?: (width: number) => string
  /** The centrepiece and the small piece, drawn about (0,0), their middle on the floor. */
  corner: string
  side: string
  /** On the pet: its head's top is at y 0, x 10 to 50. */
  hat?: string
  neck?: string
  paint?: string
  /** What it eats, about (0,0), some 8 around. */
  treat: string
  /** What flies when it celebrates. */
  burst: string[]
  rug: string
  /** The cushion: its colour, its lighter top, its buttons. */
  bed: readonly [string, string, string]
}

// ---- drawing --------------------------------------------------------------

const n = (v: number) => String(Math.round(v * 10) / 10)
const o = (x: number, y: number, r: number, fill: string, more = '') =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more && ` ${more}`}/>`
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${more && ` ${more}`}/>`
const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${r}"` : ''} fill="${fill}"${more && ` ${more}`}/>`
const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}"${more && ` ${more}`}/>`
const line = (d: string, stroke: string, width = 1.4) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
// Many dots of one size as a single path: a round cap on a line of no length.
const dots = (spots: readonly (readonly [number, number])[], r: number, color: string) =>
  `<path d="${spots.map(([x, y]) => `M${n(x)},${n(y)}h0`).join('')}" stroke="${color}" stroke-width="${n(r * 2)}" stroke-linecap="round"/>`
const ring = (count: number, r: number, turn = -Math.PI / 2) => Array.from({ length: count }, (_, i) => [Math.cos((i * 2 * Math.PI) / count + turn) * r, Math.sin((i * 2 * Math.PI) / count + turn) * r] as const)
const at = (x: number, y: number, body: string, more = '') => `<g transform="translate(${n(x)},${n(y)})${more && ` ${more}`}">${body}</g>`
const as = (name: string, body: string) => `<g class="${name}">${body}</g>`
const each = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const pick = <T>(list: readonly T[], i: number) => list[i % list.length]!
// The same scatter every time, so a redraw is the same picture.
const scatter = (i: number, salt = 1) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453

  return v - Math.floor(v)
}

const FLOOR = 116
// White that still shows on a light theme.
const soft = (color: string) => (color === '#FFFFFF' ? '#EDE3D1' : color)
const RAINBOW = ['#E5484D', '#FFB224', '#46A758', '#3E9BE0', '#8E6FE0', '#EC5FA6']

// ---- small things ---------------------------------------------------------

const star = (r: number, fill: string, points = 5, inner = 0.45) =>
  path(
    `M${Array.from({ length: points * 2 }, (_, i) => {
      const a = (i * Math.PI) / points - Math.PI / 2
      const d = i % 2 === 0 ? r : r * inner

      return `${n(Math.cos(a) * d)},${n(Math.sin(a) * d)}`
    }).join(' L')}Z`,
    fill,
    'stroke-linejoin="round"',
  )
const heart = (k: number, fill: string) => path(`M0,${3.4 * k} C${-5.6 * k},${-0.9 * k} ${-2.8 * k},${-5.6 * k} 0,${-2.4 * k} C${2.8 * k},${-5.6 * k} ${5.6 * k},${-0.9 * k} 0,${3.4 * k}Z`, fill)
const flower = (r: number, petal: string, core = '#FFD166', count = 5) => dots(ring(count, r * 0.62), r * 0.5, soft(petal)) + o(0, 0, r * 0.38, core)
const marigold = (r: number, color = '#F59B23') => o(0, 0, r, color) + dots(ring(6, r * 0.55), r * 0.36, '#FFB733') + o(0, 0, r * 0.32, '#E07B12')
const leaf = (length: number, fill: string) => path(`M0,0 Q${-length * 0.4},${length * 0.5} 0,${length} Q${length * 0.4},${length * 0.5} 0,0Z`, fill)
const flame = (k = 1) => as('fl', path(`M0,${-7 * k} Q${3.6 * k},${-1.4 * k} 0,${1.6 * k} Q${-3.6 * k},${-1.4 * k} 0,${-7 * k}Z`, '#FF9A2E') + path(`M0,${-3.6 * k} Q${1.8 * k},${-0.6 * k} 0,${1.1 * k} Q${-1.8 * k},${-0.6 * k} 0,${-3.6 * k}Z`, '#FFE27A'))
const candle = (x: number, y: number, height: number, color: string, k = 0.7) => box(x - 1.5, y - height, 3, height, color, 0.8) + at(x, y - height - 1, flame(k))
const diya = (k = 1) =>
  at(0, -6 * k, flame(k * 0.95)) +
  path(`M${-8 * k},${-5 * k} Q0,${-3 * k} ${8 * k},${-5 * k} Q${6 * k},0 0,0 Q${-6 * k},0 ${-8 * k},${-5 * k}Z`, '#C4613A') +
  path(`M${-8 * k},${-5 * k} Q0,${-3 * k} ${8 * k},${-5 * k} Q0,${-7 * k} ${-8 * k},${-5 * k}Z`, '#E8A33D')
const bauble = (r: number, fill: string) => box(-1, -r - 1.6, 2, 2, '#C9A227') + o(0, 0, r, fill) + o(-r * 0.35, -r * 0.35, r * 0.24, '#FFFFFF', 'opacity=".75"')
const egg = (k: number, fill: string, band: string) =>
  path(`M0,${-7 * k} C${4.6 * k},${-7 * k} ${5.6 * k},${3.6 * k} 0,${3.6 * k} C${-5.6 * k},${3.6 * k} ${-4.6 * k},${-7 * k} 0,${-7 * k}Z`, fill) +
  line(`M${-4 * k},${-1.6 * k} L${-2 * k},${-3 * k} L0,${-1.6 * k} L${2 * k},${-3 * k} L${4 * k},${-1.6 * k}`, band, 1.2) +
  o(-1.6 * k, 1 * k, 0.8 * k, band) +
  o(1.6 * k, 1 * k, 0.8 * k, band)
const gift = (w: number, h: number, color: string, ribbon: string) =>
  box(-w / 2, -h, w, h, color, 1) + box(-1.4, -h, 2.8, h, ribbon) + box(-w / 2 - 1, -h, w + 2, 3, color, 1) + box(-1.4, -h, 2.8, 3, ribbon) + oval(-3, -h - 1.8, 3, 2, ribbon) + oval(3, -h - 1.8, 3, 2, ribbon)
const clover = (k: number, fill = '#3E9B4F') => line(`M0,0 q${1 * k},${3 * k} ${2 * k},${5 * k}`, '#2F7A3D', 1.2) + [-90, 30, 150].map(a => `<g transform="rotate(${a + 90}) translate(0,${-2.6 * k})">${heart(0.75 * k, fill)}</g>`).join('')
const lantern = (color: string, gold = '#FFD166') =>
  line('M0,-6 L0,0', '#8A5A3C', 0.8) + box(-3.4, 0, 6.8, 2, gold, 0.6) + oval(0, 7.4, 8, 6.2, soft(color)) + line('M-4,2.2 Q-7,7.4 -4,12.6 M4,2.2 Q7,7.4 4,12.6 M0,1.6 L0,13', gold, 0.6) + box(-3.4, 12.8, 6.8, 2, gold, 0.6) + line('M0,15 L0,20 M-1.6,15 L-1.6,18.6 M1.6,15 L1.6,18.6', gold, 0.8)
const fanous = (glass: string, k = 1) =>
  at(
    0,
    0,
    line('M0,-4 L0,0', '#B8892B', 0.9) +
      path('M-3,3 Q0,-3 3,3Z', '#C9A227') +
      path('M-5.4,3 L5.4,3 L7,8 L5,17 L-5,17 L-7,8Z', '#C9A227') +
      as('tw', path('M-3.8,5 L3.8,5 L5,8.4 L3.6,15 L-3.6,15 L-5,8.4Z', glass) + o(0, 11, 2, '#FFF3C4')) +
      line('M0,5 L0,15 M-5,8.4 L5,8.4', '#C9A227', 0.8) +
      box(-4, 17, 8, 2, '#A9861F', 0.6),
    k === 1 ? '' : `scale(${k})`,
  )
const crescent = (r: number, fill = '#F2C94C') => path(`M${n(r * 0.5)},${n(-r * 0.87)} A${r},${r} 0 1 0 ${n(r * 0.5)},${n(r * 0.87)} A${n(r * 0.8)},${n(r * 0.8)} 0 1 1 ${n(r * 0.5)},${n(-r * 0.87)}Z`, fill)
const pumpkin = (k = 1, face = false) =>
  oval(-5 * k, -7 * k, 5 * k, 7 * k, '#E07B24') +
  oval(5 * k, -7 * k, 5 * k, 7 * k, '#E07B24') +
  oval(0, -7 * k, 5.4 * k, 7.6 * k, '#F08C2E') +
  box(-1.2 * k, -17 * k, 2.4 * k, 4 * k, '#5E7F38', 0.8) +
  (face
    ? as('tw', path(`M${-5 * k},${-8 * k} l${2 * k},${-3 * k} l${2 * k},${3 * k}Z M${1 * k},${-8 * k} l${2 * k},${-3 * k} l${2 * k},${3 * k}Z M${-5.4 * k},${-5.4 * k} L${5.4 * k},${-5.4 * k} L${3 * k},${-2 * k} L${1.4 * k},${-3.4 * k} L0,${-2 * k} L${-1.4 * k},${-3.4 * k} L${-3 * k},${-2 * k}Z`, '#FFE27A'))
    : '')
const kite = (a: string, b: string, k = 1) =>
  at(0, 0, path('M0,-10 L7,0 L0,10 L-7,0Z', a) + path('M0,-10 L7,0 L0,0Z M0,10 L-7,0 L0,0Z', b) + line('M0,10 q3,4 0,8 q-3,4 0,8', '#9A938A', 0.8) + path('M-2.4,17 L2.4,19 L-2.4,21Z', a), k === 1 ? '' : `scale(${k})`)
const fire = (k = 1) =>
  as('fl', path(`M0,${-26 * k} C${10 * k},${-16 * k} ${12 * k},${-6 * k} ${8 * k},0 L${-8 * k},0 C${-12 * k},${-6 * k} ${-9 * k},${-12 * k} ${-4 * k},${-16 * k} C${-4 * k},${-12 * k} ${-1 * k},${-18 * k} 0,${-26 * k}Z`, '#F0642B') + path(`M0,${-17 * k} C${6 * k},${-10 * k} ${7 * k},${-4 * k} ${5 * k},0 L${-5 * k},0 C${-7 * k},${-5 * k} ${-3 * k},${-10 * k} 0,${-17 * k}Z`, '#FFB224') + path(`M0,${-9 * k} C${3 * k},${-5 * k} ${3 * k},${-2 * k} ${2 * k},0 L${-2 * k},0 C${-3.4 * k},${-3 * k} ${-1 * k},${-6 * k} 0,${-9 * k}Z`, '#FFE27A'))
const bonfire = (k = 1) => at(0, -4, fire(k)) + `<g transform="rotate(14)">${box(-15 * k, -5, 30 * k, 4.4, '#8A5A3C', 2)}</g><g transform="rotate(-14)">${box(-15 * k, -5, 30 * k, 4.4, '#A06B46', 2)}</g>`
const drum = (body: string, band: string) =>
  path('M-12,-26 L12,-26 L8,-10 L11,0 L-11,0 L-8,-10Z', body) + oval(0, -26, 12, 3.4, '#F0E2C6') + line('M-12,-24 L-6,-12 L0,-24 L6,-12 L12,-24', band, 1.3) + box(-8.4, -11.4, 16.8, 2.6, band, 1)
const pot = (body: string, rim: string) => path('M-13,-18 C-19,-10 -14,0 -8,0 L8,0 C14,0 19,-10 13,-18Z', body) + box(-14, -21, 28, 4, rim, 2)
const lotus = (petal: string, core: string) =>
  [-60, -32, 32, 60].map(a => `<g transform="rotate(${a})">${oval(0, -7, 3.6, 8, petal)}</g>`).join('') + oval(0, -8, 4, 9, core) + ''
const garlandLeaves = (x: number, y: number, fill: string) => at(x, y, `<g transform="rotate(-50)">${leaf(6, fill)}</g><g transform="rotate(50)">${leaf(6, fill)}</g>`)

// ---- along the ceiling ----------------------------------------------------

const wirePoint = (width: number, spans: number, sag: number, x: number) => {
  const size = width / spans
  const s = (x % size) / size

  return 2 + sag * 4 * s * (1 - s)
}

// A wire in even swags with something hung from it every so often.
const strung =
  (item: (i: number) => string, { step = 20, sag = 9, wire = '#7A7268', drop = 2 } = {}) =>
  (width: number) => {
    const spans = Math.max(3, Math.round(width / 130))
    const size = width / spans
    const wires = each(spans, i => `M${n(i * size)},2 Q${n((i + 0.5) * size)},${2 + sag * 2} ${n((i + 1) * size)},2 `)
    const count = Math.floor(width / step)

    return (
      line(wires.trim(), wire, 1) +
      each(count, i => {
        const x = (i + 0.5) * (width / count)

        return at(x, wirePoint(width, spans, sag, x) + drop, as(`sw sw${i % 3}`, item(i)))
      })
    )
  }

// Single things on threads of different lengths, clear of the speech bubble.
const hung =
  (item: (i: number) => string, lengths: readonly number[] = [10, 18, 6, 14], every = 92, thread = '#8A8278') =>
  (width: number) => {
    const count = Math.max(4, Math.round(width / every))

    return each(count, i => {
      const x = (i + 0.5) * (width / count)
      const length = pick(lengths, i)

      return at(x, 0, as(`sw sw${i % 3}`, line(`M0,0 L0,${length}`, thread, 0.8) + at(0, length, item(i))))
    })
  }

const lights = (colors: readonly string[]) => strung(i => box(-1.2, -1, 2.4, 2.4, '#5B5F57') + as(`tw tw${i % 3}`, oval(0, 4, 2.4, 3.4, pick(colors, i)) + oval(-0.7, 3, 0.7, 1.2, '#FFFFFF', 'opacity=".6"')), { wire: '#4F6B52' })
const bunting = (colors: readonly string[], mark: (i: number) => string = () => '') => strung(i => path('M-7,-1 L7,-1 L0,11Z', soft(pick(colors, i))) + at(0, 3, mark(i)), { step: 17, sag: 7, drop: 0 })
const papelPicado = (colors: readonly string[]) =>
  strung(
    i =>
      `<path fill-rule="evenodd" fill="${soft(pick(colors, i))}" d="M-12,-1 H12 V13 q-2,3 -4,0 q-2,3 -4,0 q-2,3 -4,0 q-2,3 -4,0 q-2,3 -4,0 q-2,3 -4,0 Z M0,3 l2.6,3 l-2.6,3 l-2.6,-3Z M-7.4,3.6 a1.5,1.5 0 1 0 .1,0Z M7.4,3.6 a1.5,1.5 0 1 0 .1,0Z M-6,9 h2 v1.6 h-2Z M4,9 h2 v1.6 h-2Z"/>`,
    { step: 27, sag: 5, drop: 0 },
  )
const toran = strung(i => (i % 2 === 0 ? path('M-3.4,0 q-4.6,6 0,12 q4.6,-6 0,-12Z M3.4,0 q-4.6,6 0,12 q4.6,-6 0,-12Z', '#4FA35C') + path('M0,0 q-5,7 0,14 q5,-7 0,-14Z', '#2F7A3D') : o(0, 2, 4.4, '#F5A623') + dots(ring(5, 2.4).map(([x, y]) => [x, y + 2] as const), 1.4, '#FFC04A') + o(0, 9, 3.4, '#F07B1D') + dots(ring(4, 1.8).map(([x, y]) => [x, y + 9] as const), 1.1, '#FFA23A')), { step: 15, sag: 6, wire: '#C97B1A', drop: 0 })
const blossoms = (colors: readonly string[], core = '#FFD166', leaves = '#5FAE62') => strung(i => garlandLeaves(0, -1, leaves) + at(0, 2, flower(5, pick(colors, i), core)), { step: 19, sag: 7, wire: leaves })
const streamers = (colors: readonly string[]) => strung(i => line(`M0,0 q4,4 0,8 q-4,4 0,8 q3,3 1,${4 + (i % 3) * 2}`, soft(pick(colors, i)), 2.4), { step: 22, sag: 5 })
const baubles = (colors: readonly string[]) => hung(i => at(0, 5, bauble(5, pick(colors, i))), [6, 14, 9, 18], 62, '#C9A227')
const goldStars = hung(i => at(0, 5, as(`tw tw${i % 3}`, star(5.4, '#F2C94C'))), [5, 14, 9, 19], 58, '#C9A227')
const redLanterns = hung(() => lantern('#D93A34'), [6, 12, 8], 96, '#B8892B')
const paperLanterns = (colors: readonly string[]) => hung(i => lantern(pick(colors, i), '#FFFFFF'), [6, 13, 8], 84)
const pines = strung(i => path('M-9,-1 L-5,6 L-4,0 L-1,8 L1,0 L5,7 L5,0 L9,5 L8,-1Z', pick(['#3E8E4B', '#2F7A3D'], i)) + (i % 2 === 0 ? o(0, 3, 2, '#D93A34') : ''), { step: 14, sag: 8, wire: '#2F7A3D', drop: 0 })
const autumnLeaves = strung(i => `<g transform="rotate(${i % 2 ? 24 : -24})">${path('M0,0 L2,4 L6,3 L4,7 L7,10 L2,10 L0,14 L-2,10 L-7,10 L-4,7 L-6,3 L-2,4Z', pick(['#D9572B', '#E8A33D', '#B8452A', '#C97B1A'], i))}</g>`, { step: 22, sag: 7 })
const vines = (item: (i: number) => string, step = 24) => strung(item, { step, sag: 7, wire: '#5FAE62' })

// ---- high up, behind ------------------------------------------------------

const firework = (color: string, i: number) => {
  const rays = ring(12, 1)

  return as(
    `fw fw${i}`,
    line(rays.map(([x, y]) => `M${n(x * 7)},${n(y * 7)}L${n(x * 13)},${n(y * 13)}`).join(''), color, 1.5) +
      dots(rays.map(([x, y]) => [x * 16.5, y * 16.5] as const), 1.3, color) +
      dots(ring(6, 16.5), 0.8, '#FFE27A') +
      o(0, 0, 1.6, '#FFF3C4'),
  )
}
const fireworks =
  (colors: readonly string[] = ['#FF5D5D', '#FFC53D', '#4CC38A', '#5AA9F2', '#C08BF0']) =>
  (width: number) =>
    [0.16, 0.34, 0.52, 0.7, 0.87].map((s, i) => at(s * width, 32 + (i % 2) * 14, firework(soft(pick(colors, i)), i))).join('')
const moonAt = (body: string, place = 0.7) => (width: number) => at(width * place, 38, body)
const fullMoon = moonAt(o(0, 0, 17, '#F7E3A1') + o(-5, -4, 3, '#E9CF80') + o(5, 3, 4, '#E9CF80') + o(-2, 8, 2, '#E9CF80'), 0.7)
const nightStars = (width: number) => each(12, i => at(scatter(i) * width, 26 + scatter(i, 2) * 36, as(`tw tw${i % 3}`, star(1.6 + scatter(i, 3) * 1.6, '#F2C94C', 4, 0.35))))
const crescentSky = (width: number) => nightStars(width) + at(width * 0.72, 40, crescent(14) + at(11, 0, star(4, '#F2C94C')))
const sunAt = (face: boolean) => (width: number) =>
  at(
    width * 0.72,
    42,
    as('spin', each(12, i => `<g transform="rotate(${i * 30})">${path('M-2.4,-15 L0,-24 L2.4,-15Z', i % 2 ? '#F5A623' : '#F2C94C')}</g>`)) + o(0, 0, 14, '#F7B733') + (face ? line('M-5,-2 L-5,-1 M5,-2 L5,-1 M-4,5 Q0,8 4,5 M0,0 L0,2', '#8A4B12', 1.6) : ''),
  )
const kites = (colors: readonly string[]) => (width: number) => [0.3, 0.5, 0.66, 0.82].map((s, i) => at(s * width, 30 + (i % 2) * 14, as(`sw sw${i % 3} big`, kite(pick(colors, i), pick(colors, i + 2), 1.05)))).join('')
const bats = (width: number) => [0.2, 0.42, 0.6, 0.86].map((s, i) => at(s * width, 34 + (i % 2) * 16, as(`bat bat${i}`, path('M0,2 Q-3,-3 -5,0 Q-9,-5 -14,-3 Q-10,0 -10,4 Q-6,2 -4,5 Q-1,3 0,6 Q1,3 4,5 Q6,2 10,4 Q10,0 14,-3 Q9,-5 5,0 Q3,-3 0,2Z', '#8A78B8')))).join('')
const over = (...parts: ((width: number) => string)[]) => (width: number) => parts.map(part => part(width)).join('')

// ---- in the air -----------------------------------------------------------

const drifting = (name: 'fall' | 'rise', count: number, item: (i: number) => string) => (width: number) =>
  each(count, i => at(((i + scatter(i, 5)) / count) * width, name === 'fall' ? -8 : 122, as(`${name} d${i % 8}`, item(i))))
const snow = drifting('fall', 18, i => o(0, 0, 1.3 + scatter(i, 7) * 1.5, '#F4F9FF', 'stroke="#A9C6E3" stroke-width=".7"'))
const confetti = (colors: readonly string[] = RAINBOW) => drifting('fall', 16, i => (i % 3 === 0 ? o(0, 0, 1.6, soft(pick(colors, i))) : box(-1.4, -2.2, 2.8, 4.4, soft(pick(colors, i)), 0.6)))
const petals = (color: string, other = color) => drifting('fall', 14, i => `<g transform="rotate(${i * 47})">${oval(0, 0, 1.8, 3.2, soft(i % 2 ? color : other))}</g>`)
const falling = (items: readonly string[], count = 11) => drifting('fall', count, i => pick(items, i))
const rising = (items: readonly string[], count = 9) => drifting('rise', count, i => pick(items, i))
const sparks = drifting('rise', 12, i => o(0, 0, 0.9 + scatter(i, 9) * 0.9, i % 2 ? '#FFB224' : '#FF7A2E'))
const drops = drifting('fall', 14, () => path('M0,-3.4 Q2.8,0.4 0,2.6 Q-2.8,0.4 0,-3.4Z', '#6CBEF5'))

// ---- on the floor ---------------------------------------------------------

const onFloor = (item: (i: number) => string, spots = [0.33, 0.42, 0.58, 0.68]) => (width: number) =>
  // Clear of the ball on the left and the desk on the right.
  spots.map((s, i) => (s * width > 178 && s * width < width - 134 ? at(s * width, FLOOR, item(i)) : '')).join('')
const eggs = onFloor(i => at(0, -3.4, egg(1, pick(['#F7A8C4', '#8CCBEE', '#FFD766', '#A6DB9B'], i), pick(['#FFFFFF', '#E5484D', '#8E6FE0', '#F07B1D'], i))))
const giftsRow = (colors: readonly string[]) => onFloor(i => gift(13 - (i % 2) * 2, 10 + (i % 2) * 2, pick(colors, i), pick(['#F2C94C', '#FFFFFF'], i)), [0.34, 0.4, 0.66])

// ---- centrepieces ---------------------------------------------------------

const fir = (trim: (x: number, y: number, i: number) => string, top: string, green = ['#2F7A4A', '#378A55', '#43A066'], snowy = false) => {
  const tiers = [
    [-2, 22, -24],
    [-18, 18, -40],
    [-33, 13, -55],
  ] as const
  const spots = [[-14, -8], [-4, -10], [7, -7], [14, -10], [-9, -23], [2, -25], [10, -22], [-5, -38], [5, -39], [0, -47]] as const

  return (
    box(-3, -6, 6, 6, '#8A5A3C') +
    tiers.map(([base, half, tip], i) => path(`M0,${tip} L${half},${base - 4} Q${half / 2},${base - 1} 0,${base - 3} Q${-half / 2},${base - 1} ${-half},${base - 4}Z`, pick(green, i)) + (snowy ? path(`M0,${tip} L${half * 0.42},${tip + 9} Q0,${tip + 6} ${-half * 0.42},${tip + 9}Z`, '#F4F9FF') : '')).join('') +
    spots.map(([x, y], i) => trim(x, y, i)).join('') +
    at(0, -57, as('tw jig', top))
  )
}
const xmasTree = fir((x, y, i) => as(`tw tw${i % 3}`, o(x, y, 1.9, pick(['#FF5D5D', '#FFD166', '#5AA9F2', '#F7A8C4'], i))), star(6, '#F2C94C'))
const pops = (body: string, x = 0, y = -62) => at(x, y, as('pop', body))
const tableTop = (width: number, cloth: string, trim = '#FFFFFF') => box(-width / 2, -16, width, 16, cloth, 1.4) + box(-width / 2 - 1.6, -18, width + 3.2, 4, trim, 1.6)
const vase = (color: string) => path('M-6,0 L6,0 L8,-9 Q8,-14 4,-16 L-4,-16 Q-8,-14 -8,-9Z', color)
const bouquet = (colors: readonly string[], core = '#FFD166') =>
  line('M0,-14 L0,-40 M0,-16 L-10,-34 M0,-16 L10,-34 M0,-18 L-5,-44 M0,-18 L6,-45', '#4E9A52', 1.4) + [[-11, -36], [11, -36], [-6, -46], [7, -47], [0, -38]].map(([x, y], i) => at(x!, y!, flower(7, pick(colors, i), core, 6))).join('')
const menorahOf = (lit: number) =>
  tableTop(42, '#3F62B5', '#F4F1EA') +
  at(
    0,
    -18,
    line('M0,-2 L0,-20 M-4,-7 L-4,-18 M4,-7 L4,-18 M-4,-7 L4,-7 M-9,-16 Q-9,-6 0,-5 Q9,-6 9,-16 M-14,-16 Q-14,-3 0,-3 Q14,-3 14,-16 M-19,-16 Q-19,-0.6 0,-1 Q19,-0.6 19,-16', '#D9B23A', 1.7) +
      box(-7, -2, 14, 2.4, '#D9B23A', 1) +
      [19, 14, 9, 4, -4, -9, -14, -19].map((x, i) => box(x - 1.2, -22, 2.4, 6, '#EAF1FF', 0.6) + (i < lit ? at(x, -23, flame(0.55)) : '')).join('') +
      box(-1.4, -27, 2.8, 8, '#8FB4F2', 0.6) +
      at(0, -28, flame(0.65)),
  )
const kinaraOf = (lit: number) =>
  tableTop(42, '#2F7A3D', '#F2C94C') +
  at(0, -18, box(-19, -5, 38, 5, '#8A5A3C', 2) + [-16, -10.7, -5.4, 0, 5.4, 10.7, 16].map((x, i) => box(x - 1.6, -17, 3.2, 12, i === 3 ? '#5A5450' : i < 3 ? '#C9372C' : '#2F9A4B', 0.8) + (Math.abs(3 - i) * 2 - (i < 3 ? 1 : 0) < lit ? at(x, -18, flame(0.6)) : '')).join(''))
const pumpkins = at(-10, 0, pumpkin(1.05, true)) + at(12, 0, pumpkin(0.8)) + at(2, -15, as('jig', pumpkin(0.75, true)))
const ofrenda =
  tableTop(48, '#7B3FA0', '#EC5FA6') +
  at(0, -18, box(-15, -10, 30, 10, '#EC5FA6', 1) + box(-16, -12, 32, 3.4, '#FFB224', 1.4)) +
  at(0, -31, as('jig', skull())) +
  candle(-20, -18, 8, '#F4F1EA') +
  candle(20, -18, 8, '#F4F1EA') +
  [-12, -4, 4, 12].map(x => at(x, -17, marigold(3.4))).join('') +
  [-21, -13, 13, 21].map(x => at(x, -3, marigold(3.6, '#F07B1D'))).join('')
function skull() {
  return (
    path('M-8,-3 C-9,-14 9,-14 8,-3 C8,0 5,1 5,4 L-5,4 C-5,1 -8,0 -8,-3Z', '#FBF7EE', 'stroke="#D9CFBE" stroke-width=".7"') +
    at(-3.4, -4, flower(3.2, '#3E9BE0', '#26221F')) +
    at(3.4, -4, flower(3.2, '#EC5FA6', '#26221F')) +
    path('M0,-1.4 l-1.2,2 h2.4Z', '#26221F') +
    line('M-3,2 L3,2 M-1.5,0.9 L-1.5,3.4 M0,0.9 L0,3.4 M1.5,0.9 L1.5,3.4', '#26221F', 0.7) +
    at(0, -9, heart(0.5, '#E5484D'))
  )
}
const haftSin =
  tableTop(50, '#2E9C94', '#F4F1EA') +
  at(-16, -18, box(-6, -4, 12, 4, '#E9E2D2', 1) + each(9, i => line(`M${-4.8 + i * 1.2},-4 l${(i % 3) - 1},${-8 - (i % 2) * 2}`, '#4FA35C', 1.2)) + box(-5.4, -7.4, 10.8, 1.8, '#D93A34', 0.8)) +
  at(0, -18, path('M-7,-10 C-11,-6 -8,0 -4,0 L4,0 C8,0 11,-6 7,-10Z', '#BFE3F5', 'opacity=".9"') + as('jig', path('M-3,-5 q3,-3 6,0 l3,-2 v4 l-3,-2 q-3,3 -6,0Z', '#F0642B'))) +
  candle(12, -18, 9, '#F2C94C') +
  at(20, -18, o(0, -4, 4, '#D93A34') + line('M0,-8 l1.4,-2.4', '#5E7F38', 1))
const fanousBig = at(0, -48, `<g transform="scale(2.4)">${fanous('#4CC38A')}</g>`) + at(-17, -24, `<g transform="scale(1.25)">${fanous('#E5484D')}</g>`) + at(17, -24, `<g transform="scale(1.25)">${fanous('#5AA9F2')}</g>`)
const sakura = path('M-3,0 C-2,-14 -6,-22 -12,-32 L-9,-33 C-5,-27 -2,-24 0,-20 C2,-28 7,-32 13,-38 L15,-35 C8,-29 4,-20 4,0Z', '#7A5240') + as('jig', [[-14, -36, 9], [-4, -44, 10], [8, -46, 10], [17, -37, 9], [2, -34, 9]].map(([x, y, r], i) => o(x!, y!, r!, pick(['#F9C6D8', '#F7B2CB', '#FBD6E3'], i))).join('') + [[-14, -38], [-3, -46], [9, -48], [17, -36], [2, -33], [-8, -34], [12, -40]].map(([x, y]) => at(x!, y!, flower(3.4, '#FFFFFF', '#EC5F8B'))).join(''))
const kumquat = pot('#C9372C', '#F2C94C') + at(0, -10, `<g transform="scale(.9)">${path('M-4,-3 h8 v-1.6 h-3 v-2 h2.4 v-1.4 h-2.4 v-2 h-2 v2 h-2.4 v1.4 h2.4 v2 h-3Z', '#F2C94C')}</g>`) + as('jig', [[-9, -30, 10], [9, -30, 10], [0, -40, 12]].map(([x, y, r], i) => o(x!, y!, r!, pick(['#3E8E4B', '#378A55', '#4FA35C'], i))).join('') + [[-13, -30], [-6, -35], [2, -46], [7, -36], [13, -29], [-3, -27], [6, -26], [-7, -43]].map(([x, y]) => o(x!, y!, 2.6, '#FF9A2E')).join('') + [[-15, -23], [15, -23]].map(([x, y]) => at(x!, y!, box(-3, 0, 6, 9, '#D93A34', 0.8) + o(0, 4.4, 1.5, '#F2C94C'))).join(''))
const kadomatsu = box(-13, -14, 26, 14, '#B9814F', 2) + line('M-13,-10 H13 M-13,-5 H13', '#8A5A3C', 1.6) + [[-8, -36], [0, -48], [8, -40]].map(([x, y]) => path(`M${x! - 4},-14 L${x! - 4},${y! + 7} L${x! + 4},${y!} L${x! + 4},-14Z`, '#6FAE5C') + path(`M${x! - 4},${y! + 7} L${x! + 4},${y!} L${x! + 4},${y! + 3} L${x! - 4},${y! + 10}Z`, '#E9F2D0')).join('') + garlandLeaves(-12, -16, '#2F7A3D') + garlandLeaves(12, -16, '#2F7A3D') + garlandLeaves(-15, -20, '#378A55') + garlandLeaves(15, -20, '#378A55') + at(-6, -16, as('jig', flower(5, '#E5484D'))) + at(6, -15, flower(4.4, '#FFFFFF', '#E5484D'))
const bambooWish = line('M0,0 Q-3,-30 8,-62', '#6FAE5C', 3) + [[-1, -20], [0, -34], [3, -46], [6, -56]].map(([x, y], i) => at(x!, y!, `<g transform="rotate(${i % 2 ? -70 : 70})">${leaf(14, '#4FA35C')}</g>`)).join('') + as('jig', [[-9, -28, '#EC5FA6'], [11, -30, '#5AA9F2'], [-6, -44, '#FFC53D'], [15, -46, '#8E6FE0'], [2, -14, '#4CC38A']].map(([x, y, c]) => line(`M${x},${Number(y) - 4} L${x},${y}`, '#8A8278', 0.7) + box(Number(x) - 2.6, Number(y), 5.2, 13, String(c), 0.6) + line(`M${x},${Number(y) + 3} v6`, '#FFFFFF', 0.8)).join(''))
const diyaStand = at(0, 0, [22, 15, 8].map((r, i) => oval(0, -2, r, r * 0.24, pick(['#EC5FA6', '#FFC53D', '#4CC38A'], i))).join('') + each(9, i => o(-20 + i * 5, -2, 1.3, '#FFFFFF'))) + line('M0,-3 L0,-46', '#C9A227', 3) + box(-10, -6, 20, 3, '#C9A227', 1.5) + box(-15, -24, 30, 2.4, '#C9A227', 1) + box(-10, -42, 20, 2.4, '#C9A227', 1) + [-13, 0, 13].map(x => at(x, -24, diya(0.62))).join('') + [-8, 8].map(x => at(x, -42, diya(0.55))).join('') + at(0, -46, as('jig', diya(0.75)))
const colorPots = [[-15, '#EC5FA6'], [0, '#FFC53D'], [15, '#46A7F0']].map(([x, c], i) => at(Number(x), 0, path('M-8,-7 Q0,0 8,-7 L6,0 L-6,0Z', '#B9814F') + path(`M-7.4,-7 Q0,${i === 1 ? -24 : -20} 7.4,-7Z`, String(c)) + o(-2, -11, 1, '#FFFFFF', 'opacity=".5"'))).join('') + at(2, -24, as('jig', `<g transform="rotate(-28)">${box(-16, -3, 24, 6, '#3FAE73', 2)}${box(8, -1.4, 8, 2.8, '#F2C94C', 1)}${box(-22, -1, 7, 2, '#8A8278')}${box(-24, -4, 2.6, 8, '#E5484D', 1)}</g>`))
const thali = (middle: string) => tableTop(40, '#B8452A', '#F2C94C') + at(0, -18, oval(0, -2, 17, 4, '#D9B23A') + oval(0, -3, 14, 3, '#F0CF6A') + middle)
const pongalPot = at(0, 0, box(-14, -4, 7, 4, '#A06B46', 1) + box(7, -4, 7, 4, '#A06B46', 1) + at(0, -1, fire(0.4))) + at(0, -4, pot('#C4613A', '#D9825F') + line('M-14,-11 l4,-3 l4,3 l4,-3 l4,3 l4,-3 l4,3', '#FFF3C4', 1.2)) + at(0, -25, as('jig', o(-6, 0, 4.6, '#FFFDF6') + o(0, -3, 5.4, '#FFFDF6') + o(6, 0, 4.6, '#FFFDF6'))) + line('M-19,0 L-15,-52 M20,0 L15,-52', '#8FB35A', 3) + [-15, 15].map(x => at(x, -52, `<g transform="rotate(${x > 0 ? 200 : 160})">${leaf(15, '#4FA35C')}</g><g transform="rotate(${x > 0 ? 160 : 200})">${leaf(15, '#5FAE62')}</g>`)).join('')
const wheatDrum = at(-11, 0, `<g transform="scale(.95)">${drum('#C97B1A', '#E5484D')}</g>`) + at(12, 0, [-6, 0, 6].map((x, i) => line(`M0,0 Q${x / 2},-20 ${x},-38`, '#D9A441', 1.6) + as('jig', each(5, k => oval(x - 2, -38 - k * 3, 1.6, 2.6, '#F2C94C') + oval(x + 2, -36.6 - k * 3, 1.6, 2.6, '#E8B53A'))) + (i === 1 ? box(-4, -16, 8, 3, '#E5484D', 1) : '')).join(''))
const samovar = tableTop(46, '#D93A34', '#FFFFFF') + at(-8, -18, path('M-9,-4 C-13,-16 -9,-22 0,-22 C9,-22 13,-16 9,-4Z', '#E3A93A') + box(-7, -4, 14, 4, '#B8892B', 1) + box(-4, -28, 8, 6, '#B8892B', 1.4) + line('M12,-12 h5 v3 M-13,-14 q-4,-3 0,-6 M13,-20 q3,3 0,5', '#B8892B', 1.8) + oval(-3, -14, 2, 5, '#F7D98A')) + at(14, -18, as('jig', each(6, i => oval(0, -1.6 - i * 2.2, 9, 1.8, i % 2 ? '#F0B75C' : '#E39A3B')) + box(-2.4, -16.4, 4.8, 3, '#FFF3C4', 1)))
const heartBalloons = [[-11, -40, '#E5484D'], [10, -44, '#EC5FA6'], [0, -56, '#F7899F']].map(([x, y, c], i) => line(`M0,-8 Q${Number(x) / 2},${Number(y) + 20} ${x},${Number(y) + 9}`, '#9A938A', 0.8) + at(Number(x), Number(y), as(i === 2 ? 'jig' : `sw sw${i}`, heart(2.7, String(c)) + oval(-4.6, -4.6, 1.7, 2.8, '#FFFFFF', 'opacity=".5"')))).join('') + gift(18, 11, '#F7A8C4', '#E5484D')
const goldPot = pot('#6A7390', '#566080') + [[-8, -22], [-2, -24], [5, -22], [9, -21], [0, -20]].map(([x, y]) => o(x!, y!, 4, '#F2C94C', 'stroke="#C9A227" stroke-width=".8"')).join('') + at(-8, -38, clover(1.6)) + at(9, -42, as('jig', clover(2))) + at(0, -10, clover(1))
const eggBasket = path('M-17,-14 L17,-14 L13,0 L-13,0Z', '#C99355') + line('M-15,-10 H15 M-14,-5 H14 M-8,-14 L-6,0 M0,-14 L0,0 M8,-14 L6,0', '#A06B46', 1) + line('M-16,-14 C-16,-44 16,-44 16,-14', '#A06B46', 2.4) + [[-10, '#F7A8C4', '#E5484D'], [0, '#8CCBEE', '#FFFFFF'], [10, '#FFD766', '#F07B1D']].map(([x, a, b]) => at(Number(x), -16, egg(1.25, String(a), String(b)))).join('') + at(0, -30, as('jig', o(0, 0, 6, '#FFD84D') + o(0, -7, 4.6, '#FFD84D') + path('M-1.6,-6.4 L1.6,-6.4 L0,-4Z', '#F07B1D') + o(-1.7, -8, 0.7, '#26221F') + o(1.7, -8, 0.7, '#26221F')))
const birchTwigs = vase('#5AA9F2') + ['#FFC53D', '#EC5FA6', '#4CC38A', '#8E6FE0', '#F0642B'].map((c, i) => line(`M0,-14 Q${(i - 2) * 4},-32 ${(i - 2) * 9},-50`, '#8A6A54', 1.3) + at((i - 2) * 9, -50, as(i === 2 ? 'jig' : `sw sw${i % 3}`, `<g transform="rotate(${(i - 2) * 16})">${oval(0, -3, 3, 8, c)}${line('M0,4 L0,-9', '#FFFFFF', 0.7)}</g>`)) + at((i - 2) * 6, -34, egg(0.55, pick(['#FFFFFF', '#FFD766'], i), '#E5484D'))).join('')
const maypole = box(-1.6, -62, 3.2, 62, '#5FAE62', 1) + box(-15, -46, 30, 3, '#5FAE62', 1.4) + as('jig', [-12, 12].map(x => `<circle cx="${x}" cy="-36" r="7" fill="none" stroke="#4E9A52" stroke-width="3"/>` + each(6, i => at(x + Math.cos(i * 1.05) * 7, -36 + Math.sin(i * 1.05) * 7, flower(2.6, pick(['#FFFFFF', '#5AA9F2', '#FFD766'], i))))).join('')) + at(0, -62, flower(5, '#FFFFFF', '#F2C94C', 8)) + [-1, 1].map(d => line(`M0,-44 Q${d * 10},-22 ${d * 20},0`, d > 0 ? '#F2C94C' : '#5AA9F2', 1.6)).join('')
const palmLights = path('M-3,0 C0,-16 -2,-30 5,-44 L8,-43 C3,-30 4,-16 3,0Z', '#A9764B') + as('jig', [-150, -110, -60, -20, 25, 160].map((a, i) => `<g transform="translate(6,-44) rotate(${a + 90})">${path('M0,0 Q-5,-10 0,-22 Q5,-10 0,0Z', pick(['#3E8E4B', '#4FA35C'], i))}</g>`).join('')) + o(3, -41, 2.6, '#8A5A3C') + o(8, -40, 2.6, '#8A5A3C') + [[-1, -8], [2, -16], [0, -24], [3, -32]].map(([x, y], i) => as(`tw tw${i % 3}`, o(x!, y!, 1.8, pick(['#FF5D5D', '#FFD166', '#5AA9F2'], i)))).join('')
const parol = (r: number) => star(r, '#E5484D', 5, 0.5) + star(r * 0.72, '#FFC53D', 5, 0.5) + star(r * 0.42, '#4CC38A', 5, 0.5) + o(0, 0, r * 0.14, '#FFFFFF')
const bigParol = line('M0,0 L0,-26', '#8A5A3C', 2.4) + box(-9, -3, 18, 3, '#8A5A3C', 1) + at(0, -42, as('jig', as('tw', `<circle r="20" fill="none" stroke="#F2C94C" stroke-width="1.6"/>` + parol(19)))) + line('M-7,-26 l-3,14 M7,-26 l3,14', '#EC5FA6', 2)
const pinata = line('M0,-70 L0,-52', '#8A8278', 1) + at(0, -38, as('jig', [0, 60, 120, 180, 240, 300].map((a, i) => `<g transform="rotate(${a})">${path('M-5,-9 L0,-23 L5,-9Z', pick(RAINBOW, i))}${o(0, -23, 1.6, '#FFFFFF')}</g>`).join('') + o(0, 0, 10.5, '#EC5FA6') + line('M-9,-4 H9 M-10,1 H10 M-8,6 H8', '#FFC53D', 2))) + [-14, -6, 7, 15].map((x, i) => at(x, -2, i % 2 ? o(0, 0, 2.6, '#FF9A2E') : `<g transform="rotate(30)">${box(-3, -1.6, 6, 3.2, pick(RAINBOW, i + 2), 1)}</g>`)).join('')
const julbock = (path('M-14,0 L-13,-18 L11,-18 L13,0 L9,0 L7,-10 L-8,-10 L-10,0Z', '#D9A441') + path('M9,-16 L15,-32 L22,-28 L19,-24 L15,-14Z', '#D9A441') + line('M15,-31 C10,-44 0,-40 2,-32 M17,-31 C14,-46 2,-46 -2,-36', '#C98E2B', 2.2) + line('M20,-25 l1,6', '#C98E2B', 2) + [-9, 0, 8].map(x => box(x - 1.6, -19, 3.2, 10, '#D93A34', 0.6)).join('') + box(12, -20, 7, 3, '#D93A34', 1) + line('M-14,-18 q-5,2 -4,8', '#C98E2B', 2.2)) + at(-4, -42, as('jig tw', star(7, '#F2C94C')))
const adventArch = tableTop(44, '#D93A34', '#FFFFFF') + at(0, -18, path('M-19,0 L0,-19 L19,0 L15,0 L0,-14.6 L-15,0Z', '#C99355') + [-15, -9, -3, 3, 9, 15].map(x => candle(x, -Math.max(0, 17 - Math.abs(x)), 5, '#FFFDF6', 0.5)).join('')) + at(0, -56, as('jig tw', star(6, '#F2C94C', 7, 0.5)))
const roseMask = pot('#8E6FE0', '#F2C94C') + at(0, -36, as('jig', path('M-17,-7 Q0,-1 17,-7 Q19,6 9,8 Q3,8 0,3 Q-3,8 -9,8 Q-19,6 -17,-7Z M-11,-1 a4,3 0 1 0 8,0 a4,3 0 1 0 -8,0Z M3,-1 a4,3 0 1 0 8,0 a4,3 0 1 0 -8,0Z', '#EC5FA6', 'fill-rule="evenodd"') + [-50, -25, 0, 25, 50].map((a, i) => `<g transform="translate(0,-6) rotate(${a})">${oval(0, -12, 3.6, 11, pick(RAINBOW, i))}${line('M0,-4 L0,-20', '#FFFFFF', 0.6)}</g>`).join('')))
const dragonBoat = path('M-24,-9 Q0,2 22,-9 L18,-1 Q0,5 -20,-1Z', '#D93A34') + line('M-22,-7 Q0,3 20,-7', '#F2C94C', 1.4) + at(20, -14, as('jig', path('M-5,8 C-6,-4 0,-10 8,-9 L12,-4 L7,-3 L11,0 L4,2 C2,6 2,8 1,10Z', '#2F9A4B') + o(4, -5, 1.4, '#FFFFFF') + o(4.4, -5, 0.7, '#26221F') + line('M1,-9 q-2,-5 -6,-5 M4,-9 q0,-5 -3,-8', '#F2C94C', 1.4))) + [-12, -3, 6].map(x => line(`M${x},-6 L${x - 5},5`, '#A06B46', 1.6)).join('') + at(-12, -10, box(-1, -20, 2, 20, '#8A5A3C') + path('M1,-20 L14,-15 L1,-10Z', '#F2C94C')) + each(3, i => line(`M${-24 + i * 16},1.6 q4,-3 8,0 q4,3 8,0`, '#5AA9F2', 1.6))
const krathong = each(3, i => line(`M${-26 + i * 17},0 q4.4,-3 8.6,0 q4.4,3 8.6,0`, '#5AA9F2', 1.6)) + at(0, -3, oval(0, -2, 19, 5, '#4E9A52') + [-15, -8, 0, 8, 15].map((x, i) => at(x, -4, `<g transform="rotate(${(x * 3).toFixed(0)})">${leaf(-12, pick(['#5FAE62', '#3E8E4B'], i))}</g>`)).join('') + at(0, -5, lotus('#F7A8C4', '#EC5F8B')) + candle(-9, -6, 10, '#FFE08A') + candle(9, -6, 10, '#FFE08A') + at(0, -20, as('jig', flame(0.9))))
const waterFun = path('M-18,-18 L2,-18 L0,0 L-16,0Z', '#46A7F0') + box(-19.4, -20, 23, 3.6, '#8CCBEE', 1.6) + line('M-17,-20 C-17,-34 1,-34 1,-20', '#9A938A', 1.4) + at(8, -30, as('jig', `<g transform="rotate(-12)">${box(-9, -5, 20, 8, '#FF9A2E', 2.4)}${box(-4, -11, 11, 6.4, '#4CC38A', 2.6)}${box(11, -3, 7, 4, '#E5484D', 1)}${path('M-7,3 L0,3 L-2,14 L-8,14Z', '#E5484D')}</g>`)) + at(27, -36, path('M0,-3 Q2.6,0 0,2.4 Q-2.6,0 0,-3Z', '#6CBEF5')) + at(14, -3, flower(5, '#FFFFFF', '#F2C94C'))
const lotusPond = each(3, i => line(`M${-26 + i * 17},-1 q4.4,-3 8.6,0 q4.4,3 8.6,0`, '#5AA9F2', 1.6)) + oval(-13, -3, 10, 2.6, '#4E9A52') + oval(13, -3, 9, 2.4, '#5FAE62') + line('M0,-2 L0,-26 M-13,-4 L-13,-16', '#4E9A52', 1.8) + at(0, -26, as('jig', `<g transform="scale(1.35)">${lotus('#F7A8C4', '#F9C6D8')}</g>`)) + at(-13, -15, lotus('#FFFFFF', '#FBE6EE')) + at(14, -5, candle(0, 0, 8, '#FFE08A'))
const mooncakes = tableTop(46, '#3B4A7A', '#F2C94C') + at(-10, -18, [0, 1, 2].map(i => box(-8 + (i === 2 ? 4 : i ? 8 : 0) - 3, i === 2 ? -13 : -7, 13, 7, '#C97B2E', 2.4) + o(-8 + (i === 2 ? 4 : i ? 8 : 0) + 3.4, i === 2 ? -9.6 : -3.6, 2, '#F0B75C')).join('')) + at(12, -18, as('jig', oval(0, -6, 7, 6, '#FBF7EE') + o(0, -14, 5, '#FBF7EE') + oval(-2.6, -21, 1.8, 5, '#FBF7EE') + oval(2.6, -21, 1.8, 5, '#FBF7EE') + oval(-2.6, -21, 0.8, 3.4, '#F7A8C4') + oval(2.6, -21, 0.8, 3.4, '#F7A8C4') + o(-1.7, -14.4, 0.8, '#26221F') + o(1.7, -14.4, 0.8, '#26221F')))
const sheep = at(0, 0, box(-9, -9, 3, 9, '#4B4540', 1) + box(6, -9, 3, 9, '#4B4540', 1) + [[-9, -15, 7], [-2, -19, 8], [7, -17, 7.4], [0, -12, 8.4], [-8, -11, 5], [9, -11, 5]].map(([x, y, r]) => o(x!, y!, r!, '#FBF7EE', 'stroke="#DDD3C2" stroke-width=".6"')).join('') + at(14, -22, as('jig', oval(0, 0, 5, 6.4, '#4B4540') + oval(-5.4, -2, 3, 1.6, '#4B4540') + oval(5.4, -2, 3, 1.6, '#4B4540') + o(0, -5.4, 4, '#FBF7EE') + o(-1.8, -0.4, 1, '#FFFFFF') + o(1.8, -0.4, 1, '#FFFFFF') + line('M-1.4,3 q1.4,1.2 2.8,0', '#F7A8C4', 0.9)))) + at(9, -14, box(-6, -1, 9, 2.4, '#D93A34', 1) + o(-2, 2.4, 1.8, '#F2C94C'))
const threeCrowns = tableTop(46, '#7B3FA0', '#F2C94C') + [[-14, '#E5484D'], [0, '#4CC38A'], [14, '#5AA9F2']].map(([x, c], i) => at(Number(x), i === 1 ? -26 : -18, (i === 1 ? box(-7, 0, 14, 8, '#C4613A', 1) : '') + as(i === 1 ? 'jig' : 'still', crown(String(c), 0.62)))).join('') + at(0, -52, as('tw', star(5, '#F2C94C', 4, 0.3)))
function crown(gem: string, k = 1) {
  return `<g transform="scale(${k})">${path('M-10,0 L-12,-13 L-5,-6 L0,-15 L5,-6 L12,-13 L10,0Z', '#F2C94C', 'stroke="#C9A227" stroke-width=".8" stroke-linejoin="round"')}${box(-10, -3, 20, 3.4, '#C9A227', 1)}${o(0, -8, 2.2, gem)}${o(-12, -13.6, 1.6, gem)}${o(12, -13.6, 1.6, gem)}</g>`
}
const pretzel = (k = 1) => `<g transform="scale(${k})">${line('M-3,5 C-14,-2 -9,-11 -3,-6 C1,-3 -1,3 -8,6 M3,5 C14,-2 9,-11 3,-6 C-1,-3 1,3 8,6', '#B8722E', 3.6)}${o(-6, -5, 0.8, '#FFFFFF')}${o(6, -5, 0.8, '#FFFFFF')}${o(0, -2, 0.8, '#FFFFFF')}</g>`
const pretzelStand = tableTop(42, '#4B7BD0', '#FFFFFF') + [-17, -5.6, 5.8].map(x => path(`M${x},-14 l5.6,7 l5.6,-7Z`, '#FFFFFF')).join('') + line('M-1,-18 L-1,-60 M-1,-56 L-14,-52 M-1,-56 L12,-52', '#8A5A3C', 2) + at(-13, -42, pretzel(0.8)) + at(11, -42, as('jig', pretzel(0.8))) + at(-1, -26, as('still', heart(2.2, '#C4613A') + `<text y="1.6" text-anchor="middle" font-size="5" font-weight="700" fill="#FFF3C4">♥</text>`))
const harvest = at(-10, 0, pumpkin(1)) + at(12, 0, pumpkin(0.65)) + at(4, -14, as('jig', o(0, -4, 9, '#A0623A') + [-60, -30, 0, 30, 60].map((a, i) => `<g transform="translate(0,-6) rotate(${a})">${oval(0, -12, 4, 9, pick(['#D9572B', '#E8A33D', '#B8452A'], i))}</g>`).join('') + o(0, -4, 7.6, '#8A5A3C') + o(0, -12, 4.4, '#A0623A') + path('M-1.6,-11 L1.6,-11 L0,-8Z', '#F2A33A') + path('M1.4,-10 q2.4,2 0.6,4 q-1.6,-1.4 -0.6,-4Z', '#D93A34') + o(-1.7, -13, 0.8, '#26221F') + o(1.7, -13, 0.8, '#26221F')))
const sunIdol = box(-18, -7, 36, 7, '#B8A58A', 1) + box(-13, -13, 26, 6, '#C9B79B', 1) + box(-8, -19, 16, 6, '#D9C9AE', 1) + at(0, -36, as('jig', each(12, i => `<g transform="rotate(${i * 30})">${path('M-2.6,-11 L0,-19 L2.6,-11Z', '#F2A33A')}</g>`) + o(0, 0, 11, '#F2C94C') + line('M-4,-2 h1.6 M2.6,-2 H4 M-3.4,4 Q0,6.6 3.4,4 M0,-1 v2.6', '#8A4B12', 1.4)))
const flowerSaddle = line('M-14,0 L-9,-56 M14,0 L9,-56', '#8A5A3C', 2.6) + `<circle cy="-34" r="20" fill="#3E8E4B"/>` + as('jig', [22, 15, 8].map((r, k) => each(r > 20 ? 14 : r > 10 ? 9 : 5, i => { const a = (i / (r > 20 ? 14 : r > 10 ? 9 : 5)) * 6.283; return at(Math.cos(a) * r * 0.82, -34 + Math.sin(a) * r * 0.82, flower(3.6, pick(['#EC5FA6', '#FFC53D', '#FFFFFF', '#E5484D', '#8E6FE0'], i + k))) })).join('') + at(0, -34, flower(5, '#FFC53D', '#E5484D')))
const daisies = pot('#C4613A', '#F2C94C') + line('M0,-20 L0,-44 M0,-20 L-12,-36 M0,-20 L12,-36 M0,-20 L-7,-48 M0,-20 L8,-49', '#4E9A52', 1.4) + [[-13, -38], [13, -38], [-7, -49], [8, -50], [0, -42]].map(([x, y], i) => at(x!, y!, as(i === 4 ? 'jig' : 'still', flower(7, '#FFD02E', '#E08A12', 8)))).join('')
const yams = path('M-20,-10 L20,-10 L15,0 L-15,0Z', '#C99355') + line('M-18,-6 H18 M-8,-10 L-6,0 M6,-10 L4,0', '#A06B46', 1) + [[-12, -13, -20], [0, -14, 12], [12, -13, -8], [-5, -20, 24], [7, -20, -26]].map(([x, y, a], i) => `<g transform="translate(${x},${y}) rotate(${a})">${oval(0, 0, 9, 4.6, pick(['#8A5A3C', '#A06B46', '#7A4A33'], i))}${line('M-4,-1 h2 M1,1 h3', '#C9A07A', 0.8)}</g>`).join('') + at(1, -28, as('jig', `<g transform="rotate(8)">${oval(0, 0, 9, 4.6, '#A06B46')}${path('M4,-4 a9,4.6 0 0 1 0,8Z', '#FBF1DC')}</g>`))
const umbrella = line('M0,0 L0,-50', '#C9A227', 2.2) + at(0, -46, as('jig', path('M-24,8 Q-20,-14 0,-16 Q20,-14 24,8 Q18,4 12,8 Q6,4 0,8 Q-6,4 -12,8 Q-18,4 -24,8Z', '#8E3FA8') + path('M-12,8 Q-10,-10 0,-16 Q10,-10 12,8 Q6,4 0,8 Q-6,4 -12,8Z', '#E5484D') + line('M-24,8 q3,5 6,-1 M-12,8 q3,5 6,-1 M0,8 q3,5 6,-1 M12,8 q3,5 6,-1', '#F2C94C', 1.6) + o(0, -17, 2.6, '#F2C94C')))
const wattleTree = vase('#46A7A0') + line('M0,-14 Q-8,-30 -14,-46 M0,-14 Q0,-34 2,-54 M0,-14 Q8,-30 16,-44', '#6F8F5C', 1.6) + as('jig', each(24, i => o(-17 + scatter(i, 4) * 36, -26 - scatter(i, 6) * 32, 2.2 + scatter(i, 8) * 1.2, pick(['#FFD02E', '#F7B733', '#FFE066'], i))))
const giftStack = (a: string, b: string, c: string) => at(-9, 0, gift(20, 15, a, '#F2C94C')) + at(11, 0, gift(15, 11, b, '#FFFFFF')) + at(-7, -18, as('jig', gift(13, 10, c, '#F2C94C')))
const rockets = box(-15, -10, 30, 10, '#A06B46', 1.6) + line('M-15,-6.6 H15', '#8A5A3C', 1.2) + [[-9, -28, '#E5484D'], [0, -38, '#3E9BE0'], [9, -31, '#F2A33A']].map(([x, y, c], i) => line(`M${x},-10 L${x},${y}`, '#C9B79B', 1.4) + at(Number(x), Number(y), as(i === 1 ? 'jig' : 'still', box(-3.4, -13, 6.8, 14, String(c), 1) + path('M-4.6,-13 L0,-20 L4.6,-13Z', '#F2C94C') + line('M-3.4,-9 L3.4,-6 M-3.4,-4 L3.4,-1', '#FFFFFF', 1.3)))).join('')
const constellation = path('M-22,0 Q-10,-20 2,-9 Q10,-24 24,0Z', '#4F6B7A') + path('M-22,0 Q-12,-10 0,-5 Q12,-14 24,0Z', '#3E8E5B') + at(0, -44, as('jig', [[0, 0, 4], [-9, -4, 2.6], [-6, 6, 2.4], [5, -8, 2.6], [10, -1, 2.4], [6, 8, 2.8], [-13, 3, 2.2], [-1, -11, 2.2], [14, 6, 2.2]].map(([x, y, r], i) => at(x!, y!, as(`tw tw${i % 3}`, star(r! + 1, i ? '#8FC7F2' : '#F2C94C', 4, 0.34)))).join('')))
const lanternDrum = at(-9, 0, drum('#8A5A3C', '#F2C94C')) + at(13, 0, `<g transform="scale(.7)">${drum('#C4613A', '#4CC38A')}</g>`) + at(-9, -30, as('jig', `<g transform="rotate(35)">${box(-1.2, -14, 2.4, 14, '#C9A07A', 1)}${o(0, -14, 2.8, '#E5484D')}</g><g transform="rotate(-35)">${box(-1.2, -14, 2.4, 14, '#C9A07A', 1)}${o(0, -14, 2.8, '#3E9BE0')}</g>`))
const flagPole = (field: string) => line('M-8,0 L-8,-62', '#9A938A', 2) + o(-8, -63, 2, '#F2C94C') + at(-7, -61, as('jig', field)) + box(-14, -3, 12, 3, '#8A8278', 1)
const mapleTree = path('M-3,0 L-2,-22 L3,-22 L4,0Z', '#8A5A3C') + as('jig', [[-11, -30, 11], [11, -30, 11], [0, -42, 13], [0, -27, 11]].map(([x, y, r], i) => o(x!, y!, r!, pick(['#D93A34', '#E5542F', '#C9372C'], i))).join('')) + at(0, -46, path('M0,-9 L2,-5 L6,-6 L5,-1 L9,1 L4,4 L5,7 L0,5.6 L-5,7 L-4,4 L-9,1 L-5,-1 L-6,-6 L-2,-5Z', '#FFFFFF'))

// ---- small pieces by the desk ---------------------------------------------

const cocoa = box(-7, -14, 14, 14, '#D93A34', 3) + line('M7,-11 q5.5,0 5.5,4 q0,4 -5.5,4', '#B8302B', 2.2) + oval(0, -13.4, 5.6, 1.6, '#6B4226') + o(-2, -14.4, 1.8, '#FFFFFF') + o(2, -14.2, 1.8, '#FFFFFF') + line('M3,-14 L6,-24 q2,-4 4,0', '#FFFFFF', 2) + line('M4.2,-18 l1.6,.6 M5.4,-22 l1.6,.4', '#E5484D', 1.4)
const teaGlass = path('M-5,-15 Q-7,-10 -4,-7 Q-7,-3 -5,0 L5,0 Q7,-3 4,-7 Q7,-10 5,-15Z', '#C9562E', 'opacity=".85"') + line('M-5,-15 H5', '#F2C94C', 1.4) + oval(0, 0.4, 9, 2, '#D9B23A')
const bowlOf = (bowl: string, fill: (i: number) => string, count = 5) => each(count, i => at(-8 + (16 / (count - 1)) * i, -9 - (i % 2) * 2.4, fill(i))) + path('M-12,-9 L12,-9 Q10,0 4,0 L-4,0 Q-10,0 -12,-9Z', bowl)
const plateOf = (body: string) => oval(0, -1.4, 13, 2.4, '#E9E2D2', 'stroke="#CFC4AF" stroke-width=".7"') + body
const sideDiyas = at(-9, 0, diya(0.8)) + at(9, 0, diya(0.8)) + at(0, 0, diya(1))
const envelopes = `<g transform="rotate(-10)">${box(-10, -19, 11, 17, '#D93A34', 1.2)}${o(-4.4, -11, 2.8, '#F2C94C')}</g><g transform="rotate(9)">${box(0, -18, 11, 17, '#C9302B', 1.2)}${o(5.4, -10, 2.8, '#F2C94C')}</g>`
const champagneCider = path('M-4,0 L-4,-14 Q-4,-18 -2,-21 L-2,-27 L2,-27 L2,-21 Q4,-18 4,-14 L4,0Z', '#3E7A55') + box(-4, -12, 8, 6, '#F2C94C', 0.6) + box(-2.6, -29, 5.2, 5, '#F2C94C', 1) + [10, -11].map(x => at(x, 0, path('M-3,-16 L3,-16 L1.6,-7 L-1.6,-7Z', '#F7DE8D', 'opacity=".9"') + line('M0,-7 V-1 M-3,-0.6 H3', '#9FB4BF', 1.2))).join('')
const grapes = plateOf(each(12, i => o(-6 + (i % 4) * 4, -4 - Math.floor(i / 4) * 3.6, 2.4, pick(['#9BC25A', '#86B04A'], i))) + line('M0,-13 l1,-4', '#8A6A3C', 1.4))

// ---- on the pet -----------------------------------------------------------

const cap = (cloth: string, fur: string, pom = fur) =>
  path('M13,1 C15,-12 34,-18 47,-10 C52,-7 55,-3 57,2 C52,-2 48,-2 46,1Z', cloth) + box(11, -2, 38, 5, fur, 2.5) + o(57, 2.6, 3.6, pom)
const HATS = {
  santa: cap('#D8343A', '#FFFFFF'),
  frost: cap('#4B7BD0', '#FFFFFF'),
  elf: path('M12,1 L22,-20 Q26,-26 32,-20 L48,1Z', '#3E9B4F') + path('M12,1 l5,5 l5,-5 l5,5 l5,-5 l5,5 l5,-5 l3,3 l3,-3Z', '#D8343A') + o(27, -23, 3, '#F2C94C'),
  ushanka: box(12, -13, 36, 14, '#A08573', 6) + box(8, -5, 44, 7, '#D3BEAC', 3.4) + box(5, -2, 7, 15, '#D3BEAC', 3.4) + box(48, -2, 7, 15, '#D3BEAC', 3.4) + at(30, -6.4, star(3.6, '#E5484D')),
  party: `<g transform="rotate(-8 30 0)">${path('M21,1.6 L30,-19 L39,1.6Z', '#3E6BE0')}${o(28, -4, 1.4, '#FFD166')}${o(33, -6, 1.4, '#FF7AA8')}${o(29.6, -11, 1.4, '#FFFFFF')}${at(30, -20, star(4.4, '#F2C94C'))}</g>`,
  topper: oval(30, 0.6, 22, 3, '#4F55A8') + box(17, -18, 26, 18, '#5D64BE', 2) + box(17, -6, 26, 4, '#F2C94C') + at(30, -11, star(4, '#F2C94C')) + o(21, -14, 1, '#FFFFFF') + o(39, -13, 1, '#FFFFFF'),
  luck: oval(30, 0.6, 22, 3, '#2F8A44') + box(17, -17, 26, 17, '#3E9B4F', 2) + box(17, -5, 26, 4, '#26221F') + box(26, -6, 8, 6, 'none', 1, 'stroke="#F2C94C" stroke-width="1.8"'),
  witch: oval(30, 0.8, 25, 3.8, '#644F98') + path('M17,0 C22,-10 24,-18 34,-24 L38,-21 C35,-16 40,-8 43,0Z', '#7A62B3') + box(18, -4.6, 24.4, 4, '#F08C2E') + box(27, -5.6, 6, 6, 'none', 1, 'stroke="#FFD166" stroke-width="1.5"'),
  bunny: oval(20, -12, 4.4, 12, '#FFFFFF', 'stroke="#E3D9CC" stroke-width=".7"') + oval(20, -11, 2, 8.4, '#F7A8C4') + `<g transform="rotate(12 40 0)">${oval(40, -12, 4.4, 12, '#FFFFFF', 'stroke="#E3D9CC" stroke-width=".7"')}${oval(40, -11, 2, 8.4, '#F7A8C4')}</g>` + box(12, -1.6, 36, 3, '#F7A8C4', 1.5),
  straw: oval(30, 0.8, 26, 3.8, '#D9A441') + path('M17,0 Q18,-13 30,-13 Q42,-13 43,0Z', '#E8BE63') + box(17, -4.4, 26, 4, '#D93A34') + line('M20,-9 h20 M10,1 h40', '#C98E2B', 0.8),
  sombrero: oval(30, 0.6, 29, 4.6, '#C97B1A') + path('M18,0 Q21,-18 30,-18 Q39,-18 42,0Z', '#E3A93A') + line('M19,-4 l3,-3 l3,3 l3,-3 l3,3 l3,-3 l3,3 l3,-3', '#D93A34', 1.6) + each(8, i => o(5 + i * 7.1, 1.4, 1.2, pick(RAINBOW, i))),
  crown: at(30, 1, crown('#E5484D', 1.25)),
  candles: each(9, i => at(12 + i * 4.5, -0.4, garlandLeaves(0, -2, pick(['#3E8E4B', '#4FA35C'], i)))) + [16, 23, 30, 37, 44].map(x => candle(x, -2, 7, '#FFFDF6', 0.65)).join(''),
  antlers: [-1, 1].map(d => at(30 + d * 12, -1, `<g transform="scale(${d},1)">${line('M0,0 C2,-8 8,-10 8,-18 M4,-8 C9,-8 12,-10 13,-13 M1,-5 C-2,-8 -2,-11 -1,-14', '#9A6B48', 2.6)}</g>`)).join('') + box(13, -1.6, 34, 3, '#D8343A', 1.5),
  moon: box(12, -1.6, 36, 3, '#3F7E74', 1.5) + line('M20,-1 L16,-11 M40,-1 L44,-11', '#C9A227', 1.2) + at(15, -16, crescent(5.4)) + at(45, -15, star(5, '#F2C94C')),
  shades: box(12, -5.4, 15, 8, '#FFFFFF', 3) + box(33, -5.4, 15, 8, '#FFFFFF', 3) + box(13.4, -4, 12.2, 5.2, '#3E7FD0', 2) + box(34.4, -4, 12.2, 5.2, '#3E7FD0', 2) + line('M27,-2.6 h6 M12,-2 h-2 M48,-2 h2', '#FFFFFF', 2) + line('M16,-3 l2.6,3 M37,-3 l2.6,3', '#A9D0FA', 1.3),
  mask: path('M9,3 Q30,9 51,3 Q54,16 43,17 Q34,17 30,11.6 Q26,17 17,17 Q6,16 9,3Z M11.4,9 a6,5.6 0 1 0 12,0 a6,5.6 0 1 0 -12,0Z M36.6,9 a6,5.6 0 1 0 12,0 a6,5.6 0 1 0 -12,0Z', '#8E3FA8', 'fill-rule="evenodd" stroke="#F2C94C" stroke-width="1"') + [-34, -12, 12, 34].map((a, i) => `<g transform="translate(30,4) rotate(${a})">${oval(0, -15, 3.4, 10, pick(['#EC5FA6', '#4CC38A', '#FFC53D', '#46A7F0'], i))}${line('M0,-6 L0,-23', '#FFFFFF', 0.6)}</g>`).join(''),
  feathers: box(12, -2.4, 36, 4.4, '#D93A34', 1.6) + line('M14,-0.2 l3,-1.6 l3,1.6 l3,-1.6 l3,1.6 l3,-1.6 l3,1.6 l3,-1.6 l3,1.6 l3,-1.6 l3,1.6 l2,-1', '#F2C94C', 1) + at(30, -10, o(0, 0, 6, '#F2C94C') + each(8, i => `<g transform="rotate(${i * 45})">${path('M-1.6,-6 L0,-10 L1.6,-6Z', '#F2A33A')}</g>`)),
  flowers: (colors: readonly string[], core = '#FFD166') => each(7, i => garlandLeaves(12 + i * 6, -1, '#5FAE62')) + each(6, i => at(12.6 + i * 7, -1.6 - (i % 2) * 1.4, flower(4.6, pick(colors, i), core))),
  acorn: path('M10,1 Q12,-14 30,-15 Q48,-14 50,1 Q30,5 10,1Z', '#A8703F') + line('M16,-6 q4,3 7,0 q4,3 7,0 q4,3 7,0 q4,3 7,0 M20,-11 q5,3 10,0 q5,3 10,0 M12,-1 q4,3 9,0.6 q4,3 9,0 q4,3 9,-0.6 q4,2 9,-0', '#8A5730', 1.1) + line('M30,-15 q0,-5 4,-7', '#8A5730', 2.6) + at(39, -14, `<g transform="rotate(-50)">${leaf(9, '#D9572B')}</g>`),
} as const

const mala = (colors: readonly string[], r = 3) =>
  each(11, i => {
    const s = i / 10

    return at(11 + s * 38, 18.6 + 40 * s * (1 - s) * 0.95, marigold(r, pick(colors, i)))
  })
const lei = (colors: readonly string[]) => each(9, i => at(11.6 + i * 4.6, 18.8 + 38 * (i / 8) * (1 - i / 8), flower(3.8, pick(colors, i))))
const scarf = (a: string, b: string) => path('M10,19.6 Q30,25 50,19.6 L50,24.4 Q30,30 10,24.4Z', a) + path('M37,24 L45,23 L47,37 L39,38Z', a) + line('M16,21.2 l0,4.6 M24,22.6 l0,4.8 M32,22.8 l0,4.8 M38.4,30 l7.4,-0.8 M39,34 l7.4,-0.8', b, 1.7)
const bow = (color: string) => path('M30,23 L21,18.6 L21,27.4Z M30,23 L39,18.6 L39,27.4Z', color) + o(30, 23, 2.4, color, 'stroke="#FFFFFF" stroke-width=".7"')
const ribbonTie = path('M10,20 Q30,26 50,20 L50,23 Q30,29 10,23Z', '#D93A34') + at(30, 25.6, o(0, 0, 4.4, '#F2C94C') + o(0, 0, 2.6, '#E5484D') + o(0, 0, 1, '#FFFFFF') + line('M-3,4 l-2,5 M3,4 l2,5', '#F2C94C', 1.4))
const colorSplash = [[17, 24, 5, '#EC5FA6'], [43, 6, 4.6, '#46A7F0'], [40, 25, 5.4, '#FFC53D'], [14, 4.6, 3.6, '#4CC38A'], [30, 27, 3.6, '#8E6FE0'], [31, 3.4, 3, '#F0642B']]
  .map(([x, y, r, c]) => at(Number(x), Number(y), `<g opacity=".85">${o(0, 0, Number(r) * 0.8, String(c))}${each(5, i => o(Math.cos(i * 1.26 + Number(x)) * Number(r) * 0.8, Math.sin(i * 1.26 + Number(x)) * Number(r) * 0.8, Number(r) * 0.32, String(c)))}</g>`))
  .join('')

// ---- to eat ---------------------------------------------------------------

const TREATS = {
  gingerbread: path('M0,-9 a3.6,3.6 0 0 1 2.6,6 L8,-3 a2.2,2.2 0 0 1 0,4.4 L3.6,1.6 L6,7 a2.2,2.2 0 0 1 -4,1.6 L0,4.6 L-2,8.6 a2.2,2.2 0 0 1 -4,-1.6 L-3.6,1.6 L-8,1.4 a2.2,2.2 0 0 1 0,-4.4 L-2.6,-3 a3.6,3.6 0 0 1 2.6,-6Z', '#B8722E') + o(-1.2, -6, 0.6, '#FFFFFF') + o(1.2, -6, 0.6, '#FFFFFF') + line('M-1.3,-4 q1.3,1 2.6,0 M-7,-0.8 h1.6 M5.4,-0.8 h1.6', '#FFFFFF', 0.8) + o(0, -0.6, 0.8, '#E5484D') + o(0, 2, 0.8, '#4CC38A'),
  laddoo: o(0, 0, 7.4, '#F2A33A') + each(9, i => o(Math.cos(i * 0.7) * 5 * scatter(i), Math.sin(i * 0.7) * 5, 0.9, pick(['#D9822B', '#FFD27A'], i))) + o(2, -3, 1, '#5FAE62'),
  modak: path('M0,-9 C3,-4 8,-1 7,4 Q6,7.6 0,7.6 Q-6,7.6 -7,4 C-8,-1 -3,-4 0,-9Z', '#FFF6E3', 'stroke="#D9C39A" stroke-width=".8"') + line('M0,-8 V7 M-1,-6 Q-5,1 -3.6,7 M1,-6 Q5,1 3.6,7', '#E3CFA6', 0.9),
  mooncake: box(-8, -6, 16, 13, '#C97B2E', 4) + o(0, 0.4, 5, '#E09A48') + flower(4, '#C97B2E', '#E09A48'),
  dumpling: path('M-9,4 Q-8,-6 0,-7 Q8,-6 9,4 Q0,8 -9,4Z', '#FBF1DC', 'stroke="#D9C39A" stroke-width=".8"') + line('M-6,-3 q1.4,2.6 3,0 q1.4,2.6 3,0 q1.4,2.6 3,0 q1.4,2.6 3,0', '#D9C39A', 1),
  dango: line('M0,-10 V11', '#A06B46', 1.6) + o(0, -6.4, 3.7, '#F7A8C4') + o(0, 0, 3.7, '#FFFDF6', 'stroke="#E3D9CC" stroke-width=".6"') + o(0, 6.4, 3.7, '#9BCB7A'),
  zongzi: path('M0,-9 L9,7 L-9,7Z', '#4E8A4A', 'stroke-linejoin="round" stroke="#4E8A4A" stroke-width="2"') + line('M-6,1 L6,1 M-3,-4 L6,7 M3,-4 L-6,7', '#E3CFA6', 1),
  cake: path('M-8,7 L-8,-2 L8,-5 L8,7Z', '#FFF6E3') + path('M-8,-2 L8,-5 L8,-2 L-8,1Z', '#FFFFFF') + line('M-8,3.4 L8,2', '#F7899F', 1.6) + o(2, -7, 3, '#E5484D') + path('M0,-9.6 h4 l-2,1.6Z', '#4E9A52'),
  panettone: path('M-7,8 L-6,-1 L6,-1 L7,8Z', '#D9A15C') + path('M-8,-1 Q-8,-9 0,-9 Q8,-9 8,-1Z', '#A8652E') + o(-3, -4, 1, '#E5484D') + o(2, -6, 1, '#4CC38A') + o(4, -3, 1, '#F2C94C') + line('M-3,0 V7 M3,0 V7', '#C48A45', 0.8),
  maamoul: o(0, 0, 7.6, '#E3BC82') + flower(5.4, '#C99A5B', '#A9763E', 8),
  eggTreat: at(0, 1.4, egg(1.2, '#F7A8C4', '#FFFFFF')),
  pancakes: each(4, i => oval(0, 5 - i * 3.4, 9, 2.6, i % 2 ? '#F0B75C' : '#D98F38')) + box(-2.6, -8.4, 5.2, 3.2, '#FFE9A8', 1),
  donut: o(0, 0, 8, '#C98B4E') + o(0, -0.6, 7, '#FBF7EE') + o(0, 0, 2.6, '#D93A34') + each(6, i => o(Math.cos(i) * 5, Math.sin(i) * 5, 0.6, '#E3D5C0')),
  hamantash: path('M0,-9 L9,7 L-9,7Z', '#D9A15C', 'stroke-linejoin="round" stroke="#C48A45" stroke-width="2"') + path('M0,-3 L4,4 L-4,4Z', '#7A2E4A'),
  mango: path('M-8,2 C-8,-6 0,-10 6,-6 C11,-2 7,8 -1,7.4 C-5,7.4 -8,6 -8,2Z', '#FFB224') + path('M-2,-6 C2,-9 7,-5 7,-1 C5,-4 1,-6 -2,-6Z', '#F0642B') + line('M5,-7 l2,-3', '#5E7F38', 1.4),
  bun: o(0, 0, 8, '#C98B4E') + line('M0,0 q3,-3 0,-4 q-5,0 -4,5 q3,5 8,1 q3,-7 -3,-9', '#8A5A2E', 1.8) + each(6, i => box(-5 + i * 2, -4 + (i % 3) * 3, 1.2, 1.2, '#FFFFFF')),
  chocolate: at(0, 1, heart(2.1, '#7A3B22') + line('M-5,-4 L4,3 M-1,-5 L6,0', '#A85A38', 1)),
  shamrock: at(0, 1, `<g transform="scale(1.1)">${clover(2, '#6FBF73')}</g>`),
  corn: path('M0,-9 C5,-5 5,4 0,8 C-5,4 -5,-5 0,-9Z', '#F7CB45') + each(9, i => o(-2 + (i % 3) * 2, -5 + Math.floor(i / 3) * 3.4, 0.9, '#E0A82A')) + path('M0,9 C-9,5 -7,-2 -4,-3 C-5,3 -3,6 0,9Z M0,9 C9,5 7,-2 4,-3 C5,3 3,6 0,9Z', '#5FAE62'),
  candyCorn: path('M0,-9 L7,7 Q0,9.4 -7,7Z', '#F2C94C') + path('M0,-9 L4.8,2 L-4.8,2Z', '#F08C2E') + path('M0,-9 L2.4,-3.6 L-2.4,-3.6Z', '#FFFFFF'),
  panDeMuerto: o(0, 0, 8, '#D9A15C') + line('M-6,-5 L6,5 M6,-5 L-6,5', '#C07F3A', 3) + o(0, 0, 2.6, '#E3B06C') + each(8, i => o(Math.cos(i * 0.8) * 5.6, Math.sin(i * 0.8) * 5.6, 0.6, '#FFFFFF')),
  pie: path('M-9,4 L0,-8 L9,4Z', '#D9782E') + box(-10, 3.4, 20, 4, '#C99355', 2) + o(0, -1, 2.6, '#FFFFFF'),
  rosca: `<circle r="6.4" fill="none" stroke="#D9A15C" stroke-width="5"/>` + each(8, i => at(Math.cos(i * 0.785) * 6.4, Math.sin(i * 0.785) * 6.4, box(-1.6, -1, 3.2, 2, pick(['#E5484D', '#4CC38A', '#FFFFFF', '#F2C94C'], i), 0.6))),
  tamal: path('M-6,8 L-5,-6 Q0,-11 5,-6 L6,8Z', '#E3CF8E') + box(-3.6, -4, 7.2, 10, '#FFF3C4', 2) + line('M-6,1 H6', '#A06B46', 1.4),
  empanada: path('M-9,3 A9,9 0 0 1 9,3Z', '#D9A15C') + line('M-9,3 q1.5,3 3,0 q1.5,3 3,0 q1.5,3 3,0 q1.5,3 3,0 q1.5,3 3,0 q1.5,3 3,0', '#C07F3A', 1.6),
  watermelon: path('M-9,-3 H9 A9,9 0 0 1 -9,-3Z', '#4E9A52') + path('M-7.4,-3 H7.4 A7.4,7.4 0 0 1 -7.4,-3Z', '#F0525A') + o(-3, 0, 0.8, '#26221F') + o(0, 1.6, 0.8, '#26221F') + o(3, 0, 0.8, '#26221F'),
  pavlova: path('M-9,5 Q-8,-2 0,-2 Q8,-2 9,5 Q0,8 -9,5Z', '#FFFDF6', 'stroke="#E3D9CC" stroke-width=".7"') + o(-4, -3, 2.4, '#E5484D') + o(0, -4.4, 2.4, '#7FB84C') + o(4, -3, 2.4, '#E5484D') + o(1.6, -2, 1.4, '#4B5FA8'),
  lucky: o(0, 0, 8, '#FF9A2E') + o(-2.6, -2.6, 1.8, '#FFC27A') + line('M0,-8 l1,-2', '#5E7F38', 1.6) + path('M1,-9 q4,-2 6,0 q-3,2.4 -6,0Z', '#4E9A52'),
  crayfish: path('M-5,8 Q-7,0 0,-5 Q7,0 5,8 L2,5 L0,9 L-2,5Z', '#E5484D') + line('M-3,-3 L-8,-8 M3,-3 L8,-8', '#C9372C', 1.8) + o(-8, -9, 2.2, '#E5484D') + o(8, -9, 2.2, '#E5484D') + line('M-4,1 H4 M-4.6,4 H4.6', '#B8302B', 1),
  yam: `<g transform="rotate(-18)">${oval(0, 0, 10, 5.4, '#A06B46')}${path('M4,-5 a10,5.4 0 0 1 0,10Z', '#FBF1DC')}${line('M-6,-1 h2 M-2,2 h2', '#C9A07A', 0.8)}</g>`,
  bread: oval(0, 1, 9.4, 6.6, '#D9A15C') + line('M-5,-2 L-2,3 M-0.6,-3.4 L2.4,2 M4,-3 L6,1', '#B8772F', 1.4),
  kulich: path('M-6,8 L-6,-3 L6,-3 L6,8Z', '#C98B4E') + path('M-7,-3 Q-7,-9 0,-9 Q7,-9 7,-3 q-2,4 -3.4,0.6 q-1.6,4 -3.6,0 q-2,4.4 -3.6,-0.4 q-2,3 -3.4,-0.2Z', '#FFFFFF') + each(5, i => box(-4 + i * 2, -7 + (i % 2) * 2, 1.2, 1.8, pick(RAINBOW, i), 0.5)),
  sBun: line('M5,-5 C-2,-10 -7,-3 0,0 C7,3 2,10 -5,5', '#E3A93A', 4.6) + o(4, -4.6, 1.2, '#5A2E1E') + o(-4, 4.6, 1.2, '#5A2E1E'),
  popsicle: box(-4.4, -10, 8.8, 14, '#E5484D', 4) + box(-4.4, -4, 8.8, 4, '#FFFFFF') + path('M-4.4,0 h8.8 v2 a4,2 0 0 1 -8.8,0Z', '#3E6BE0') + box(-1.2, 4, 2.4, 6, '#D9B07A', 1),
  sweetBox: box(-8, -4, 16, 10, '#D93A34', 1.4) + o(-4, -4, 3.4, '#F2A33A') + o(1, -5, 3.4, '#FFF3C4') + box(3.6, -8, 5, 5, '#9BCB7A', 1),
  sugarcane: `<g transform="rotate(35)">${box(-2.6, -11, 5.2, 22, '#9BB85A', 1.4)}${line('M-2.6,-5 h5.2 M-2.6,1 h5.2 M-2.6,7 h5.2', '#6F8F3C', 1.2)}</g><g transform="rotate(-30)">${box(-2.6, -11, 5.2, 22, '#B3C96B', 1.4)}${line('M-2.6,-5 h5.2 M-2.6,1 h5.2 M-2.6,7 h5.2', '#6F8F3C', 1.2)}</g>`,
  ketupat: `<g transform="rotate(45)">${box(-7, -7, 14, 14, '#7FB84C', 1)}${each(3, i => box(-7 + i * 5, -7, 2.4, 14, '#5E9A3A') + box(-7, -4.6 + i * 5, 14, 1.4, '#A6D279'))}</g>` + line('M0,9 v4', '#5E9A3A', 1.4),
} as const

// ---- the looks ------------------------------------------------------------

const bits = (colors: readonly string[]) => colors.map(soft).map((c, i) => (i % 2 ? o(0, 0, 2.4, c) : box(-2, -3, 4, 6, c, 1)))
const RED_BED = ['#C9464A', '#E58387', '#A8363B'] as const
const GREEN_BED = ['#4C9A63', '#86C598', '#3B7C4E'] as const
const GOLD_BED = ['#D9A23A', '#F2CF7E', '#B5822A'] as const
const PURPLE_BED = ['#8A63C9', '#B79CE5', '#6C4AA6'] as const
const PINK_BED = ['#DD6F9B', '#F2ABC6', '#B95580'] as const
const BLUE_BED = ['#4F7FD0', '#92B4EC', '#3C65AB'] as const
const TEAL_BED = ['#3E9C97', '#83CCC7', '#2E7B77'] as const
const ORANGE_BED = ['#E07F3A', '#F5B585', '#B9622A'] as const

const christmas: Look = {
  hang: lights(['#FF5D5D', '#FFD166', '#4CC38A', '#5AA9F2']),
  air: snow,
  floor: giftsRow(['#D93A34', '#3E9B4F', '#3E6BE0']),
  corner: xmasTree + pops(star(7, '#FFF3C4')),
  side: cocoa,
  hat: HATS.santa,
  treat: TREATS.gingerbread,
  burst: [star(4.4, '#F2C94C'), o(0, 0, 2.4, '#D93A34'), o(0, 0, 2.2, '#3E9B4F'), ...bits(['#FFFFFF', '#5AA9F2'])],
  rug: '#D93A34',
  bed: GREEN_BED,
}
const newYear: Look = {
  hang: goldStars,
  sky: fireworks(),
  air: confetti(),
  corner: rockets + pops(firework('#FFC53D', 9), 0, -66),
  side: champagneCider,
  hat: HATS.party,
  neck: bow('#3E6BE0'),
  treat: TREATS.cake,
  burst: bits(RAINBOW),
  rug: '#8E6FE0',
  bed: PURPLE_BED,
}
const diwali: Look = {
  hang: toran,
  sky: fireworks(['#FFC53D', '#FF7A2E', '#EC5FA6', '#FFE27A', '#4CC38A']),
  floor: onFloor(() => diya(0.9), [0.3, 0.38, 0.62, 0.7]),
  corner: diyaStand + pops(firework('#FFC53D', 9), 0, -62),
  side: sideDiyas,
  neck: mala(['#F5A623', '#F07B1D']),
  treat: TREATS.laddoo,
  burst: [star(4.4, '#FFC53D', 4, 0.35), marigold(3), star(4, '#EC5FA6', 4, 0.35), o(0, 0, 2, '#FFE27A')],
  rug: '#EC5FA6',
  bed: ORANGE_BED,
}
const eid: Look = {
  hang: hung(i => fanous(pick(['#4CC38A', '#FFB224', '#5AA9F2', '#EC5FA6'], i)), [6, 13, 9], 92, '#B8892B'),
  sky: crescentSky,
  corner: fanousBig + pops(star(7, '#F2C94C'), 0, -60),
  side: at(-9, 0, teaGlass) + at(12, 0, `<g transform="scale(.86)">${plateOf([-6, 0, 6].map(x => at(x, -5, `<g transform="scale(.5)">${TREATS.maamoul}</g>`)).join(''))}</g>`),
  hat: HATS.moon,
  treat: TREATS.maamoul,
  burst: [star(4.4, '#F2C94C'), crescent(4), o(0, 0, 2.2, '#4CC38A'), o(0, 0, 2, '#5AA9F2')],
  rug: '#3E9C97',
  bed: TEAL_BED,
}
const lunarNewYear: Look = {
  hang: redLanterns,
  sky: fireworks(['#FF5D5D', '#FFC53D', '#FF7A2E', '#FFE27A', '#FF5D5D']),
  air: confetti(['#D93A34', '#F2C94C', '#E5542F']),
  corner: kumquat + pops(o(0, 0, 7, '#F2C94C', 'stroke="#C9A227" stroke-width="1"') + box(-2, -2, 4, 4, '#C9A227'), 0, -62),
  side: envelopes,
  neck: scarf('#D93A34', '#F2C94C'),
  treat: TREATS.dumpling,
  burst: [o(0, 0, 3, '#F2C94C', 'stroke="#C9A227" stroke-width=".8"'), box(-2.4, -3.6, 4.8, 7.2, '#D93A34', 0.8), ...bits(['#F2C94C', '#D93A34'])],
  rug: '#D93A34',
  bed: RED_BED,
}
const easter: Look = {
  hang: vines(i => at(0, 6, egg(0.95, pick(['#F7A8C4', '#8CCBEE', '#FFD766', '#A6DB9B'], i), pick(['#FFFFFF', '#E5484D', '#8E6FE0'], i)))),
  air: petals('#F9C6D8', '#FFE08A'),
  floor: eggs,
  corner: eggBasket + pops(flower(7, '#F7A8C4'), 0, -50),
  side: vase('#8CCBEE') + [[-6, -26, '#E5484D'], [0, -31, '#FFC53D'], [6, -26, '#EC5FA6']].map(([x, y, c]) => line(`M0,-14 L${x},${y}`, '#4E9A52', 1.4) + at(Number(x), Number(y), path('M-4,-4 L-2,-1 L0,-5 L2,-1 L4,-4 Q4.6,3 0,3.4 Q-4.6,3 -4,-4Z', String(c)))).join(''),
  hat: HATS.bunny,
  neck: bow('#8CCBEE'),
  treat: TREATS.eggTreat,
  burst: [at(0, 1, egg(0.6, '#F7A8C4', '#FFFFFF')), at(0, 1, egg(0.6, '#8CCBEE', '#FFFFFF')), flower(3.4, '#FFD766', '#F07B1D')],
  rug: '#8CC56B',
  bed: PINK_BED,
}
const midsummerFire: Look = {
  hang: blossoms(['#FFFFFF', '#5AA9F2', '#FFD766']),
  air: sparks,
  corner: bonfire(1.5) + pops(star(5, '#FFC53D', 4, 0.35), 0, -56),
  side: bowlOf('#5AA9F2', () => o(0, 0, 3, '#E5484D') + path('M-1.6,-2.6 h3.2 l-1.6,1.6Z', '#4E9A52')),
  hat: HATS.flowers(['#FFFFFF', '#5AA9F2', '#FFD766']),
  treat: TREATS.bread,
  burst: [flower(3.6, '#FFFFFF'), flower(3.6, '#5AA9F2'), o(0, 0, 2, '#FFB224')],
  rug: '#6FAE5C',
  bed: GREEN_BED,
}
const carnival: Look = {
  hang: streamers(RAINBOW),
  air: confetti(),
  corner: roseMask + pops(star(7, '#FFC53D'), 0, -64),
  side: drum('#46A7F0', '#FFC53D'),
  hat: HATS.mask,
  treat: TREATS.donut,
  burst: bits(RAINBOW),
  rug: '#EC5FA6',
  bed: PURPLE_BED,
}
const bloomDrums: Look = {
  hang: bunting(['#E5484D', '#F2C94C', '#2F9A4B']),
  air: confetti(['#E5484D', '#F2C94C', '#2F9A4B', '#F07B1D']),
  corner: lanternDrum + pops(star(6, '#F2C94C'), 2, -52),
  side: bowlOf('#C4613A', i => o(0, 0, 3, pick(['#FFB224', '#E5484D', '#7FB84C'], i))),
  neck: mala(['#E5484D', '#F2C94C', '#2F9A4B'], 2.4),
  treat: TREATS.mango,
  burst: bits(['#E5484D', '#F2C94C', '#2F9A4B', '#F07B1D']),
  rug: '#F07B1D',
  bed: ORANGE_BED,
}

const LOOKS: Record<string, Look | ((nth: number) => Look)> = {
  'new-year': newYear,
  'new-year-nordic': { ...newYear, air: snow, hat: HATS.topper },
  'new-year-latin': { ...newYear, side: grapes, hang: bunting(['#F2C94C', '#FFFFFF', '#E5484D']), rug: '#F2A33A', bed: GOLD_BED },
  'new-year-russia': {
    ...christmas,
    hang: baubles(['#4B7BD0', '#C9D8F2', '#E5484D']),
    sky: fireworks(['#8FC7F2', '#FFC53D', '#C08BF0', '#8FC7F2', '#FF7AA8']),
    corner: fir((x, y, i) => at(x, y, bauble(2, pick(['#4B7BD0', '#F2C94C', '#E5484D'], i))), star(6, '#E5484D'), ['#2F6F63', '#37806F', '#46957F'], true) + pops(star(7, '#FFF3C4')),
    side: bowlOf('#4B7BD0', () => o(0, 0, 3.6, '#FF9A2E')),
    hat: HATS.frost,
    treat: TREATS.lucky,
    rug: '#4B7BD0',
    bed: BLUE_BED,
  },
  shogatsu: {
    ...newYear,
    hang: hung(i => (i % 2 ? at(0, 3, star(4.6, '#F2C94C')) : box(-3.4, 0, 6.8, 13, '#FFFFFF', 0.6, 'stroke="#D9CFBE" stroke-width=".7"') + o(0, 6.4, 2.2, '#D93A34')), [5, 12, 8], 64, '#C9A227'),
    sky: sunAt(false),
    air: petals('#F7B2CB', '#F2C94C'),
    corner: kadomatsu + pops(o(0, 0, 7, '#D93A34'), 0, -58),
    side: box(-9, -5, 18, 5, '#B9814F', 1) + oval(0, -8.6, 9, 4.2, '#FFFDF6', 'stroke="#DDD3C2" stroke-width=".7"') + oval(0, -14, 6.4, 3.4, '#FFFDF6', 'stroke="#DDD3C2" stroke-width=".7"') + at(0, -20, `<g transform="scale(.5)">${TREATS.lucky}</g>`),
    hat: undefined,
    neck: scarf('#D93A34', '#FFFFFF'),
    treat: TREATS.dango,
    burst: [flower(3.4, '#F7B2CB', '#E5484D'), o(0, 0, 2.6, '#D93A34'), o(0, 0, 2.4, '#F2C94C')],
    rug: '#D93A34',
    bed: RED_BED,
  },
  'old-new-year': { ...christmas, hang: baubles(['#C9D8F2', '#F2C94C', '#4B7BD0']), floor: undefined, corner: samovar + pops(star(6, '#F2C94C'), 0, -56), side: at(0, 0, teaGlass), hat: HATS.ushanka, treat: TREATS.dumpling, rug: '#4B7BD0', bed: BLUE_BED },
  'lunar-new-year': lunarNewYear,
  nowruz: {
    hang: blossoms(['#8E6FE0', '#EC5F8B', '#FFFFFF']),
    air: petals('#F9C6D8', '#FFFFFF'),
    corner: haftSin + pops(flower(7, '#8E6FE0', '#FFD166', 6), 0, -48),
    side: vase('#F4F1EA') + [-5, 0, 5].map((x, i) => line(`M0,-14 L${x},${-26 - (i % 2) * 4}`, '#4E9A52', 1.4) + each(6, k => o(x + (k % 2 ? 1.8 : -1.8), -24 - (i % 2) * 4 - k * 1.6, 1.8, pick(['#8E6FE0', '#A98BEA'], k)))).join(''),
    hat: HATS.flowers(['#EC5F8B', '#FFFFFF', '#8E6FE0']),
    treat: TREATS.maamoul,
    burst: [flower(3.6, '#EC5F8B'), flower(3.6, '#8E6FE0'), `<g transform="rotate(40)">${leaf(7, '#5FAE62')}</g>`],
    rug: '#4CC38A',
    bed: TEAL_BED,
  },
  songkran: {
    hang: blossoms(['#FFFFFF', '#FFD766', '#F7A8C4'], '#F2A33A'),
    sky: sunAt(true),
    air: drops,
    corner: waterFun + pops(path('M0,-9 Q7,1 0,6 Q-7,1 0,-9Z', '#6CBEF5'), 4, -56),
    side: bowlOf('#D9B23A', i => flower(3.6, pick(['#FFFFFF', '#F7A8C4', '#FFD766'], i), '#F2A33A')),
    neck: lei(['#FFFFFF', '#F7A8C4']),
    hat: HATS.shades,
    treat: TREATS.mango,
    burst: [path('M0,-4 Q3.4,0.6 0,3 Q-3.4,0.6 0,-4Z', '#6CBEF5'), path('M0,-3 Q2.6,0.4 0,2.2 Q-2.6,0.4 0,-3Z', '#46A7F0'), flower(3.2, '#FFFFFF')],
    rug: '#46A7F0',
    bed: BLUE_BED,
  },
  enkutatash: {
    hang: blossoms(['#FFD02E', '#FFC21A'], '#E08A12'),
    sky: sunAt(false),
    air: petals('#FFD02E', '#FFE066'),
    floor: onFloor(() => line('M0,0 L0,-8', '#4E9A52', 1.4) + at(0, -9, flower(4.6, '#FFD02E', '#E08A12', 7)), [0.31, 0.37, 0.43, 0.63, 0.7]),
    corner: daisies + pops(flower(8, '#FFE066', '#E08A12', 8), 0, -62),
    side: box(-6, -10, 12, 10, '#7A5A48', 5) + box(-2, -20, 4, 11, '#7A5A48', 1.4) + line('M5,-7 q6,-2 7,-7', '#7A5A48', 2.4) + at(16, 0, box(-3.4, -6, 6.8, 6, '#FBF7EE', 1.6, 'stroke="#D9CFBE" stroke-width=".7"')),
    hat: HATS.flowers(['#FFD02E', '#FFC21A'], '#E08A12'),
    neck: scarf('#FBF7EE', '#2F9A4B'),
    treat: TREATS.bread,
    burst: [flower(4, '#FFD02E', '#E08A12', 7), `<g transform="rotate(30)">${leaf(7, '#5FAE62')}</g>`],
    rug: '#F2C94C',
    bed: GOLD_BED,
  },
  matariki: {
    hang: hung(i => at(0, 4, as(`tw tw${i % 3}`, star(4.6, pick(['#8FC7F2', '#C9B8F5', '#F2C94C'], i), 4, 0.36))), [5, 13, 9, 17], 54, '#6F7F9A'),
    sky: nightStars,
    corner: constellation + pops(star(8, '#F2C94C', 4, 0.34), 0, -64),
    side: bonfire(0.62),
    neck: scarf('#3F5F9A', '#8FC7F2'),
    treat: TREATS.yam,
    burst: [star(4.6, '#8FC7F2', 4, 0.34), star(4, '#F2C94C', 4, 0.34), star(3.4, '#C9B8F5', 4, 0.34)],
    rug: '#4F6BA8',
    bed: BLUE_BED,
  },
  sankranti: {
    hang: toran,
    sky: kites(RAINBOW),
    floor: (width: number) => (width < 540 ? '' : at(width * 0.36, FLOOR, bonfire(0.7))),
    corner: pongalPot + pops(star(6, '#F2C94C', 8, 0.5), 0, -62),
    side: `<g transform="translate(-2,-13)">${TREATS.sugarcane}</g>`,
    neck: mala(['#F5A623', '#F07B1D']),
    treat: TREATS.laddoo,
    burst: [kite('#E5484D', '#FFC53D', 0.45), kite('#46A7F0', '#FFFFFF', 0.45), kite('#4CC38A', '#FFC53D', 0.45)],
    rug: '#F2A33A',
    bed: GOLD_BED,
  },
  holi: {
    hang: bunting(['#EC5FA6', '#FFC53D', '#46A7F0', '#4CC38A', '#8E6FE0']),
    air: drifting('rise', 12, i => o(0, 0, 3 + scatter(i, 3) * 3.4, pick(['#EC5FA6', '#FFC53D', '#46A7F0', '#4CC38A', '#8E6FE0'], i), 'opacity=".55"')),
    corner: colorPots + pops(each(8, i => o(Math.cos(i * 0.785) * 8, Math.sin(i * 0.785) * 8, 3, pick(RAINBOW, i))) + o(0, 0, 5, '#EC5FA6'), 0, -46),
    side: bowlOf('#46A7F0', i => o(0, 0, 3.8, pick(['#EC5FA6', '#4CC38A', '#FFC53D'], i))),
    paint: colorSplash,
    hat: HATS.shades,
    treat: TREATS.empanada,
    burst: ['#EC5FA6', '#FFC53D', '#46A7F0', '#4CC38A', '#8E6FE0'].map(c => o(0, 0, 4, c, 'opacity=".85"')),
    rug: '#8E6FE0',
    bed: PINK_BED,
  },
  baisakhi: { hang: toran, sky: sunAt(false), air: confetti(['#F2C94C', '#F07B1D', '#4CC38A']), corner: wheatDrum + pops(star(6, '#F2C94C', 8, 0.5), -4, -48), side: bowlOf('#D9B23A', () => `<g transform="scale(.5)">${TREATS.laddoo}</g>`), neck: mala(['#F5A623', '#FFC53D']), treat: TREATS.laddoo, burst: [marigold(3), oval(0, 0, 2, 4, '#F2C94C'), ...bits(['#F07B1D', '#4CC38A'])], rug: '#F2A33A', bed: GOLD_BED },
  rakhi: { hang: blossoms(['#EC5FA6', '#F2A33A', '#FFD766']), air: petals('#F7A8C4', '#F2C94C'), corner: thali(at(-9, -4, `<g transform="scale(.5)">${TREATS.laddoo}</g>`) + at(9, -4, diya(0.5)) + at(0, -12, as('jig', o(0, 0, 6, '#F2C94C') + flower(5, '#E5484D', '#FFFFFF', 8) + line('M-6,0 q-6,3 -11,0 M6,0 q6,3 11,0', '#E5484D', 1.8)))) + pops(heart(2, '#E5484D'), 0, -48), side: gift(20, 14, '#EC5FA6', '#F2C94C'), neck: ribbonTie, treat: TREATS.sweetBox, burst: [heart(1.1, '#E5484D'), flower(3.6, '#EC5FA6'), o(0, 0, 2.2, '#F2C94C')], rug: '#EC5FA6', bed: PINK_BED },
  ganesh: { hang: toran, air: petals('#E5484D', '#F5A623'), corner: thali([[-10, -5], [0, -5], [10, -5], [-5, -13], [5, -13]].map(([x, y]) => at(x!, y!, `<g transform="scale(.62)">${TREATS.modak}</g>`)).join('') + at(0, -22, as('jig', `<g transform="scale(.7)">${TREATS.modak}</g>`))) + pops(flower(7, '#E5484D', '#F2C94C'), 0, -56), side: drum('#D9822B', '#D93A34'), floor: onFloor(i => (i % 2 ? diya(0.75) : at(0, -4, marigold(4))), [0.32, 0.38, 0.63, 0.7]), neck: mala(['#E5484D', '#F5A623']), treat: TREATS.modak, burst: [flower(4, '#E5484D', '#F2C94C'), marigold(3), o(0, 0, 2.2, '#EC5FA6')], rug: '#E5484D', bed: ORANGE_BED },
  navratri: { hang: toran, sky: fullMoon, air: petals('#EC5FA6', '#F5A623'), corner: drum('#D93A34', '#F2C94C') + at(0, -34, as('jig', `<g transform="rotate(38)">${box(-1.8, -18, 3.6, 34, '#EC5FA6', 1.4)}${line('M-1.8,-10 h3.6 M-1.8,-2 h3.6 M-1.8,6 h3.6', '#F2C94C', 1.6)}</g><g transform="rotate(-38)">${box(-1.8, -18, 3.6, 34, '#2F9A4B', 1.4)}${line('M-1.8,-10 h3.6 M-1.8,-2 h3.6 M-1.8,6 h3.6', '#F2C94C', 1.6)}</g>`)) + pops(flower(7, '#F2C94C', '#E5484D', 8), 0, -62), side: sideDiyas, neck: mala(['#EC5FA6', '#F5A623']), treat: TREATS.laddoo, burst: [marigold(3), flower(3.6, '#EC5FA6'), star(4, '#F2C94C', 4, 0.35)], rug: '#D93A34', bed: PINK_BED },
  diwali,
  deepavali: { ...diwali, rug: '#8E6FE0', bed: PURPLE_BED },
  ramadan: { ...eid, sky: crescentSky, hat: undefined, neck: scarf('#5C5FA8', '#F2C94C'), rug: '#5C5FA8', bed: PURPLE_BED, side: plateOf([-7, -2.4, 2.4, 7].map((x, i) => oval(x, -4.4 - (i % 2) * 1.6, 2.4, 3.6, '#7A3B22') + line(`M${x - 0.6},${-6 - (i % 2) * 1.6} v2`, '#B87A4E', 0.8)).join('')) },
  eid,
  'hari-raya': { ...eid, hang: hung(i => (i % 2 ? fanous(pick(['#FFB224', '#4CC38A'], i)) : at(0, 9, `<g transform="scale(.82)">${TREATS.ketupat}</g>`)), [5, 11, 8], 76, '#B8892B'), treat: TREATS.ketupat, rug: '#4CC38A', bed: GREEN_BED },
  'eid-adha': { ...eid, corner: sheep + pops(heart(1.8, '#E5484D'), 14, -42), rug: '#6FAE5C', bed: GREEN_BED },
  hanukkah: nth => ({
    hang: bunting(['#4F7FD0', '#FFFFFF', '#92B4EC'], i => (i % 2 ? star(2.6, '#3C65AB', 6, 0.58) : star(2.6, '#FFFFFF', 6, 0.58))),
    sky: nightStars,
    corner: menorahOf(nth) + pops(star(6, '#F2C94C', 6, 0.58), 0, -56),
    side: at(-6, 0, path('M-6,-16 H6 V-6 L0,0 L-6,-6Z', '#4F7FD0') + box(-1.2, -21, 2.4, 5, '#92B4EC', 1) + `<text y="-8" text-anchor="middle" font-size="8" font-weight="700" fill="#FFFFFF">נ</text>`) + at(12, 0, plateOf(each(4, i => o(-6 + i * 4, -3 - (i % 2) * 2, 2.8, '#F2C94C', 'stroke="#C9A227" stroke-width=".6"')))),
    neck: scarf('#4F7FD0', '#FFFFFF'),
    treat: TREATS.donut,
    burst: [star(4.4, '#92B4EC', 6, 0.58), o(0, 0, 2.6, '#F2C94C', 'stroke="#C9A227" stroke-width=".6"'), star(4, '#4F7FD0', 6, 0.58)],
    rug: '#4F7FD0',
    bed: BLUE_BED,
  }),
  purim: { ...carnival, treat: TREATS.hamantash, side: plateOf([-5, 5].map(x => at(x, -6, `<g transform="scale(.6)">${TREATS.hamantash}</g>`)).join('')), hat: HATS.crown, rug: '#8E6FE0' },
  'lantern-festival': { ...lunarNewYear, hang: paperLanterns(['#E5484D', '#F2A33A', '#EC5FA6', '#8E6FE0']), sky: fullMoon, air: undefined, corner: at(0, -38, `<g transform="scale(1.9)">${lantern('#E5542F')}</g>`) + pops(star(6, '#F2C94C'), 0, -58), side: bowlOf('#D93A34', i => o(0, 0, 3.4, pick(['#FFFDF6', '#F9C6D8'], i), 'stroke="#E3D9CC" stroke-width=".6"')) },
  hanami: { hang: blossoms(['#F9C6D8', '#FFFFFF', '#F7B2CB'], '#EC5F8B', '#8A6A54'), air: petals('#F7B2CB', '#FBD6E3'), corner: sakura + pops(flower(8, '#F9C6D8', '#EC5F8B'), 0, -62), side: at(-8, 0, `<g transform="translate(0,-11)">${TREATS.dango}</g>`) + at(9, 0, box(-5, -9, 10, 9, '#6FAE8C', 2) + oval(0, -8.6, 4, 1.2, '#4E8A6A')), hat: HATS.flowers(['#F9C6D8', '#FFFFFF'], '#EC5F8B'), treat: TREATS.dango, burst: [flower(3.8, '#F9C6D8', '#EC5F8B'), oval(0, 0, 2, 3.4, '#F7B2CB')], rug: '#F7A8C4', bed: PINK_BED },
  'dragon-boat': { hang: bunting(['#D93A34', '#F2C94C', '#2F9A4B', '#3E6BE0']), air: drops, corner: dragonBoat + pops(star(6, '#F2C94C'), 0, -46), side: plateOf([-6, 6].map(x => at(x, -8, `<g transform="scale(.7)">${TREATS.zongzi}</g>`)).join('')), neck: scarf('#D93A34', '#F2C94C'), treat: TREATS.zongzi, burst: [path('M0,-4 Q3.4,0.6 0,3 Q-3.4,0.6 0,-4Z', '#6CBEF5'), ...bits(['#D93A34', '#F2C94C', '#2F9A4B'])], rug: '#46A7F0', bed: BLUE_BED },
  tanabata: { hang: strung(i => box(-2.6, 0, 5.2, 13, pick(['#EC5FA6', '#5AA9F2', '#FFC53D', '#8E6FE0', '#4CC38A'], i), 0.6) + line('M0,3 v6', '#FFFFFF', 0.8), { step: 24, sag: 5 }), sky: nightStars, corner: bambooWish + pops(star(7, '#F2C94C'), 4, -66), side: box(-10, -4, 20, 4, '#B9814F', 1) + `<g transform="rotate(-24 0 -8)">${box(-1.4, -22, 2.8, 16, '#C9485B', 1)}${path('M-1.8,-6 L1.8,-6 L0,-1Z', '#8A8278')}</g>` + box(5, -9, 7, 5, '#6E7689', 1), neck: scarf('#5C5FA8', '#F2C94C'), treat: TREATS.watermelon, burst: [star(4.4, '#F2C94C'), star(4, '#8FC7F2'), box(-1.8, -5, 3.6, 10, '#EC5FA6', 0.6)], rug: '#5C5FA8', bed: PURPLE_BED },
  'mid-autumn': { hang: paperLanterns(['#F2A33A', '#E5542F', '#F2C94C']), sky: over(nightStars, fullMoon), corner: mooncakes + pops(star(6, '#F2C94C'), 0, -52), side: at(0, 0, box(-9, -9, 14, 9, '#8A5A3C', 4) + line('M5,-6 q5,-1 6,-5', '#8A5A3C', 2.4) + o(-2, -10, 1.6, '#6B4226')) + at(15, 0, box(-3.4, -5, 6.8, 5, '#FBF7EE', 1.4, 'stroke="#D9CFBE" stroke-width=".7"')), hat: HATS.bunny, treat: TREATS.mooncake, burst: [star(4, '#F2C94C'), o(0, 0, 3, '#F7E3A1'), `<g transform="scale(.4)">${TREATS.mooncake}</g>`], rug: '#3B4A7A', bed: GOLD_BED },
  vesak: { hang: paperLanterns(['#F2C94C', '#F7A8C4', '#8CCBEE', '#FFFFFF']), sky: fullMoon, air: petals('#F7A8C4', '#FFFFFF'), corner: lotusPond + pops(o(0, 0, 6, '#FFF3C4'), 0, -52), side: bowlOf('#D9B23A', i => flower(3.4, pick(['#FFFFFF', '#F7A8C4'], i))), neck: lei(['#FFFFFF', '#F9C6D8']), treat: TREATS.mango, burst: [oval(0, 0, 2.2, 4, '#F7A8C4'), oval(0, 0, 2, 3.6, '#FFFFFF', 'stroke="#F7A8C4" stroke-width=".6"')], rug: '#F2C94C', bed: GOLD_BED },
  'loy-krathong': { hang: blossoms(['#F7A8C4', '#8E6FE0', '#FFFFFF']), sky: over(nightStars, fullMoon), air: rising([path('M-5,-6 Q0,-10 5,-6 L4,4 L-4,4Z', '#FFB95C', 'opacity=".95"') + oval(0, 3, 2.4, 1.4, '#FFF3C4')], 9), corner: krathong + pops(star(6, '#F2C94C'), 0, -46), side: at(0, 0, `<g transform="scale(.6)">${krathong}</g>`), neck: lei(['#F7A8C4', '#8E6FE0']), treat: TREATS.mango, burst: [path('M-4,-5 Q0,-8 4,-5 L3,3 L-3,3Z', '#FFB95C'), oval(0, 0, 2.2, 4, '#F7A8C4')], rug: '#5C5FA8', bed: PURPLE_BED },
  valentine: { hang: strung(i => at(0, 5, heart(1.5, pick(['#E5484D', '#EC5FA6', '#F7899F'], i))), { step: 22 }), air: rising([heart(1.2, '#F7899F'), heart(0.9, '#E5484D')], 9), corner: heartBalloons + pops(heart(2.4, '#E5484D'), 0, -34), side: vase('#F7A8C4') + [[-6, -26], [0, -31], [6, -26]].map(([x, y]) => line(`M0,-14 L${x},${y}`, '#4E9A52', 1.4) + at(x!, y!, o(0, 0, 4, '#D93A34') + line('M-2,0 q2,-3 4,0 q-2,2.6 -3,0', '#A8262B', 1))).join(''), neck: bow('#E5484D'), hat: at(20, -3, `<g transform="rotate(-14)">${heart(1.9, '#EC5FA6')}</g>`), treat: TREATS.chocolate, burst: [heart(1.3, '#E5484D'), heart(1.1, '#EC5FA6'), heart(0.9, '#F7899F')], rug: '#EC5FA6', bed: PINK_BED },
  carnival,
  maslenitsa: { hang: bunting(['#E5484D', '#F2C94C', '#FFFFFF', '#46A7F0']), sky: sunAt(true), air: snow, corner: samovar + pops(star(7, '#F2C94C', 8, 0.5), 0, -58), side: plateOf(at(0, -8, `<g transform="scale(1.1)">${TREATS.pancakes}</g>`)), hat: HATS.ushanka, neck: scarf('#D93A34', '#F2C94C'), treat: TREATS.pancakes, burst: [star(4.4, '#F2C94C', 8, 0.5), oval(0, 0, 4, 1.8, '#F0B75C'), o(0, 0, 2, '#E5484D')], rug: '#F2A33A', bed: RED_BED },
  'st-patrick': { hang: strung(i => at(0, 5, clover(1.3, pick(['#3E9B4F', '#6FBF73'], i))), { step: 24, wire: '#5FAE62' }), air: falling([clover(0.9), clover(0.7, '#6FBF73'), o(0, 0, 1.8, '#F2C94C')]), sky: width => at(width * 0.72, 62, ['#E5484D', '#F2A33A', '#F2D94C', '#4CC38A', '#5AA9F2', '#8E6FE0'].map((c, i) => `<path d="M${-34 + i * 3.4},0 A${34 - i * 3.4},${34 - i * 3.4} 0 0 1 ${34 - i * 3.4},0" fill="none" stroke="${c}" stroke-width="3.6" opacity=".8"/>`).join('')), corner: goldPot + pops(o(0, 0, 7, '#F2C94C', 'stroke="#C9A227" stroke-width="1"'), 0, -34), side: line('M-6,0 Q-14,-14 0,-22 Q8,-10 14,-24 L14,-2 L-6,0Z', '#D9A441', 1.8) + line('M-2,-3 V-19 M3,-3 V-15 M8,-3 V-15 M12,-3 V-20', '#F2C94C', 0.9), hat: HATS.luck, treat: TREATS.shamrock, burst: [clover(1.3), o(0, 0, 3, '#F2C94C', 'stroke="#C9A227" stroke-width=".8"')], rug: '#3E9B4F', bed: GREEN_BED },
  easter,
  pascua: { ...easter, hat: HATS.flowers(['#EC5FA6', '#FFFFFF', '#8E6FE0']), treat: TREATS.bread },
  pask: { ...easter, hang: strung(i => `<g transform="rotate(${i % 2 ? 16 : -16})">${oval(0, 6, 3, 7.4, pick(['#FFC53D', '#EC5FA6', '#4CC38A', '#8E6FE0', '#F0642B'], i))}${line('M0,0 V12', '#FFFFFF', 0.7)}</g>`, { step: 20, sag: 7 }), corner: birchTwigs + pops(flower(7, '#FFD766', '#F07B1D'), 0, -62), rug: '#F2C94C', bed: GOLD_BED },
  'orthodox-easter': { ...easter, hang: vines(i => at(0, 6, egg(1, pick(['#C9302B', '#7B3FA0', '#D9572B', '#3E6BE0'], i), pick(['#F2C94C', '#FFFFFF'], i)))), hat: HATS.flowers(['#E5484D', '#FFFFFF', '#5AA9F2']), neck: undefined, treat: TREATS.kulich, side: plateOf(at(-4, -9, `<g transform="scale(.95)">${TREATS.kulich}</g>`) + at(7, -4, egg(0.8, '#C9302B', '#F2C94C'))), rug: '#D93A34', bed: RED_BED },
  walpurgis: { ...midsummerFire, hang: streamers(['#FFFFFF', '#5AA9F2', '#FFC53D', '#EC5FA6']), hat: oval(30, 0.8, 21, 2.8, '#4A5578') + path('M12,0 Q12,-10 30,-10.6 Q48,-10 48,0Z', '#FFFFFF', 'stroke="#DDD3C2" stroke-width=".7"') + box(12, -3, 36, 3.4, '#4A5578'), treat: TREATS.donut, side: plateOf(at(0, -7, `<g transform="scale(.8)">${TREATS.donut}</g>`)), rug: '#F2A33A', bed: ORANGE_BED },
  'may-day': { hang: blossoms(['#FFFFFF', '#F7A8C4', '#8CCBEE']), air: petals('#FFFFFF', '#F9C6D8'), corner: maypole + pops(flower(8, '#F7A8C4'), 0, -30), side: vase('#A6DB9B') + [[-6, -24], [0, -29], [6, -24]].map(([x, y]) => line(`M0,-14 Q${x! / 2},-22 ${x},${y}`, '#4E9A52', 1.3) + each(3, k => o(x! + 1.6, y! + 2 + k * 3, 1.6, '#FFFFFF', 'stroke="#CFE0C6" stroke-width=".5"'))).join(''), hat: HATS.flowers(['#F7A8C4', '#FFFFFF', '#8CCBEE']), treat: TREATS.cake, burst: [flower(3.8, '#F7A8C4'), flower(3.6, '#FFFFFF'), flower(3.4, '#8CCBEE')], rug: '#8CC56B', bed: GREEN_BED },
  'africa-day': bloomDrums,
  midsummer: { hang: blossoms(['#FFFFFF', '#5AA9F2', '#FFD766']), sky: sunAt(false), air: petals('#FFFFFF', '#FFD766'), corner: maypole + pops(flower(8, '#5AA9F2'), 0, -30), side: bowlOf('#5AA9F2', () => o(0, 0, 3, '#E5484D') + path('M-1.6,-2.6 h3.2 l-1.6,1.6Z', '#4E9A52')), hat: HATS.flowers(['#FFFFFF', '#5AA9F2', '#FFD766']), treat: TREATS.cake, burst: [flower(3.8, '#FFFFFF'), flower(3.8, '#5AA9F2'), flower(3.4, '#FFD766', '#F07B1D')], rug: '#6FAE5C', bed: BLUE_BED },
  'st-john': midsummerFire,
  'festa-junina': { hang: strung(i => path('M-6,0 H6 V11 L0,7 L-6,11Z', pick(RAINBOW, i)), { step: 16, sag: 7, drop: 0 }), air: sparks, corner: bonfire(1.5) + pops(star(6, '#FFC53D'), 0, -56), side: bowlOf('#E5484D', i => `<g transform="rotate(${i * 20 - 40}) scale(.62)">${TREATS.corn}</g>`, 4), hat: HATS.straw, neck: scarf('#E5484D', '#FFFFFF'), treat: TREATS.corn, burst: bits(RAINBOW), rug: '#F07B1D', bed: ORANGE_BED },
  'inti-raymi': { hang: bunting(['#E5484D', '#F2A33A', '#F2D94C', '#4CC38A', '#5AA9F2', '#8E6FE0']), sky: sunAt(true), air: sparks, corner: sunIdol + pops(star(8, '#F2C94C', 8, 0.5), 0, -62), side: `<g transform="translate(-6,-10)">${TREATS.corn}</g><g transform="translate(7,-10) rotate(14)">${TREATS.corn}</g>`, hat: HATS.feathers, neck: scarf('#D93A34', '#F2C94C'), treat: TREATS.corn, burst: [star(4.6, '#F2C94C', 8, 0.5), ...bits(['#E5484D', '#4CC38A', '#5AA9F2'])], rug: '#F2A33A', bed: GOLD_BED },
  'canada-day': { hang: bunting(['#D93A34', '#FFFFFF']), sky: fireworks(['#FF5D5D', '#FFFFFF', '#FF5D5D', '#FFC9C9', '#FF5D5D']), air: falling([`<g transform="scale(.42)">${path('M0,-9 L2,-5 L6,-6 L5,-1 L9,1 L4,4 L5,7 L0,5.6 L-5,7 L-4,4 L-9,1 L-5,-1 L-6,-6 L-2,-5Z', '#D93A34')}</g>`]), corner: mapleTree + pops(star(6, '#FFFFFF'), 0, -66), side: plateOf(at(0, -8, `<g transform="scale(1)">${TREATS.pancakes}</g>`)), hat: HATS.antlers, neck: scarf('#D93A34', '#FFFFFF'), treat: TREATS.pancakes, burst: [`<g transform="scale(.55)">${path('M0,-9 L2,-5 L6,-6 L5,-1 L9,1 L4,4 L5,7 L0,5.6 L-5,7 L-4,4 L-9,1 L-5,-1 L-6,-6 L-2,-5Z', '#D93A34')}</g>`, ...bits(['#FFFFFF', '#D93A34'])], rug: '#D93A34', bed: RED_BED },
  'july-4': { hang: bunting(['#D93A34', '#FFFFFF', '#3E6BE0'], i => (i % 3 === 2 ? star(2.4, '#FFFFFF') : '')), sky: fireworks(['#FF5D5D', '#8FB4F2', '#FFFFFF', '#FF5D5D', '#5A8AF2']), corner: rockets + pops(firework('#FF5D5D', 9), 0, -66), side: `<g transform="translate(0,-14)">${TREATS.popsicle}</g>`, hat: oval(30, 0.6, 22, 3, '#3E6BE0') + box(17, -18, 26, 18, '#F1E8D8', 2) + [19, 25.4, 31.8, 38].map(x => box(x, -18, 3.2, 13, '#D93A34')).join('') + box(17, -6, 26, 5, '#3E6BE0') + [21, 30, 39].map(x => at(x, -3.4, star(1.8, '#FFFFFF'))).join(''), treat: TREATS.watermelon, burst: [star(4.2, '#D93A34'), star(4.2, '#3E6BE0'), star(3.6, '#FFFFFF')], rug: '#3E6BE0', bed: BLUE_BED },
  kupala: { ...midsummerFire, sky: fullMoon, rug: '#4F7F6A', bed: TEAL_BED },
  heiva: { ...bloomDrums, hang: blossoms(['#E5484D', '#FFFFFF', '#FFC53D'], '#FFD166'), sky: sunAt(true), air: petals('#E5484D', '#FFFFFF'), corner: palmLights + pops(flower(8, '#E5484D'), 6, -66), hat: HATS.flowers(['#E5484D', '#FFFFFF']), neck: lei(['#FFFFFF', '#E5484D']), treat: TREATS.watermelon, rug: '#46A7F0', bed: TEAL_BED },
  crayfish: { hang: hung(i => (i % 2 ? at(0, 8, `<g transform="scale(.8)">${TREATS.crayfish}</g>`) : at(0, 9, o(0, 0, 8, '#F7E3A1') + line('M-3,-1 q1,-1.4 2,0 M1,-1 q1,-1.4 2,0 M-2.6,3 q2.6,2 5.2,0', '#8A6A2E', 1))), [5, 11, 8], 76), sky: nightStars, corner: tableTop(48, '#D93A34', '#FFFFFF') + at(0, -18, oval(0, -2, 20, 4, '#E9E2D2') + [-12, 0, 12].map(x => at(x, -8, `<g transform="scale(.72)">${TREATS.crayfish}</g>`)).join('') + at(0, -18, as('jig', `<g transform="scale(.72)">${TREATS.crayfish}</g>`))) + pops(star(6, '#F2C94C'), 0, -52), side: at(0, 0, path('M-9,-5 L9,-5 L5,0 L-5,0Z', '#9BCB7A') + each(5, i => line(`M${-6 + i * 3},-5 l${i - 2},-10`, '#6FAE5C', 1.4))), hat: HATS.party, neck: `<g opacity=".95">${path('M16,19 H44 L41,34 Q30,38 19,34Z', '#FFFFFF', 'stroke="#DDD3C2" stroke-width=".6"')}</g>` + at(30, 28, `<g transform="scale(.5)">${TREATS.crayfish}</g>`), treat: TREATS.crayfish, burst: [`<g transform="scale(.5)">${TREATS.crayfish}</g>`, ...bits(['#F2C94C', '#E5484D'])], rug: '#D93A34', bed: RED_BED },
  flores: { hang: blossoms(['#EC5FA6', '#FFC53D', '#8E6FE0', '#FFFFFF', '#E5484D']), air: petals('#EC5FA6', '#FFC53D'), corner: flowerSaddle + pops(flower(9, '#8E6FE0'), 0, -64), side: vase('#F2A33A') + `<g transform="scale(.75) translate(0,-2)">${bouquet(['#EC5FA6', '#8E6FE0', '#FFFFFF'])}</g>`, hat: HATS.straw, neck: lei(['#EC5FA6', '#FFC53D']), treat: TREATS.empanada, burst: [flower(4, '#EC5FA6'), flower(4, '#8E6FE0'), flower(3.6, '#FFFFFF')], rug: '#EC5FA6', bed: PINK_BED },
  'new-yam': { ...bloomDrums, corner: yams + pops(star(6, '#F2C94C'), 0, -46), side: drum('#8A5A3C', '#F2C94C'), treat: TREATS.yam, rug: '#C97B1A', bed: GOLD_BED },
  wattle: { hang: strung(i => garlandLeaves(0, -1, '#6F8F5C') + each(4, k => o(-3 + k * 2, 2 + (k % 2) * 2.4, 2, pick(['#FFD02E', '#F7B733'], i + k))), { step: 17, sag: 7, wire: '#6F8F5C' }), sky: sunAt(false), air: falling([o(0, 0, 1.8, '#FFD02E'), o(0, 0, 1.4, '#F7B733')], 14), corner: wattleTree + pops(o(0, 0, 6, '#FFE066'), 0, -62), side: plateOf([-5, 5].map(x => box(x - 4.4, -9, 8.8, 7, '#6B4226', 1) + box(x - 4.4, -6, 8.8, 1.4, '#F7899F') + each(3, k => o(x - 3 + k * 3, -8, 0.6, '#FFFFFF'))).join('')), hat: HATS.flowers(['#FFD02E', '#F7B733'], '#FFE066'), treat: TREATS.pavlova, burst: [o(0, 0, 2.8, '#FFD02E'), `<g transform="rotate(30)">${leaf(7, '#6F8F5C')}</g>`], rug: '#6F9F4C', bed: GOLD_BED },
  independencia: { hang: papelPicado(['#2F9A4B', '#FFFFFF', '#D93A34']), sky: fireworks(['#4CC38A', '#FFFFFF', '#FF5D5D', '#4CC38A', '#FF5D5D']), air: confetti(['#2F9A4B', '#FFFFFF', '#D93A34']), corner: path('M-5,0 L-5,-44 Q0,-50 5,-44 L5,0Z', '#4E9A52') + path('M-5,-18 H-15 V-34 Q-12,-37 -10,-34 V-23 H-5Z M5,-24 H15 V-38 Q12,-41 10,-38 V-29 H5Z', '#5FAE62') + line('M-2,-4 V-44 M2,-4 V-44', '#3E7F42', 0.9) + at(0, -47, as('jig', flower(6, '#EC5FA6'))) + at(-12.4, -36, flower(3.6, '#EC5FA6')) + oval(0, 0, 12, 2.6, '#D9B07A') + pops(star(7, '#F2C94C'), 0, -62), side: `<g transform="rotate(-24) translate(4,-8)">${path('M-8,-2 Q-12,-10 -5,-10 Q0,-10 2,-6 Q6,-9 9,-5 Q11,1 4,3 Q-5,5 -8,-2Z', '#C97B2E')}${o(-2, -4, 2.2, '#4B2E1E')}${box(6, -6, 16, 3, '#6B4226', 1)}${box(20, -7.4, 5, 5.6, '#4B2E1E', 1)}</g>`, hat: HATS.sombrero, treat: TREATS.tamal, burst: bits(['#2F9A4B', '#FFFFFF', '#D93A34']), rug: '#2F9A4B', bed: GREEN_BED },
  'fiestas-patrias': { hang: bunting(['#D93A34', '#FFFFFF', '#3E6BE0']), sky: kites(['#D93A34', '#FFFFFF', '#3E6BE0', '#F2C94C']), corner: flagPole(path('M0,0 H26 V8 H0Z', '#FFFFFF', 'stroke="#DDD3C2" stroke-width=".5"') + path('M0,8 H26 V16 H0Z', '#D93A34') + box(0, 0, 9, 8, '#3E6BE0') + at(4.5, 4.2, star(2.6, '#FFFFFF'))) + at(10, 0, gift(16, 11, '#3E6BE0', '#FFFFFF')) + pops(star(6, '#F2C94C'), 4, -34), side: plateOf([-5, 5].map(x => at(x, -5, `<g transform="scale(.62)">${TREATS.empanada}</g>`)).join('')), hat: oval(30, 0.8, 25, 3, '#8A6248') + box(18, -10, 24, 10, '#A0765A', 2) + box(18, -4, 24, 3, '#D93A34'), neck: scarf('#D93A34', '#FFFFFF'), treat: TREATS.empanada, burst: bits(['#D93A34', '#FFFFFF', '#3E6BE0']), rug: '#D93A34', bed: BLUE_BED },
  oktoberfest: { hang: bunting(['#4B7BD0', '#FFFFFF']), air: falling(['#D9572B', '#E8A33D'].map(c => `<g transform="rotate(20)">${leaf(7, c)}</g>`)), corner: pretzelStand + pops(heart(2, '#D93A34'), 0, -66), side: box(-8, -16, 13, 16, '#F2B33A', 2) + line('M-4.6,-13 v10 M-1.4,-13 v10 M1.8,-13 v10', '#D9922B', 1.2) + line('M5,-13 q6,0 6,5 q0,5 -6,5', '#D9922B', 2.2) + o(-6, -17, 3, '#FFFDF6') + o(-1.6, -18.4, 3.6, '#FFFDF6') + o(3, -17, 3, '#FFFDF6'), hat: path('M16,0 Q18,-13 30,-14 Q42,-13 44,0Z', '#5E7F5A') + oval(30, 0.8, 21, 2.8, '#4C6A49') + box(16.4, -4, 27.4, 3, '#C9A227') + `<g transform="rotate(20 42 -4)">${oval(42, -12, 2.4, 8.4, '#FFFFFF', 'stroke="#C9BFAE" stroke-width=".6"')}</g>`, treat: pretzel(1.05), burst: [pretzel(0.5), ...bits(['#4B7BD0', '#FFFFFF'])], rug: '#4B7BD0', bed: BLUE_BED },
  halloween: { hang: strung(i => (i % 2 ? path('M0,2 Q-3,-3 -5,0 Q-9,-5 -13,-3 Q-9,0 -9,4 Q-5,2 -3,5 Q-1,3 0,6 Q1,3 3,5 Q5,2 9,4 Q9,0 13,-3 Q9,-5 5,0 Q3,-3 0,2Z', '#8A78B8') : at(0, 13, pumpkin(0.62, true))), { step: 34, sag: 7, wire: '#F08C2E' }), sky: over(fullMoon, bats), corner: pumpkins + pops(path('M-8,8 V-3 Q-8,-12 0,-12 Q8,-12 8,-3 V8 q-2,-3 -4,0 q-2,3 -4,0 q-2,-3 -4,0 q-2,3 -4,0Z', '#FFFFFF', 'stroke="#CFC8DA" stroke-width=".8"') + o(-2.8, -3, 1.4, '#26221F') + o(2.8, -3, 1.4, '#26221F'), 2, -44), side: path('M-12,-12 C-15,-4 -10,0 -5,0 L5,0 C10,0 15,-4 12,-12Z', '#6B5F8E') + oval(0, -12, 12, 2.8, '#7ACB4A') + o(-4, -15, 2.4, '#9BE06A') + o(3, -17, 1.8, '#9BE06A') + o(6, -13, 1.6, '#C2F09A'), hat: HATS.witch, treat: TREATS.candyCorn, burst: [`<g transform="scale(.5)">${TREATS.candyCorn}</g>`, star(4, '#F08C2E'), o(0, 0, 2.4, '#8E6FE0')], rug: '#8E6FE0', bed: PURPLE_BED },
  muertos: { hang: papelPicado(['#EC5FA6', '#F2A33A', '#8E3FA8', '#2EA8A0', '#E5484D']), air: petals('#F5A623', '#F07B1D'), floor: onFloor(i => (i % 2 ? candle(0, 0, 9, '#F4F1EA', 0.8) : at(0, -3.6, marigold(4))), [0.31, 0.37, 0.43, 0.62, 0.69]), corner: ofrenda + pops(marigold(7), 0, -56), side: at(0, -4, skull()), hat: HATS.flowers(['#F5A623', '#EC5FA6', '#F07B1D'], '#8E3FA8'), treat: TREATS.panDeMuerto, burst: [marigold(3.4), oval(0, 0, 2, 3.4, '#F5A623'), flower(3.6, '#EC5FA6')], rug: '#8E3FA8', bed: PURPLE_BED },
  thanksgiving: { hang: autumnLeaves, air: falling(['#D9572B', '#E8A33D', '#B8452A'].map((c, i) => `<g transform="rotate(${i * 50})">${leaf(8, c)}</g>`)), corner: harvest + pops(`<g transform="translate(0,-4)">${leaf(12, '#D9572B')}</g>`, 4, -52), side: plateOf(at(0, -9, `<g transform="scale(1)">${TREATS.pie}</g>`)), hat: HATS.acorn, neck: scarf('#B8452A', '#E8A33D'), treat: TREATS.pie, burst: ['#D9572B', '#E8A33D', '#B8452A'].map(c => `<g transform="rotate(30)">${leaf(8, c)}</g>`), rug: '#C97B1A', bed: ORANGE_BED },
  lucia: { ...christmas, hang: pines, floor: undefined, corner: adventArch + pops(star(7, '#FFF3C4', 7, 0.5), 0, -66), hat: HATS.candles, neck: path('M10,27 Q30,31 50,27 L50,30 Q30,34 10,30Z', '#D8343A') + line('M34,31 l3,8', '#D8343A', 2.6), treat: TREATS.sBun, side: plateOf([-5, 5].map(x => at(x, -6, `<g transform="scale(.6)">${TREATS.sBun}</g>`)).join('')) },
  jul: { ...christmas, hang: hung(i => at(0, 5, i % 2 ? star(5, '#D9A441', 6, 0.5) : heart(1.5, '#D93A34')), [5, 13, 9], 60, '#C9A227'), corner: julbock + pops(star(7, '#FFF3C4'), -4, -56), hat: HATS.elf, treat: TREATS.gingerbread, rug: '#D93A34', bed: RED_BED },
  christmas,
  'christmas-east': { ...christmas, treat: TREATS.cake, side: plateOf(at(0, -9, `<g transform="scale(1)">${TREATS.cake}</g>`)), hat: HATS.antlers, neck: scarf('#D93A34', '#FFFFFF') },
  'christmas-parol': { ...christmas, hang: hung(i => at(0, 8, as(`tw tw${i % 3}`, parol(7.4))), [4, 11, 7], 72), air: confetti(['#F2C94C', '#E5484D', '#4CC38A']), corner: bigParol + pops(star(7, '#FFF3C4'), 0, -68), treat: TREATS.sweetBox },
  'christmas-summer': { ...christmas, sky: sunAt(true), air: petals('#E5484D', '#FFD166'), corner: palmLights + pops(star(7, '#F2C94C'), 6, -66), side: `<g transform="rotate(8)">${path('M-5,0 Q-8,-18 0,-32 Q8,-18 5,0Z', '#46A7F0')}${line('M0,-30 V0', '#FFFFFF', 1.4)}${line('M-6,-10 H6', '#F2C94C', 1.8)}</g>`, hat: HATS.santa, neck: lei(['#E5484D', '#FFFFFF']), treat: TREATS.pavlova, rug: '#F2C94C', bed: TEAL_BED },
  posadas: { ...christmas, hang: papelPicado(['#D93A34', '#2F9A4B', '#F2C94C', '#EC5FA6']), air: confetti(), corner: pinata + pops(star(6, '#FFF3C4'), 0, -64), side: vase('#F2C94C') + at(0, -24, [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})">${leaf(11, '#D93A34')}</g>`).join('') + o(0, 0, 2.4, '#F2C94C')), treat: TREATS.tamal, bed: RED_BED },
  navidad: { ...christmas, sky: fireworks(), air: undefined, treat: TREATS.panettone, side: `<g transform="translate(0,-9)">${TREATS.panettone}</g>` },
  kwanzaa: nth => ({ hang: bunting(['#C9372C', '#6B625C', '#2F9A4B']), corner: kinaraOf(nth) + pops(star(6, '#F2C94C'), 0, -56), side: bowlOf('#8A5A3C', i => o(0, 0, 3.4, pick(['#E5484D', '#FFB224', '#7FB84C'], i))), air: confetti(['#C9372C', '#2F9A4B', '#F2C94C']), neck: scarf('#2F9A4B', '#C9372C'), treat: TREATS.corn, burst: bits(['#C9372C', '#2F9A4B', '#F2C94C']), rug: '#2F9A4B', bed: GREEN_BED }),
  'three-kings': { hang: goldStars, sky: nightStars, air: confetti(['#F2C94C', '#8E6FE0', '#4CC38A']), floor: giftsRow(['#8E3FA8', '#2EA8A0', '#E5484D']), corner: threeCrowns + pops(star(7, '#FFF3C4', 4, 0.3), 0, -64), side: plateOf(at(0, -9, TREATS.rosca)), hat: HATS.crown, treat: TREATS.rosca, burst: [star(4.4, '#F2C94C'), o(0, 0, 2.4, '#8E3FA8'), o(0, 0, 2.4, '#4CC38A')], rug: '#8E3FA8', bed: PURPLE_BED },
  'orthodox-christmas': { ...christmas, hang: goldStars, sky: nightStars, floor: undefined, corner: fir((x, y, i) => as(`tw tw${i % 3}`, o(x, y, 1.8, pick(['#F2C94C', '#FFFFFF'], i))), star(7, '#F2C94C', 8, 0.5), ['#2F6F4A', '#378058', '#469567'], true) + pops(star(7, '#FFF3C4')), side: bowlOf('#C97B2E', i => o(0, 0, 2.8, pick(['#E9D7A6', '#7A3B22', '#C9302B'], i))), hat: HATS.ushanka, treat: TREATS.gingerbread, rug: '#C9A227', bed: BLUE_BED },
  timkat: { hang: bunting(['#2F9A4B', '#F2D94C', '#D93A34']), air: drops, corner: umbrella + pops(star(6, '#F2C94C'), 0, -72), side: at(-7, 0, `<g transform="scale(.62)">${umbrella}</g>`) + at(11, 0, `<g transform="scale(.55)">${drum('#C97B1A', '#D93A34')}</g>`), neck: scarf('#FFFFFF', '#2F9A4B'), treat: TREATS.bread, burst: [path('M0,-4 Q3.4,0.6 0,3 Q-3.4,0.6 0,-4Z', '#6CBEF5'), ...bits(['#2F9A4B', '#F2D94C', '#D93A34'])], rug: '#8E3FA8', bed: PURPLE_BED },
}

/** How a festival looks on the day of it that this is. */
export function lookOf(id: string, nth = 1): Look | undefined {
  const look = LOOKS[id]

  return typeof look === 'function' ? look(nth) : look
}

/** The motion of everything above, all of it CSS. */
export const FESTIVE_CSS =
  '.sw,.jig,.bat{transform-box:fill-box}.sw{transform-origin:50% 0;animation:swing 3.4s ease-in-out infinite}.sw1{animation-delay:-1.1s}.sw2{animation-delay:-2.3s}' +
  '.hang:hover .sw{animation-duration:.7s}' +
  '.jig{transform-origin:50% 100%}.plant:hover .jig{animation:leaf .7s ease-in-out infinite}' +
  '.tw{animation:twinkle 1.8s ease-in-out infinite}.tw1{animation-delay:-.6s}.tw2{animation-delay:-1.2s}' +
  '.fl{transform-box:fill-box;transform-origin:50% 100%;animation:flicker .5s ease-in-out infinite alternate}' +
  '.pop{transform-box:fill-box;transform-origin:50% 50%;transform:scale(0);transition:transform .4s ease-in 2.5s}' +
  '.plant:active .pop{transform:scale(1.2);transition:none}' +
  '.spin{animation:turn 24s linear infinite}' +
  '.fw{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:boom 3.6s ease-out infinite}' +
  '.fw1{animation-delay:-2.1s}.fw2{animation-delay:-.9s}.fw3{animation-delay:-3s}.fw4{animation-delay:-1.5s}.fw9{animation:none;opacity:1}.partying .fw{animation-duration:1.4s}' +
  '.bat{transform-origin:50% 50%;animation:flit 5s ease-in-out infinite}.bat1{animation-delay:-1.4s}.bat2{animation-delay:-2.9s}.bat3{animation-delay:-3.8s}' +
  '.fall{animation:fall 9s linear infinite}.rise{animation:rise2 9s linear infinite;opacity:0}' +
  [0, 1, 2, 3, 4, 5, 6, 7].map(i => `.d${i}{animation-duration:${n(7 + ((i * 5) % 8) * 0.8)}s;animation-delay:-${n(((i * 37) % 80) / 8)}s}`).join('') +
  '@keyframes swing{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
  '@keyframes twinkle{0%,100%{opacity:1}50%{opacity:.55}}' +
  '@keyframes flicker{from{transform:scale(1,.92)}to{transform:scale(.9,1.12)}}' +
  '@keyframes turn{to{transform:rotate(360deg)}}' +
  '@keyframes boom{0%{opacity:0;transform:scale(.1)}8%{opacity:1}45%{opacity:.9;transform:scale(1)}70%,100%{opacity:0;transform:scale(1.15)}}' +
  '@keyframes flit{0%,100%{transform:translate(0,0)}25%{transform:translate(10px,-6px) scaleY(.7)}50%{transform:translate(18px,3px)}75%{transform:translate(7px,7px) scaleY(.7)}}' +
  '@keyframes fall{0%{transform:translate(0,0) rotate(0)}25%{transform:translate(7px,33px) rotate(90deg)}50%{transform:translate(0,66px) rotate(180deg)}75%{transform:translate(-7px,99px) rotate(270deg)}100%{transform:translate(0,134px) rotate(360deg)}}' +
  '@keyframes rise2{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}50%{transform:translate(7px,-55px)}85%{opacity:1}100%{opacity:0;transform:translate(-5px,-112px)}}' +
  '@media (prefers-reduced-motion:reduce){.sw,.tw,.fl,.spin,.fall,.rise,.bat,.fw{animation:none}.rise{opacity:1}.fw{opacity:1}}'
