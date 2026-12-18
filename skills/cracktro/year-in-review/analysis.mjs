import { recipes } from "./recipes.mjs";

const names = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const point = (label, value) => ({ label, value });
const halves = (a, b) => [point("Jan-Jun", a), point("Jul-Dec", b)];
const first = row => Number(row.month.slice(5)) <= 6;
const percent = (n, total) => Math.round(100 * n / total);
const median = values => {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
};
function rank(values, minimum = 1) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].filter(([, n]) => n >= minimum)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b)).map(([label, value]) => point(label, value));
}

export function splitMonth(series) {
  if (series.length !== 12 || !series.every(Number.isFinite)) return null;
  const total = series.reduce((a, b) => a + b, 0);
  const variance = series.reduce((s, x) => s + (x - total / 12) ** 2, 0);
  let best = null, score = 0;
  for (let i = 3; i <= 9; i++) {
    const sum = series.slice(0, i).reduce((a, b) => a + b, 0);
    const left = sum / i, right = (total - sum) / (12 - i);
    const gain = i * (12 - i) / 12 * (left - right) ** 2;
    if (gain > score) {
      best = { i, left, right };
      score = gain;
    }
  }
  return best && score >= variance / 2 && Math.abs(best.left - best.right) >= Math.max(3, Math.max(best.left, best.right) / 2)
    ? best : null;
}

function trail(rows, artifacts) {
  const byId = new Map(rows.map(r => [r.id, r]));
  const adjacent = new Map(rows.map(r => [r.id, new Set()]));
  for (const r of rows) for (const id of r.links) {
    if (byId.get(id)?.project !== r.project) continue;
    adjacent.get(id).add(r);
    adjacent.get(r.id).add(byId.get(id));
  }
  for (const pr of artifacts) {
    if (pr.kind !== "pr" || pr.durationDays == null) continue;
    const links = [...adjacent.get(pr.id)];
    const issue = links.find(e => e.kind === "issue" && e.time <= pr.time);
    const release = links.find(e => e.kind === "release" && e.time >= pr.time + pr.durationDays * 86400000 && e.month > issue?.month);
    if (issue && release) return [issue, pr, release];
  }
}

// Count a PR once even when an inline comment and its review arrive together.
export function steering(rows) {
  const threads = new Map();
  for (const r of rows) {
    const feedback = r.self && ["comment", "inline", "review"].includes(r.kind);
    const revision = !r.self && r.kind === "revision";
    if (!r.onPR || !r.agent || (!feedback && !revision)) continue;
    const key = `${r.project}:${r.links[0]}:${r.agent}`;
    const thread = threads.get(key) ?? {
      first: Infinity, lastHuman: -Infinity, revisions: [], comments: 0, reviews: 0, requests: 0,
    };
    if (revision) thread.revisions.push(r.time);
    if (feedback) {
      thread.lastHuman = Math.max(thread.lastHuman, r.time);
      thread.first = Math.min(thread.first, r.time);
      if (r.kind === "review") {
        thread.reviews++;
        if (r.changesRequested) thread.requests++;
      } else thread.comments++;
    }
    threads.set(key, thread);
  }
  const touched = [...threads.values()].filter(t => Number.isFinite(t.first));
  const sum = field => touched.reduce((n, t) => n + t[field], 0);
  return { prs: touched.length, comments: sum("comments"), reviews: sum("reviews"), requests: sum("requests"),
    followed: touched.filter(t => t.revisions.some(time => time > t.first)).length,
    returned: touched.filter(t => t.revisions.some(time => time > t.first && time < t.lastHuman)).length };
}

