import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { collect } from './collect.mjs';
import { diskCache, github } from './github.mjs';
import { minimize } from './privacy.mjs';
import { discover, steering } from './analysis.mjs';

const subject = 'Ada';
const ada = { login: subject, type: 'User' };
const peer = { login: 'bob', type: 'User' };
const agent = { login: 'copilot-swe-agent[bot]', type: 'Bot' };
const bot = { login: 'dependabot[bot]', type: 'Bot' };
const repo = 'org/project';
const day = '2024-02-29T12:30:00Z';
const previous = '2023-01-01T00:00:00Z';
const later = '2025-01-01T00:00:00Z';
const settings = { year: 2024, subject, token: 'FAKE_SECRET', now: Date.parse(later) };
const repository = { nameWithOwner: repo, visibility: 'PUBLIC' };
const page = (nodes, endCursor = null) => ({ nodes, pageInfo: { endCursor, hasNextPage: !!endCursor } });
const pr = (number, user) => ({
  repository_url: `https://api.github.com/repos/${repo}`, number, user,
  labels: [], comments: 1, created_at: day, pull_request: {},
});
const comment = (user, id = 1) => ({ id, user, created_at: day, body: 'NEVER STORE' });

const graphActor = user => user && { login: user.login.replace(/\[bot\]$/, ''), __typename: user.type };
const conn = (nodes, totalCount = nodes.length) => ({ totalCount, nodes });
const comments = list => conn(list.map(c => ({ databaseId: c.id, createdAt: c.created_at ?? day, author: graphActor(c.user) })));
const prNode = ({ comments: notes = [], reviews = [], files = [], closing = [], ...rest } = {}) => ({
  __typename: 'PullRequest', createdAt: day, mergedAt: null, additions: 0, deletions: 0, changedFiles: files.length,
  author: null, mergedBy: null, mergeCommit: null, comments: comments(notes),
  reviews: conn(reviews.map(r => ({ databaseId: r.id, state: r.state, submittedAt: r.submitted_at ?? null,
    author: graphActor(r.user), comments: conn((r.inline ?? []).map(c => ({ databaseId: c.id, author: graphActor(c.user) }))) }))),
  files: conn(files.map(path => ({ path }))), closingIssuesReferences: conn(closing), ...rest,
});
const issueNode = ({ comments: notes = [], events = [], ...rest } = {}) => ({
  __typename: 'Issue', comments: comments(notes), timelineItems: conn(events), ...rest });
const repoNode = (extra = {}) => ({
  nameWithOwner: repo, visibility: 'PUBLIC', isPrivate: false, createdAt: previous, isFork: false, isArchived: false,
  defaultBranchRef: { name: 'main' }, primaryLanguage: { name: 'JavaScript' },
  languages: { edges: [{ size: 200, node: { name: 'JavaScript' } }] },
  releases: conn([]), deployments: conn([]), milestones: conn([]), ...extra,
});
const empty = () => ({ repositoryContributions: page([]), restrictedContributionsCount: 0 });

// GraphQL batches are answered per alias: `items` maps issue numbers to nodes,
// `contributions` maps a month's start to its collection.
function mock(routes = {}, { items = {}, repository = repoNode(), contributions = empty, failItems } = {}) {
  const calls = [];
  const request = async (url, init) => {
    const { pathname, searchParams } = new URL(url);
    const { query, variables } = init.body ? JSON.parse(init.body) : {};
    const name = query ? query.split(/[ (]/)[1] : pathname.replace(`/repos/${repo}`, '');
    calls.push({ name, variables, searchParams, url, init });
    if (Object.hasOwn(routes, name)) {
      const result = typeof routes[name] === 'function' ? routes[name](calls.at(-1)) : routes[name];
      return result instanceof Response ? result : Response.json(result);
    }
    const aliases = prefix => Object.keys(variables).filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length));
    switch (name) {
      case 'Overview': return Response.json({ data: { user: Object.fromEntries(aliases('f').map(i =>
        [`m${i}`, contributions(variables[`f${i}`])])) } });
      case 'Repositories': return Response.json({ data: Object.fromEntries(aliases('o').map(i => [`r${i}`, repository])) });
      case 'Items': {
        const numbers = aliases('k').map(i => variables[`k${i}`]);
        if (failItems && numbers.some(failItems))
          return Response.json({ data: null, errors: [{ message: 'NEVER STORE' }] });
        return Response.json({ data: Object.fromEntries(aliases('k').map(i =>
          [`i${i}`, { issueOrPullRequest: items[variables[`k${i}`]] ?? null }])) });
      }
      case 'Discussions': return Response.json({ data: { search: page([]) } });
      case '/search/issues': return Response.json({ items: [], total_count: 0 });
      case '': return Response.json({ full_name: repo, visibility: 'public', private: false, created_at: previous });
      case '/languages': return Response.json({ JavaScript: 200 });
      case '/actions/workflows': return Response.json({ workflows: [], total_count: 0 });
      case '/actions/runs': return Response.json({ workflow_runs: [], total_count: 0 });
      default: return Response.json([]);
    }
  };
  return { request, calls };
}

