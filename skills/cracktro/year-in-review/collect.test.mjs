import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { collect } from './collect.mjs';
import { github } from './github.mjs';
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

function mock(routes = {}) {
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
    switch (name) {
      case 'Repositories': return Response.json({ data: { user: { contributionsCollection: {
        repositoryContributions: page([]), restrictedContributionsCount: 0,
      } } } });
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

test('comment-only discovery links operator feedback, change requests and revisions without attributing agent work to the operator', async () => {
  const { request, calls } = mock({
    '/search/issues': { items: [pr(1, agent), pr(2, agent), { ...pr(3, agent), created_at: previous }, pr(4, bot)] },
    '/issues/1/comments': [comment(ada), comment(peer, 2)],
    '/issues/2/comments': [comment(peer, 3)],
    '/issues/3/comments': [comment(ada, 4)],
    '/issues/4/comments': [comment(ada, 5)],
    '/pulls/1/reviews': [{ id: 6, user: ada, state: 'CHANGES_REQUESTED', submitted_at: day }],
    '/pulls/1/comments': [{ ...comment(ada, 7), pull_request_review_id: 6 }],
    '/pulls/1/commits': [agent, peer, null].map((author, i) => ({
      sha: `a${i}`, author, commit: { committer: { date: '2024-03-01T00:00:00Z' } },
    })),
  });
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
  assert.ok(!calls.some(c => ['/pulls/2/commits', '/pulls/4/commits'].includes(c.name)));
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
    '/pulls/1/reviews': [
      { id: 6, user: ada, state: 'CHANGES_REQUESTED', submitted_at: day },
      { id: 8, user: ada, state: 'PENDING', submitted_at: day },
    ],
    '/pulls/1/comments': [
      { ...comment(ada, 7), created_at: previous, pull_request_review_id: 6 },
      { ...comment(ada, 9), created_at: '2024-02-01T00:00:00Z', pull_request_review_id: 8 },
    ],
    '/pulls/1/commits': [{ sha: 'before', author: agent, commit: { committer: { date: '2024-02-15T00:00:00Z' } } }],
    '/pulls/1': { user: agent, merged_at: '2024-03-01T00:00:00Z', merged_by: ada },
  });
  const data = await collect({ ...settings, month: 2, request });
  assert.equal(data.provenance.start, '2024-02-01T00:00:00.000Z');
  assert.equal(data.provenance.endExclusive, '2024-03-01T00:00:00.000Z');
  assert.equal(data.coverage.length, 1);
  assert.equal(calls.filter(c => c.name === 'Repositories').length, 1);
  const { rows } = minimize(data, {}, Buffer.alloc(32));
  assert.deepEqual(steering(rows), { prs: 1, comments: 1, reviews: 1, requests: 1, followed: 0, returned: 0 });
  assert.equal(data.events.find(e => e.kind === 'inline').date, new Date(day).toISOString());
  assert.ok(!data.events.some(e => e.kind === 'merge'));
  await assert.rejects(collect({ ...settings, month: 2, previous: true, request }), /Invalid month/);
});

