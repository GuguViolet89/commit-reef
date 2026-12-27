import { renderReef } from './src/reef.mjs'

const owner = 'GuguViolet89'
const filename = 'commit-reef.svg'
const api = 'https://github-contributions-api.jogruber.de/v4/'

export function login(value) {
  const name = value.trim().replace(/^@/, '')
  return /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(name) ? name : null
}

// Reject incomplete calendars instead of drawing missing days as zero.
export function calendar(rows) {
  if (!Array.isArray(rows) || rows.length < 365 || rows.length > 372) throw Error('invalid')
  let last
  return rows.map(({ date, count }) => {
    const ms = Date.parse(date)
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== date ||
        (last != null && ms - last !== 86400000) ||
        !Number.isSafeInteger(count) || count < 0) throw Error('invalid')
    last = ms
    return { date, count }
  }).slice(-365)
}

const en = {
  username: 'GitHub username', search: 'Diving…', back: 'Previous reef', copied: 'Copied!',
  invalid: 'Enter a GitHub username only, without a URL.',
  missing: 'Profile not found. Check the username.',
  limit: 'Search limit reached. Wait a moment and try again.',
  failed: 'Could not load this calendar. Please try again.',
  unavailable: 'No preview available', previous: 'Still showing',
  alt: name => 'Underwater contribution calendar for @' + name
}
const zh = {
  kicker: 'GitHub 主页动图', intro: '让过去一年的 GitHub 贡献在海底长成一片珊瑚礁。',
  username: 'GitHub 用户名', launch: '下潜', source: '查询时会将用户名发送给',
  theme: '配色', lagoon: '浅海', abyss: '深渊', aurora: '极光', motion: '动画',
  sample: '示例海域', back: '返回原海域', loading: '正在测绘海底…', search: '下潜中…',
  embed: '添加到你的 README', upload: '将', paste: '上传至 README.md 所在目录，再粘贴 Markdown。',
  download: '下载 SVG', copy: '复制 Markdown', copied: '已复制', manual: '请选择并复制这段 Markdown',
  invalid: '请填写 GitHub 用户名，无需输入网址。',
  missing: '找不到该用户，请核对用户名。', limit: '查询过于频繁，请稍后再试。',
  failed: '无法读取这份贡献日历，请稍后再试。', unavailable: '暂无预览', previous: '当前仍显示',
  alt: name => '@' + name + ' 的海底贡献日历'
}

function start() {
  const $ = selector => document.querySelector(selector)
  const form = $('#explore'), input = $('#username'), img = $('#preview')
  const submit = form.querySelector('button'), sample = $('#sample-reef'), motion = $('#motion')
  const language = $('#language'), copy = $('#markdown'), download = $('#download')
  const labels = document.querySelectorAll('[data-i]')
  for (const el of labels) en[el.dataset.i] = el.textContent
  let text = en, current, previous, error, copying, busy = false
  motion.checked = !matchMedia('(prefers-reduced-motion: reduce)').matches

  function update() {
    for (const el of labels) el.textContent = text[el.dataset.i]
    language.textContent = text === en ? '中文' : 'EN'
    language.lang = text === en ? 'zh-CN' : 'en'
    document.documentElement.lang = text === en ? 'en' : 'zh-CN'
    input.placeholder = text.username
    input.setAttribute('aria-label', text.username)
    $('#error').textContent = error ? text[error] + (current ? ' ' + text.previous + ' @' + current.username : '') : ''
    $('figure').setAttribute('aria-busy', String(busy))
    $('#loader').hidden = !!current
    $('#loader').textContent = busy ? text.loading : text.unavailable
    if (current) img.alt = text.alt(current.username)
    sample.disabled = submit.disabled = busy
    input.readOnly = busy
    download.disabled = copy.disabled = busy || !current
    if (busy) submit.querySelector('span').textContent = text.search
    if (current?.sample) sample.querySelector('span').textContent = text.back
    if (copying) copy.querySelector('span').textContent = text.copied
  }

  function show(data) {
    if (!data) return
    const theme = $('input[name=theme]:checked').value
    const svg = renderReef(data.days, { username: data.username, theme, animated: motion.checked })
    const old = img.src
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
    if (old) URL.revokeObjectURL(old)
    img.hidden = false
    current = data
    $('#feedback').textContent = text.alt(current.username)
    $('#fallback').hidden = true
    clearTimeout(copying)
    copying = null
    update()
  }

  async function load(name, kind) {
    if (busy) return
    error = null
    busy = true
    update()
    const local = kind !== 'query'
    const url = local ? './examples/' + kind + '.json' : api + name + '?y=last'
    try {
      const result = await fetch(url, {
        credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(18000)
      })
      if (!result.ok) {
        error = !local && result.status === 404 ? 'missing' : result.status === 429 ? 'limit' : 'failed'
        return
      }
      const payload = await result.json()
      const days = calendar(local ? payload : payload.contributions)
      if (kind === 'sample') previous = current
      show({ username: name, days, sample: kind === 'sample' })
      if (kind === 'query') input.value = name
    } catch {
      error = 'failed'
    } finally {
      busy = false
      update()
    }
  }

  form.onsubmit = event => {
    event.preventDefault()
    const name = login(input.value)
    if (name) return load(name, 'query')
    error = 'invalid'
    update()
    input.focus()
  }
  sample.onclick = () => {
    error = null
    if (!current?.sample) return load('reef-demo', 'sample')
    if (previous) show(previous)
    else load(owner, 'calendar')
  }
  language.onclick = () => {
    text = text === en ? zh : en
    update()
  }
  $('fieldset').onchange = motion.onchange = () => show(current)
  download.onclick = () => {
    const a = document.createElement('a')
    a.href = img.src
    a.download = filename
    document.body.append(a)
    a.click()
    a.remove()
  }
  copy.onclick = async () => {
    const markdown = '![' + text.alt(current.username) + '](./' + filename + ')'
    try {
      await navigator.clipboard.writeText(markdown)
      $('#feedback').textContent = text.copied
      clearTimeout(copying)
      copying = setTimeout(() => { copying = null; update() }, 2000)
      update()
    } catch {
      $('#fallback').hidden = false
      $('#code').value = markdown
      $('#code').select()
    }
  }
  load(owner, 'calendar')
}

if (typeof document !== 'undefined') start()