const revisions = authors => authors.map((author, i) => ({
  sha: `a${i}`, author, commit: { committer: { date: '2024-03-01T00:00:00Z' } } }));

test('comment-only discovery links operator feedback, change requests and revisions without attributing agent work to the operator', async () => {
  const { request, calls } = mock({
    '/search/issues': { items: [pr(1, agent), pr(2, agent), { ...pr(3, agent), created_at: previous }, pr(4, bot)] },
    '/pulls/1/commits': revisions([agent, peer, null]),
  }, { items: {
    1: prNode({ comments: [comment(ada), comment(peer, 2)],
      reviews: [{ id: 6, user: ada, state: 'CHANGES_REQUESTED', submitted_at: day, inline: [comment(ada, 7)] }] }),
    2: prNode({ comments: [comment(peer, 3)] }),
    3: prNode({ comments: [comment(ada, 4)] }),
    4: prNode({ comments: [comment(ada, 5)] }),
  } });
  const data = await collect({ ...settings, request });
  assert.deepEqual(data.provenance.gaps, []);
  const feedback = data.events.filter(e => e.links?.[0] === `${repo}:pr:1` && !e.context);
  assert.deepEqual(feedback.map(e => e.kind), ['comment', 'inline', 'review']);
  assert.ok(feedback.every(e => e.peerType === 'agent' && e.actor === 'ada'));
  assert.ok(feedback.at(-1).changesRequested);
  assert.deepEqual(data.events.filter(e => e.kind === 'revision').map(e => e.actorType), ['agent', 'human', 'unknown']);
  assert.deepEqual(data.events.filter(e => e.kind === 'pr').map(e => [e.id, e.actorType, e.context]),
    [[`${repo}:pr:1`, 'agent', true]]);
  assert.equal(data.events.find(e => e.id.endsWith(':comment:4')).peerType, 'agent');
  assert.equal(data.events.find(e => e.id.endsWith(':comment:5')).peerType, 'bot');
  // Candidates and other items each take one batch; only steered PRs read REST revisions.
  assert.equal(calls.filter(c => c.name === 'Items').length, 2);
  assert.equal(calls.filter(c => c.name === 'Overview').length, 1);
  assert.ok(!calls.some(c => /^\/(issues|pulls)\/\d+(\/(comments|reviews))?$/.test(c.name)));
  assert.ok(!calls.some(c => ['/pulls/2/commits', '/pulls/4/commits'].includes(c.name)));
  assert.deepEqual(data.provenance.waves.map(w => w.name),
    ['overview', 'repositories', 'candidates', 'items', 'context', 'releases', 'commits', 'automation']);
  assert.ok(calls.some(c => c.searchParams.get('q')?.includes('involves:Ada')));
  assert.ok(calls.some(c => c.searchParams.get('q')?.includes('commenter:Ada')));
  assert.doesNotMatch(JSON.stringify(data), /FAKE_SECRET|NEVER STORE/);
  const { rows } = minimize(data, {}, Buffer.alloc(32));
  assert.equal(rows.filter(r => r.self && r.onPR && r.peerType === 'agent').length, 4);
  const review = rows.find(r => r.changesRequested);
  assert.ok(rows.some(r => r.kind === 'revision' && !r.self && r.agent === review.agent
    && r.time > review.time && r.links[0] === review.links[0]));
});

