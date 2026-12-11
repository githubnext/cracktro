import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const IMPLEMENT_LABEL = "cracktro:implement";
const LIMIT = 3;
export const COOPERATING_WORKFLOWS = new Set([
  ".github/workflows/cracktro-factory-implement.lock.yml",
  ".github/workflows/cracktro-factory-finisher.lock.yml",
  ".github/workflows/daily-cracktro-accessibility.lock.yml",
  ".github/workflows/daily-cracktro-debug.lock.yml",
  ".github/workflows/daily-cracktro-inclusive-experience.lock.yml",
  ".github/workflows/daily-cracktro-user-journey.lock.yml",
]);
const CAPACITY_MODES = new Set(["accessibility", "journey"]);
const EXCLUDED_LABELS = new Set(["blocked", "duplicate", "invalid", "question", "wontfix", "cracktro:hold"]);
const ALLOWED_PERMISSIONS = new Set(["admin", "maintain", "write"]);
const QUEUED_STATUSES = new Set(["queued", "waiting", "pending", "requested"]);
const CI_STATUSES = new Set([...QUEUED_STATUSES, "in_progress", "completed"]);

export function isQueuedCooperatingRun(run) {
  return COOPERATING_WORKFLOWS.has(run.path) && QUEUED_STATUSES.has(run.status);
}

function labels(item) {
  return (item.labels ?? []).map(label => typeof label === "string" ? label : label.name);
}

function factoryIssueNumber(pr) {
  const match = /^cracktro\/issue-(\d+)$/.exec(pr.head?.ref ?? "");
  return match ? Number(match[1]) : null;
}

export function activeWorkCount(issues, openPulls) {
  const parents = new Map();
  const find = key => {
    if (!parents.has(key)) parents.set(key, key);
    if (parents.get(key) !== key) parents.set(key, find(parents.get(key)));
    return parents.get(key);
  };
  const union = (a, b) => parents.set(find(a), find(b));

  for (const issue of issues) {
    if (labels(issue).includes(IMPLEMENT_LABEL) || issue.assignees?.length) {
      find(`issue:${issue.number}`);
    }
  }
  for (const pr of openPulls) {
    const key = `pr:${pr.number}`;
    find(key);
    const linkedIssues = new Set(pr.linkedIssueNumbers);
    const factoryIssue = factoryIssueNumber(pr);
    if (factoryIssue !== null) linkedIssues.add(factoryIssue);
    for (const number of linkedIssues) union(key, `issue:${number}`);
  }
  return new Set([...parents.keys()].map(find)).size;
}

export function latestRun(runs) {
  if (!Array.isArray(runs) || runs.some(run =>
    !run || !Number.isSafeInteger(run.id) || run.id < 1
      || !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1
      || !CI_STATUSES.has(run.status)
      || (run.status === "completed" && (typeof run.conclusion !== "string" || !run.conclusion)))) {
    throw new Error("Incomplete CI run metadata");
  }
  return [...runs].sort((a, b) => b.id - a.id || b.run_attempt - a.run_attempt)[0];
}

function isSuccessful(run) {
  return run?.status === "completed" && run.conclusion === "success";
}

function isCandidate(issue, allPulls, openPulls) {
  if (!labels(issue).includes(IMPLEMENT_LABEL) || issue.assignees?.length) return false;
  if (labels(issue).some(label => EXCLUDED_LABELS.has(label))) return false;
  return !allPulls.some(pr => factoryIssueNumber(pr) === issue.number)
    && !openPulls.some(pr => pr.linkedIssueNumbers.includes(issue.number));
}

function priority(issue) {
  const issueLabels = labels(issue);
  if (issueLabels.includes("bug")) return 0;
  if (issueLabels.includes("enhancement")) return 1;
  if (issueLabels.includes("documentation")) return 2;
  return 3;
}

