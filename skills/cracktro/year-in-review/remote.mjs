import { createHash } from 'node:crypto';
import { USER } from './github.mjs';

// Layered collection. Each wave reads the cheapest high-level evidence first, ranks
// what it found and spends the request budget on the next layer only where it
// matters. GraphQL batches replace per-item REST fan-out; REST remains the fallback
// for overflowing connections, bot commit authors and unauthenticated runs.

const iso = ms => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const range = (from, until) => `${iso(from)}..${iso(until - 1)}`;
const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
const ACTOR = 'login __typename';
// REST allowlists: the only fields any wave reads.
const SHAPE = {
  search: { repository_url: 1, number: 1, user: USER, labels: { name: 1 }, comments: 1, created_at: 1, pull_request: { url: 1 } },
  comment: { id: 1, user: USER, created_at: 1 },
  event: { id: 1, event: 1, actor: USER, created_at: 1 },
  review: { id: 1, state: 1, submitted_at: 1, user: USER },
  inline: { id: 1, user: USER, pull_request_review_id: 1 },
  pull: { merged_at: 1, created_at: 1, additions: 1, deletions: 1, merged_by: USER, user: USER, merge_commit_sha: 1, changed_files: 1 },
  file: { filename: 1 },
  revision: { sha: 1, author: USER, commit: { committer: { date: 1 } } },
  repository: { full_name: 1, visibility: 1, private: 1, created_at: 1, fork: 1, archived: 1, default_branch: 1, language: 1 },
  languages: 1,
  releases: { id: 1, published_at: 1, author: USER, tag_name: 1 },
  deployments: { id: 1, created_at: 1, creator: USER, sha: 1 },
  milestones: { id: 1, created_at: 1, creator: USER },
  ref: { object: { type: 1, sha: 1 } },
  commit: { sha: 1, author: USER, commit: { author: { date: 1 } } },
  workflow: { id: 1, path: 1, created_at: 1 },
  entry: { type: 1, path: 1 },
  // gh-aw lock headers are the only file contents read; keep at most 8 KiB of base64.
  lock: value => ({ encoding: value.encoding, content: String(value.content ?? '').slice(0, 8192) }),
  run: { id: 1, created_at: 1, event: 1, actor: USER, path: 1, workflow_id: 1, head_sha: 1 },
};
const searchPage = { items: [SHAPE.search], total_count: 1, incomplete_results: 1 };
// GraphQL bot logins omit the REST "[bot]" suffix; keep one spelling per actor.
export function actor(node) {
  if (!node?.login) return null;
  const bot = node.__typename === 'Bot';
  const login = bot && !/\[bot\]$/i.test(node.login) && node.login.toLowerCase() !== 'copilot' ? `${node.login}[bot]` : node.login;
  return { login, type: bot ? 'Bot' : node.__typename };
}

const contributions = `restrictedContributionsCount
  commitContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
  issueContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
  pullRequestContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
  pullRequestReviewContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
  repositoryContributions(first:100) {
    nodes { occurredAt repository { nameWithOwner visibility } }
    pageInfo { hasNextPage }
  }`;
const overview = months => `query Overview($login:String!, ${months.map((_, i) => `$f${i}:DateTime!, $t${i}:DateTime!`).join(', ')}) {
  user(login:$login) { ${months.map((_, i) => `m${i}: contributionsCollection(from:$f${i},to:$t${i}) { ${contributions} }`).join('\n')} }
}`;
const discussions = `query Discussions($q:String!, $after:String) {
  search(query:$q,type:DISCUSSION,first:100,after:$after) {
    nodes { ... on Discussion {
      number createdAt author { ${ACTOR} } repository { nameWithOwner visibility }
    } }
    pageInfo { hasNextPage endCursor }
  }
}`;
const closing = `query ClosingIssues($owner:String!, $repo:String!, $number:Int!, $after:String) {
  repository(owner:$owner,name:$repo) {
    pullRequest(number:$number) {
      closingIssuesReferences(first:100,after:$after) {
        nodes { number createdAt repository { nameWithOwner } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}`;
const repositoryFields = `nameWithOwner visibility isPrivate createdAt isFork isArchived
  defaultBranchRef { name } primaryLanguage { name }
  languages(first:25, orderBy:{field:SIZE, direction:DESC}) { edges { size node { name } } }
  releases(first:100, orderBy:{field:CREATED_AT, direction:DESC}) {
    totalCount nodes { databaseId publishedAt tagName author { ${ACTOR} } tagCommit { oid } } }
  deployments(first:100, orderBy:{field:CREATED_AT, direction:DESC}) {
    totalCount nodes { databaseId createdAt commitOid creator { ${ACTOR} } } }
  milestones(first:100, orderBy:{field:CREATED_AT, direction:DESC}) {
    totalCount nodes { number createdAt creator { ${ACTOR} } } }`;
