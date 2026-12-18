import { createHash } from 'node:crypto';

const iso = ms => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const range = (from, until) => `${iso(from)}..${iso(until - 1)}`;
const discovery = `query Repositories($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login) {
    contributionsCollection(from:$from,to:$to) {
      restrictedContributionsCount
      commitContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
      issueContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
      pullRequestContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
      pullRequestReviewContributionsByRepository(maxRepositories:100) { repository { nameWithOwner visibility } }
      repositoryContributions(first:100) {
        nodes { occurredAt repository { nameWithOwner visibility } }
        pageInfo { hasNextPage }
      }
    }
  }
}`;
const discussions = `query Discussions($q:String!, $after:String) {
  search(query:$q,type:DISCUSSION,first:100,after:$after) {
    nodes { ... on Discussion {
      number createdAt author { login __typename } repository { nameWithOwner visibility }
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

async function discover(ctx, repos, month) {
  const { api, subject, end, includePrivate, allowed, add, gap } = ctx;
  const data = await api.graph(discovery, {
    login: subject, from: iso(month.from), to: iso(Math.min(month.until, end) - 1),
  });
  const { restrictedContributionsCount, repositoryContributions, ...groups } = data.user.contributionsCollection;
  if (restrictedContributionsCount) gap('graphql', 'restricted contributions', [month]);
  if (repositoryContributions.pageInfo.hasNextPage || Object.values(groups).some(group => group.length >= 100))
    gap('graphql', 'repository cap', [month]);
  for (const { repository, occurredAt } of [...repositoryContributions.nodes, ...Object.values(groups).flat()]) {
    const repo = repository.nameWithOwner.toLowerCase();
    const visible = repository.visibility === 'PUBLIC';
    if (!allowed(repo) || (!visible && !includePrivate)) continue;
    repos.add(repo);
    if (occurredAt) add({ repo, public: visible, source: 'graphql', user: { login: subject, type: 'User' },
      date: occurredAt, kind: 'repository', key: 'created' });
  }
  month.observed = true;
}

async function readDiscussions(ctx, repos, scope) {
  const { api, start, end, subject, add, allowed, includePrivate } = ctx;
  const q = `author:${subject} created:${range(start, end)} ${scope ? `repo:${scope}` : ''} ${includePrivate ? '' : 'is:public'}`;
  for await (const d of connection(async after => (await api.graph(discussions, { q, after })).search)) {
    const repo = d.repository.nameWithOwner.toLowerCase();
    const visible = d.repository.visibility === 'PUBLIC';
    if (!allowed(repo) || (!visible && !includePrivate)) continue;
    repos.add(repo);
    add({ repo, public: visible, kind: 'discussion', key: d.number, user: d.author,
      date: d.createdAt, source: 'graphql' });
  }
}

async function linkIssues(ctx, base, pr, record) {
  const [owner, repo] = base.repo.split('/');
  const load = async after => (await ctx.api.graph(closing, {
    owner, repo, number: pr.number, after,
  })).repository.pullRequest.closingIssuesReferences;
  for await (const issue of connection(load)) {
    if (issue.repository.nameWithOwner.toLowerCase() !== base.repo) continue;
    record.links.push(`${base.repo}:issue:${issue.number}`);
    ctx.add({ ...base, kind: 'issue', key: issue.number, date: issue.createdAt, context: true, source: 'graphql' });
  }
}

async function readIssue(ctx, base, item, mergedPRs, timeline) {
  const { api, self, add, start, attempt, agent } = ctx;
  const n = item.number, kind = item.pull_request ? 'pr' : 'issue';
  const path = `/repos/${base.repo}`;
  const issue = { ...base, user: item.user, date: item.created_at, key: n, kind,
    labels: item.labels.map(label => label.name) };
  const links = [`${base.repo}:${kind}:${n}`];
  const record = add(issue);
  let steered = false;
  function interaction(event) {
    if (add({ ...base, ...event, other: item.user, links }) && self(event.user) && agent(item.user)) steered = true;
  }
  if (item.comments || timeline) await attempt(`${links[0]}:comments`, async () => {
    for await (const comment of api.pages(`${path}/issues/${n}/comments`, { since: iso(start) })) {
      interaction({ kind: 'comment', key: comment.id, user: comment.user, date: comment.created_at });
    }
    if (timeline) timeline.usable = true;
  });
  if (kind !== 'pr') {
    await attempt(`${links[0]}:events`, async () => {
      for await (const event of api.pages(`${path}/issues/${n}/events`)) {
        if (['labeled', 'unlabeled', 'assigned', 'unassigned', 'milestoned', 'demilestoned', 'closed', 'reopened'].includes(event.event))
          add({ ...base, kind: 'triage', key: event.id, user: event.actor, other: item.user, date: event.created_at, links });
      }
    });
    return;
  }
  const pull = `${path}/pulls/${n}`;
  const submitted = new Map();
  await attempt(`${links[0]}:reviews`, async () => {
    for await (const review of api.pages(`${pull}/reviews`)) {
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
    for await (const comment of api.pages(`${pull}/comments`)) {
      const review = submitted.get(comment.pull_request_review_id);
      if (!review || !review.user?.login || review.user.login.toLowerCase() !== comment.user?.login?.toLowerCase()) {
        if (self(comment.user)) ctx.gap(`${links[0]}:inline`, 'unverified publication');
        continue;
      }
      interaction({ kind: 'inline', key: comment.id, user: comment.user, date: review.submitted_at, published: true });
    }
  });
  if (steered) {
    add({ ...issue, context: true });
    await attempt(`${links[0]}:revisions`, async () => {
      let count = 0;
      for await (const commit of api.pages(`${pull}/commits`)) {
        count++;
        if (!self(commit.author)) add({ ...base, context: true, kind: 'revision', key: `${n}:${commit.sha}`,
          date: commit.commit.committer.date, user: commit.author, links });
      }
      if (count >= 250) ctx.gap(links[0], 'possible PR commit cap');
    });
  }
  await attempt(`${links[0]}:details`, async () => {
    const pr = await api.get(pull);
    const merged = Date.parse(pr.merged_at);
    const age = (merged - Date.parse(pr.created_at)) / 86400000;
    const details = { size: pr.additions + pr.deletions, ...(age >= 0 && merged < ctx.end && { durationDays: age }) };
    if (pr.merged_at) add({ ...base, kind: 'merge', key: n, date: pr.merged_at,
      user: pr.merged_by, other: pr.user, links, ...details });
    if (!record) return;
    Object.assign(record, details, { files: [], links: [] });
    if (merged < ctx.end && pr.merge_commit_sha) {
      mergedPRs.set(pr.merge_commit_sha, record);
      if (ctx.provenance.authenticated) await attempt(`${links[0]}:closing`, () => linkIssues(ctx, base, pr, record));
    }
    for await (const file of api.pages(`${pull}/files`)) record.files.push(file.filename);
    if (record.files.length < pr.changed_files) ctx.gap(links[0], 'files truncated');
  });
}

async function findIssues(ctx, repos, issues, scope) {
  const { start, end, subject, api, attempt, allowed, includePrivate } = ctx;
  for (const qualifier of ['commenter', 'reviewed-by', 'involves', 'merged-by']) {
    const q = `${scope ? `repo:${scope}` : ''} ${includePrivate ? '' : 'is:public'} ${qualifier}:${subject} updated:>=${iso(start)} created:<=${iso(end - 1)}`
      + (qualifier === 'involves' ? '' : ' is:pr');
    await attempt(`${scope ?? 'all'}:${qualifier}`, async () => {
      for await (const item of api.pages('/search/issues', { q }, 'items')) {
        const repo = item.repository_url?.replace(/^https:\/\/api\.github\.com\/repos\//, '').toLowerCase();
        if (!allowed(repo) || (scope && repo !== scope)) continue;
        repos.add(repo);
        if (!issues.has(repo)) issues.set(repo, new Map());
        issues.get(repo).set(item.number, item);
      }
    });
  }
}

async function readCommits(ctx, base) {
  const { api, start, end, subject, self, add, attempt } = ctx;
  const path = `/repos/${base.repo}/commits`;
  for await (const c of api.pages(path, { author: subject, since: iso(start), until: iso(end - 1) })) {
    const time = Date.parse(c.commit.author.date);
    if (!self(c.author) || !(time >= start && time < end)) continue;
    const row = { ...base, kind: 'commit', key: c.sha, user: c.author, date: c.commit.author.date };
    await attempt(`${base.repo}:commit:${c.sha}`, async () => {
      row.files = [];
      const stats = page => { row.size = page.stats.total; };
      for await (const file of api.pages(`${path}/${c.sha}`, {}, 'files', stats)) row.files.push(file.filename);
      if (row.files.length >= 3000) ctx.gap(`${base.repo}:commit:${c.sha}`, 'possible file cap');
    });
    add(row);
  }
}

async function readAutomation(ctx, base) {
  const { api, add, end, attempt } = ctx;
  const root = `/repos/${base.repo}`;
  const agentPaths = new Set();
  const workflows = [];
  await attempt(`${base.repo}:workflows`, async () => {
    for await (const w of api.pages(`${root}/actions/workflows`, {}, 'workflows')) workflows.push(w);
  });
  if (workflows.some(w => w.path.endsWith('.lock.yml'))) await attempt(`${base.repo}:config`, async () => {
    const dir = await api.get(`${root}/contents/.github/workflows`);
    if (dir.length >= 1000) ctx.gap(base.repo, 'directory cap');
    const paths = new Set(dir.filter(f => f.type === 'file').map(f => f.path));
    for (const { path } of workflows) {
      if (!/^\.github\/workflows\/[^/]+\.lock\.yml$/.test(path) || !paths.has(path.replace(/\.lock\.yml$/, '.md'))) continue;
      await attempt(`${base.repo}:lock`, async () => {
        const lock = await api.get(`${root}/contents/${path.split('/').map(encodeURIComponent).join('/')}`);
        if (lock.encoding !== 'base64') throw Error('unavailable');
        const header = Buffer.from(lock.content.slice(0, 8192), 'base64').toString();
        if (/^# (gh-aw-metadata:|This file was automatically generated by gh-aw\b)/m.test(header)) agentPaths.add(path);
      });
    }
    ctx.provenance.repositories[base.repo].agentPaths = [...agentPaths];
  });
  for (const w of workflows) add({ ...base, context: true, source: 'actions', kind: 'workflow', key: w.id,
    date: w.created_at, files: [w.path], agentic: agentPaths.has(w.path) });
  for (const month of ctx.months) {
    if (month.from >= end) continue;
    await attempt(`${base.repo}:runs:${month.month}`, async () => {
      const created = range(month.from, Math.min(month.until, end));
      for await (const run of api.pages(`${root}/actions/runs`, { created }, 'workflow_runs')) {
        add({ ...base, context: true, source: 'actions', kind: 'run', key: run.id, date: run.created_at,
          user: run.event === 'workflow_dispatch' ? run.actor : null, agentic: agentPaths.has(run.path),
          links: [`${base.repo}:workflow:${run.workflow_id}`, `${base.repo}:commit:${run.head_sha}`] });
      }
    }, [month]);
  }
}

async function linkRelease(api, path, tag, release, mergedPRs) {
  if (!tag || tag.split('/').some(part => !part || part === '.' || part === '..')) return;
  const ref = await api.get(`${path}/git/ref/tags/${tag.split('/').map(encodeURIComponent).join('/')}`);
  let target = ref.object;
  if (target.type === 'tag') target = (await api.get(`${path}/git/tags/${target.sha}`)).object;
  const pr = target.type === 'commit' && mergedPRs.get(target.sha);
  if (pr) pr.links.push(release.id);
}

async function readRepo(ctx, repo, items) {
  const { api, end, attempt, add, provenance } = ctx;
  const path = `/repos/${repo}`;
  const meta = await api.get(path);
  const visible = meta.visibility === 'public' && meta.private === false;
  if (meta.full_name.toLowerCase() !== repo || (!visible && !ctx.includePrivate)) throw Error('repository unavailable');
  const base = { repo, public: visible, source: 'rest' };
  const info = provenance.repositories[repo] = {
    created: meta.created_at, fork: meta.fork, archived: meta.archived, defaultBranch: meta.default_branch,
    visibility: meta.visibility, language: meta.language,
  };
  if (ctx.scope.size) {
    for (const month of ctx.months) if (month.from < end) month.observed = true;
  }
  add({ ...base, kind: 'repository', key: 'created', context: true, date: meta.created_at });
  info.languages = await attempt(`${repo}:languages`, () => api.get(`${path}/languages`));
  const mergedPRs = new Map();
  const candidate = item => item.pull_request && ctx.agent(item.user) && !ctx.self(item.user);
  const ordered = [...(items?.values() ?? [])].map(item => ({
    item, priority: candidate(item) ? 0 : 1,
    hash: createHash('sha256').update(`${repo}:${item.number}`).digest('hex'),
  })).sort((a, b) => a.priority - b.priority || a.hash.localeCompare(b.hash));
  const timelines = info.timelines = { candidates: ordered.filter(x => x.priority === 0).length,
    attempted: 0, usable: 0, complete: 0, capped: 0, omitted: [] };
  for (const { item, priority } of ordered) {
    if (provenance.requests.length >= provenance.budget) {
      ctx.gap(repo, 'request budget');
      break;
    }
    const timeline = priority ? undefined : { usable: false };
    const before = provenance.gaps.length;
    await attempt(`${repo}:item:${item.number}`, () => readIssue(ctx, base, item, mergedPRs, timeline));
    if (timeline) {
      timelines.attempted++;
      if (timeline.usable) timelines.usable++;
      const gaps = provenance.gaps.slice(before);
      if (!gaps.length && timeline.usable) timelines.complete++;
      if (gaps.some(g => /cap|limit|budget|truncated/.test(g.reason))) timelines.capped++;
      for (const gap of gaps) {
        const field = gap.source.split(':').at(-1);
        if (!timelines.omitted.includes(field)) timelines.omitted.push(field);
      }
    }
  }
  const sources = [
    ['releases', 'release', 'published_at', 'author'],
    ['deployments', 'deployment', 'created_at', 'creator'],
    ['milestones', 'milestone', 'created_at', 'creator'],
  ];
  for (const [endpoint, kind, date, actor] of sources) {
    await attempt(`${repo}:${endpoint}`, async () => {
      for await (const item of api.pages(`${path}/${endpoint}`, kind === 'milestone' ? { state: 'all' } : {})) {
        const record = add({ ...base, kind, context: true, key: item.id, date: item[date], user: item[actor],
          ...(item.sha && { links: [`${repo}:commit:${item.sha}`] }) });
        if (record && kind === 'release' && mergedPRs.size)
          await attempt(`${record.id}:tag`, () => linkRelease(api, path, item.tag_name, record, mergedPRs));
      }
    });
  }
  if (meta.created_at && Date.parse(meta.created_at) >= end) return;
  await attempt(`${repo}:commits`, () => readCommits(ctx, base));
  await readAutomation(ctx, base);
}

export async function collectRemote(ctx) {
  const { scope, months, end, attempt } = ctx;
  const repos = new Set(scope);
  const issues = new Map();
  if (!scope.size) {
    for (const month of months) {
      if (month.from < end) await attempt(`graphql:${month.month}`, () => discover(ctx, repos, month), [month]);
    }
  }
  for (const repo of scope.size ? scope : [null]) {
    await findIssues(ctx, repos, issues, repo);
    if (ctx.provenance.authenticated)
      await attempt(`discussions:${repo ?? 'all'}`, () => readDiscussions(ctx, repos, repo));
  }
  if (!ctx.provenance.authenticated) ctx.gap('graphql', 'discussions require authentication');
  for (const repo of [...repos].sort()) await attempt(`repository:${repo}`, () => readRepo(ctx, repo, issues.get(repo)));
}