export function evaluateAdmission(snapshot, options) {
  const { mode, phase, now = new Date(), issueNumber, expectedBaseSha, runId } = options;
  if (mode !== "implement" && !CAPACITY_MODES.has(mode) || !["start", "publish"].includes(phase)) {
    throw new Error("Unknown admission mode or phase");
  }
  if (phase === "start" && [0, 6].includes(now.getUTCDay())) {
    return { ready: false, reason: "New coding work is limited to weekdays UTC." };
  }
  if (expectedBaseSha && snapshot.baseSha !== expectedBaseSha) {
    return { ready: false, reason: "The default branch changed after admission." };
  }
  if (!isSuccessful(latestRun(snapshot.baseRuns))) {
    return { ready: false, reason: "The current default-branch CI result is missing, pending, or failing." };
  }
  for (const pr of snapshot.openPulls) {
    if (!isSuccessful(latestRun(pr.ciRuns))) {
      return { ready: false, reason: `CI for open PR #${pr.number} at its current head is missing, pending, or failing.` };
    }
  }
  const otherRun = snapshot.activeRuns.find(run =>
    String(run.id) !== String(runId)
      && !isQueuedCooperatingRun(run));
  if (otherRun) {
    return { ready: false, reason: "Another workflow run is active; producer capacity cannot be reconciled." };
  }

  const count = activeWorkCount(snapshot.issues, snapshot.openPulls);
  if (CAPACITY_MODES.has(mode)) {
    return count < LIMIT
      ? { ready: true, reason: "Capacity is available.", baseSha: snapshot.baseSha }
      : { ready: false, reason: `The ${LIMIT}-item coding capacity is full.` };
  }
  if (count > LIMIT) {
    return { ready: false, reason: `The ${LIMIT}-item coding capacity is exceeded.` };
  }
  const candidates = snapshot.issues
    .filter(issue => isCandidate(issue, snapshot.allPulls, snapshot.openPulls))
    .sort((a, b) => priority(a) - priority(b)
      || a.created_at.localeCompare(b.created_at)
      || a.number - b.number);
  const issue = issueNumber ? candidates.find(item => item.number === issueNumber) : candidates.find(item => {
    if (!ALLOWED_PERMISSIONS.has(item.labelPermission)) return false;
    if (typeof item.previousClaim !== "boolean") {
      throw new Error(`Issue #${item.number} has incomplete claim history`);
    }
    return !item.previousClaim;
  });
  if (!issue) return { ready: false, reason: "No eligible labeled issue is available." };
  if (!ALLOWED_PERMISSIONS.has(issue.labelPermission)) {
    return { ready: false, reason: `Issue #${issue.number} lacks a verified maintainer-applied implementation label.` };
  }
  if (typeof issue.previousClaim !== "boolean") {
    throw new Error(`Issue #${issue.number} has incomplete claim history`);
  }
  if (issue.previousClaim) {
    return { ready: false, reason: `Issue #${issue.number} was already attempted for this label application.` };
  }
  return { ready: true, reason: "An eligible issue is reserved.", issueNumber: issue.number, baseSha: snapshot.baseSha };
}

