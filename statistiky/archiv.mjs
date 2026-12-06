export const HOST = 'www.projektz.sk';
export const ZONE = 'Europe/Bratislava';
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
});
const hourFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE, hour: '2-digit', hourCycle: 'h23'
});
const DAY = 86400000;

export function localDay(time) { return dayFormat.format(time); }
export function shift(day, days) {
  return new Date(Date.parse(day + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10);
}

export function midnight(day) {
  // Bratislava is UTC+1 or UTC+2. At 23:00 UTC on the preceding
  // date the local calendar has already reached the requested day.
  const latest = Date.parse(day + 'T00:00:00Z') - 3600000;
  return new Date(latest - Number(hourFormat.format(latest)) * 3600000).toISOString();
}

export function groupStart(day, period) {
  if (period === 'roky') return day.slice(0, 4) + '-01-01';
  if (period === 'mesiace') return day.slice(0, 7) + '-01';
  if (period === 'tyzdne') {
    const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
    return shift(day, -((weekday + 6) % 7));
  }
  return day;
}

export async function ensureTable(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, visits INTEGER NOT NULL, views INTEGER NOT NULL, fetched_at TEXT NOT NULL)').run();
}

async function readDay(env, day, now) {
  const start = midnight(day);
  const end = [midnight(shift(day, 1)), now.toISOString()].sort()[0];
  const query = `query Traffic($account: String!, $filter: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
    viewer { accounts(filter: {accountTag: $account}) {
      totals: rumPageloadEventsAdaptiveGroups(limit: 1, filter: $filter) { count sum { visits } }
    } }
  }`;
  const variables = {account: env.ANALYTICS_ACCOUNT, filter: {
    siteTag: env.ANALYTICS_SITE, requestHost: HOST, bot: 0, datetime_geq: start, datetime_lt: end
  }};
  const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST', headers: {Authorization: 'Bearer ' + env.ANALYTICS_READ_TOKEN, 'Content-Type': 'application/json'},
    body: JSON.stringify({query, variables})
  });
  if (!response.ok) throw Error('Cloudflare Analytics HTTP ' + response.status);
  const result = await response.json();
  const totals = result.data?.viewer?.accounts?.[0]?.totals;
  if (result.errors?.length || !Array.isArray(totals) || totals.length > 1) throw Error('Neplatná odpoveď z Analytics');
  if (!totals.length) return {day, visits: 0, views: 0};
  const {count: views, sum} = totals[0];
  if (![views, sum?.visits].every(n => Number.isSafeInteger(n) && n >= 0)) throw Error('Neplatný súčet');
  return {day, visits: sum.visits, views};
}

export async function sync(env, now = new Date()) {
  if (!env.ANALYTICS_READ_TOKEN || !env.ANALYTICS_ACCOUNT || !env.ANALYTICS_SITE) throw Error('Chýba pripojenie k štatistikám');
  const db = env.ARCHIV;
  await ensureTable(db);
  const today = localDay(now);
  const earliest = [shift(today, -178), '2026-12-01'].sort()[1];
  const {results} = await db.prepare('SELECT day, fetched_at FROM daily WHERE day >= ?').bind(earliest).all();
  const known = new Map(results.map(row => [row.day, row.fetched_at]));
  const requested = new Set([today, shift(today, -1), shift(today, -2)]);
  // Fill gaps after outages without overwriting older archived days.
  for (let day = earliest; day < today && requested.size < 12; day = shift(day, 1)) {
    if (!known.has(day) || known.get(day) < midnight(shift(day, 1))) requested.add(day);
  }
  const upsert = db.prepare(`INSERT INTO daily(day,visits,views,fetched_at) VALUES(?,?,?,?)
    ON CONFLICT(day) DO UPDATE SET visits=excluded.visits,views=excluded.views,fetched_at=excluded.fetched_at
    WHERE daily.fetched_at < excluded.fetched_at`);
  for (const day of requested) {
    if (day < earliest) continue;
    const {visits, views} = await readDay(env, day, now);
    await upsert.bind(day, visits, views, now.toISOString()).run();
  }
}
