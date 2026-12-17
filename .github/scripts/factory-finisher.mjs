import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { COOPERATING_WORKFLOWS, createGitHubReader, isQueuedCooperatingRun, latestRun } from "./factory-admission.mjs";

const TEN_MINUTES = 10 * 60 * 1000;
const STALLED_CI = 30 * 60 * 1000;
const MARKER = /<!-- cracktro-factory-finisher:([a-f0-9]{64}) -->/g;
const TRUSTED_PERMISSIONS = new Set(["admin", "maintain", "write"]);

function time(value) {
  const result = Date.parse(value);
  if (!Number.isFinite(result)) throw new Error("Incomplete PR activity timestamps");
  return result;
}

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function markers(comment) {
  if (comment.user?.login !== "github-actions[bot]") return [];
  const body = comment.body ?? "";
  const found = [...body.matchAll(MARKER)].map(match => match[1]);
  if (body.includes("<!-- cracktro-factory-finisher:") && !found.length) {
    throw new Error("Cannot read an existing finisher fingerprint");
  }
  return found;
}

export function evaluateFinisher(snapshot, options) {
  const { repository, now = new Date(), runId, expectedFingerprint, expectedBaseSha } = options;
  const { pr, issueComments, reviewComments, reviews, threads, ciRuns, activeRuns, baseSha, commitDate } = snapshot;
  const skip = reason => ({ ready: false, reason });
  if (expectedBaseSha && baseSha !== expectedBaseSha) return skip("The default branch changed.");
  if (!pr || pr.state !== "open" || pr.draft
      || pr.base?.repo?.full_name?.toLowerCase() !== repository.toLowerCase()
      || pr.head?.repo?.full_name?.toLowerCase() !== repository.toLowerCase()
      || pr.base.ref !== snapshot.defaultBranch) {
    return skip("The pull request is not an eligible same-repository ready PR.");
  }
  if (!/^[a-f0-9]{40,64}$/i.test(pr.head.sha ?? "")) throw new Error("The PR head SHA is unavailable");
  if ((pr.labels ?? []).some(label => ["cracktro:hold", "broccoli"].includes(label.name))
      || /(?:dependabot|renovate|copilot)/i.test(pr.user?.login ?? "")
      || (pr.assignees ?? []).some(user => /copilot/i.test(user.login ?? ""))) {
    return skip("The pull request is opted out or may have an active coding agent.");
  }
  const thisCiRunIds = new Set(ciRuns.map(run => String(run.id)));
  if (activeRuns.some(run => String(run.id) !== String(runId)
      && COOPERATING_WORKFLOWS.has(run.path)
      && !thisCiRunIds.has(String(run.id))
      && !isQueuedCooperatingRun(run))) {
    return skip("Another cooperating workflow is active; PR activity cannot be reconciled.");
  }
  if (reviews.some(review => review.state === "PENDING")) return skip("A review is in progress.");

  const comments = [...issueComments, ...reviewComments];
  const activity = [time(pr.updated_at), time(commitDate)];
  for (const comment of comments) activity.push(time(comment.created_at), time(comment.updated_at));
  for (const review of reviews) activity.push(time(review.submitted_at));
  if (now.getTime() - Math.max(...activity) < TEN_MINUTES) return skip("The pull request has recent activity.");

  const latestComment = [...comments].sort((a, b) => time(b.created_at) - time(a.created_at) || b.id - a.id)[0];
  if (latestComment && (markers(latestComment).length || /@copilot\b/i.test(latestComment.body ?? ""))) {
    return skip("The latest conversation comment already requests follow-up.");
  }
  const previous = new Set(issueComments.flatMap(markers));

  const work = [];
  const ci = latestRun(ciRuns);
  if (!ci) {
    work.push("ci:unverified");
  } else if (ci.status !== "completed") {
    if (ci.status === "waiting") {
      if (now.getTime() - time(ci.updated_at) < TEN_MINUTES) return skip("CI is still recently waiting.");
      work.push("ci:approval-or-waiting");
    } else if (now.getTime() - time(ci.updated_at) >= STALLED_CI) {
      work.push(`ci:stalled:${ci.status}`);
    } else {
      return skip("CI is still running or recently queued.");
    }
  } else if (ci.conclusion !== "success") {
    work.push(`ci:${ci.conclusion ?? "unknown"}`);
  }

  const decisiveReviews = new Map();
  for (const review of [...reviews].sort((a, b) => time(a.submitted_at) - time(b.submitted_at) || a.id - b.id)) {
    if (review.user?.type === "User" && ["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(review.state)) {
      decisiveReviews.set(review.user.login.toLowerCase(), review);
    }
  }
  for (const review of decisiveReviews.values()) {
    if (review.state === "CHANGES_REQUESTED" && TRUSTED_PERMISSIONS.has(review.permission)) {
      work.push(`review:${review.id}:${hash(review.body ?? "")}`);
    }
  }
  for (const thread of threads) {
    const comment = thread.comments.nodes[0];
    if (!thread.isResolved && !thread.isOutdated && thread.comments.totalCount === 1
        && comment?.author?.__typename === "User" && TRUSTED_PERMISSIONS.has(comment.permission)) {
      work.push(`thread:${thread.id}:${hash(comment.body ?? "")}`);
    }
  }
  if (!work.length) return skip("No failed, unverified or actionable review state remains.");
  const fingerprint = hash(JSON.stringify([pr.number, pr.head.sha, work.sort()]));
  if (expectedFingerprint && fingerprint !== expectedFingerprint) return skip("The PR work changed.");
  if (previous.has(fingerprint)) return skip("This exact PR work has already been handed off.");
  if (previous.size >= 2) return skip("Two handoffs already exist; further follow-up requires a maintainer.");
  return { ready: true, reason: "A stalled PR needs a maintainer handoff.", prNumber: pr.number,
    headSha: pr.head.sha, baseSha, fingerprint };
}

export function createFinisherReader(options) {
  const { repository } = options;
  const api = createGitHubReader(options);
  const [owner, repo] = repository.split("/");
  const permissions = new Map();

  async function permission(login) {
    if (!permissions.has(login)) {
      permissions.set(login, api.request(`${api.root}/collaborators/${encodeURIComponent(login)}/permission`)
        .then(result => result.permission));
    }
    return permissions.get(login);
  }

  async function reviewThreads(number) {
    const threads = [];
    let cursor = null;
    for (let page = 0; page < 100; page++) {
      const response = await api.request("/graphql", {
        query: `query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
          repository(owner: $owner, name: $repo) {
            pullRequest(number: $number) {
              reviewThreads(first: 100, after: $cursor) {
                nodes { id isResolved isOutdated comments(first: 1) {
                  totalCount nodes { body author { login __typename } }
                } }
                pageInfo { hasNextPage endCursor }
              }
            }
          }
        }`,
        variables: { owner, repo, number, cursor },
      });
      if (response.errors?.length) throw new Error(`Cannot read review threads for PR #${number}`);
      const connection = response.data?.repository?.pullRequest?.reviewThreads;
      if (!connection || !Array.isArray(connection.nodes)
          || typeof connection.pageInfo?.hasNextPage !== "boolean"
          || connection.nodes.some(thread => typeof thread.isResolved !== "boolean"
            || typeof thread.isOutdated !== "boolean" || !thread.comments
            || !Array.isArray(thread.comments.nodes) || !Number.isSafeInteger(thread.comments.totalCount)
            || thread.comments.totalCount < 0
            || thread.comments.nodes.length !== Math.min(thread.comments.totalCount, 1))) {
        throw new Error(`Incomplete review-thread metadata for PR #${number}`);
      }
      threads.push(...connection.nodes);
      if (!connection.pageInfo.hasNextPage) return threads;
      if (!connection.pageInfo.endCursor || connection.pageInfo.endCursor === cursor) {
        throw new Error(`Invalid review-thread cursor for PR #${number}`);
      }
      cursor = connection.pageInfo.endCursor;
    }
    throw new Error(`Review threads exceed the pagination limit for PR #${number}`);
  }

  async function snapshot(pr, shared) {
    const [issueComments, reviewComments, reviews, threads, ciRuns, commit] = await Promise.all([
      api.list(`${api.root}/issues/${pr.number}/comments`),
      api.list(`${api.root}/pulls/${pr.number}/comments`),
      api.list(`${api.root}/pulls/${pr.number}/reviews`),
      reviewThreads(pr.number),
      api.ciRuns(pr.head.sha, "pull_request", pr.number),
      api.request(`${api.root}/commits/${encodeURIComponent(pr.head.sha)}`),
    ]);
    await Promise.all([
      ...reviews.filter(review => review.user?.type === "User")
        .map(async review => { review.permission = await permission(review.user.login); }),
      ...threads.map(thread => thread.comments.nodes[0])
        .filter(comment => comment?.author?.__typename === "User")
        .map(async comment => { comment.permission = await permission(comment.author.login); }),
    ]);
    return { ...shared, pr, issueComments, reviewComments, reviews, threads, ciRuns,
      commitDate: commit.commit?.committer?.date };
  }

  async function select({ prNumber, expectedFingerprint, expectedBaseSha, runId, now }) {
    const [metadata, activeRuns, pulls] = await Promise.all([
      api.request(api.root),
      api.activeRuns(),
      prNumber ? api.request(`${api.root}/pulls/${prNumber}`).then(pr => [pr])
        : api.list(`${api.root}/pulls?state=open`),
    ]);
    if (!metadata.default_branch) throw new Error("Default branch metadata is unavailable");
    const commit = await api.request(`${api.root}/commits/${encodeURIComponent(metadata.default_branch)}`);
    if (!commit.sha) throw new Error("Default branch SHA is unavailable");
    const shared = { defaultBranch: metadata.default_branch, baseSha: commit.sha, activeRuns };
    const eligible = pulls.filter(pr => pr.state === "open" && !pr.draft
      && pr.base?.repo?.full_name?.toLowerCase() === repository.toLowerCase()
      && pr.head?.repo?.full_name?.toLowerCase() === repository.toLowerCase()
      && pr.base.ref === metadata.default_branch)
      .sort((a, b) => time(a.updated_at) - time(b.updated_at) || a.number - b.number);
    for (const pr of eligible.slice(0, 50)) {
      const state = await snapshot(pr, shared);
      const result = evaluateFinisher(state, { repository, now, runId, expectedFingerprint, expectedBaseSha });
      if (result.ready) return result;
      if (prNumber) return result;
    }
    return { ready: false, reason: eligible.length > 50
      ? "No handoff in the first 50 PRs; selection is bounded."
      : "No eligible PR needs a handoff." };
  }

  return { select };
}

async function main() {
  const [phase, prArgument = "", expectedFingerprint = "", expectedBaseSha = ""] = process.argv.slice(2);
  if (!["start", "publish"].includes(phase)) throw new Error("Unknown finisher phase");
  const runAttempt = Number(process.env.GITHUB_RUN_ATTEMPT);
  if (process.env.GITHUB_RUN_ID && (!Number.isSafeInteger(runAttempt) || runAttempt < 1)) {
    throw new Error("Workflow attempt is unavailable");
  }
  const input = prArgument || (process.env.GITHUB_EVENT_NAME === "workflow_dispatch" ? process.env.PR_NUMBER : "");
  const prNumber = input ? Number(input) : undefined;
  if ((process.env.GITHUB_EVENT_NAME === "workflow_dispatch" && !input)
      || (input && (!Number.isSafeInteger(prNumber) || prNumber < 1))) {
    throw new Error("Manual dispatch requires a positive PR number");
  }
  if (phase === "publish" && (!prNumber || !/^[a-f0-9]{64}$/.test(expectedFingerprint) || !expectedBaseSha)) {
    throw new Error("Publication requires a validated PR, fingerprint and base SHA");
  }
  const reader = createFinisherReader({
    repository: process.env.GITHUB_REPOSITORY,
    token: process.env.GH_TOKEN,
    apiUrl: process.env.GITHUB_API_URL,
  });
  const result = await reader.select({ prNumber, expectedFingerprint, expectedBaseSha, runId: process.env.GITHUB_RUN_ID });
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT,
      `ready=${result.ready}\npr_number=${result.prNumber ?? ""}\nhead_sha=${result.headSha ?? ""}\n`
      + `base_sha=${result.baseSha ?? ""}\nfingerprint=${result.fingerprint ?? ""}\n`
      + `run_attempt=${Number.isSafeInteger(runAttempt) && runAttempt > 0 ? runAttempt : ""}\n`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Factory finisher: ${result.reason}\n`);
  console.log(result.reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Factory finisher failed: ${error.message}`);
    process.exitCode = 1;
  });
}
