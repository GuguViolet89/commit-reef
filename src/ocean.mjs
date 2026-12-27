// All artwork is vector geometry. Coordinates use a 1100 × 400 viewBox.
export const palettes = {
  lagoon: {
    water: ['#115a77', '#052e4b', '#04192d'], light: '#78fff0', ink: '#022039',
    floor: ['#155470', '#10506c', '#124863'], rock: '#0b3c58',
    tops: ['#1496a8', '#18c8b5', '#46e6be', '#9bf9b7', '#ffde77'],
    coral: '#ff9270', kelp: '#20aa99', hull: '#ffbd32'
  },
  abyss: {
    water: ['#193e7b', '#0c1a47', '#060e28'], light: '#72dbff', ink: '#060d2a',
    floor: ['#1c3961', '#1c3560', '#183254'], rock: '#142653',
    tops: ['#326bc4', '#418afa', '#4ac4fc', '#89edff', '#ffdb82'],
    coral: '#b393ff', kelp: '#468bdf', hull: '#fda746'
  },
  aurora: {
    water: ['#40387c', '#271d54', '#100e31'], light: '#f2acff', ink: '#180d3a',
    floor: ['#493b73', '#423664', '#403368'], rock: '#362d61',
    tops: ['#7964d7', '#a780f9', '#dc8af6', '#ffadd8', '#ffe183'],
    coral: '#ff719d', kelp: '#9185ec', hull: '#85fdea'
  }
}

const n = x => Math.round(x * 10) / 10

function gradient(id, colors) {
  return `<linearGradient id="${id}" x2="0" y2="1">${colors.map((color, i) =>
    `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
}

export function definitions(p) {
  return `<defs>
  ${gradient('water', p.water)}
  ${gradient('subPaint', ['#fff9b7', p.hull, p.hull, '#c06022'])}
  ${gradient('glass', ['#dcffff', '#5acde5', '#147291'])}
  <linearGradient id="ray" x2="0" y2="1"><stop stop-color="${p.light}" stop-opacity=".34"/><stop offset="1" stop-color="${p.light}" stop-opacity="0"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="${p.light}" stop-opacity=".6"/><stop offset="1" stop-color="${p.light}" stop-opacity="0"/></radialGradient>
  <radialGradient id="treasure"><stop stop-color="#ffcf4d" stop-opacity=".9"/><stop offset="1" stop-color="#ffe5ad" stop-opacity="0"/></radialGradient>
  <g id="auv">
    <g stroke="#b3faff" stroke-width="1.2" fill="none" opacity=".75">
      <circle cx="-43" cy="-3" r="2"/><circle cx="-51" cy="-8" r="3"/><circle cx="-60" cy="-10" r="1.4"/><circle cx="-66" cy="-16" r="2"/>
    </g>
    <path fill="${p.hull}" d="M-22 -6 -34 -14H-39L-34 0 -39 13H-34L-22 6Z"/>
    <path stroke="#a0c9d5" stroke-width="3" d="M-25 0H-38M-7 -15v-7h6"/>
    <rect class="prop" x="-39" y="-8" width="3" height="16" rx="1.5" fill="#9de3f5"/>
    <rect x="-15" y="-17" width="20" height="12" rx="4" fill="url(#subPaint)"/>
    <circle cx="-1" cy="-22" r="2.3" fill="#ff6952"/>
    <path fill="url(#subPaint)" d="M-30 -4Q-22 -11 -7 -11H17A12 11 0 1 1 17 11H-7Q-22 11 -30 4Z"/>
    <path fill="#132d47" d="M-15 -10H-11V10H-15ZM0 -11H3V11H0ZM-9 11H11V14H-9Z"/>
    <path fill="none" stroke="#fff6c5" stroke-linecap="round" stroke-width="2" d="M-9 -8H-4M6 -8H12" opacity=".7"/>
    <circle cx="16" r="9" fill="#223947"/><circle cx="16" r="6.7" fill="url(#glass)"/>
    <path stroke="white" stroke-linecap="round" stroke-width="2.1" d="M13 -2Q14 -4 17 -4" fill="none"/>
    <circle cy="14" r="13" fill="url(#halo)"/><rect x="-4" y="13" width="8" height="3" rx="1.5" fill="#e7ffff"/>
  </g>
  <g id="fish"><path d="M-12 -5 -11 5 -5 1Q2 7 10 0 3 -6 -5 -1Z"/><circle cx="6" cy="-.6" r=".85" fill="${p.ink}"/></g>
  <path id="frond" d="M0 0C-7 -11 4 -19 -6 -32S-6 -53 4 -62C-1 -48 13 -43 10 -29S1 -14 5 0Z"/>
  <path id="fan" d="M0 0Q2 -12 -3 -30T-1 -52M-1 -14Q13 -21 13 -36M10 -25Q19 -23 22 -31M-3 -24Q-19 -25 -22 -41M-15 -29L-13 -39M-2 -39L-9 -47" stroke-linecap="round" stroke-width="4.5" fill="none"/>
  </defs>`
}

