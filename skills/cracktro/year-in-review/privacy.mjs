import { createHmac } from "node:crypto";

const login = /^[a-z\d](?:[a-z\d-]{0,38})(?:\[bot\])?$/i;
const repoName = /^[a-z\d-]{1,39}\/[a-z\d_.-]{1,100}$/i;
const kinds = new Set("commit pr review issue discussion repository release milestone deployment run workflow merge triage comment inline revision".split(" "));
const types = new Set(["human", "agent", "bot", "unknown"]);
const sources = new Set(["rest", "graphql", "actions", "gh-archive", "git", "synthetic"]);
const languages = new Map(Object.entries({
  ts: "TypeScript", tsx: "TypeScript", js: "JavaScript", mjs: "JavaScript", jsx: "JavaScript",
  py: "Python", go: "Go", rs: "Rust", java: "Java", kt: "Kotlin", cs: "C#",
  cpp: "C++", c: "C", rb: "Ruby", swift: "Swift", php: "PHP", sql: "SQL",
}));

export function classify({ files = [], labels = [], kind }) {
  const tags = new Set(), tech = new Set();
  for (const file of files) {
    const language = languages.get(file.split(".").at(-1).toLowerCase());
    if (file.includes(".") && language) tech.add(language);
    if (/(^|\/)(docs?|documentation)\/|\.(md|rst)$/i.test(file)) tags.add("docs");
    if (/(^|\/)(__tests__|tests?|spec)\/|[._-](test|spec)\.|(^|\/)test_/i.test(file)) tags.add("tests");
    if (/(^|\/)(package-lock\.json|go\.sum|Cargo\.lock|yarn\.lock|pnpm-lock\.yaml)$/.test(file)) tags.add("dependencies");
    if (/^\.github\/workflows\/.+\.ya?ml$/.test(file)) tags.add("automation");
  }
  if (kind === "workflow") tags.add("automation");
  const dictionary = new Map([
    ["enhancement", "feature"], ["feature", "feature"], ["bug", "fix"], ["bugfix", "fix"],
    ["dependencies", "dependencies"], ["refactor", "refactor"], ["maintenance", "maintenance"],
    ["documentation", "docs"], ["tests", "tests"],
  ]);
  for (const label of labels) {
    const tag = dictionary.get(label.toLowerCase());
    if (tag) tags.add(tag);
  }
  return { tags: [...tags].sort(), tech: [...tech].sort() };
}