const repositories = count => `query Repositories(${Array.from({ length: count }, (_, i) => `$o${i}:String!, $n${i}:String!`).join(', ')}) {
  ${Array.from({ length: count }, (_, i) => `r${i}: repository(owner:$o${i}, name:$n${i}) { ${repositoryFields} }`).join('\n')}
}`;
const triage = ['LabeledEvent', 'UnlabeledEvent', 'AssignedEvent', 'UnassignedEvent', 'MilestonedEvent',
  'DemilestonedEvent', 'ClosedEvent', 'ReopenedEvent'];
const itemComments = `comments(last:100) { totalCount nodes { databaseId createdAt author { ${ACTOR} } } }`;
const itemFields = `__typename
  ... on Issue { ${itemComments}
    timelineItems(first:100, itemTypes:[${triage.map(t => t.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()).join(', ')}]) {
      totalCount nodes { __typename ${triage.map(t => `... on ${t} { id createdAt actor { ${ACTOR} } }`).join(' ')} } }
  }
  ... on PullRequest { ${itemComments}
    createdAt mergedAt additions deletions changedFiles author { ${ACTOR} } mergedBy { ${ACTOR} } mergeCommit { oid }
    reviews(first:100) { totalCount nodes { databaseId state submittedAt author { ${ACTOR} }
      comments(first:50) { totalCount nodes { databaseId author { ${ACTOR} } } } } }
    files(first:100) { totalCount nodes { path } }
    closingIssuesReferences(first:25) { totalCount nodes { number createdAt repository { nameWithOwner } } }
  }`;
const items = count => `query Items(${Array.from({ length: count }, (_, i) => `$o${i}:String!, $n${i}:String!, $k${i}:Int!`).join(', ')}) {
  ${Array.from({ length: count }, (_, i) => `i${i}: repository(owner:$o${i}, name:$n${i}) { issueOrPullRequest(number:$k${i}) { ${itemFields} } }`).join('\n')}
}`;

// Batched results are cached per month, repository or item under a key versioned
// by the selected fields, so batch membership never changes what a rerun replays.
const version = text => createHash('sha256').update(text).digest('hex').slice(0, 12);
const VERSION = { month: version(contributions), repository: version(repositoryFields), item: version(itemFields) };

async function* connection(load) {
  let after = null;
  for (let page = 0; page < 10; page++) {
    const { nodes, pageInfo } = await load(after);
    yield* nodes;
    if (!pageInfo.hasNextPage) return;
    if (!pageInfo.endCursor || after === pageInfo.endCursor) break;
    after = pageInfo.endCursor;
  }
  throw Error('cursor limit');
}

const stops = /^(request budget|rate limited|HTTP 401)$/;
// Run a batched GraphQL wave. A failed batch is split until the failing item is
// isolated, so one inaccessible repository cannot void its neighbours. Budget and
// rate-limit stops are not split: cached batches still replay, the rest wait for a rerun.
async function waves(list, size, run, fail) {
  const queue = chunk(list, size);
  while (queue.length) {
    const group = queue.shift();
    try {
      await run(group);
    } catch (error) {
      if (group.length > 1 && !stops.test(error.message)) {
        const half = Math.ceil(group.length / 2);
        queue.unshift(group.slice(0, half), group.slice(half));
      } else for (const item of group) fail(item, error);
    }
  }
}

// Wave 1: monthly contribution groups for the whole window in one aliased query.
async function discover(ctx, repos) {
  const { api, subject, end, includePrivate, allowed, add, gap, fail, months } = ctx;
  // Closed months are stable; the ongoing month's moving bound makes its key change.
  const bounds = m => [iso(m.from), iso(Math.min(m.until, end) - 1)];
  const key = m => JSON.stringify(['contributions', VERSION.month, includePrivate, subject.toLowerCase(), ...bounds(m)]);
  const visible = ({ repository }) => includePrivate || repository.visibility === 'PUBLIC';
  // Public-only runs drop private repository names before they can be cached.
  function project({ restrictedContributionsCount, repositoryContributions, ...groups }) {
    return { restrictedContributionsCount,
      repositoryContributions: { ...repositoryContributions, nodes: repositoryContributions.nodes.filter(visible) },
      ...Object.fromEntries(Object.entries(groups).map(([name, list]) => [name, list.filter(visible)])),
      capped: repositoryContributions.pageInfo.hasNextPage || Object.values(groups).some(g => g.length >= 100) };
  }
  function apply(month, { restrictedContributionsCount, repositoryContributions, capped, ...groups }) {
    if (restrictedContributionsCount) gap('graphql', 'restricted contributions', [month]);
    if (capped) gap('graphql', 'repository cap', [month]);
    for (const { repository, occurredAt } of [...repositoryContributions.nodes, ...Object.values(groups).flat()]) {
      const repo = repository.nameWithOwner.toLowerCase();
      const isPublic = repository.visibility === 'PUBLIC';
      if (!allowed(repo) || (!isPublic && !includePrivate)) continue;
      repos.add(repo);
      if (occurredAt) add({ repo, public: isPublic, source: 'graphql', user: { login: subject, type: 'User' },
        date: occurredAt, kind: 'repository', key: 'created' });
    }
    month.observed = true;
    ctx.provenance.sources.push(`graphql:${month.month}`);
  }
  const open = months.filter(m => m.from < end);
  const misses = [];
  for (const month of open) {
    const collection = api.recall(key(month));
    if (collection) apply(month, collection);
    else misses.push(month);
  }
  await waves(misses, 12, async group => {
    const variables = { login: subject };
    group.forEach((m, i) => Object.assign(variables, { [`f${i}`]: bounds(m)[0], [`t${i}`]: bounds(m)[1] }));
    const data = await api.graph(overview(group), variables, { store: false });
    const collections = group.map((_, i) => project(data.user[`m${i}`]));
    group.forEach((month, i) => {
      apply(month, collections[i]);
      api.remember(key(month), collections[i]);
    });
  }, (month, error) => fail(`graphql:${month.month}`, error, [month]));
}

