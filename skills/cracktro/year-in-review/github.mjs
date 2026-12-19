import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Only allowlisted fields leave the client: a shape names the fields to keep
// (1 keeps a value as-is), arrays are projected item by item, and everything else,
// including titles, bodies, names, emails and payloads, is dropped before caching.
export function pick(value, shape) {
  if (shape === 1 || value == null) return value;
  if (typeof shape === 'function') return shape(value);
  if (Array.isArray(shape)) [shape] = shape;
  if (Array.isArray(value)) return value.map(item => pick(item, shape));
  if (typeof value !== 'object') return undefined;
  const out = {};
  for (const [key, inner] of Object.entries(shape)) if (key in value) out[key] = pick(value[key], inner);
  return out;
}
export const USER = { login: 1, type: 1 };

// A private, per-credential response cache shared by later runs. Only successful,
// scrubbed responses are stored, so a rerun replays them and retries only the gaps.
export function diskCache(dir, token, { maxAge = 7 * 86400000, now = Date.now } = {}) {
  const space = createHash('sha256').update(`cracktro-year-cache-v2\0${token ?? ''}`).digest('hex').slice(0, 16);
  const root = join(dir, space);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const file = key => join(root, `${createHash('sha256').update(key).digest('hex')}.json`);
  return {
    get(key) {
      try {
        const entry = JSON.parse(readFileSync(file(key), 'utf8'));
        if (entry.key === key && now() - entry.at <= maxAge) return entry;
      } catch {}
    },
    set(key, value) {
      const target = file(key), temporary = `${target}.${process.pid}.tmp`;
      writeFileSync(temporary, JSON.stringify({ key, at: now(), ...value }), { mode: 0o600 });
      renameSync(temporary, target);
    },
  };
}

const sleeper = ms => new Promise(resolve => setTimeout(resolve, ms));

