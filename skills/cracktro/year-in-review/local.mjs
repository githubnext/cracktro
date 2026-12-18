import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';

// Only established actor / artifact relations. A push is not proof of authorship.
function archiveEvent({ allowed, add, self, agent }, event) {
  const repo = event.repo?.name?.toLowerCase();
  if (!allowed(repo) || event.public !== true) return;
  const p = event.payload;
  const row = { repo, public: true, source: 'gh-archive', date: event.created_at, user: event.actor };
  const pr = p.pull_request;
  function feedback(item, action) {
    const link = item.pull_request || item === pr ? 'pr' : 'issue';
    const record = add({ ...row, ...action, other: item.user, links: [`${repo}:${link}:${item.number}`] });
    if (record && link === 'pr' && self(action.user) && agent(item.user))
      add({ ...row, kind: 'pr', key: item.number, user: item.user, date: item.created_at, context: true });
  }
  switch (event.type) {
    case 'CreateEvent':
      if (p.ref_type === 'repository') add({ ...row, kind: 'repository', key: 'created' });
      break;
    case 'PullRequestEvent':
      if (p.action === 'opened') add({ ...row, kind: 'pr', key: p.number, user: pr?.user ?? row.user });
      if (p.action === 'closed' && pr?.merged && pr.merged_by)
        add({ ...row, kind: 'merge', key: p.number, date: pr.merged_at, user: pr.merged_by,
          other: pr.user, links: [`${repo}:pr:${p.number}`] });
      break;
    case 'PullRequestReviewEvent':
      if (p.action === 'submitted' && p.review.state?.toUpperCase() !== 'PENDING')
        feedback(pr, { kind: 'review', key: p.review.id, user: p.review.user, date: p.review.submitted_at ?? event.created_at,
        changesRequested: p.review.state?.toUpperCase() === 'CHANGES_REQUESTED' });
      break;
    case 'PullRequestReviewCommentEvent':
      // Archive event publication is distinct from comment draft creation.
      if (p.action === 'created') feedback(pr, { kind: 'inline', key: p.comment.id, user: p.comment.user, published: true });
      break;
    case 'IssuesEvent':
      if (p.action === 'opened') add({ ...row, kind: 'issue', key: p.issue.number, user: p.issue.user ?? row.user });
      break;
    case 'IssueCommentEvent':
      if (p.action === 'created') feedback(p.issue, { kind: 'comment', key: p.comment.id, user: p.comment.user });
      break;
    case 'ReleaseEvent':
      if (p.action === 'published') add({ ...row, kind: 'release', key: p.release.id, user: p.release.author ?? row.user });
      break;
  }
}

export async function readArchive(ctx, file) {
  const hash = createHash('sha256');
  const source = createReadStream(file);
  source.on('data', chunk => hash.update(chunk));
  const input = file.endsWith('.gz') ? source.pipe(createGunzip()) : source;
  if (input !== source) source.on('error', error => input.destroy(error));
  try {
    for await (const line of createInterface({ input, crlfDelay: Infinity })) {
      if (line.trim()) archiveEvent(ctx, JSON.parse(line));
    }
    ctx.provenance.local.push({ source: 'gh-archive', sha256: hash.digest('hex') });
  } catch {
    throw Error('invalid archive');
  } finally {
    source.destroy();
    input.destroy();
  }
}

export function readGit({ subject, includePrivate, provenance, add, knownCommit }, { repo, dir }) {
  repo = repo.toLowerCase();
  if (!includePrivate && !provenance.repositories[repo]) throw Error('repository unavailable');
  if (!existsSync(join(dir, '.git'))) throw Error('git unavailable');
  // Mail addresses are matched in memory only; don't trust display names or write aliases.
  let fields;
  try {
    fields = execFileSync('git', ['-C', dir, '-c', 'core.fsmonitor=false', '-c', 'protocol.allow=never',
      'log', '--no-show-signature', '--no-ext-diff', '--no-textconv', '--no-renames',
      '--format=%x00%H%x00%aI%x00%ae', '-z', '--numstat', 'HEAD', '--'], {
      encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000,
      env: { PATH: process.env.PATH, GIT_NO_LAZY_FETCH: '1', GIT_CONFIG_NOSYSTEM: '1' },
      stdio: ['ignore', 'pipe', 'ignore'],
    }).split('\0');
  } catch {
    throw Error('git unavailable');
  }
  provenance.local.push({ source: 'git', repo, head: fields[1] });
  for (let i = 0; i < fields.length - 1;) {
    if (fields[i++] !== '') throw Error('git unavailable');
    const key = fields[i++], date = fields[i++], email = fields[i++];
    const files = [];
    let size = 0;
    while (fields[i]) {
      const [added, removed, ...name] = fields[i++].trimStart().split('\t');
      if (added !== '-') size += Number(added) + Number(removed);
      files.push(name.join('\t'));
    }
    if (email.toLowerCase().replace(/^\d+\+/, '') !== `${subject.toLowerCase()}@users.noreply.github.com`) continue;
    const known = knownCommit(repo, key);
    if (known) {
      known.files ??= files;
      known.size ??= size;
      provenance.duplicates++;
      continue;
    }
    add({ repo, public: false, source: 'git', kind: 'commit', key, date, files, size,
      user: { login: subject, type: 'User' } });
  }
}