test('partial GraphQL data, failed review reads and private errors cannot become evidence or monthly zeros', async () => {
  const { request } = mock({
    Discussions: { data: { search: page([{ repository, author: ada, number: 1, createdAt: day }]) },
      errors: [{ message: 'NEVER STORE' }] },
    '/search/issues': { items: [pr(1, agent), pr(2, agent)] },
    '/issues/1/comments': [comment(ada)],
    '/pulls/1/reviews': () => { throw Error('NEVER STORE'); },
    '/pulls/1/commits': Response.json({ message: 'NEVER STORE' }, { status: 403 }),
    '/issues/2/comments': Response.json({ message: 'NEVER STORE' }, { status: 403 }),
    '/pulls/2/reviews': Response.json({ message: 'NEVER STORE' }, { status: 403 }),
  });
  const data = await collect({ ...settings, month: 2, request });
  assert.doesNotMatch(JSON.stringify(data), /NEVER STORE/);
  assert.ok(!data.events.some(e => e.kind === 'discussion'));
  const report = discover(minimize(data, {}, Buffer.alloc(32)));
  assert.deepEqual(report.timelines, { candidates: 2, attempted: 2, usable: 1, complete: 0, failed: 1, capped: 0,
    unattempted: 0, omitted: ['comments', 'reviews', 'revisions'] });
  const card = report.stories.find(s => s.id === 'steering');
  assert.equal(card.points[1].value, null);
  assert.match(card.detail, /unknown reviews/);
  assert.match(card.detail, /Usable timelines: 1 of 2 candidates/);
  assert.deepEqual(report.monthly, { window: '2024-02', lowerBounds: true, openedPRs: null, alsoMerged: null,
    openedIssues: null, feedbackPRs: 1, comments: 1, reviews: null, changeRequests: null, revisedPRs: null, returnedPRs: null });
  assert.equal(discover(minimize(data, { mode: 'anonymous' }, Buffer.alloc(32))).timelines, undefined);
});

test('triage requires an explicit issue event, not a comment or an unrelated timeline entry', async () => {
  const { request } = mock({
    '/search/issues': { items: [{ ...pr(2, peer), pull_request: undefined }] },
    '/issues/2/comments': [comment(ada)],
    '/issues/2/events': ['labeled', 'referenced', 'closed'].map((event, id) =>
      ({ id, event, actor: id === 2 ? peer : ada, created_at: day })),
  });
  const data = await collect({ ...settings, request });
  assert.deepEqual(data.events.map(e => [e.kind, e.peer]), [['comment', 'bob'], ['triage', 'bob']]);
});