test('publication, not draft creation, sets the feedback clock across monthly boundaries', async () => {
  const { request, calls } = mock({
    '/search/issues': { items: [{ ...pr(1, agent), created_at: previous, updated_at: later }] },
    '/pulls/1/commits': [{ sha: 'before', author: agent, commit: { committer: { date: '2024-02-15T00:00:00Z' } } }],
  }, { items: { 1: prNode({ createdAt: previous, mergedAt: '2024-03-01T00:00:00Z', author: graphActor(agent),
    mergedBy: graphActor(ada), reviews: [
      { id: 6, user: ada, state: 'CHANGES_REQUESTED', submitted_at: day, inline: [comment(ada, 7)] },
      { id: 8, user: ada, state: 'PENDING', inline: [comment(ada, 9)] },
    ] }) } });
  const data = await collect({ ...settings, month: 2, request });
  assert.equal(data.provenance.start, '2024-02-01T00:00:00.000Z');
  assert.equal(data.provenance.endExclusive, '2024-03-01T00:00:00.000Z');
  assert.equal(data.coverage.length, 1);
  assert.equal(calls.filter(c => c.name === 'Overview').length, 1);
  const { rows } = minimize(data, {}, Buffer.alloc(32));
  assert.deepEqual(steering(rows), { prs: 1, comments: 1, reviews: 1, requests: 1, followed: 0, returned: 0 });
  assert.deepEqual(data.events.filter(e => e.kind === 'inline').map(e => [e.id, e.date]),
    [[`${repo}:inline:7`, new Date(day).toISOString()]]);
  assert.ok(!data.events.some(e => e.kind === 'merge'));
  await assert.rejects(collect({ ...settings, month: 2, previous: true, request }), /Invalid month/);
});

test('partial GraphQL data and a failed batch item isolate the failure and never become evidence or monthly zeros', async () => {
  const { request, calls } = mock({
    Discussions: { data: { search: page([{ repository, author: graphActor(ada), number: 1, createdAt: day }]) },
      errors: [{ message: 'NEVER STORE' }] },
    '/search/issues': { items: [pr(1, agent), pr(2, agent)] },
    '/pulls/1/commits': Response.json({ message: 'NEVER STORE' }, { status: 403 }),
  }, { items: { 1: prNode({ comments: [comment(ada)] }), 2: prNode() }, failItems: n => n === 2 });
  const data = await collect({ ...settings, month: 2, request });
  assert.doesNotMatch(JSON.stringify(data), /NEVER STORE/);
  assert.ok(!data.events.some(e => e.kind === 'discussion'));
  // The failing pair is split until item 2 fails alone.
  assert.deepEqual(calls.filter(c => c.name === 'Items').map(c => Object.keys(c.variables).length), [6, 3, 3]);
  assert.ok(data.provenance.gaps.some(g => g.source === `${repo}:pr:2:reviews` && g.reason === 'incomplete response'));
  const report = discover(minimize(data, {}, Buffer.alloc(32)));
  assert.deepEqual(report.timelines, { candidates: 2, attempted: 2, usable: 1, complete: 0, failed: 1, capped: 0,
    unattempted: 0, omitted: ['comments', 'details', 'inline', 'reviews', 'revisions'] });
  const card = report.stories.find(s => s.id === 'steering');
  assert.equal(card.points[1].value, null);
  assert.match(card.detail, /unknown reviews/);
  assert.match(card.detail, /Usable timelines: 1 of 2 candidates/);
  assert.equal(report.monthly.feedbackPRs, 1);
  assert.equal(report.monthly.comments, 1);
  assert.equal(report.monthly.reviews, null);
  assert.equal(discover(minimize(data, { mode: 'anonymous' }, Buffer.alloc(32))).timelines, undefined);
});

test('triage requires an explicit issue event, not a comment or an unrelated timeline entry', async () => {
  const { request } = mock({ '/search/issues': { items: [{ ...pr(2, peer), pull_request: undefined }] } }, { items: {
    2: issueNode({ comments: [comment(ada)], events: [
      { __typename: 'LabeledEvent', id: 'L', actor: graphActor(ada), createdAt: day },
      { __typename: 'ClosedEvent', id: 'C', actor: graphActor(peer), createdAt: day },
    ] }),
  } });
  const data = await collect({ ...settings, request });
  assert.deepEqual(data.events.map(e => [e.kind, e.peer]), [['comment', 'bob'], ['triage', 'bob']]);
});