export function discover({ mode, year, subject, months, rows, window, timelines }) {
  const current = rows.filter(r => r.month.startsWith(`${year}-`));
  const own = current.filter(r => r.self);
  const prior = rows.filter(r => r.self && r.month.startsWith(`${year - 1}-`));
  const complete = y => names.map((_, i) => months.get(`${y}-${String(i + 1).padStart(2, "0")}`) === "complete");
  const observed = complete(year), full = observed.every(Boolean);
  const comparable = full && complete(year - 1).every(Boolean) && prior.length > 0;
  const stories = [];
  function add(id, headline, detail, points) {
    const { band, chart, limitation, sensitivity } = recipes[id];
    if (mode === "anonymous") return;
    stories.push({ id, band, headline, detail, points, chart, limitation, sensitivity, evidence: `year:${id}` });
  }
  const n = own.length;
  if (comparable && n) add("history", "Two years, seen through the same window",
    `${prior.length} observed actions last year and ${n} this year.`, [point(String(year - 1), prior.length), point(String(year), n)]);
  const monthly = names.map((label, i) => point(label, observed[i] ? own.filter(r => Number(r.month.slice(5)) === i + 1).length : null));
  const peak = monthly.filter(p => p.value > 0).sort((a, b) => b.value - a.value);
  const split = splitMonth(monthly.map(p => p.value));
  if (split) add("shift", `The rhythm changed around ${names[split.i]}`,
    `Monthly actions averaged ${split.left.toFixed(1)} before the split and ${split.right.toFixed(1)} after.`, monthly);
  else if (peak.length >= 2 && peak.reduce((sum, p) => sum + p.value, 0) >= 6) add("rhythm", `${peak[0].label} reached ${peak[0].value} recorded actions`,
    "Among the busiest fully observed months in this scope.", monthly);

  const projects = rank(own.map(r => r.project)), top = projects[0];
  if (top?.value >= Math.max(5, n * .4) && n >= 6 && top.value !== projects[1]?.value) {
    const releases = current.filter(r => r.project === top.label && r.kind === "release").length;
    add("project", `${top.label} led the observed work`, `${top.value} of ${n} recorded actions${releases ? `, alongside ${releases} project releases` : ""}.`,
      projects.filter(p => p.value >= 5).slice(0, 5));
  }
  const early = own.filter(first), late = own.filter(r => !first(r));
  if (full && Math.min(early.length, late.length) >= 10) {
    const [a, b] = [early, late].map(group => rank(group.map(r => r.project))[0]);
    if (a.label !== b.label && a.value > early.length / 2 && b.value > late.length / 2)
      add("focus", "A different project took the lead", `${a.label} led the first half; ${b.label} led the second. Share of actions (%).`,
        [point(a.label, percent(a.value, early.length)), point(b.label, percent(b.value, late.length))]);
    const [x, y] = [early, late].map(group => group.filter(r => r.person && ["review", "merge", "triage"].includes(r.kind)).length / group.length);
    if (y >= x + .2 - Number.EPSILON) add("stewardship", "Supporting others became a larger thread",
      "Reviews, integrations and triage as a percentage of actions in each half.", halves(percent(x, 1), percent(y, 1)));
  }
  const artifacts = own.filter(r => ["commit", "pr"].includes(r.kind));
  const chain = trail(current, artifacts);
  if (chain && own.filter(r => r.project === chain[0].project).length >= 5) add("feature",
    `An idea reached a release in ${chain[0].project}`, "Issue, your merged pull request, then a linked team release. Month of each opening or publication.",
    chain.map((r, i) => point(["Issue", "PR", "Release"][i], Number(r.month.slice(5)))));
  const reviews = own.filter(r => r.person && r.kind === "review"), merges = own.filter(r => r.person && r.kind === "merge");
  const peers = Map.groupBy(reviews.filter(r => r.person), r => r.person);
  let growth, bridge;
  for (const [peer, group] of peers) {
    const a = group.filter(first).length, b = group.length - a;
    if (full && a >= 3 && b - a >= 3 && (!growth || b - a > growth.gain)) growth = { peer, a, b, gain: b - a };
    const shared = rank(group.map(r => r.project), 3);
    if (shared.length >= 2 && (!bridge || shared.length > bridge.shared.length)) bridge = { peer, shared };
  }
  if (growth) {
    const { peer, a, b } = growth;
    const seen = prior.some(r => r.kind === "review" && r.person === peer);
    add("collaboration", `More reviews for ${peer}`, `You reviewed their work ${a} times, then ${b}.${comparable ? seen ? " Also seen last year." : " Not observed last year." : ""}`, halves(a, b));
  }
  if (bridge) add("bridge", `Reviews with ${bridge.peer} crossed projects`,
    `Repeated reviews in ${bridge.shared.length} projects. Showing up to five.`, bridge.shared.slice(0, 5));
  if (reviews.length + merges.length >= 6) add("review", "The work on other changes",
    `Reviews and integrations accounted for ${reviews.length + merges.length} of ${n} actions.`, [point("Reviews", reviews.length), point("Integrations", merges.length)]);
  const care = artifacts.filter(r => r.tags.some(t => t !== "feature" && t !== "automation"));
  if (care.length >= 5) add("craft", "The care behind the changes", `${care.length} of ${artifacts.length} commits and PRs carried care signals. Tags across all changes:`,
    rank(artifacts.flatMap(r => r.tags)));
  const cohorts = [early, late].map(group => group.filter(r => r.kind === "pr" && r.durationDays != null));
  if (full && cohorts.every(c => c.length >= 5)) {
    const sizes = cohorts.map(c => c.filter(r => r.size != null).map(r => r.size));
    const extra = sizes.every(a => a.length >= 5) ? ` Median changed lines: ${sizes.map(median).join(" then ")}.` : "";
    add("lifecycle", "Two chapters of merged changes", `Median days open (${cohorts.map(c => c.length).join(" and ")} PRs).${extra}`,
      halves(...cohorts.map(c => Number(median(c.map(r => r.durationDays)).toFixed(1)))));
  }
  const old = new Set(prior.filter(r => ["commit", "pr"].includes(r.kind)).flatMap(r => r.tech));
  const fresh = rank(artifacts.flatMap(r => r.tech).filter(t => !old.has(t)), 5);
  if (comparable && old.size && fresh.length) add("technology", `${fresh[0].label} appeared in the record`,
    "Commits and PRs touching languages absent from last year's measured files.", fresh.slice(0, 5));
  for (const p of rank(own.filter(r => r.tags.includes("automation")).map(r => r.project), 3)) {
    const deliveries = current.filter(r => r.project === p.label && ["release", "deployment"].includes(r.kind));
    if (!deliveries.length) continue;
    add("delivery", `Behind delivery in ${p.label}`, "Your workflow touches alongside team releases and deployments.",
      [point("Workflow touches", p.value), point("Team deliveries", deliveries.length)]);
    break;
  }
  const workflows = new Map(current.filter(r => r.kind === "workflow" && r.agentic).map(r => [r.id, r]));
  const executions = own.filter(r => r.kind === "run" && r.agentic && r.links.some(id => {
    const w = workflows.get(id);
    return w && w.project === r.project && w.time <= r.time;
  }));
  if (executions.length >= 3) {
    const used = new Set(executions.flatMap(r => r.links.filter(id => workflows.has(id))));
    add("workflows", "New agent workflows entered the picture",
      "Project workflows created this year and their runs attributed to you.",
      [point("Workflows used", used.size), point("Runs", executions.length)]);
  }
  const guidance = steering(current);
  const partial = (timelines && timelines.complete < timelines.candidates) ||
    (window ? months.get(window) !== "complete" : !full);
  const observedCount = count => partial && !count ? "unknown" : count;
  const timelineNote = timelines?.candidates
    ? `Usable timelines: ${timelines.usable} of ${timelines.candidates} candidates.`
    : "Timeline coverage unknown.";
  if (guidance.prs) add("steering", `${subject} ${guidance.requests ? "guided work" : "gave feedback"} on ${partial ? "at least " : ""}${guidance.prs} agent-authored ${guidance.prs === 1 ? "PR" : "PRs"}`,
    `${observedCount(guidance.comments)} comments and ${observedCount(guidance.reviews)} reviews (${observedCount(guidance.requests)} requesting changes). ` +
      (partial ? `${timelineNote} Observed lower bounds only.` :
        `A later agent commit was observed on ${guidance.followed} of those PRs.`),
    [point("PRs with your feedback", guidance.prs), point("With a later agent commit", partial && !guidance.followed ? null : guidance.followed)]);
  if (guidance.returned >= 3) add("iteration", "You came back after the agent revised",
    `On ${partial ? "at least " : ""}${guidance.returned} PRs you commented or reviewed again after a revision. Each step counts distinct PRs.`,
    [point("Your feedback", guidance.prs), point("Then an agent commit", guidance.followed), point("Then your return", guidance.returned)]);
  const agents = own.filter(r => r.peerType === "agent" || r.agentic);
  const quarters = rank(agents.map(r => `Q${Math.ceil(Number(r.month.slice(5)) / 3)}`)).sort((a, b) => a.label.localeCompare(b.label));
  if (agents.length >= 5 && quarters.length >= 2) add("agents", `Agents enter this year's record in ${quarters[0].label}`,
    `${agents.length} explicit interactions or workflow records, including ${agents.filter(r => r.agentic).length} workflow signals. Observed quarters only.`, quarters);

  // Anonymous exports omit chronology, relationships and exact counts altogether.
  if (mode === "anonymous") {
    for (const [id, count, headline] of [
      ["review", reviews.length + merges.length, "A thread of reviews and integrations"],
      ["craft", care.length, "Care work surfaced in changes"],
      ["steering", guidance.prs, "You gave feedback on agent-authored PRs"],
    ]) {
      if (count < 10 || n < 30) continue;
      const floor = 10 * Math.floor(count / 10);
      stories.push({ id, band: recipes[id].band, headline, detail: `At least ${floor} recorded ${id === "steering" ? "PRs" : "instances"} (rounded down to tens).`,
        chart: "bars", points: [point("Lower bound", floor)], limitation: recipes[id].limitation, evidence: `year:${id}` });
    }
  }
  const coverage = mode === "anonymous" ? (full ? "Full scoped year" : "Partial scope") :
    window ? `${window} UTC · ${months.get(window) ?? "missing"}` : `${observed.filter(Boolean).length}/12 complete months`;
  const sources = mode === "anonymous" ? [] : [...new Set(rows.map(r => r.source))].sort();
  const report = { subject, year, mode, coverage, sources, timelines, stories: stories.sort((a, b) => a.band - b.band) };
  if (mode !== "anonymous" && window) {
    const opened = own.filter(r => r.kind === "pr");
    const count = value => partial && !value ? null : value;
    report.monthly = {
      window, lowerBounds: partial,
      openedPRs: count(opened.length), alsoMerged: count(opened.filter(r => r.durationDays != null).length),
      openedIssues: count(own.filter(r => r.kind === "issue").length),
      feedbackPRs: count(guidance.prs), comments: count(guidance.comments), reviews: count(guidance.reviews),
      changeRequests: count(guidance.requests), revisedPRs: count(guidance.followed), returnedPRs: count(guidance.returned),
    };
  }
  return report;
}