test('follows GraphQL and REST pages and links closing issues and exact annotated tag targets', async () => {
  const { request, calls } = mock({
    Discussions: ({ variables }) => ({ data: { search: variables.after ? page([
      { repository, number: 42, createdAt: day, author: ada },
    ]) : page([], 'cursor') } }),
    '/search/issues': { items: [pr(8, ada)] },
    '/pulls/8': { number: 8, user: ada, created_at: day, additions: 10, deletions: 5, changed_files: 2,
      merged_at: '2024-03-01T12:30:00Z', merged_by: peer, merge_commit_sha: 'match' },
    '/pulls/8/files': ({ searchParams }) => searchParams.get('page') === '1'
      ? Response.json([{ filename: 'test/file.js' }], { headers: { Link: '<https://example.org/>; rel="next"' } })
      : [{ filename: 'README.md' }],
    ClosingIssues: { data: { repository: { pullRequest: { closingIssuesReferences: page([
      { repository, number: 2, createdAt: day },
    ]) } } } },
    '/releases': ['v1', 'v2'].map((tag_name, id) => ({ id, tag_name, published_at: '2024-04-01T01:23:00Z', author: peer })),
    '/git/ref/tags/v1': { object: { type: 'tag', sha: 'annotated' } },
    '/git/tags/annotated': { object: { type: 'commit', sha: 'match' } },
    '/git/ref/tags/v2': { object: { type: 'commit', sha: 'other' } },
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
  assert.ok(calls.every(c => c.name !== 'Repositories'));
});

test('months span two UTC years, context stays separate, current paired workflow configuration identifies runs', async () => {
  const path = '.github/workflows/daily.lock.yml';
  const { request, calls } = mock({
    Repositories: ({ variables }) => ({ data: { user: { contributionsCollection: {
      repositoryContributions: page(variables.from === previous ? [{ occurredAt: previous, repository }] : []),
      restrictedContributionsCount: Number(variables.from === previous),
      commitContributionsByRepository: [{ repository: { nameWithOwner: 'private/hidden', visibility: 'PRIVATE' } }],
    } } } }),
    '/contents/.github/workflows': [path, '.github/workflows/daily.md'].map(path => ({ path, type: 'file' })),
    [`/contents/${path}`]: { encoding: 'base64', content: Buffer.from('# gh-aw-metadata: {}\nNEVER STORE').toString('base64') },
    '/actions/workflows': { workflows: [{ id: 1, path, created_at: day }] },
    '/actions/runs': ({ searchParams }) => ({ workflow_runs: searchParams.get('created').startsWith('2024-02') ?
      [{ actor: ada, id: 1, path, created_at: day, workflow_id: 1, head_sha: 'abc' }] : [] }),
    '/deployments': [{ id: 1, creator: peer, created_at: day }],
    '/milestones': [{ id: 1, creator: ada, created_at: day }],
    '/commits': [day, later].map((date, i) => ({ sha: `c${i}`, author: ada, commit: { author: { date } } })),
    '/commits/c0': { stats: { total: 7 }, files: [{ filename: 'src/file.go' }] },
    '/commits/c1': { stats: { total: 5 }, files: [] },
  });
  const data = await collect({ ...settings, request, previous: true });
  assert.equal(data.coverage.length, 24);
  assert.equal(data.coverage[0].status, 'partial');
  assert.ok(data.coverage.slice(1).every(m => m.status === 'complete'));
  assert.ok(!calls.some(c => c.url.includes('private/hidden')));
  assert.equal(calls.filter(c => c.name === 'Repositories').length, 24);
  assert.equal(data.events.find(e => e.kind === 'repository').actor, 'ada');
  assert.equal(data.events.find(e => e.kind === 'deployment').actor, 'unknown');
  assert.equal(data.events.find(e => e.kind === 'milestone').actor, 'ada');
  assert.ok(data.events.find(e => e.kind === 'run').agentic);
  assert.ok(data.events.find(e => e.kind === 'run').context);
  assert.deepEqual(data.events.filter(e => e.kind === 'commit').map(e => e.size), [7]);
  assert.equal(data.provenance.repositories[repo].languages.JavaScript, 200);
});

test('authorization and caps fail closed; time-limited snapshots do not infer future zeros', async () => {
  await assert.rejects(collect({ ...settings, token: null }), /GH_TOKEN/);
  await assert.rejects(collect({ ...settings, repos: ['org/..'] }), /Invalid/);
  const { request, calls } = mock({
    '': { full_name: repo, private: true, visibility: 'private' },
    '/search/issues': { items: [], total_count: 1001 },
  });
  const data = await collect({ ...settings, repos: [repo], request });
  assert.ok(data.coverage.every(m => m.status === 'missing'));
  assert.ok(!calls.some(c => c.name === '/commits'));
  assert.ok(data.provenance.gaps.some(g => g.reason === 'truncated results'));
  const partial = await collect({ ...settings, repos: [repo], request, includePrivate: true, now: Date.parse(day), budget: 6 });
  assert.equal(partial.coverage[0].status, 'partial');
  assert.equal(partial.coverage[2].status, 'missing');
  assert.ok(partial.provenance.gaps.some(g => g.reason === 'request budget'));
  assert.equal(partial.provenance.requests.length, 6);
});

test('per-run cache and rate limit stop repeated requests without reusing another authorization', async () => {
  const { request, calls } = mock({ '/limited': Response.json({}, { status: 429, headers: { 'Retry-After': '60' } }) });
  const provenance = {};
  const api = github({ request }, provenance);
  await api.get('/one');
  await api.get('/one');
  await assert.rejects(api.get('/limited'), /429/);
  await assert.rejects(api.get('/two'), /rate limited/);
  await github({ request }, {}).get('/one');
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

test('request ceiling keeps unattempted candidates in the denominator', async () => {
  const { request } = mock({ '/search/issues': { items: [pr(1, agent), pr(2, agent), pr(3, bot)] } });
  const data = await collect({ ...settings, repos: [repo], month: 2, request, budget: 7 });
  const report = discover(minimize(data, {}, Buffer.alloc(32)));
  assert.equal(report.timelines.candidates, 2);
  assert.equal(report.timelines.unattempted, 2);
  assert.equal(report.monthly.feedbackPRs, null);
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
