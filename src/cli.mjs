import { writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { fetchContributions } from './github.mjs'
import { renderReef } from './reef.mjs'

const usage = 'node src/cli.mjs USERNAME [--theme lagoon|abyss|aurora] [--static] [--out reef.svg]'

async function main() {
  const {positionals, values} = parseArgs({
    allowPositionals: true,
    options: {
      theme: { type: 'string', default: 'lagoon' },
      out: { type: 'string', default: 'reef.svg' },
      static: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h' }
    }
  })
  if (values.help) return console.log(usage)
  if (positionals.length !== 1 || !values.out.endsWith('.svg')) throw new Error(usage)
  const [username] = positionals
  const days = await fetchContributions(username, {token: process.env.GITHUB_TOKEN})
  const svg = renderReef(days, {username, theme: values.theme, animated: !values.static})
  await writeFile(values.out, svg)
  console.log('Saved ' + values.out)
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