test('long threads fall back to paginated REST for that item only', async () => {
  // Item 2's last 100 comments are all in-window, so earlier in-window ones may be missing.
  const long = issueNode({ comments: [comment(ada, 2)] });
  long.comments.totalCount = 150;
  const { request, calls } = mock({
    '/search/issues': { items: [2, 3].map(n => ({ ...pr(n, peer), pull_request: undefined })) },
    '/issues/2/comments': [comment(ada, 2), comment(ada, 1)],
    '/issues/2/events': [{ id: 9, event: 'labeled', actor: ada, created_at: day }],
  }, { items: { 2: long, 3: issueNode({ comments: [comment(ada, 4)] }) } });
  const data = await collect({ ...settings, repos: [repo], request });
  assert.deepEqual(data.provenance.gaps, []);
  assert.ok(calls.some(c => c.name === '/issues/2/comments'));
  assert.ok(!calls.some(c => c.name === '/issues/3/comments'));
  assert.deepEqual(data.events.filter(e => e.kind === 'comment').map(e => e.id).sort(),
    [`${repo}:comment:1`, `${repo}:comment:2`, `${repo}:comment:4`]);
  assert.ok(data.events.some(e => e.id === `${repo}:triage:9`));
});

test('follows GraphQL and REST pages and links closing issues and exact annotated tag targets', async () => {
  const { request, calls } = mock({
    Discussions: ({ variables }) => ({ data: { search: variables.after ? page([
      { repository, number: 42, createdAt: day, author: graphActor(ada) },
    ]) : page([], 'cursor') } }),
    '/search/issues': { items: [pr(8, ada)] },
    // GraphQL returned one of two files, so this PR's files are paged over REST.
    '/pulls/8/files': ({ searchParams }) => searchParams.get('page') === '1'
      ? Response.json([{ filename: 'test/file.js' }], { headers: { Link: '<https://example.org/>; rel="next"' } })
      : [{ filename: 'README.md' }],
  }, {
    items: { 8: { ...prNode({ files: ['test/file.js'], closing: [{ repository, number: 2, createdAt: day }],
      author: graphActor(ada), mergedBy: graphActor(peer), additions: 10, deletions: 5,
      mergedAt: '2024-03-01T12:30:00Z', mergeCommit: { oid: 'match' } }), changedFiles: 2 } },
    repository: repoNode({ releases: conn(['match', 'other'].map((oid, databaseId) => ({
      databaseId, tagName: `v${databaseId + 1}`, publishedAt: '2024-04-01T01:23:00Z', author: graphActor(peer), tagCommit: { oid } }))) }),
  });
  const data = await collect({ ...settings, repos: [repo], request });
  assert.deepEqual(data.provenance.gaps, []);
  assert.ok(data.coverage.every(m => m.status === 'complete'));
  assert.ok(data.events.some(e => e.kind === 'discussion'));
  const row = data.events.find(e => e.kind === 'pr');
  assert.deepEqual(row.files, ['test/file.js', 'README.md']);
  assert.equal(row.size, 15);
  assert.equal(row.durationDays, 1);
  assert.deepEqual(row.links, [`${repo}:issue:2`, `${repo}:release:0`]);
  assert.ok(data.events.filter(e => ['release', 'issue'].includes(e.kind)).every(e => e.context && e.actorType === 'unknown'));
  assert.ok(calls.every(c => c.url.startsWith('https://api.github.com/') && c.init.redirect === 'error'));
  assert.ok(calls.every(c => c.name !== 'Overview'));
  assert.ok(!calls.some(c => /\/git\/|\/releases|\/pulls\/8$/.test(c.name)));
});

test('anonymous scoped runs use the REST path for repositories and items', async () => {
  const { request, calls } = mock({
    '/search/issues': { items: [pr(1, agent)] },
    '/issues/1/comments': [comment(ada)],
    '/pulls/1/reviews': [{ id: 6, user: ada, state: 'APPROVED', submitted_at: day }],
    '/pulls/1/commits': revisions([agent]),
  });
  const data = await collect({ ...settings, token: null, repos: [repo], request });
  assert.ok(!calls.some(c => c.init.body));
  assert.deepEqual(data.provenance.gaps.map(g => g.reason), ['discussions require authentication']);
  assert.deepEqual(data.events.filter(e => !e.context).map(e => e.kind).sort(), ['comment', 'review']);
  assert.equal(data.events.filter(e => e.kind === 'revision').length, 1);
});