// Read-only, sequential GitHub.com requests. Never follow redirects or response URLs.
// Primary limits are tracked per resource; the client waits for a reset when it is
// within maxWait, otherwise stops that resource so the next run resumes from cache.
export function github({ token, request = fetch, budget = 1000, cache, maxWait = 0, retries = 2,
  sleep = sleeper, clock = Date.now }, provenance) {
  const memory = new Map();
  const limits = {};
  let halt;
  provenance.requests = [];
  provenance.cacheHits = 0;
  provenance.cacheOldest = null;
  provenance.waitedMs = 0;

  async function pause(ms) {
    provenance.waitedMs += ms;
    await sleep(ms);
  }
  async function ready(resource) {
    const limit = limits[resource];
    if (!limit || limit.remaining > 0) return;
    const wait = limit.reset - clock() + 1000;
    if (wait > maxWait) throw Error('rate limited');
    if (wait > 0) await pause(wait);
    delete limits[resource];
  }

  function replayed(hit) {
    provenance.cacheHits++;
    if (hit.at && (!provenance.cacheOldest || hit.at < Date.parse(provenance.cacheOldest)))
      provenance.cacheOldest = new Date(hit.at).toISOString();
  }
  // `store` false keeps a response in memory only; `defer` returns a commit that
  // writes it to disk later, once a whole page sequence has validated.
  async function read(path, body, shape, { store = true, defer = false } = {}) {
    const key = JSON.stringify([path, body]);
    const remembered = memory.get(key);
    const hit = remembered ?? (store ? cache?.get(key) : undefined);
    if (hit) {
      replayed(hit);
      return { data: hit.data, next: hit.next, commit: () => hit.commit?.() };
    }
    const resource = body ? 'graphql' : path.startsWith('/search/') ? 'search' : 'core';
    for (let attempt = 0, waited = 0; ; attempt++) {
      if (halt) throw Error(halt);
      await ready(resource);
      if (provenance.requests.length >= budget) throw Error('request budget');
      const entry = { path, ...body, status: 'unavailable' };
      provenance.requests.push(entry);
      let response, data;
      try {
        response = await request(`https://api.github.com${path}`, {
          headers: {
            Accept: 'application/vnd.github+json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...(body && { 'Content-Type': 'application/json' }),
          },
          redirect: 'error', signal: AbortSignal.timeout(30000),
          ...(body && { method: 'POST', body: JSON.stringify(body) }),
        });
        entry.status = response.status;
        entry.remaining = response.headers.get('x-ratelimit-remaining');
        entry.reset = response.headers.get('x-ratelimit-reset');
        entry.retryAfter = response.headers.get('retry-after');
        if (entry.remaining != null && entry.reset != null)
          limits[resource] = { remaining: Number(entry.remaining), reset: Number(entry.reset) * 1000 };
        data = await response.json();
      } catch {
        // DNS failures, resets and truncated bodies are usually transient.
        if (attempt < retries) {
          await pause(1000 * 4 ** attempt);
          continue;
        }
        throw Error('transport or invalid response');
      }
      if (entry.status === 401) halt = 'HTTP 401';
      if (data?.errors != null && !Array.isArray(data.errors)) throw Error('incomplete response');
      const secondary = entry.retryAfter || entry.status === 429 || /secondary rate limit/i.test(data?.message);
      const primary = data?.errors?.some(e => e.type === 'RATE_LIMITED') || /rate limit/i.test(data?.message)
        || (entry.remaining === '0' && [403, 429].includes(entry.status));
      if (secondary || primary) {
        const reset = limits[resource]?.reset;
        const wait = entry.retryAfter ? Number(entry.retryAfter) * 1000
          : reset ? reset - clock() + 1000 : 60000;
        if (Number.isFinite(wait) && wait <= maxWait && waited < 3) {
          waited++;
          attempt--;
          delete limits[resource];
          await pause(Math.max(wait, 0));
          continue;
        }
        if (secondary) halt = 'rate limited';
        limits[resource] = { remaining: 0, reset: Infinity };
        if (!(entry.status === 429 && !data?.message)) throw Error('rate limited');
      }
      if (response.status >= 500 && attempt < retries) {
        await pause(1000 * 4 ** attempt);
        continue;
      }
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      if (data?.errors?.length || data == null || (body && !data.data)) throw Error('incomplete response');
      if (!body && !shape) throw Error('invalid page');
      const result = { data: body ? data : pick(data, shape), next: /rel="next"/.test(response.headers.get('link') || '') };
      let saved = false;
      const commit = () => {
        // An incomplete search page is a failure to retry, not a response to replay.
        if (saved || !store || !cache || result.data?.incomplete_results) return;
        cache.set(key, { data: result.data, next: result.next });
        saved = true;
      };
      if (!defer) commit();
      // Bound in-process retention; the disk cache holds the rest.
      if (memory.size >= 8) memory.delete(memory.keys().next().value);
      memory.set(key, { ...result, commit });
      return { ...result, commit };
    }
  }

  // A page sequence reaches the disk cache only once every page has validated, so a
  // resumed run never stitches pages of different ages or replays a truncated list.
  async function* pages(path, params = {}, field, shape, onPage) {
    let count = 0;
    const commits = [];
    const page = field ? { [field]: [shape], total_count: 1, incomplete_results: 1, ...onPage?.shape } : [shape];
    for (let number = 1; ; number++) {
      const qs = new URLSearchParams({ ...params, per_page: 100, page: number });
      const { data, next, commit } = await read(`${path}?${qs}`, undefined, page, { defer: true });
      commits.push(commit);
      const items = field ? data[field] : data;
      if (!Array.isArray(items)) throw Error('invalid page');
      if (data.incomplete_results) throw Error('incomplete results');
      onPage?.(data);
      yield* items;
      count += items.length;
      if (!next) {
        if (count < data.total_count) throw Error('truncated results');
        for (const save of commits) save();
        return;
      }
      if (!items.length || (['items', 'workflow_runs'].includes(field) && count >= 1000)) throw Error('page limit');
    }
  }

  // Per-entity results, such as one PR from a batched query, cached under their own
  // stable key so batch membership never changes what a later run can replay.
  function recall(key) {
    const hit = cache?.get(key);
    if (hit) replayed(hit);
    return hit?.data;
  }
  function remember(key, data) {
    cache?.set(key, { data });
  }

  async function graph(query, variables, options) {
    return (await read('/graphql', { query, variables }, undefined, options)).data.data;
  }

  return { graph, pages, recall, remember,
    get: async (path, shape, options) => (await read(path, undefined, shape, options)).data,
    // A deferred read whose caller decides whether to commit it to disk.
    peek: (path, shape) => read(path, undefined, shape, { defer: true }),
    left: () => budget - provenance.requests.length, graphql: Boolean(token) };
}
