import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { isMain } from '../is-main.mjs';
import { diskCache, github } from './github.mjs';
import { collectRemote } from './remote.mjs';
import { readArchive, readGit } from './local.mjs';

const login = /^[a-z\d][a-z\d-]{0,38}$/i;
const repository = /^[a-z\d-]{1,39}\/(?!\.{1,2}$)[a-z\d_.-]{1,100}$/i;
const lower = s => s?.toLowerCase();
const iso = ms => new Date(ms).toISOString();

function identity(user) {
  const name = lower(user?.login);
  if (!name || name === 'ghost') return ['unknown', 'unknown'];
  const type = user.type || user.__typename;
  if ((name === 'copilot' && type === 'Bot') ||
      /^(copilot|copilot-swe-agent|github-copilot|claude|openai-codex|chatgpt-codex-connector)\[bot\]$/.test(name))
    return [name, 'agent'];
  if (type === 'Bot' || name.endsWith('[bot]')) return [name, 'bot'];
  return [name, type === 'User' ? 'human' : 'unknown'];
}

export async function collect(options) {
  const { subject, year, month, previous = false, repos = [], includePrivate = false,
    offline = false, archives = [], git = [], budget = 1000, now = Date.now() } = options;
  const first = year - Number(previous);
  if (month !== undefined && (previous || !Number.isInteger(month) || month < 1 || month > 12 ||
      Date.UTC(year, month - 1) > now)) throw Error('Invalid month or comparison');
  if (!login.test(subject ?? '') || !Number.isInteger(year) || first < 2008 || year > new Date(now).getUTCFullYear()
      || !Number.isSafeInteger(budget) || budget < 1 || ![...repos, ...git.map(g => g.repo)].every(r => repository.test(r)))
    throw Error('Invalid subject, year, repository or budget');
  if (offline && !archives.length && !git.length) throw Error('Offline collection requires --archive or --git');
  if (!offline && !options.token && (!repos.length || includePrivate))
    throw Error('Set GH_TOKEN or GITHUB_TOKEN for discovery or private access');

  const scope = new Set(repos.map(lower));
  const start = Date.UTC(first, month ? month - 1 : 0), end = Math.min(Date.UTC(year, month ?? 12), now + 1);
  const months = Array.from({ length: month ? 1 : 12 * (1 + Number(previous)) }, (_, i) => {
    const index = month ? month - 1 : i;
    const from = Date.UTC(first, index), until = Date.UTC(first, index + 1);
    return { month: iso(from).slice(0, 7), from, until, observed: false, gap: until > end };
  });
  const provenance = {
    snapshot: iso(now), start: iso(start), endExclusive: iso(end), repos: [...scope],
    includePrivate, authenticated: !offline && Boolean(options.token), budget,
    repositories: {}, gaps: [], sources: [], local: [], duplicates: 0,
  };
  const api = github(options, provenance);
  const rows = new Map();
  const allowed = repo => repository.test(repo) && (!scope.size || scope.has(lower(repo)));
  const self = user => lower(user?.login) === lower(subject);
  function gap(source, reason, period = months) {
    provenance.gaps.push({ source, reason, from: period[0].month, to: period.at(-1).month });
    for (const m of period) m.gap = true;
  }
  function fail(source, e, period = months) {
    // Local errors may contain paths, Git output or entire input records.
    const safe = /^(rate limited|request budget|transport or invalid response|HTTP \d{3}|incomplete response|invalid page|incomplete results|truncated results|page limit|cursor limit|repository unavailable|invalid archive|git unavailable)$/;
    gap(source, safe.test(e?.message) ? e.message : 'unavailable', period);
  }
  async function attempt(source, task, period = months) {
    try {
      const result = await task();
      provenance.sources.push(source);
      return result;
    } catch (e) {
      fail(source, e, period);
    }
  }
  function add({ repo, public: visible, kind, key, date, user, other, source, context = false, ...details }) {
    const time = Date.parse(date);
    if (!(time >= start && time < end) || !allowed(repo) || (!visible && !includePrivate) || key == null) return;
    const direct = self(user) || self(other);
    if (!direct && !context) return;
    repo = lower(repo);
    const id = `${repo}:${kind}:${key}`;
    const [actor, actorType] = identity(direct || (context && ['pr', 'revision'].includes(kind)) ? user : null);
    const [peer, peerType] = identity(other);
    const record = {
      id, repo, kind, date: iso(time), public: visible === true, actor, actorType, source,
      ...((!direct || kind === 'revision') && { context: true }),
      ...(direct && other && actor !== peer && { peer, peerType }), ...details,
    };
    const prior = rows.get(id);
    if (prior) provenance.duplicates++;
    // Prefer direct evidence to contextual placeholders, then API records to supplements.
    if (!prior || (prior.context && !record.context)) rows.set(id, record);
    if (prior) rows.get(id).public = prior.public && record.public;
    const month = months.find(m => m.from <= time && m.until > time);
    month.observed = true;
    return rows.get(id);
  }
  const ctx = { api, now, start, end, months, subject, includePrivate, scope, self, allowed, add, attempt, fail, gap, provenance,
    knownCommit: (repo, sha) => rows.get(`${repo}:commit:${sha}`),
    agent: user => identity(user)[1] === 'agent' };
  if (!offline) await collectRemote(ctx);
  else gap('offline', 'supplemental sources only');
  for (const file of archives) await attempt('gh-archive', () => readArchive(ctx, file));
  for (const item of git) {
    if (allowed(item.repo)) await attempt(`git:${item.repo}`, () => readGit(ctx, item));
  }
  const coverage = months.map(({ month, observed, gap }) =>
    ({ month, status: !observed ? 'missing' : gap ? 'partial' : 'complete' }));
  // Discovery may match an old mention without any in-window interaction.
  const activity = [...rows.values()];
  const projectYear = row => `${row.repo}:${row.date.slice(0, 4)}`;
  const relevant = new Set(activity.filter(row => !row.context).map(projectYear));
  const events = activity.filter(row => scope.has(row.repo) || relevant.has(projectYear(row)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return { subject, year, ...(month && { month }), events, coverage, provenance };
}

if (isMain(import.meta.url)) {
  try {
    const string = { type: 'string' }, list = { ...string, multiple: true }, flag = { type: 'boolean' };
    const { values: v } = parseArgs({ options: {
      subject: string, year: string, month: string, out: string, repo: list, previous: flag, budget: string,
      'include-private': flag, offline: flag, archive: list, git: list, cache: string, 'max-age': string, 'max-wait': string,
    } });
    const number = (value, fallback) => value == null ? fallback : Number(value);
    const maxAge = number(v['max-age'], 168), maxWait = number(v['max-wait'], 15);
    if (![maxAge, maxWait].every(n => Number.isFinite(n) && n >= 0)) throw Error('Invalid cache or wait limit');
    const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
    if (!v.out) throw Error('Expected --out');
    const git = v.git?.map(arg => {
      const i = arg.indexOf('=');
      if (i < 1 || i === arg.length - 1) throw Error('Expected --git owner/name=path');
      return { repo: arg.slice(0, i), dir: arg.slice(i + 1) };
    });
    const data = await collect({
      subject: v.subject, year: Number(v.year), month: v.month === undefined ? undefined : Number(v.month),
      previous: v.previous, repos: v.repo, git,
      includePrivate: v['include-private'], offline: v.offline, archives: v.archive,
      budget: v.budget == null ? undefined : Number(v.budget), token, maxWait: maxWait * 60000,
      cache: v.cache && !v.offline ? diskCache(v.cache, token, { maxAge: maxAge * 3600000 }) : undefined,
    });
    await writeFile(v.out, JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600 });
    const { requests, cacheHits, gaps } = data.provenance;
    console.error(`Saved ${data.events.length} events (${requests?.length ?? 0} requests, ${cacheHits ?? 0} cached); `
      + `inspect ${gaps.length} coverage gaps before use.${v.cache && gaps.length ? ' Rerun with the same --cache to resume.' : ''}`);
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Collection failed (EEXIST)' : 'Collection failed; see collection.md');
    process.exitCode = 1;
  }
}