test('months span two UTC years, context stays separate, current paired workflow configuration identifies runs', async () => {
  const path = '.github/workflows/daily.lock.yml';
  const { request, calls } = mock({
    '/contents/.github/workflows': [path, '.github/workflows/daily.md'].map(path => ({ path, type: 'file' })),
    [`/contents/${path}`]: { encoding: 'base64', content: Buffer.from('# gh-aw-metadata: {}\nNEVER STORE').toString('base64') },
    '/actions/workflows': { workflows: [{ id: 1, path, created_at: day }] },
    '/actions/runs': ({ searchParams }) => ({ workflow_runs: searchParams.get('created').startsWith('2024-02') ?
      [{ actor: ada, id: 1, path, created_at: day, workflow_id: 1, head_sha: 'abc' }] : [] }),
    '/commits': [day, later].map((date, i) => ({ sha: `c${i}`, author: ada, commit: { author: { date } } })),
    '/commits/c0': { stats: { total: 7 }, files: [{ filename: 'src/file.go' }] },
    '/commits/c1': { stats: { total: 5 }, files: [] },
  }, {
    contributions: from => ({
      repositoryContributions: page(from === previous ? [{ occurredAt: previous, repository }] : []),
      restrictedContributionsCount: Number(from === previous),
      commitContributionsByRepository: [{ repository: { nameWithOwner: 'private/hidden', visibility: 'PRIVATE' } }],
    }),
    repository: repoNode({
      deployments: conn([{ databaseId: 1, creator: graphActor(peer), createdAt: day, commitOid: 'abc' }]),
      milestones: conn([{ number: 1, creator: graphActor(ada), createdAt: day }]),
    }),
  });
  const data = await collect({ ...settings, request, previous: true });
  assert.equal(data.coverage.length, 24);
  assert.equal(data.coverage[0].status, 'partial');
  assert.ok(data.coverage.slice(1).every(m => m.status === 'complete'));
  assert.ok(!calls.some(c => c.url.includes('private/hidden') || JSON.stringify(c.variables ?? {}).includes('hidden')));
  // Twenty-four months of contribution groups take two aliased requests, not 24.
  assert.equal(calls.filter(c => c.name === 'Overview').length, 2);
  assert.equal(data.events.find(e => e.kind === 'repository').actor, 'ada');
  assert.equal(data.events.find(e => e.kind === 'deployment').actor, 'unknown');
  assert.equal(data.events.find(e => e.kind === 'milestone').actor, 'ada');
  assert.ok(data.events.find(e => e.kind === 'run').agentic);
  assert.ok(data.events.find(e => e.kind === 'run').context);
  assert.deepEqual(data.events.filter(e => e.kind === 'commit').map(e => e.size), [7]);
  assert.equal(data.provenance.repositories[repo].languages.JavaScript, 200);
  assert.doesNotMatch(JSON.stringify(data), /NEVER STORE/);
});

test('authorization and caps fail closed; time-limited snapshots do not infer future zeros', async () => {
  await assert.rejects(collect({ ...settings, token: null }), /GH_TOKEN/);
  await assert.rejects(collect({ ...settings, repos: ['org/..'] }), /Invalid/);
  const { request, calls } = mock({ '/search/issues': { items: [], total_count: 1001 } },
    { repository: repoNode({ visibility: 'PRIVATE', isPrivate: true }) });
  const data = await collect({ ...settings, repos: [repo], request });
  assert.ok(data.coverage.every(m => m.status === 'missing'));
  assert.ok(!calls.some(c => c.name === '/commits'));
  assert.ok(data.provenance.gaps.some(g => g.reason === 'truncated results'));
  assert.ok(data.provenance.gaps.some(g => g.reason === 'repository unavailable'));
  const limited = mock({}, { repository: repoNode({ visibility: 'PRIVATE', isPrivate: true }) }).request;
  const partial = await collect({ ...settings, repos: [repo], request: limited, includePrivate: true,
    now: Date.parse(day), budget: 6 });
  assert.equal(partial.coverage[0].status, 'partial');
  assert.equal(partial.coverage[2].status, 'missing');
  assert.ok(partial.provenance.gaps.some(g => g.reason === 'request budget'));
  assert.equal(partial.provenance.requests.length, 6);
});