export function createGitHubReader({ repository, token, apiUrl = "https://api.github.com", fetchImpl = fetch }) {
  if (!/^[^/]+\/[^/]+$/.test(repository ?? "") || !token) {
    throw new Error("GITHUB_REPOSITORY and a read-only GitHub token are required");
  }
  const [owner, repo] = repository.split("/");
  const root = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  async function request(path, body) {
    const response = await fetchImpl(new URL(path, apiUrl), {
      method: body ? "POST" : "GET",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "content-type": "application/json",
        "x-github-api-version": "2022-11-28",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error(`GitHub metadata request failed (${response.status}): ${path.split("?")[0]}`);
    return response.json();
  }

  async function list(path, collection) {
    const result = [];
    for (let page = 1; page <= 100; page++) {
      const separator = path.includes("?") ? "&" : "?";
      const response = await request(`${path}${separator}per_page=100&page=${page}`);
      const items = collection ? response[collection] : response;
      if (!Array.isArray(items)) throw new Error(`Incomplete GitHub metadata: ${path.split("?")[0]}`);
      result.push(...items);
      if (items.length < 100) return result;
    }
    throw new Error(`GitHub metadata exceeds the pagination limit: ${path.split("?")[0]}`);
  }

  async function linkedIssues(number) {
    const found = [];
    let cursor = null;
    for (let page = 0; page < 100; page++) {
      const response = await request("/graphql", {
        query: `query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
          repository(owner: $owner, name: $repo) {
            pullRequest(number: $number) {
              closingIssuesReferences(first: 100, after: $cursor) {
                nodes { number repository { nameWithOwner } }
                pageInfo { hasNextPage endCursor }
              }
            }
          }
        }`,
        variables: { owner, repo, number, cursor },
      });
      if (response.errors?.length) throw new Error(`Cannot read linked issues for PR #${number}`);
      const connection = response.data?.repository?.pullRequest?.closingIssuesReferences;
      if (!connection || !Array.isArray(connection.nodes)
          || typeof connection.pageInfo?.hasNextPage !== "boolean") {
        throw new Error(`Incomplete linked-issue metadata for PR #${number}`);
      }
      found.push(...connection.nodes
        .filter(issue => issue.repository?.nameWithOwner?.toLowerCase() === repository.toLowerCase())
        .map(issue => issue.number));
      if (!connection.pageInfo.hasNextPage) return found;
      if (!connection.pageInfo.endCursor || connection.pageInfo.endCursor === cursor) {
        throw new Error(`Invalid linked-issue cursor for PR #${number}`);
      }
      cursor = connection.pageInfo.endCursor;
    }
    throw new Error(`Linked issues exceed the pagination limit for PR #${number}`);
  }

  async function labelApproval(issue) {
    const events = await list(`${root}/issues/${issue.number}/events`);
    const applied = events
      .filter(event => event.event === "labeled" && event.label?.name === IMPLEMENT_LABEL)
      .sort((a, b) => b.id - a.id)[0];
    if (!applied?.actor?.login || applied.actor.type !== "User") return { permission: null };
    if (!Number.isFinite(Date.parse(applied.created_at))) {
      throw new Error(`Issue #${issue.number} has incomplete label history`);
    }
    const permission = await request(`${root}/collaborators/${encodeURIComponent(applied.actor.login)}/permission`);
    return { permission: permission.permission, appliedAt: applied.created_at };
  }

  async function hasPreviousClaim(issueNumber, appliedAt, runId, runAttempt, history) {
    history.runs ??= list(`${root}/actions/workflows/cracktro-factory-implement.lock.yml/runs`, "workflow_runs");
    const runs = await history.runs;
    const appliedTime = Date.parse(appliedAt);
    for (const run of runs) {
      if (!Number.isSafeInteger(run.id)) throw new Error("Incomplete workflow-run history");
      const updatedTime = Date.parse(run.updated_at);
      if (!Number.isFinite(updatedTime)) throw new Error("Incomplete workflow-run history");
      if (updatedTime < appliedTime) continue;
      if (!history.jobs.has(run.id)) {
        history.jobs.set(run.id, list(`${root}/actions/runs/${run.id}/jobs?filter=all`, "jobs"));
      }
      const jobs = await history.jobs.get(run.id);
      for (const job of jobs) {
        if (job.name !== `Factory-claim-${issueNumber}` || job.conclusion === "skipped"
            || job.status === "queued") continue;
        if (String(run.id) === String(runId)) {
          if (!Number.isSafeInteger(runAttempt) || runAttempt < 1
              || !Number.isSafeInteger(job.run_attempt) || job.run_attempt < 1) {
            throw new Error("Incomplete workflow-attempt history");
          }
          if (job.run_attempt === runAttempt) continue;
        }
        const startedTime = Date.parse(job.started_at);
        if (!Number.isFinite(startedTime)) throw new Error("Incomplete factory claim history");
        if (startedTime >= appliedTime) return true;
      }
    }
    return false;
  }

  async function ciRuns(sha, event, prNumber) {
    const runs = await list(`${root}/actions/workflows/ci.yml/runs?event=${event}&head_sha=${encodeURIComponent(sha)}`, "workflow_runs");
    return runs.filter(run => run.head_sha === sha && run.event === event
      && (prNumber === undefined || run.pull_requests?.some(pr => pr.number === prNumber)));
  }

  async function activeRuns() {
    const runLists = await Promise.all(
      ["queued", "in_progress", "waiting", "pending", "requested"]
        .map(status => list(`${root}/actions/runs?status=${status}`, "workflow_runs")),
    );
    return runLists.flat();
  }

  async function snapshot(issueNumber, { runId, runAttempt, includeCandidates = true } = {}) {
    const [metadata, issuesAndPulls, allPulls, runs] = await Promise.all([
      request(root),
      list(`${root}/issues?state=open`),
      list(`${root}/pulls?state=all`),
      activeRuns(),
    ]);
    if (!metadata.default_branch) throw new Error("Default branch metadata is unavailable");
    const commit = await request(`${root}/commits/${encodeURIComponent(metadata.default_branch)}`);
    if (!commit.sha) throw new Error("Default branch SHA is unavailable");
    const issues = issuesAndPulls.filter(issue => !issue.pull_request);
    const openPulls = allPulls.filter(pr => pr.state === "open");
    await Promise.all(openPulls.map(async pr => {
      if (!pr.head?.sha) throw new Error(`PR #${pr.number} has no head SHA`);
      [pr.linkedIssueNumbers, pr.ciRuns] = await Promise.all([
        linkedIssues(pr.number),
        ciRuns(pr.head.sha, "pull_request", pr.number),
      ]);
    }));
    const candidates = includeCandidates ? issues
      .filter(issue => isCandidate(issue, allPulls, openPulls))
      .sort((a, b) => priority(a) - priority(b)
        || a.created_at.localeCompare(b.created_at)
        || a.number - b.number) : [];
    const selected = issueNumber ? candidates.filter(issue => issue.number === issueNumber) : candidates;
    const history = { jobs: new Map() };
    await Promise.all(selected.map(async issue => {
      const approval = await labelApproval(issue);
      issue.labelPermission = approval.permission;
      if (ALLOWED_PERMISSIONS.has(approval.permission)) {
        issue.previousClaim = await hasPreviousClaim(issue.number, approval.appliedAt, runId, runAttempt, history);
      }
    }));
    return {
      issues,
      allPulls,
      openPulls,
      baseSha: commit.sha,
      baseRuns: await ciRuns(commit.sha, "push"),
      activeRuns: runs,
    };
  }

  return { root, request, list, ciRuns, activeRuns, snapshot };
}

async function main() {
  const [mode, phase, issueArgument = "", expectedBaseSha = ""] = process.argv.slice(2);
  const issueNumber = issueArgument ? Number(issueArgument) : undefined;
  const runAttempt = Number(process.env.GITHUB_RUN_ATTEMPT);
  if (issueArgument && (!Number.isSafeInteger(issueNumber) || issueNumber < 1)) {
    throw new Error("Issue number must be a positive integer");
  }
  if (process.env.GITHUB_RUN_ID && (!Number.isSafeInteger(runAttempt) || runAttempt < 1)) {
    throw new Error("Workflow attempt is unavailable");
  }
  const event = process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")) : {};
  const selectedIssue = issueNumber ?? (process.env.GITHUB_EVENT_NAME === "issues" ? event.issue?.number : undefined);
  const reader = createGitHubReader({
    repository: process.env.GITHUB_REPOSITORY,
    token: process.env.GH_TOKEN,
    apiUrl: process.env.GITHUB_API_URL,
  });
  const snapshot = await reader.snapshot(selectedIssue, {
    runId: process.env.GITHUB_RUN_ID,
    runAttempt,
    includeCandidates: mode === "implement",
  });
  const result = evaluateAdmission(snapshot, {
    mode, phase, issueNumber: selectedIssue, expectedBaseSha,
    runId: process.env.GITHUB_RUN_ID,
  });
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT,
      `ready=${result.ready}\nissue_number=${result.issueNumber ?? ""}\nbase_sha=${result.baseSha ?? ""}\n`
      + `run_attempt=${Number.isSafeInteger(runAttempt) && runAttempt > 0 ? runAttempt : ""}\n`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Factory admission: ${result.reason}\n`);
  console.log(result.reason);
  if (phase === "publish" && !result.ready) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Factory admission failed: ${error.message}`);
    process.exitCode = 1;
  });
}
