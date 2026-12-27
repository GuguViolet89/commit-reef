const QUERY = `query ReefCalendar($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

function invalidCalendar() {
  throw new Error('Missing, incomplete or invalid GitHub contribution calendar.');
}

// GitHub starts its calendar on a Sunday. Keep exactly the latest 365 days.
function normalize(days) {
  if (days.length < 365) invalidCalendar();
  for (const day of days) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day.date) ||
        !Number.isSafeInteger(day.count) || day.count < 0) invalidCalendar();
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  let previous;
  for (const { date } of days) {
    const time = Date.parse(date);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date ||
        (previous !== undefined && time - previous !== 86_400_000)) invalidCalendar();
    previous = time;
  }
  return days.slice(-365);
}

function fromGraphQL(result) {
  if (result?.errors?.length) throw new Error('GitHub GraphQL could not return the contribution calendar.');
  const weeks = result?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) invalidCalendar();
  return weeks.flatMap(week => {
    if (!Array.isArray(week?.contributionDays)) invalidCalendar();
    return week.contributionDays.map(day => ({ date: day?.date, count: day?.contributionCount }));
  });
}

function fromPublicPage(html) {
  // Each tooltip is linked to its calendar cell by ID. Color levels are not counts.
  const counts = new Map();
  for (const [, attrs, label] of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/gi)) {
    const id = attrs.match(/\sfor="([^"]+)"/)?.[1];
    const amount = label.trim().match(/^(No|\d+|\d{1,3}(?:,\d{3})+) contributions? on /i)?.[1];
    if (id && amount) counts.set(id, /^no$/i.test(amount) ? 0 : Number(amount.replaceAll(',', '')));
  }
  const days = [];
  for (const [cell] of html.matchAll(/<td\b[^>]*\sdata-date="[^"]*"[^>]*>/gi)) {
    const date = cell.match(/\sdata-date="([^"]*)"/)?.[1];
    const id = cell.match(/\sid="([^"]+)"/)?.[1];
    const count = counts.get(id);
    const level = cell.match(/\sdata-level="(\d+)"/)?.[1];
    if (level !== undefined && (level === '0') !== (count === 0)) invalidCalendar();
    days.push({ date, count });
  }
  return days;
}

/** Fetch a full year from GitHub. Credentials are only sent to the GraphQL endpoint. */
export async function fetchContributions(username, { token, fetchImpl = globalThis.fetch } = {}) {
  if (typeof username !== 'string' || !/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(username)) {
    throw new Error('Expected a GitHub username, without @ or a URL.');
  }
  const headers = { 'User-Agent': 'Commit-Reef', 'Accept-Language': 'en-US' };
  const options = { headers, redirect: 'error', signal: AbortSignal.timeout(25_000) };
  let url = `https://github.com/users/${username}/contributions`;
  if (token) {
    url = 'https://api.github.com/graphql';
    headers.Authorization = `Bearer ${token}`;
    headers['Content-Type'] = 'application/json';
    options.method = 'POST';
    options.body = JSON.stringify({ query: QUERY, variables: { login: username } });
  }

  let response, payload;
  try {
    response = await fetchImpl(url, options);
    if (response.ok) payload = token ? await response.json() : await response.text();
  } catch {
    // Never include request headers, raw responses or errors from HTTP clients.
    throw new Error('Could not read the GitHub calendar. Check your connection and try again.');
  }
  if (!response.ok) throw new Error(`GitHub calendar request failed (HTTP ${response.status}).`);
  return normalize(token ? fromGraphQL(payload) : fromPublicPage(payload));
}