async function readDiscussions(ctx, repos, scope) {
  const { api, start, end, subject, add, allowed, includePrivate } = ctx;
  const q = `author:${subject} created:${end > ctx.now ? `>=${iso(start)}` : range(start, end)} ${scope ? `repo:${scope}` : ''} ${includePrivate ? '' : 'is:public'}`;
  for await (const d of connection(async after => (await api.graph(discussions, { q, after })).search)) {
    const repo = d.repository.nameWithOwner.toLowerCase();
    const visible = d.repository.visibility === 'PUBLIC';
    if (!allowed(repo) || (!visible && !includePrivate)) continue;
    repos.add(repo);
    add({ repo, public: visible, kind: 'discussion', key: d.number, user: actor(d.author),
      date: d.createdAt, source: 'graphql' });
  }
}

// Search returns at most 1,000 results. Bisect the update range until each slice
// fits rather than accept a truncated list. A day, or a qualifier past 32 slices,
// that still overflows is a gap. Slices sit on a power-of-two day grid from the
// window start, and an ongoing window drops its moving upper bounds, so queries
// (and their cache keys) stay stable from one run to the next.
const DAY = 86400000;
async function findIssues(ctx, repos, issues, scope) {
  const { start, end, subject, api, attempt, allowed, includePrivate, now } = ctx;
  const grid = start + 2 ** Math.ceil(Math.log2(Math.max(1, Math.ceil((now + 1 - start) / DAY)))) * DAY;
  const created = end > now ? '' : ` created:<=${iso(end - 1)}`;
  for (const qualifier of ['commenter', 'reviewed-by', 'involves', 'merged-by']) {
    const query = (from, to) => `${scope ? `repo:${scope}` : ''} ${includePrivate ? '' : 'is:public'} ${qualifier}:${subject} `
      + `updated:${to === grid ? `>=${iso(from)}` : range(from, to)}${created}` + (qualifier === 'involves' ? '' : ' is:pr');
    const slices = [[start, grid]];
    let splits = 0;
    while (slices.length) {
      const [from, to] = slices.shift();
      const q = query(from, to);
      await attempt(`${scope ?? 'all'}:${qualifier}:${iso(from).slice(0, 10)}`, async () => {
        const { data: { total_count: total }, commit } =
          await api.peek(`/search/issues?${new URLSearchParams({ q, per_page: 100, page: 1 })}`, searchPage);
        if (total > 1000 && to - from >= 2 * DAY && splits++ < 31) {
          // The split decision is reusable; a page that is then listed commits with its sequence.
          commit();
          const middle = from + (to - from) / 2;
          slices.unshift([from, middle], [middle, to]);
          return;
        }
        for await (const item of api.pages('/search/issues', { q }, 'items', SHAPE.search)) {
          const repo = item.repository_url?.replace(/^https:\/\/api\.github\.com\/repos\//, '').toLowerCase();
          if (!allowed(repo) || (scope && repo !== scope)) continue;
          repos.add(repo);
          if (!issues.has(repo)) issues.set(repo, new Map());
          issues.get(repo).set(item.number, item);
        }
      });
    }
  }
}

// Wave 2: repository metadata, releases, deployments and milestones.
function verify(ctx, repo, meta) {
  const visible = meta.visibility === 'public' && meta.private === false;
  if (meta.full_name?.toLowerCase() !== repo || (!visible && !ctx.includePrivate)) throw Error('repository unavailable');
  const base = { repo, public: visible, source: meta.source };
  ctx.provenance.repositories[repo] = {
    created: meta.created_at, fork: meta.fork, archived: meta.archived, defaultBranch: meta.default_branch,
    visibility: meta.visibility, language: meta.language,
  };
  if (ctx.scope.size) for (const month of ctx.months) if (month.from < ctx.end) month.observed = true;
  ctx.add({ ...base, kind: 'repository', key: 'created', context: true, date: meta.created_at });
  return base;
}

function recordRelease(ctx, state, item) {
  const record = ctx.add({ ...state.base, source: item.source ?? state.base.source, kind: 'release', context: true,
    key: item.id, date: item.published_at, user: item.author });
  if (record) state.releases.push({ record, tag: item.tag_name, oid: item.oid });
}

async function restRepository(ctx, repo) {
  const { api, attempt } = ctx;
  const path = `/repos/${repo}`;
  const meta = await api.get(path, SHAPE.repository);
  const state = { base: verify(ctx, repo, { ...meta, source: 'rest' }), releases: [], merged: new Map() };
  ctx.provenance.repositories[repo].languages = await attempt(`${repo}:languages`, () => api.get(`${path}/languages`, SHAPE.languages));
  await restSources(ctx, state, ['releases', 'deployments', 'milestones']);
  return state;
}

async function restSources(ctx, state, endpoints) {
  const { repo } = state.base;
  const sources = { releases: ['release', 'published_at', 'author'], deployments: ['deployment', 'created_at', 'creator'],
    milestones: ['milestone', 'created_at', 'creator'] };
  for (const endpoint of endpoints) {
    const [kind, date, who] = sources[endpoint];
    await ctx.attempt(`${repo}:${endpoint}`, async () => {
      for await (const item of ctx.api.pages(`/repos/${repo}/${endpoint}`, kind === 'milestone' ? { state: 'all' } : {}, undefined, SHAPE[endpoint])) {
        if (kind === 'release') recordRelease(ctx, { ...state, base: { ...state.base, source: 'rest' } }, item);
        else ctx.add({ ...state.base, source: 'rest', kind, context: true, key: item.id, date: item[date], user: item[who],
          ...(item.sha && { links: [`${repo}:commit:${item.sha}`] }) });
      }
    });
  }
}

function graphRepository(ctx, repo, node) {
  if (!node) throw Error('repository unavailable');
  const visibility = node.visibility.toLowerCase();
  const base = verify(ctx, repo, { full_name: node.nameWithOwner, visibility, private: node.isPrivate,
    created_at: node.createdAt, fork: node.isFork, archived: node.isArchived, default_branch: node.defaultBranchRef?.name,
    language: node.primaryLanguage?.name ?? null, source: 'graphql' });
  ctx.provenance.repositories[repo].languages = Object.fromEntries(node.languages.edges.map(e => [e.node.name, e.size]));
  const state = { base, releases: [], merged: new Map() };
  // Newest first: an older page matters only while it can still reach into the window.
  const overflow = ({ totalCount, nodes }, date) => totalCount > nodes.length && Date.parse(nodes.at(-1)?.[date]) >= ctx.start;
  const rest = [];
  if (overflow(node.releases, 'publishedAt')) rest.push('releases');
  else for (const r of node.releases.nodes) recordRelease(ctx, state, { id: r.databaseId, published_at: r.publishedAt,
    author: actor(r.author), tag_name: r.tagName, oid: r.tagCommit?.oid });
  if (overflow(node.deployments, 'createdAt')) rest.push('deployments');
  else for (const d of node.deployments.nodes) ctx.add({ ...base, kind: 'deployment', context: true, key: d.databaseId,
    date: d.createdAt, user: actor(d.creator), ...(d.commitOid && { links: [`${repo}:commit:${d.commitOid}`] }) });
  if (overflow(node.milestones, 'createdAt')) rest.push('milestones');
  else for (const m of node.milestones.nodes) ctx.add({ ...base, kind: 'milestone', context: true, key: m.number,
    date: m.createdAt, user: actor(m.creator) });
  ctx.provenance.sources.push(`repository:${repo}`);
  return { state, rest };
}

async function readRepositories(ctx, list) {
  const states = new Map();
  if (!ctx.api.graphql) {
    for (const repo of list) {
      const state = await ctx.attempt(`repository:${repo}`, () => restRepository(ctx, repo));
      if (state) states.set(repo, state);
    }
    return states;
  }
  const overflow = [];
  const key = repo => JSON.stringify(['repository', VERSION.repository, repo]);
  function apply(repo, node) {
    // An unavailable repository fails alone and never stops its batch.
    try {
      const { state, rest } = graphRepository(ctx, repo, node);
      states.set(repo, state);
      if (rest.length) overflow.push([state, rest]);
    } catch (error) {
      ctx.fail(`repository:${repo}`, error);
    }
  }
  const misses = [];
  for (const repo of list) {
    const node = ctx.api.recall(key(repo));
    if (node) apply(repo, node);
    else misses.push(repo);
  }
  await waves(misses, 5, async group => {
    const variables = {};
    group.forEach((repo, i) => Object.assign(variables, { [`o${i}`]: repo.split('/')[0], [`n${i}`]: repo.split('/')[1] }));
    const data = await ctx.api.graph(repositories(group.length), variables, { store: false });
    group.forEach((repo, i) => {
      if (data[`r${i}`]) ctx.api.remember(key(repo), data[`r${i}`]);
      apply(repo, data[`r${i}`]);
    });
  }, (repo, error) => ctx.fail(`repository:${repo}`, error));
  // Overflowing context sources (thousands of deployments, say) wait for a later wave.
  for (const [state, rest] of overflow) state.deferred = rest;
  return new Map(list.filter(repo => states.has(repo)).map(repo => [repo, states.get(repo)]));
}

// Waves 3 and 4: item timelines, agent-authored PR candidates first.
function interactions(ctx, base, item) {
  const n = item.number, kind = item.pull_request ? 'pr' : 'issue';
  const issue = { ...base, user: item.user, date: item.created_at, key: n, kind,
    labels: item.labels.map(label => label.name) };
  const links = [`${base.repo}:${kind}:${n}`];
  const context = { issue, links, record: ctx.add(issue), steered: false };
  context.interaction = event => {
    if (ctx.add({ ...base, ...event, other: item.user, links }) && ctx.self(event.user) && ctx.agent(item.user))
      context.steered = true;
  };
  return context;
}

function applyDetails(ctx, base, state, item, pr, record, files, links) {
  const merged = Date.parse(pr.merged_at);
  const age = (merged - Date.parse(pr.created_at)) / 86400000;
  const details = { size: pr.additions + pr.deletions, ...(age >= 0 && merged < ctx.end && { durationDays: age }) };
  if (pr.merged_at) ctx.add({ ...base, kind: 'merge', key: item.number, date: pr.merged_at,
    user: pr.merged_by, other: pr.user, links, ...details });
  if (!record) return false;
  Object.assign(record, details, { files, links: [] });
  if (merged < ctx.end && pr.merge_commit_sha) state.merged.set(pr.merge_commit_sha, record);
  return merged < ctx.end && pr.merge_commit_sha;
}

async function restItem(ctx, state, item, timeline) {
  const { api, start, attempt } = ctx;
  const base = { ...state.base, source: 'rest' };
  const n = item.number;
  const path = `/repos/${base.repo}`;
  const context = interactions(ctx, base, item);
  const { issue, links, record, interaction } = context;
  if (item.comments || timeline) await attempt(`${links[0]}:comments`, async () => {
    for await (const comment of api.pages(`${path}/issues/${n}/comments`, { since: iso(start) }, undefined, SHAPE.comment)) {
      interaction({ kind: 'comment', key: comment.id, user: comment.user, date: comment.created_at });
    }
    if (timeline) timeline.usable = true;
  });
  if (issue.kind !== 'pr') {
    await attempt(`${links[0]}:events`, async () => {
      for await (const event of api.pages(`${path}/issues/${n}/events`, {}, undefined, SHAPE.event)) {
        if (['labeled', 'unlabeled', 'assigned', 'unassigned', 'milestoned', 'demilestoned', 'closed', 'reopened'].includes(event.event))
          ctx.add({ ...base, kind: 'triage', key: event.id, user: event.actor, other: item.user, date: event.created_at, links });
      }
    });
    return;
  }
  const pull = `${path}/pulls/${n}`;
  const submitted = new Map();
  await attempt(`${links[0]}:reviews`, async () => {
    for await (const review of api.pages(`${pull}/reviews`, {}, undefined, SHAPE.review)) {
      if (review.state === 'PENDING' || !review.submitted_at) continue;
      if (review.id == null || !Number.isFinite(Date.parse(review.submitted_at))) throw Error('invalid page');
      submitted.set(review.id, review);
      interaction({ kind: 'review', key: review.id, user: review.user,
        date: review.submitted_at, changesRequested: review.state === 'CHANGES_REQUESTED' });
    }
    if (timeline) timeline.usable = true;
  });
  await attempt(`${links[0]}:inline`, async () => {
    // A draft can predate the window, or even an intervening agent commit.
    for await (const comment of api.pages(`${pull}/comments`, {}, undefined, SHAPE.inline)) {
      const review = submitted.get(comment.pull_request_review_id);
      if (!review || !review.user?.login || review.user.login.toLowerCase() !== comment.user?.login?.toLowerCase()) {
        if (ctx.self(comment.user)) ctx.gap(`${links[0]}:inline`, 'unverified publication');
        continue;
      }
      interaction({ kind: 'inline', key: comment.id, user: comment.user, date: review.submitted_at, published: true });
    }
  });
  await steer(ctx, state, item, issue, links, context);
  await attempt(`${links[0]}:details`, async () => {
    const pr = await api.get(pull, SHAPE.pull);
    const files = [];
    const closes = applyDetails(ctx, base, state, item, pr, record, files, links);
    if (!record) return;
    if (closes && ctx.provenance.authenticated)
      await attempt(`${links[0]}:closing`, () => restClosing(ctx, base, n, record));
    for await (const file of api.pages(`${pull}/files`, {}, undefined, SHAPE.file)) files.push(file.filename);
    if (files.length < pr.changed_files) ctx.gap(links[0], 'files truncated');
  });
}

async function restClosing(ctx, base, number, record) {
  const [owner, repo] = base.repo.split('/');
  const load = async after => (await ctx.api.graph(closing, { owner, repo, number, after }))
    .repository.pullRequest.closingIssuesReferences;
  for await (const issue of connection(load)) closingIssue(ctx, base, record, issue);
}

function closingIssue(ctx, base, record, issue) {
  if (issue.repository.nameWithOwner.toLowerCase() !== base.repo) return;
  record.links.push(`${base.repo}:issue:${issue.number}`);
  ctx.add({ ...base, kind: 'issue', key: issue.number, date: issue.createdAt, context: true, source: 'graphql' });
}

// GraphQL types commit authors as User, so agent commits read as unknown there.
// Revisions use REST, and only for agent PRs the subject actually steered.
async function steer(ctx, state, item, issue, links, context) {
  if (!context.steered) return;
  const { base } = state;
  ctx.add({ ...issue, context: true });
  await ctx.attempt(`${links[0]}:revisions`, async () => {
    let count = 0;
    for await (const commit of ctx.api.pages(`/repos/${base.repo}/pulls/${item.number}/commits`, {}, undefined, SHAPE.revision)) {
      count++;
      if (!ctx.self(commit.author)) ctx.add({ ...base, source: 'rest', context: true, kind: 'revision',
        key: `${item.number}:${commit.sha}`, date: commit.commit.committer.date, user: commit.author, links });
    }
    if (count >= 250) ctx.gap(links[0], 'possible PR commit cap');
  });
}

// True when a first page cannot be trusted to hold every in-window record.
function overflows(node, start) {
  if (node.comments.totalCount > node.comments.nodes.length && !(Date.parse(node.comments.nodes[0]?.createdAt) < start)) return true;
  if (node.__typename === 'Issue') return node.timelineItems.totalCount > node.timelineItems.nodes.length;
  return node.reviews.totalCount > node.reviews.nodes.length
    || node.reviews.nodes.some(r => r.comments.totalCount > r.comments.nodes.length);
}

async function graphItem(ctx, state, item, node, timeline) {
  const { base } = state;
  const graphBase = { ...base, source: 'graphql' };
  const context = interactions(ctx, graphBase, item);
  const { issue, links, record, interaction } = context;
  for (const c of node.comments.nodes) {
    if (Date.parse(c.createdAt) >= ctx.start) interaction({ kind: 'comment', key: c.databaseId, user: actor(c.author), date: c.createdAt });
  }
  if (timeline) timeline.usable = true;
  if (node.__typename === 'Issue') {
    for (const e of node.timelineItems.nodes) {
      if (triage.includes(e.__typename)) ctx.add({ ...graphBase, kind: 'triage', key: e.id, user: actor(e.actor),
        other: item.user, date: e.createdAt, links });
    }
    return;
  }
  for (const review of node.reviews.nodes) {
    if (review.state === 'PENDING' || !review.submittedAt) continue;
    const author = actor(review.author);
    interaction({ kind: 'review', key: review.databaseId, user: author, date: review.submittedAt,
      changesRequested: review.state === 'CHANGES_REQUESTED' });
    for (const comment of review.comments.nodes) {
      // Only the reviewer's own comments are published with the review.
      if (!author?.login || author.login.toLowerCase() !== actor(comment.author)?.login?.toLowerCase()) continue;
      interaction({ kind: 'inline', key: comment.databaseId, user: author, date: review.submittedAt, published: true });
    }
  }
  await steer(ctx, state, item, issue, links, context);
  const pr = { merged_at: node.mergedAt, created_at: node.createdAt, additions: node.additions, deletions: node.deletions,
    merged_by: actor(node.mergedBy), user: actor(node.author), merge_commit_sha: node.mergeCommit?.oid };
  const files = node.files.nodes.map(f => f.path);
  const closes = applyDetails(ctx, graphBase, state, item, pr, record, files, links);
  if (!record) return;
  if (closes) {
    if (node.closingIssuesReferences.totalCount > node.closingIssuesReferences.nodes.length)
      await ctx.attempt(`${links[0]}:closing`, () => restClosing(ctx, base, item.number, record));
    else for (const issue of node.closingIssuesReferences.nodes) closingIssue(ctx, base, record, issue);
  }
  if (node.changedFiles > files.length) await ctx.attempt(`${links[0]}:files`, async () => {
    files.length = 0;
    for await (const file of ctx.api.pages(`/repos/${base.repo}/pulls/${item.number}/files`, {}, undefined, SHAPE.file)) files.push(file.filename);
    if (files.length < node.changedFiles) ctx.gap(links[0], 'files truncated');
  });
}

function rank(ctx, states, issues) {
  const queue = [];
  for (const [repo, state] of states) {
    const candidate = item => item.pull_request && ctx.agent(item.user) && !ctx.self(item.user);
    const ordered = [...(issues.get(repo)?.values() ?? [])].map(item => ({
      repo, state, item, priority: candidate(item) ? 0 : 1,
      hash: createHash('sha256').update(`${repo}:${item.number}`).digest('hex'),
    }));
    state.timelines = ctx.provenance.repositories[repo].timelines = {
      candidates: ordered.filter(x => x.priority === 0).length, attempted: 0, usable: 0, complete: 0, capped: 0, omitted: [] };
    queue.push(...ordered);
  }
  return queue.sort((a, b) => a.priority - b.priority || a.repo.localeCompare(b.repo) || a.hash.localeCompare(b.hash));
}

async function readItems(ctx, queue) {
  const { provenance } = ctx;
  const budgeted = new Set();
  async function inspect(entry, task) {
    const { repo, state, priority } = entry;
    const timeline = priority ? undefined : { usable: false };
    const before = provenance.gaps.length;
    let stopped = false;
    try {
      await task(timeline);
      provenance.sources.push(`${repo}:item:${entry.item.number}`);
    } catch (error) {
      // Unread because the budget or a limit stopped the run: unattempted, resumable.
      if (stops.test(error.message)) {
        stopped = true;
        if (!budgeted.has(repo)) ctx.fail(repo, error);
        budgeted.add(repo);
      } else {
        // A whole-item failure loses every feed that the REST path would have read separately.
        const kind = entry.item.pull_request ? 'pr' : 'issue';
        const feeds = kind === 'pr' ? ['comments', 'reviews', 'inline', 'details'] : ['comments', 'events'];
        for (const feed of feeds) ctx.fail(`${repo}:${kind}:${entry.item.number}:${feed}`, error);
      }
    }
    if (!timeline || stopped) return;
    const counts = state.timelines;
    counts.attempted++;
    if (timeline.usable) counts.usable++;
    const gaps = provenance.gaps.slice(before);
    if (!gaps.length && timeline.usable) counts.complete++;
    if (gaps.some(g => /cap|limit|budget|truncated/.test(g.reason))) counts.capped++;
    for (const gap of gaps) {
      const field = gap.source.split(':').at(-1);
      if (!counts.omitted.includes(field)) counts.omitted.push(field);
    }
  }
  if (!ctx.api.graphql) {
    for (const entry of queue) await inspect(entry, timeline => restItem(ctx, entry.state, entry.item, timeline));
    return;
  }
  const settle = new Map();
  const key = ({ repo, item }) => JSON.stringify(['item', VERSION.item, repo, item.number]);
  for (const entry of queue) {
    const node = ctx.api.recall(key(entry));
    if (node) settle.set(entry, node);
  }
  await waves(queue.filter(entry => !settle.has(entry)), 10, async group => {
    const variables = {};
    group.forEach(({ repo, item }, i) => Object.assign(variables,
      { [`o${i}`]: repo.split('/')[0], [`n${i}`]: repo.split('/')[1], [`k${i}`]: item.number }));
    const data = await ctx.api.graph(items(group.length), variables, { store: false });
    group.forEach((entry, i) => {
      const node = data[`i${i}`]?.issueOrPullRequest ?? null;
      if (node) ctx.api.remember(key(entry), node);
      settle.set(entry, node);
    });
  }, (entry, error) => settle.set(entry, error));
  for (const entry of queue) {
    const node = settle.get(entry);
    await inspect(entry, async timeline => {
      if (node instanceof Error) throw node;
      if (!node) throw Error('unavailable');
      // Long threads fall back to paginated REST for this item only.
      if (overflows(node, ctx.start)) await restItem(ctx, entry.state, entry.item, timeline);
      else await graphItem(ctx, entry.state, entry.item, node, timeline);
    });
  }
}

async function linkReleases(ctx, state) {
  if (!state.merged.size) return;
  const path = `/repos/${state.base.repo}`;
  for (const { record, tag, oid } of state.releases) {
    if (oid) {
      state.merged.get(oid)?.links.push(record.id);
      continue;
    }
    if (!tag || tag.split('/').some(part => !part || part === '.' || part === '..')) continue;
    await ctx.attempt(`${record.id}:tag`, async () => {
      const ref = await ctx.api.get(`${path}/git/ref/tags/${tag.split('/').map(encodeURIComponent).join('/')}`, SHAPE.ref);
      let target = ref.object;
      if (target.type === 'tag') target = (await ctx.api.get(`${path}/git/tags/${target.sha}`, SHAPE.ref)).object;
      if (target.type === 'commit') state.merged.get(target.sha)?.links.push(record.id);
    });
  }
}

// Wave 5: default-branch commits; each commit's file list is a separate REST read.
async function readCommits(ctx, base) {
  const { api, start, end, subject, self, add, attempt } = ctx;
  const path = `/repos/${base.repo}/commits`;
  const window = { author: subject, since: iso(start), ...(end <= ctx.now && { until: iso(end - 1) }) };
  for await (const c of api.pages(path, window, undefined, SHAPE.commit)) {
    const time = Date.parse(c.commit.author.date);
    if (!self(c.author) || !(time >= start && time < end)) continue;
    const row = { ...base, source: 'rest', kind: 'commit', key: c.sha, user: c.author, date: c.commit.author.date };
    await attempt(`${base.repo}:commit:${c.sha}`, async () => {
      row.files = [];
      const stats = Object.assign(page => { row.size = page.stats.total; }, { shape: { stats: { total: 1 } } });
      for await (const file of api.pages(`${path}/${c.sha}`, {}, 'files', SHAPE.file, stats)) row.files.push(file.filename);
      if (row.files.length >= 3000) ctx.gap(`${base.repo}:commit:${c.sha}`, 'possible file cap');
    });
    add(row);
  }
}

// Wave 6: Actions workflows and monthly runs.
async function readAutomation(ctx, base) {
  const { api, add, end, attempt } = ctx;
  base = { ...base, source: 'actions' };
  const root = `/repos/${base.repo}`;
  const agentPaths = new Set();
  const workflows = [];
  await attempt(`${base.repo}:workflows`, async () => {
    for await (const w of api.pages(`${root}/actions/workflows`, {}, 'workflows', SHAPE.workflow)) workflows.push(w);
  });
  if (workflows.some(w => w.path.endsWith('.lock.yml'))) await attempt(`${base.repo}:config`, async () => {
    const dir = await api.get(`${root}/contents/.github/workflows`, SHAPE.entry);
    if (dir.length >= 1000) ctx.gap(base.repo, 'directory cap');
    const paths = new Set(dir.filter(f => f.type === 'file').map(f => f.path));
    for (const { path } of workflows) {
      if (!/^\.github\/workflows\/[^/]+\.lock\.yml$/.test(path) || !paths.has(path.replace(/\.lock\.yml$/, '.md'))) continue;
      await attempt(`${base.repo}:lock`, async () => {
        const lock = await api.get(`${root}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, SHAPE.lock);
        if (lock.encoding !== 'base64') throw Error('unavailable');
        const header = Buffer.from(lock.content.slice(0, 8192), 'base64').toString();
        if (/^# (gh-aw-metadata:|This file was automatically generated by gh-aw\b)/m.test(header)) agentPaths.add(path);
      });
    }
    ctx.provenance.repositories[base.repo].agentPaths = [...agentPaths];
  });
  for (const w of workflows) add({ ...base, context: true, kind: 'workflow', key: w.id,
    date: w.created_at, files: [w.path], agentic: agentPaths.has(w.path) });
  for (const month of ctx.months) {
    if (month.from >= end) continue;
    await attempt(`${base.repo}:runs:${month.month}`, async () => {
      const created = range(month.from, Math.min(month.until, end));
      for await (const run of api.pages(`${root}/actions/runs`, { created }, 'workflow_runs', SHAPE.run)) {
        add({ ...base, context: true, kind: 'run', key: run.id, date: run.created_at,
          user: run.event === 'workflow_dispatch' ? run.actor : null, agentic: agentPaths.has(run.path),
          links: [`${base.repo}:workflow:${run.workflow_id}`, `${base.repo}:commit:${run.head_sha}`] });
      }
    }, [month]);
  }
}

export async function collectRemote(ctx) {
  const { scope, attempt, provenance } = ctx;
  const repos = new Set(scope);
  const issues = new Map();
  const wave = (name, task) => async (...args) => {
    const before = provenance.requests.length, hits = provenance.cacheHits;
    await task(...args);
    provenance.waves.push({ name, requests: provenance.requests.length - before, cacheHits: provenance.cacheHits - hits });
  };
  provenance.waves = [];
  await wave('overview', async () => {
    if (!scope.size) await discover(ctx, repos);
    for (const repo of scope.size ? scope : [null]) {
      await findIssues(ctx, repos, issues, repo);
      if (provenance.authenticated) await attempt(`discussions:${repo ?? 'all'}`, () => readDiscussions(ctx, repos, repo));
    }
    if (!provenance.authenticated) ctx.gap('graphql', 'discussions require authentication');
  })();
  const states = new Map();
  await wave('repositories', async () => {
    for (const [repo, state] of await readRepositories(ctx, [...repos].sort())) states.set(repo, state);
  })();
  const queue = rank(ctx, states, issues);
  await wave('candidates', () => readItems(ctx, queue.filter(e => e.priority === 0)))();
  await wave('items', () => readItems(ctx, queue.filter(e => e.priority !== 0)))();
  await wave('context', async () => {
    for (const state of states.values()) if (state.deferred) await restSources(ctx, state, state.deferred);
  })();
  await wave('releases', async () => { for (const state of states.values()) await linkReleases(ctx, state); })();
  const active = [...states.values()].filter(s => !(Date.parse(provenance.repositories[s.base.repo].created) >= ctx.end));
  await wave('commits', async () => {
    for (const { base } of active) await attempt(`${base.repo}:commits`, () => readCommits(ctx, base));
  })();
  await wave('automation', async () => { for (const { base } of active) await readAutomation(ctx, base); })();
}
