import { palettes, ocean, foreground, definitions, chest } from './ocean.mjs'

const round = n => Math.round(n * 10) / 10
const pct = n => Math.round(n * 1000) / 10 + '%'
const svgNumber = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const monthNames = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')

// Each boat claims a new strip on arrival. Time spent on a strip depends on
// echoes first seen there. Neighbours may help at a frontier, never scan twice.
export function survey(weeks) {
  const fleet = Array.from({length: 3}, (_, i) => ({
    home: Math.floor(i * weeks.length / 3), ready: 0, visits: []
  }))
  const open = new Set(weeks.map((_, i) => i))
  const scanned = []
  while (open.size) {
    const boat = fleet.reduce((a, b) => a.ready <= b.ready ? a : b)
    const from = boat.visits.at(-1)?.col ?? boat.home
    const cost = col => Math.abs(from - col) + (col < from ? .15 : 0)
    const col = [...open].reduce((a, b) => cost(a) <= cost(b) ? a : b)
    if (Math.abs(from - col) > 5) { // Leave distant strips to a closer boat.
      boat.ready = Infinity
      if (fleet.some(b => b.ready !== Infinity)) continue
      boat.ready = boat.visits.at(-1)?.end ?? 0
    }
    open.delete(col)
    const time = boat.ready + Math.abs(from - col) * .55
    const active = weeks[col].filter(day => day.count > 0).length
    boat.ready = time + .38 + active * .052
    scanned[col] = time
    boat.visits.push({col, time, end: boat.ready})
  }
  const finish = Math.max(...fleet.map(b => b.visits.at(-1)?.end ?? 0))
  return {fleet, scanned, finish}
}

function timeline({ fleet, scanned, finish }, dx, active) {
  const when = t => pct(.015 + .73 * t / finish)
  const ghost = active < 60 ? .5 : .18
  const scan = scanned.map((time, i) => {
    const start = when(time)
    return `@keyframes ping${i}{0%,${start}{opacity:${ghost}}${when(time + .33)},93%{opacity:1}100%{opacity:${ghost}}}.w${i}{animation-name:ping${i}}`
  })
  const moves = fleet.map(({ home, visits }, i) => {
    const stops = visits.map(({col, time}, j) =>
      `${when(time)}{transform:translate(${round((col - home) * dx)}px,${round(5 * Math.sin(j * .73))}px)}`)
    const last = visits.at(-1).col - home
    return `@keyframes move${i}{0%,100%{transform:translate(0,0)}${stops.join('')}85%{transform:translate(${round(last * dx)}px,0)}93%{transform:translate(${round(last * dx / 2)}px,-13px)}}.sub${i}{animation-name:move${i}}`
  })
  return `@media (prefers-reduced-motion:no-preference){
    .week,.sub{animation-duration:18s;animation-delay:-9.8s;animation-iteration-count:infinite;animation-timing-function:linear}
    ${moves.join('\n')}
    ${scan.join('\n')}
    @keyframes ping{0%{transform:scale(.3) translateY(-35px);opacity:0}20%{opacity:.88}100%{transform:translateY(156px) scale(1.15);opacity:0}}
    @keyframes blink{50%{opacity:.2}}
    @keyframes prop{50%{transform:scaleY(.18)}}
    .prop{animation:prop .24s linear infinite}
    .glint{animation:blink 1.5s ease-in-out infinite}
    .pulse{animation:ping 2.6s linear infinite}
    .p1{animation-delay:-.87s}.p2{animation-delay:-1.74s}
  }`
}

function tile(x, y, width) {
  return `M${round(x)} ${y}h${width}l-8 14h-${width}Z`
}

// Long gaps sink below the regular grid. Taper both edges of a trench.
function trenches(days) {
  const depth = Array(days.length).fill(0)
  for (let i = 0; i < days.length;) {
    if (days[i].count) { i++; continue }
    const start = i
    while (i < days.length && !days[i].count) i++
    if (i - start < 7) continue
    for (let j = start; j < i; j++) {
      depth[j] = Math.min(13, Math.round(Math.min(j - start + 1, i - j) * 1.1))
    }
  }
  return depth
}

function shade(hex, k) {
  return '#' + hex.slice(1).match(/../g).map(v =>
    Math.round(parseInt(v, 16) * k).toString(16).padStart(2, '0')).join('')
}

function column(x, y, width, height, color) {
  const l = round(x - 8), r = round(x + width - 8)
  return `<g fill="${color}"><path d="M${l} ${y + 14}h${width}v-${height}h-${width}Z" fill="${shade(color,.67)}"/><path d="M${r} ${y + 14}l8 -14v-${height}l-8 14Z" fill="${shade(color,.43)}"/><path d="${tile(x,y-height,width)}"/></g>`
}