test('request ceiling keeps unattempted candidates in the denominator', async () => {
  const { request } = mock({ '/search/issues': { items: [pr(1, agent), pr(2, agent), pr(3, bot)] } },
    { items: { 1: prNode(), 2: prNode(), 3: prNode() } });
  const data = await collect({ ...settings, repos: [repo], month: 2, request, budget: 6 });
  const report = discover(minimize(data, {}, Buffer.alloc(32)));
  assert.equal(report.timelines.candidates, 2);
  assert.equal(report.timelines.unattempted, 2);
  assert.equal(report.monthly.feedbackPRs, null);
});

test('a private disk cache resumes an exhausted run, stores no text and never crosses credentials', async t => {
  const dir = `.cache-test-${randomUUID()}`;
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { request, calls } = mock({
    '/search/issues': { items: [pr(1, agent)] },
    '/pulls/1/commits': revisions([agent]).map(c => ({ ...c,
      commit: { ...c.commit, message: 'NEVER STORE', author: { email: 'NEVER STORE', name: 'NEVER STORE' } } })),
  }, { items: { 1: prNode({ comments: [{ ...comment(ada), body: 'NEVER STORE' }] }) } });
  const run = (budget, token = settings.token) =>
    collect({ ...settings, token, repos: [repo], request, budget, cache: diskCache(dir, token) });
  const first = await run(6);
  assert.ok(first.provenance.gaps.some(g => g.reason === 'request budget'));
  const before = calls.length;
  const second = await run(1000);
  assert.deepEqual(second.provenance.gaps, []);
  const fresh = await collect({ ...settings, repos: [repo], request });
  // The first run's six reads replay from disk; only the unread waves reach the network.
  assert.equal(second.provenance.requests.length, fresh.provenance.requests.length - 6);
  assert.equal(calls.length - before, second.provenance.requests.length + fresh.provenance.requests.length);
  assert.ok(second.events.some(e => e.kind === 'revision'));
  const [space] = readdirSync(dir);
  for (const file of readdirSync(`${dir}/${space}`)) {
    const path = `${dir}/${space}/${file}`;
    assert.doesNotMatch(readFileSync(path, 'utf8'), /NEVER STORE|FAKE_SECRET/);
    if (process.platform !== 'win32') assert.equal(statSync(path).mode & 0o077, 0);
  }
  // An incomplete search page is retried by the next run, never replayed.
  const incomplete = { request: async () => Response.json({ items: [], total_count: 1, incomplete_results: true }) };
  for (let i = 0; i < 2; i++) {
    const provenance = {};
    const api = github({ ...incomplete, cache: diskCache(dir, 'INCOMPLETE') }, provenance);
    await assert.rejects(async () => { for await (const _ of api.pages('/search/issues', { q: 'x' }, 'items', {})); },
      /incomplete results/);
    assert.equal(provenance.requests.length, 1);
  }
  const other = await run(1000, 'OTHER_SECRET');
  assert.equal(other.provenance.requests.length, fresh.provenance.requests.length);
  assert.equal(readdirSync(dir).length, 3);
});

