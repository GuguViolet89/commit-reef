import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {renderReef, survey} from '../src/reef.mjs'

const days = Array.from({length:365}, (_, i) => ({
  date: new Date(Date.UTC(2024, 0, i+1)).toISOString().slice(0,10),
  count:0
}))
const username = 'octo-test'
const live = days.with(120, {...days[120],count:8}).with(280,{...days[280],count:8})

test('navigation covers every week once with distinct assignments at varying speeds', () => {
  for (const offset of [0,1,2]) {
    const weeks = Array.from({length:53}, (_, i) =>
      Array.from({length:7}, () => ({count: Math.floor(i / 17) === offset ? 1 : 0})))
    const {fleet, scanned, finish} = survey(weeks)
    assert.equal(fleet.length,3)
    assert.deepEqual(fleet.flatMap(b => b.visits.map(v => v.col)).sort((a,b)=>a-b),weeks.map((_,i)=>i))
    for (const b of fleet) {
      assert.ok(b.visits.length)
      b.visits.forEach((v,i) => {
        assert.equal(scanned[v.col],v.time)
        assert.ok(v.time >= (b.visits[i-1]?.end ?? 0) && v.time < v.end && v.end <= finish)
      })
    }
    assert.ok(fleet[offset].visits[0].end > fleet[(offset+1)%3].visits[0].end)
  }
})

test('all-zero and tied peak calendars have accurate summaries and treasure counts', () => {
  const empty = renderReef(days,{username})
  assert.match(empty, /0 contributions · 0 active days/)
  assert.doesNotMatch(empty,/class="glint"/)
  const image = renderReef(live,{username})
  assert.equal(image.match(/class="glint"/g).length,1)
  assert.match(image, /16 contributions · 2 active days/)
  assert.ok(image.includes('Peak: 8 on ' + days[280].date))
  assert.equal(image.match(/class="sub sub/g).length,3)
  assert.match(image,/prefers-reduced-motion/)
})

test('every theme renders a self-contained, deterministic still', () => {
  const output = new Set()
  for (const theme of ['lagoon','abyss','aurora']) {
    const options={username,theme,animated:false}
    const svg = renderReef(live,options)
    assert.equal(svg,renderReef(live,options))
    assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|@keyframes|href="(?!#)/)
    assert.ok(svg.startsWith('<svg') && svg.trimEnd().endsWith('</svg>'))
    output.add(svg)
  }
  assert.equal(output.size,3)
})

test('rejects markup, gaps, short calendars and non-finite data', () => {
  assert.throws(()=>renderReef(days,{username:'x</text>'}))
  assert.throws(()=>renderReef(days,{username,theme:'__proto__'}))
  assert.throws(()=>renderReef(days.slice(1),{username}))
  assert.throws(()=>renderReef(days.with(1,days[0]),{username}))
  assert.throws(()=>renderReef(days.with(1,{...days[1],count:Infinity}),{username}))
})

test('both published previews match the generator and their JSON fixtures', () => {
  for (const [name, username] of [['calendar','GuguViolet89'],['sample','reef-demo']]) {
    const file = ext => readFileSync(new URL('../examples/' + name + '.' + ext, import.meta.url),'utf8')
    const preview = renderReef(JSON.parse(file('json')),{username})
    assert.equal(preview === file('svg'),true,name+' preview is outdated')
    assert.ok(preview.length < 200000)
  }
})