function plants(p, x, y, size) {
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <g fill="${p.kelp}"><use xlink:href="#frond" transform="rotate(-30) scale(.8)"/><use xlink:href="#frond" transform="rotate(20) scale(.85)"/><use xlink:href="#frond" transform="scale(.67 1.3)" opacity=".65"/></g>
    <use xlink:href="#fan" stroke="${p.coral}" transform="translate(18 0) rotate(15) scale(.9)"/>
    <path d="M-36 2 Q-21 -24 4 -10 Q17 -15 38 2Z" fill="${p.ink}"/></g>`
}

export function ocean(p) {
  // Keep the environment fixed across days and across runs of the action.
  let seed = 103
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  let sky = '<rect width="1100" height="400" fill="url(#water)"/>'
  for (let i = 0; i < 15; i++) {
    const x = i * 90 + Math.round(random() * 60)
    sky += `<path fill="url(#ray)" opacity="${n(.09 + random() * .25)}" d="M${x} 0h${Math.round(7 + random() * 62)}l-160 280h-165Z"/>`
  }
  sky += `<path d="M0 203Q48 153 102 181T231 201Q282 171 349 192T461 217Q525 177 619 203T812 214Q869 163 930 183T1100 151V340H0Z" fill="${p.rock}" opacity=".75"/>
  <path d="M0 179 Q44 201 76 200T156 221L266 237Q345 211 423 229T663 220Q759 189 805 206T905 220Q956 183 1007 194L1100 169V350H0Z" fill="${p.ink}" opacity=".69"/>`
  sky += `<g fill="${p.light}" opacity=".58">`
  for (let i = 0; i < 114; i++) {
    sky += `<circle cx="${Math.floor(random() * 1100)}" cy="${Math.floor(8 + random() * 223)}" r="${n(.35 + random() * 1.1)}"/>`
  }
  sky += '</g>'
  for (const [x, y, s] of [[93,155,.86],[118,146,.65],[130,165,.52],[394,113,.65],[410,99,.51],[810,152,.73],[845,158,.55],[831,135,.96],[1008,105,.68]]) {
    sky += `<use xlink:href="#fish" transform="translate(${x} ${y}) scale(${s})" fill="${p.light}" opacity=".52"/>`
  }
  sky += `<g opacity=".56">${[[28,238,1.1],[178,241,.59],[487,236,.66],[699,237,.44],[938,238,.85],[1069,231,1.24]].map(args=>plants(p,...args)).join('')}</g>`
  return sky
}

export function foreground(p) {
  return `<path d="M0 331Q31 324 53 351L73 400H0ZM1100 296Q1057 323 1061 354L1041 400H1100Z" fill="${p.ink}"/>
  ${plants(p, 6, 363, 1.03)}${plants(p, 1087, 356, .91)}
  <path fill="${p.ink}" d="M0 355Q52 343 77 400H0ZM1100 344Q1033 354 1025 400H1100Z"/>`
}

export function chest(x, y) {
  return `<g transform="translate(${n(x)} ${n(y)})">
    <circle r="36" fill="url(#treasure)"/>
    <path d="M-14 0V-10Q-14 -16 -9 -16H9Q14 -16 14 -10V0Z" fill="#8f4121" stroke="#ffe075" stroke-width="2"/>
    <path d="M-14 -8H14M-9 -16V0M9 -16V0" stroke="#ffc338" stroke-width="3"/>
    <rect x="-3" y="-10" width="6" height="6" rx="1" fill="#fff6b5"/>
    <path class="glint" d="M3 -32 5 -24 11 -22 5 -20 3 -13 1 -20 -5 -22 1 -24Z" fill="#fffecc"/>
  </g>`
}
