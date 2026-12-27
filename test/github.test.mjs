import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchContributions } from '../src/github.mjs';

const days = Array.from({ length: 366 }, (_, i) => ({
  date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
  count: i === 40 ? 1256 : i % 4,
}));

function page(data) {
  const cells = data.map(({ date, count }, i) =>
    `<td data-date="${date}" id="day-${i}" data-level="${count ? 1 : 0}"></td>`);
  const tips = data.map(({ count }, i) =>
    `<tool-tip for="day-${i}">${count ? count.toLocaleString('en-US') : 'No'} contribution${count === 1 ? '' : 's'} on May 1st.</tool-tip>`);
  return cells.reverse().join('') + tips.join('');
}

function graph(data) {
  const weeks = [];
  for (let i = 0; i < data.length; i += 7) {
    weeks.push({ contributionDays: data.slice(i, i + 7).map(({ date, count }) =>
      ({ date, contributionCount: count })) });
  }
  return { data: { user: { contributionsCollection: { contributionCalendar: { weeks } } } } };
}

test('public calendar joins tooltip counts by ID and returns the latest 365 days', async () => {
  let request;
  const result = await fetchContributions('test-user', {
    fetchImpl: async (url, options) => {
      request = { url, options };
      return new Response(page(days));
    },
  });
  assert.equal(request.url, 'https://github.com/users/test-user/contributions');
  assert.equal(request.options.headers.Authorization, undefined);
  assert.equal(request.options.headers['Accept-Language'], 'en-US');
  assert.deepEqual(result, days.slice(1));
});

test('GraphQL request uses variables and refuses redirects', async () => {
  let request;
  const result = await fetchContributions('test-user', {
    token: 'unit-test',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return Response.json(graph(days));
    },
  });
  assert.equal(request.url, 'https://api.github.com/graphql');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.redirect, 'error');
  assert.equal(request.options.headers.Authorization, 'Bearer unit-test');
  assert.deepEqual(JSON.parse(request.options.body).variables, { login: 'test-user' });
  assert.deepEqual(result, days.slice(1));
});

test('accepts a valid zero-activity year, rejects broken HTML instead of assuming zero', async () => {
  const read = html => fetchContributions('test', { fetchImpl: async () => new Response(html) });
  const empty = days.map(day => ({ ...day, count: 0 }));
  assert.deepEqual(await read(page(empty)), empty.slice(1));
  for (const html of ['', page(days).replace('for="day-3"', ''), page(days).replace('1,256', 'No')]) {
    await assert.rejects(read(html), /invalid GitHub/);
  }
});

test('rejects duplicate, missing or invalid dates and malformed counts', async () => {
  const read = data => fetchContributions('test', {
    token: 'unit-test', fetchImpl: async () => Response.json(graph(data)),
  });
  await assert.rejects(read(days.slice(2)), /invalid GitHub/);
  await assert.rejects(read(days.filter((_, i) => i !== 27)), /invalid GitHub/);
  for (const bad of [{ date: days[2].date }, { date: '2024-02-31' }, { count: -1 }, { count: 0.5 }]) {
    await assert.rejects(read(days.with(3, { ...days[3], ...bad })), /invalid GitHub/);
  }
});

test('rejects malformed usernames before making any request', async () => {
  let calls = 0;
  for (const name of ['', '../user', 'bad--user', '-user', 'user-', 'x'.repeat(40), undefined]) {
    await assert.rejects(fetchContributions(name, { fetchImpl: () => { calls++; } }), /username/);
  }
  assert.equal(calls, 0);
});

test('never echoes authentication details or retries a failed token request anonymously', async () => {
  const token = 'do-not-display';
  for (const fixture of [
    () => { throw new Error(token); },
    () => new Response(token, { status: 401 }),
    () => new Response(token),
    () => Response.json({ ...graph(days), errors: [{ message: token }] }),
  ]) {
    let calls = 0;
    await assert.rejects(fetchContributions('test', {
      token, fetchImpl: async () => { calls++; return fixture(); },
    }), error => !error.message.includes(token));
    assert.equal(calls, 1);
  }
});