// Private process only. Even these minimized rows are too granular for handoff.
export function minimize(raw, policy, key) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) throw Error("Invalid privacy policy");
  const { mode = "shareable", publicNames = [] } = policy;
  if (!["personal", "shareable", "anonymous"].includes(mode) ||
      Object.keys(policy).some(k => !["mode", "publicNames"].includes(k)) ||
      !Array.isArray(publicNames) || !publicNames.every(n => typeof n === "string" && repoName.test(n)) ||
      !Buffer.isBuffer(key) || key.length !== 32) throw Error("Invalid privacy policy or export key");
  const { subject, year, events, coverage } = raw;
  if (raw.month !== undefined && (!Number.isInteger(raw.month) || raw.month < 1 || raw.month > 12))
    throw Error("Invalid month");
  const window = raw.month && `${year}-${String(raw.month).padStart(2, "0")}`;
  if (typeof subject !== "string" || !login.test(subject) || subject.includes("[") || !Number.isInteger(year) ||
      year < 2008 || year > 9999 || !Array.isArray(events) || !Array.isArray(coverage) ||
      !raw.provenance || typeof raw.provenance !== "object" || Array.isArray(raw.provenance)) throw Error("Invalid dataset");
  const alias = (domain, id) => {
    const digest = createHmac("sha256", key).update(`${domain}:${id}`).digest("hex");
    return `${domain} ${digest.slice(0, domain === "Event" ? 32 : 10)}`;
  };
  const months = new Map(), rows = new Map();
  for (const { month, status } of coverage) {
    if (!/^\d{4}-(0[1-9]|1[012])$/.test(month) || months.has(month) ||
        !["complete", "partial", "missing"].includes(status)) throw Error("Invalid coverage");
    if (!window || window === month) months.set(month, status);
  }
  const repositories = new Map(Object.entries(raw.provenance.repositories ?? {}).map(([repo, info]) => [repo.toLowerCase(), info]));
  const hidden = new Set([...repositories].filter(([, info]) => info.visibility !== "public").map(([repo]) => repo));
  for (const e of events) {
    if (e.public !== true || (e.source === "gh-archive" && !repositories.has(e.repo.toLowerCase())))
      hidden.add(e.repo.toLowerCase());
  }
  let timelines;
  const omitted = new Set();
  if (mode !== "anonymous") for (const [repo, info] of repositories) {
    if (!info.timelines || (mode !== "personal" && hidden.has(repo))) continue;
    timelines ??= { candidates: 0, attempted: 0, usable: 0, complete: 0, capped: 0 };
    for (const field of Object.keys(timelines)) {
      const value = info.timelines[field];
      if (!Number.isSafeInteger(value) || value < 0) throw Error("Invalid timeline coverage");
      timelines[field] += value;
    }
    const { candidates, attempted, usable, complete, capped } = info.timelines;
    for (const type of info.timelines.omitted ?? [])
      omitted.add(["comments", "reviews", "inline", "revisions", "details"].includes(type) ? type : "other");
    if (attempted > candidates || usable > attempted || complete > usable || capped > attempted)
      throw Error("Invalid timeline coverage");
  }
  if (timelines) {
    timelines.failed = timelines.attempted - timelines.usable;
    timelines.unattempted = timelines.candidates - timelines.attempted;
    timelines.omitted = [...omitted].sort();
  }
  for (const e of events) {
    if (!["id", "date", "repo", "actor", "source"].every(k => typeof e[k] === "string" && e[k]) ||
        !repoName.test(e.repo) || !kinds.has(e.kind) || !types.has(e.actorType) ||
        typeof e.public !== "boolean" || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(e.date) || !Number.isFinite(Date.parse(e.date)) ||
        (e.peer !== undefined && (typeof e.peer !== "string" || !e.peer || !types.has(e.peerType))) ||
        [e.context, e.agentic, e.changesRequested].some(v => v !== undefined && typeof v !== "boolean") ||
        [e.size, e.durationDays].some(v => v != null && (!Number.isFinite(v) || v < 0)) ||
        [e.files, e.labels, e.links].some(a => a != null && (!Array.isArray(a) || a.some(x => typeof x !== "string"))))
      throw Error("Invalid activity record");
    if (e.kind === "inline" && e.published !== true) continue;
    const month = new Date(e.date).toISOString().slice(0, 7);
    if (window && month !== window) continue;
    const repo = e.repo.toLowerCase();
    if (![year, year - 1].includes(Number(month.slice(0, 4))) || (mode !== "personal" && hidden.has(repo))) continue;
    const self = !e.context && e.actor.toLowerCase() === subject.toLowerCase() && e.actorType === "human";
    const peer = self ? e.peer : e.actor;
    const peerType = self ? e.peerType : e.actorType;
    const row = {
      id: alias("Event", e.id), month, kind: e.kind, self, peerType, source: sources.has(e.source) ? e.source : "other",
      time: Date.parse(e.date), changesRequested: e.changesRequested === true,
      agent: peerType === "agent" && peer ? alias("Agent", peer.toLowerCase()) : undefined,
      onPR: e.links?.length === 1 && e.links[0].startsWith(`${repo}:pr:`),
      project: mode === "personal" || (mode === "shareable" && publicNames.includes(e.repo) && repo.length <= 42)
        ? repo : alias("Project", repo),
      person: peerType === "human" && peer && login.test(peer) && peer.toLowerCase() !== subject.toLowerCase()
        ? mode === "personal" ? peer.toLowerCase() : alias("Peer", peer.toLowerCase()) : undefined,
      agentic: e.agentic === true, size: e.size, durationDays: e.durationDays,
      links: (e.links ?? []).map(id => alias("Event", id)), ...classify(e),
    };
    if (rows.has(row.id) && JSON.stringify(rows.get(row.id)) !== JSON.stringify(row))
      throw Error("Conflicting duplicate activity");
    rows.set(row.id, row);
  }
  return {
    mode, subject: mode === "anonymous" ? alias("Subject", subject.toLowerCase()) : subject, year, window, timelines,
    months, rows: [...rows.values()].sort((a, b) => a.month.localeCompare(b.month) || a.id.localeCompare(b.id)),
  };
}
