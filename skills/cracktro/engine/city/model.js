// The repository data model: validates a repository state into entities, people, flows and events.
"use strict";

const { fail, text, oneOf, link } = require("./util.js");
const { STATES, CHECKS, REVIEWS, BRANCH_STATES, ENGINES, AVATARS, HALL, KINDS, MAX_ENTITIES, MAX_PEOPLE, MAX_FLOWS, MAX_EVENTS } = require("./catalog.js");

/** Validates a repository state and returns { name, branch, entities, people, flows, events, byId }. */
function normalize(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail("state must be an object");
  const byId = new Map(), entities = [], people = [], flows = [], events = [];
  const list = key => {
    const value = input[key];
    if (value == null) return [];
    if (!Array.isArray(value)) fail(`${key} must be an array`);
    return value;
  };
  const idOf = (item, where) => {
    if (!item || typeof item !== "object") fail(`${where} must be an object`);
    const id = item.id;
    if ((typeof id !== "string" && typeof id !== "number") || String(id).trim() === "") fail(`${where} needs an id`);
    return String(id).trim().slice(0, 120);
  };
  const add = item => {
    if (byId.has(item.id)) fail(item.id === HALL ? `id "${HALL}" is reserved for the default branch` : `duplicate id ${item.id}`);
    byId.set(item.id, item);
    if (item.kind !== "person") entities.push(item);
    if (entities.length > MAX_ENTITIES) fail(`more than ${MAX_ENTITIES} buildings; aggregate or filter the state first`);
  };
  const branch = input.branch ?? {};
  if (typeof branch !== "object") fail("branch must be an object");
  add({ id: HALL, kind: "hall", label: text(branch.name, "branch.name", 80) || "main", state: oneOf(branch.status ?? "pending", BRANCH_STATES, "branch.status"), url: link(branch.url, "branch.url") });
  list("issues").forEach((o, i) => {
    const id = idOf(o, `issues[${i}]`), where = `issue ${id}`;
    const labels = o.labels == null ? [] : Array.isArray(o.labels) ? o.labels.slice(0, 8).map((l, j) => text(l, `${where} labels[${j}]`, 40)) : fail(`${where}: labels must be an array`);
    add({ id, kind: "issue", label: text(o.title, `${where} title`) || id, state: oneOf(o.state ?? "open", STATES.issue, `${where} state`), labels,
      assignee: o.assignee == null ? "" : oneOf(o.assignee, [...AVATARS, ...ENGINES], `${where} assignee`), url: link(o.url, `${where} url`) });
  });
  list("pulls").forEach((o, i) => {
    const id = idOf(o, `pulls[${i}]`), where = `pull ${id}`;
    const size = o.size == null ? 0 : Number(o.size);
    if (!Number.isFinite(size) || size < 0) fail(`${where}: size must be a non-negative number of changed lines`);
    add({ id, kind: "pull", label: text(o.title, `${where} title`) || id, state: oneOf(o.state ?? "open", STATES.pull, `${where} state`), size,
      checks: o.checks == null ? "" : oneOf(o.checks, CHECKS, `${where} checks`), review: o.review == null ? "" : oneOf(o.review, REVIEWS, `${where} review`),
      author: o.author == null ? "" : oneOf(o.author, [...AVATARS, ...ENGINES], `${where} author`), closes: o.closes == null ? "" : String(o.closes), url: link(o.url, `${where} url`) });
  });
  list("runs").forEach((o, i) => {
    const id = idOf(o, `runs[${i}]`), where = `run ${id}`;
    add({ id, kind: "run", label: text(o.name, `${where} name`) || id, state: oneOf(o.status ?? "queued", STATES.run, `${where} status`),
      for: o.for == null ? "" : String(o.for), url: link(o.url, `${where} url`) });
  });
  list("agents").forEach((o, i) => {
    const id = idOf(o, `agents[${i}]`), where = `agent ${id}`;
    add({ id, kind: "agent", label: text(o.name, `${where} name`) || id, engine: oneOf(o.engine, ENGINES, `${where} engine`),
      state: oneOf(o.status ?? "idle", STATES.agent, `${where} status`), for: o.for == null ? "" : String(o.for), url: link(o.url, `${where} url`) });
  });
  list("people").forEach((o, i) => {
    const id = idOf(o, `people[${i}]`), where = `person ${id}`;
    if (people.length >= MAX_PEOPLE) fail(`more than ${MAX_PEOPLE} people`);
    const visits = o.visits == null ? [] : Array.isArray(o.visits) ? o.visits.slice(0, 12).map(String) : fail(`${where}: visits must be an array`);
    const person = { id, kind: "person", avatar: oneOf(o.avatar, AVATARS, `${where} avatar`), label: text(o.label, `${where} label`, 60) || (o.avatar === "mona" ? "Maintainer" : "Contributor"), visits,
      script: o.script == null ? "" : text(o.script, `${where} script`, 40) };
    add(person); people.push(person);
  });
  const ref = (value, kinds, where) => {
    if (!value) return;
    const target = byId.get(value);
    if (!target || !kinds.includes(target.kind)) fail(`${where} references unknown ${kinds.join(" or ")} ${value}`);
  };
  for (const e of entities) {
    if (e.kind === "pull") ref(e.closes, ["issue"], `pull ${e.id} closes`);
    if (e.kind === "run") ref(e.for, ["pull", "hall"], `run ${e.id} for`);
    if (e.kind === "agent") ref(e.for, ["issue", "pull"], `agent ${e.id} for`);
  }
  for (const p of people) for (const v of p.visits) ref(v, ["hall", ...KINDS], `person ${p.id} visits`);
  list("flows").forEach((o, i) => {
    if (!o || typeof o !== "object") fail(`flows[${i}] must be an object`);
    if (flows.length >= MAX_FLOWS) fail(`more than ${MAX_FLOWS} flows`);
    const from = String(o.from ?? ""), to = String(o.to ?? "");
    if (!byId.has(from)) fail(`flows[${i}] from references unknown id ${from}`);
    if (!byId.has(to)) fail(`flows[${i}] to references unknown id ${to}`);
    if (from === to) fail(`flows[${i}] loops on ${from}`);
    flows.push({ from, to, label: text(o.label, `flows[${i}] label`, 60), active: o.active !== false });
  });
  list("events").slice(-MAX_EVENTS).forEach((o, i) => {
    if (!o || typeof o !== "object") fail(`events[${i}] must be an object`);
    const value = text(o.text, `events[${i}] text`, 140);
    if (value) events.push({ time: text(o.time, `events[${i}] time`, 40), text: value });
  });
  return { name: text(input.name, "name", 100) || "repository", branch: byId.get(HALL), entities, people, flows, events, byId };
}

/** Counts for the HUD and the screen-reader summary. */
function summarize(model) {
  const s = { openIssues: 0, closedIssues: 0, openPulls: 0, drafts: 0, merged: 0, running: 0, failing: 0, queued: 0, activeAgents: 0, agents: 0, people: model.people.length };
  for (const e of model.entities) {
    if (e.kind === "issue") s[e.state === "open" ? "openIssues" : "closedIssues"]++;
    else if (e.kind === "pull") { if (e.state === "open") s.openPulls++; else if (e.state === "draft") s.drafts++; else if (e.state === "merged") s.merged++; }
    else if (e.kind === "run") { if (e.state === "running") s.running++; else if (e.state === "failure") s.failing++; else if (e.state === "queued") s.queued++; }
    else if (e.kind === "agent") { s.agents++; if (e.state === "running") s.activeAgents++; }
  }
  return s;
}


module.exports = { normalize, summarize };