function validate(days, username, theme) {
  if (typeof username !== 'string' || !/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(username)) {
    throw new Error('Invalid GitHub username')
  }
  if (!Object.hasOwn(palettes, theme)) throw new Error('Unknown reef theme')
  if (!Array.isArray(days) || days.length !== 365) throw new Error('Expected 365 contribution days')
  let last
  for (const {date, count} of days) {
    const t = Date.parse(date)
    if (!Number.isSafeInteger(count) || count < 0 || !Number.isFinite(t) ||
        new Date(t).toISOString().slice(0,10) !== date || (last !== undefined && t - last !== 86400000)) {
      throw new Error('Invalid or non-contiguous calendar')
    }
    last = t
  }
}

function submarine(x, y, i, p) {
  return `<g transform="translate(${round(x)} ${y})"><g class="sub sub${i}">
    <path fill="url(#ray)" d="M-2 14H2L50 230H-50Z"/>
    <path fill="${p.light}" opacity=".075" d="M-2 14H2L28 215H-28Z"/>
    <g transform="translate(0 46)" fill="none" stroke="${p.light}" opacity=".75" stroke-width="1.8">
      ${[0,1,2].map(k => `<path class="pulse p${k}" d="M-31 0Q0 16 31 0"/>`).join('')}
    </g>
    <use xlink:href="#auv"/>
  </g></g>`
}

/** Self-contained SVG, with full static content for viewers that disable motion. */
export function renderReef(days, {username, theme='lagoon', animated=true} = {}) {
  validate(days, username, theme)
  const p = palettes[theme]
  const offset = new Date(days[0].date).getUTCDay()
  const weeks = Array.from({length: 53}, () => [])
  days.forEach((day, i) => weeks[Math.floor((i + offset) / 7)].push(day))
  const total = days.reduce((n, d) => n + d.count, 0)
  const active = days.filter(d => d.count).length
  const peak = days.reduce((a, b) => a.count > b.count ? a : b)
  const mission = survey(weeks)
  const dx = 18.4, width = 16.7, left = 34
  const depth = trenches(days)
  const bed = [[],[],[],[],[],[]], months = [], columns = []
  const floor = [...p.floor, ...p.floor.map(color => shade(color, .77))]
  let index = 0
  let treasure = ''
  for (const [c, week] of weeks.entries()) {
    const cells = []
    for (const day of week) {
      const r = new Date(day.date).getUTCDay()
      const x = left + (7-r) * 9 + c * dx, y = 218 + 16*r
      const drop = depth[index++]
      const band = (c*7 + r*17 + c*r) % 3
      bed[band + (drop > 7 ? 3 : 0)].push(tile(x, y + drop, width))
      if (day.date.endsWith('-01') && c < 52) {
        const m = monthNames[Number(day.date.slice(5,7))-1]
        months.push(`<text x="${round(left + c*dx + 24)}" y="371">${m}</text>`)
      }
      if (day.count === 0) continue
      const t = Math.log1p(day.count) / Math.log1p(peak.count)
      const height = Math.round(6 + 68 * t)
      const level = day === peak ? 4 : Math.min(3, Math.floor(4 * t))
      cells.push(column(x, y, width, height, p.tops[level]))
      if (day === peak) treasure = `<g class="week w${c}">${chest(x + 4, y - height + 5)}</g>`
    }
    if (cells.length) columns.push(`<g class="week w${c}">${cells.join('')}</g>`)
  }
  const summary = `${svgNumber(total)} ${total === 1 ? 'contribution' : 'contributions'} · ${active} active ${active === 1 ? 'day' : 'days'}`
  const detail = peak.count ? `Peak: ${peak.count} on ${peak.date}.` : 'No active days.'
  const heading = `@${username} · ${summary}`
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1100" height="400" viewBox="0 0 1100 400" role="img" aria-labelledby="title desc">
<!-- Generated by Commit Reef -->
<title id="title">${heading}</title>
<desc id="desc">Three submarines chart daily GitHub contributions from ${days[0].date} to ${days.at(-1).date}. Taller reefs represent more contributions. ${detail}</desc>
${definitions(p)}
<style>text{font-family:Verdana,Arial,sans-serif}${animated ? timeline(mission, dx, active) : ''}</style>
${ocean(p)}
<path fill="${p.ink}" d="M96 216H1073L1010 344H32Z"/>
${bed.map((row,i) => `<path d="${row.join('')}" fill="${floor[i]}"/>`).join('')}
${columns.join('\n')}
${mission.fleet.map(({home},i) => submarine(left + 40 + (animated ? home : home + 7)*dx,[105,89,106][i],i,p)).join('')}
${treasure}
${foreground(p)}
<g font-size="16" fill="#b3daee" text-anchor="middle">${months.join('')}</g>
<g transform="translate(42 37)" stroke="${p.light}" fill="none"><circle r="14" stroke-width="1.8"/><circle r="8"/><path d="M0 0L12 -7A14 14 0 0 0 3 -13Z" fill="${p.light}" fill-opacity=".6"/><circle r="2" fill="${p.light}"/></g>
<text fill="#efffff" font-weight="bold" x="69" y="44" font-size="22">@${username}</text>
<text fill="#e4f9ff" x="1067" y="43" font-size="19" text-anchor="end">${summary}</text>
</svg>\n`
}
