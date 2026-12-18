// Read-only, sequential GitHub.com requests. Never follow redirects or response URLs.
export function github({ token, request = fetch, budget = 1000 }, provenance) {
  const cache = new Map();
  const blocked = new Set();
  let halt;
  provenance.requests = [];
  provenance.cacheHits = 0;

  async function read(path, body) {
    const key = JSON.stringify([path, body]);
    if (cache.has(key)) {
      provenance.cacheHits++;
      return cache.get(key);
    }
    const resource = body ? 'graphql' : path.startsWith('/search/') ? 'search' : 'core';
    if (halt) throw Error(halt);
    if (blocked.has(resource)) throw Error('rate limited');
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
      if (entry.status === 401) halt = 'HTTP 401';
      if (entry.retryAfter || entry.status === 429) halt = 'rate limited';
      if (entry.remaining === '0') blocked.add(resource);
      data = await response.json();
    } catch {
      throw Error('transport or invalid response');
    }
    if (data?.errors != null && !Array.isArray(data.errors)) throw Error('incomplete response');
    if (/secondary rate limit/i.test(data?.message)) halt = 'rate limited';
    if (data?.errors?.some(e => e.type === 'RATE_LIMITED') || /rate limit/i.test(data?.message)) {
      blocked.add(resource);
      throw Error('rate limited');
    }
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    if (data?.errors?.length || data == null || (body && !data.data)) throw Error('incomplete response');
    const result = { data, next: /rel="next"/.test(response.headers.get('link') || '') };
    // Bound retention of responses such as commit patches and comment pages.
    if (cache.size >= 8) cache.delete(cache.keys().next().value);
    cache.set(key, result);
    return result;
  }

  async function* pages(path, params = {}, field, onPage) {
    let count = 0;
    for (let page = 1; ; page++) {
      const qs = new URLSearchParams({ ...params, per_page: 100, page });
      const { data, next } = await read(`${path}?${qs}`);
      const items = field ? data[field] : data;
      if (!Array.isArray(items)) throw Error('invalid page');
      if (data.incomplete_results) throw Error('incomplete results');
      onPage?.(data);
      yield* items;
      count += items.length;
      if (!next) {
        if (count < data.total_count) throw Error('truncated results');
        return;
      }
      if (!items.length || (['items', 'workflow_runs'].includes(field) && count >= 1000)) throw Error('page limit');
    }
  }

  async function graph(query, variables) {
    return (await read('/graphql', { query, variables })).data.data;
  }

  return { graph, pages, get: async path => (await read(path)).data };
}
