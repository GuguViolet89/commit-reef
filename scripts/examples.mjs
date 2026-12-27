import {writeFile} from 'node:fs/promises'
import {fetchContributions} from '../src/github.mjs'
import {renderReef} from '../src/reef.mjs'

const user = 'GuguViolet89'
const actual = await fetchContributions(user)
let seed = 936
const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
const sample = actual.map(({date}, i) => {
  const hill = (1 + Math.sin(i / 10)) * .5
  const count = random() < .3 || (i >= 111 && i <= 121) ? 0 :
    Math.ceil(1 + 25 * hill ** 2 * random() ** 1.2)
  return { date, count: i === 266 ? 36 : count }
})
for (const [name, username, days] of [['calendar',user,actual],['sample','reef-demo',sample]]) {
  await writeFile('examples/' + name + '.json', JSON.stringify(days) + '\n')
  await writeFile('examples/' + name + '.svg', renderReef(days,{username}))
}
console.log('Generated public calendar and simulated sample.')