test('rate limits wait for the reset within max-wait and transport failures retry with backoff', async () => {
  let now = 1_000_000, sleeps = [];
  const sleep = async ms => { sleeps.push(ms); now += ms; };
  const clock = () => now;
  const reset = () => String((now + 30000) / 1000);
  let failures = 1, limited = true;
  const request = async url => {
    if (url.endsWith('/flaky') && failures-- > 0) throw Error('getaddrinfo ENOTFOUND');
    if (url.endsWith('/limited') && limited) {
      limited = false;
      return Response.json({ message: 'API rate limit exceeded' },
        { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': reset() } });
    }
    return Response.json({ ok: true }, { headers: { 'x-ratelimit-remaining': '5', 'x-ratelimit-reset': reset() } });
  };
  const provenance = {};
  const api = github({ request, sleep, clock, maxWait: 60000 }, provenance);
  assert.deepEqual(await api.get('/flaky', { ok: 1 }), { ok: true });
  assert.deepEqual(sleeps, [1000]);
  assert.deepEqual(await api.get('/limited', { ok: 1 }), { ok: true });
  assert.equal(sleeps.at(-1), 31000);
  assert.equal(provenance.waitedMs, sleeps.reduce((a, b) => a + b));
  limited = true;
  const strict = github({ request, sleep, clock: () => now, maxWait: 0 }, {});
  await assert.rejects(strict.get('/limited', { ok: 1 }), /rate limited/);
  await assert.rejects(strict.get('/other', { ok: 1 }), /rate limited/);
});

test('per-run cache and rate limit stop repeated requests without reusing another authorization', async () => {
  const { request, calls } = mock({ '/limited': Response.json({}, { status: 429, headers: { 'Retry-After': '60' } }) });
  const provenance = {};
  const api = github({ request }, provenance);
  await api.get('/one', { ok: 1 });
  await api.get('/one', { ok: 1 });
  await assert.rejects(api.get('/limited', { ok: 1 }), /429/);
  await assert.rejects(api.get('/two', { ok: 1 }), /rate limited/);
  await github({ request }, {}).get('/one', { ok: 1 });
  assert.equal(provenance.cacheHits, 1);
  assert.equal(provenance.requests.at(-1).retryAfter, '60');
  assert.equal(calls.length, 3);
});

test('CLI failures never echo private argument values, file contents or exception details', () => {
  for (const name of ['collect', 'export']) {
    const cli = fileURLToPath(new URL(`./${name}.mjs`, import.meta.url));
    const result = spawnSync(process.execPath, [cli, '--NEVER-PRINT'], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /NEVER-PRINT|file:|Error:|stack/i);
    assert.match(result.stderr, /failed/);
  }
});

test('local archive and Git imports are offline, deduplicated, scope-limited and omit text and email', async t => {
  const dir = `.collection-test-${randomUUID()}`;
  mkdirSync(dir);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { env: {
    ...process.env, GIT_AUTHOR_DATE: day, GIT_COMMITTER_DATE: day, GIT_AUTHOR_NAME: 'Ada',
    GIT_AUTHOR_EMAIL: '123+Ada@users.noreply.github.com', GIT_COMMITTER_NAME: 'Ada',
    GIT_COMMITTER_EMAIL: '123+Ada@users.noreply.github.com',
  } });
  git('init', '-q');
  writeFileSync(`${dir}/README.md`, 'NEVER STORE\n');
  git('add', 'README.md');
  git('-c', 'commit.gpgSign=false', 'commit', '-qm', 'NEVER STORE');
  const file = `${dir}/events.json.gz`;
  const row = { repo: { name: repo }, public: true, type: 'IssueCommentEvent', created_at: day,
    payload: { action: 'created', comment: comment(ada), issue: { user: peer, number: 33 } } };
  const archive = [row, row, { ...row, repo: { name: 'other/repo' } }, { ...row, public: false }];
  writeFileSync(file, gzipSync(archive.map(e => JSON.stringify(e)).join('\n')));
  const data = await collect({ ...settings, repos: [repo], offline: true, includePrivate: true,
    git: [{ repo, dir }], archives: [file], request: () => assert.fail() });
  assert.equal(data.provenance.requests.length, 0);
  assert.equal(data.provenance.duplicates, 1);
  assert.equal(data.events.length, 2);
  const commit = data.events.find(e => e.kind === 'commit');
  assert.equal(commit.public, false);
  assert.deepEqual(commit.files, ['README.md']);
  assert.equal(commit.size, 1);
  assert.equal(data.coverage[1].status, 'partial');
  assert.doesNotMatch(JSON.stringify(data), /NEVER STORE|noreply/);
  const cli = fileURLToPath(new URL('./collect.mjs', import.meta.url));
  const out = `${dir}/raw.json`;
  const run = () => execFileSync(process.execPath, [cli, '--subject', subject, '--year', '2024',
    '--previous', '--offline', '--archive', file, '--repo', repo, '--out', out], { stdio: 'pipe' });
  run();
  const snapshot = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(snapshot.events.length, 1);
  assert.equal(snapshot.coverage.length, 24);
  if (process.platform !== 'win32') assert.equal(statSync(out).mode & 0o077, 0);
  assert.throws(run, /EEXIST/);
});
