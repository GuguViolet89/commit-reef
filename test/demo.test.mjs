import test from 'node:test'
import assert from 'node:assert/strict'
import { login, calendar } from '../demo.mjs'

test('lookup sends only valid GitHub usernames', () => {
  assert.equal(login(' @Reef-Team '), 'Reef-Team')
  assert.equal(login('a'), 'a')
  for (const value of ['@', 'https://example.org', 'octo?x', '-x', 'a--b', 'x-', 'z'.repeat(40)]) {
    assert.equal(login(value), null)
  }
})

test('browser accepts only consecutive, valid daily counts', () => {
  const rows = Array.from({ length: 366 }, (_, i) => ({
    date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10), count: i, level: 3
  }))
  const days = calendar(rows)
  assert.equal(days.length, 365)
  assert.deepEqual(days[0], { date: '2024-01-02', count: 1 })
  for (const bad of [{ count: -1 }, { count: '0' }, { count: 2.5 }, { date: '2024-02-31' }, { date: rows[4].date }]) {
    assert.throws(() => calendar(rows.with(8, { ...rows[8], ...bad })))
  }
  assert.throws(() => calendar(rows.slice(2)))
  assert.throws(() => calendar(undefined))
})
