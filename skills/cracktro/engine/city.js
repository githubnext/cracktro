/* Cracktro repository city: an isometric WebGL "sim city" of one repository's live state.
 * Issues are houses, pull requests are towers, Actions runs are factories, agentic workflows are labs and the default
 * branch is the town hall. People (the Mona and Ducky mascots) walk the roads between the lots they work on, and the
 * flows of a human/agent process glide along the streets as packets. Pure data functions (normalize, layout, route)
 * run in Node; view() and slide() need engine/runtime.js and a browser with WebGL. No libraries, no network.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroCity = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const fail = message => { throw new Error(`CracktroCity: ${message}`); };
  const SELF_URL = (() => { try { return root.document?.currentScript?.src || ""; } catch { return ""; } })();
  const STATES = {
    issue: ["open", "closed"],
    pull: ["draft", "open", "merged", "closed"],
    run: ["queued", "running", "success", "failure", "cancelled"],
    agent: ["idle", "running", "success", "failure"],
  };
  const CHECKS = ["success", "failure", "running", "pending"];
  const REVIEWS = ["approved", "changes", "pending"];
  const BRANCH_STATES = ["success", "failure", "running", "pending"];
  const ENGINES = ["codex", "claude", "copilot", "pi", "agy"];
  const ENGINE_NAMES = { copilot: "Copilot", claude: "Claude", codex: "Codex", pi: "Pi", agy: "Antigravity" };
  const AVATARS = ["mona", "ducky"];
  const AVATAR_FILES = { mona: "assets/avatars/mona.jpg", ducky: "assets/avatars/ducky.jpg" };
  // The town hall's reserved id: flows and runs reference the default branch as "branch".
  const HALL = "branch";
  const KINDS = ["issue", "pull", "run", "agent"];
  // Each zone grows toward its own diagonal from the town hall: issues, pull requests, runs, agents.
  const ZONES = { issue: [-1, -1], pull: [1, -1], run: [1, 1], agent: [-1, 1] };
  const KIND_NAMES = { hall: "Default branch", issue: "Issue", pull: "Pull request", run: "Actions run", agent: "Agentic workflow", person: "Person" };
  const BUILDINGS = { hall: "town hall", issue: "house", pull: "tower", run: "factory", agent: "lab", person: "walker" };
  const DISTRICTS = { issue: "Issues", pull: "Pull requests", run: "Actions", agent: "Agents" };
  // Primer Octicons (© GitHub, Inc., MIT license, github.com/primer/octicons) on a 24 grid: the city's signage.
  const OCTICONS = {
    "issue-opened": [
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM2.5 12a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0 9.5-9.5A9.5 9.5 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Zm9.5 2a2 2 0 1 1-.001-3.999A2 2 0 0 1 12 14Z",
    ],
    "issue-closed": [
      "M17.28 9.28a.75.75 0 0 0-1.06-1.06l-5.97 5.97-2.47-2.47a.75.75 0 0 0-1.06 1.06l3 3a.75.75 0 0 0 1.06 0l6.5-6.5Z",
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM2.5 12a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0 9.5-9.5A9.5 9.5 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Z",
    ],
    "git-pull-request": [
      "M16 19.25a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0Zm-14.5 0a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0Zm0-14.5a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM4.75 3a1.75 1.75 0 1 0 .001 3.501A1.75 1.75 0 0 0 4.75 3Zm0 14.5a1.75 1.75 0 1 0 .001 3.501A1.75 1.75 0 0 0 4.75 17.5Zm14.5 0a1.75 1.75 0 1 0 .001 3.501 1.75 1.75 0 0 0-.001-3.501Z",
      "M13.405 1.72a.75.75 0 0 1 0 1.06L12.185 4h4.065A3.75 3.75 0 0 1 20 7.75v8.75a.75.75 0 0 1-1.5 0V7.75a2.25 2.25 0 0 0-2.25-2.25h-4.064l1.22 1.22a.75.75 0 0 1-1.061 1.06l-2.5-2.5a.75.75 0 0 1 0-1.06l2.5-2.5a.75.75 0 0 1 1.06 0ZM4.75 7.25A.75.75 0 0 1 5.5 8v8A.75.75 0 0 1 4 16V8a.75.75 0 0 1 .75-.75Z",
    ],
    "git-pull-request-draft": [
      "M4.75 1.5a3.25 3.25 0 0 1 .745 6.414A.827.827 0 0 1 5.5 8v8a.827.827 0 0 1-.005.086A3.25 3.25 0 0 1 4.75 22.5a3.25 3.25 0 0 1-.745-6.414A.827.827 0 0 1 4 16V8c0-.029.002-.057.005-.086A3.25 3.25 0 0 1 4.75 1.5ZM16 19.25a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM3 4.75a1.75 1.75 0 1 0 3.501-.001A1.75 1.75 0 0 0 3 4.75Zm0 14.5a1.75 1.75 0 1 0 3.501-.001A1.75 1.75 0 0 0 3 19.25Zm16.25-1.75a1.75 1.75 0 1 0 .001 3.501 1.75 1.75 0 0 0-.001-3.501Zm0-11.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5ZM21 11.25a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0Z",
    ],
    "git-pull-request-closed": [
      "M22.266 2.711a.75.75 0 1 0-1.061-1.06l-1.983 1.983-1.984-1.983a.75.75 0 1 0-1.06 1.06l1.983 1.983-1.983 1.984a.75.75 0 0 0 1.06 1.06l1.984-1.983 1.983 1.983a.75.75 0 0 0 1.06-1.06l-1.983-1.984 1.984-1.983ZM4.75 1.5a3.25 3.25 0 0 1 .745 6.414A.827.827 0 0 1 5.5 8v8a.827.827 0 0 1-.005.086A3.25 3.25 0 0 1 4.75 22.5a3.25 3.25 0 0 1-.745-6.414A.827.827 0 0 1 4 16V8c0-.029.002-.057.005-.086A3.25 3.25 0 0 1 4.75 1.5ZM16 19.25a3.252 3.252 0 0 1 2.5-3.163V9.625a.75.75 0 0 1 1.5 0v6.462a3.252 3.252 0 0 1-.75 6.413A3.25 3.25 0 0 1 16 19.25ZM3 4.75a1.75 1.75 0 1 0 3.501-.001A1.75 1.75 0 0 0 3 4.75Zm0 14.5a1.75 1.75 0 1 0 3.501-.001A1.75 1.75 0 0 0 3 19.25Zm16.25-1.75a1.75 1.75 0 1 0 .001 3.501 1.75 1.75 0 0 0-.001-3.501Z",
    ],
    "git-merge": [
      "M15 13.25a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0Zm-12.5 6a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0Zm0-14.5a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM5.75 6.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 5.75 6.5Zm0 14.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 5.75 21Zm12.5-6a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 18.25 15Z",
      "M6.5 7.25c0 2.9 2.35 5.25 5.25 5.25h4.5V14h-4.5A6.75 6.75 0 0 1 5 7.25Z",
      "M5.75 16.75A.75.75 0 0 1 5 16V8a.75.75 0 0 1 1.5 0v8a.75.75 0 0 1-.75.75Z",
    ],
    "git-branch": [
      "M15 4.75a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM2.5 19.25a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0Zm0-14.5a3.25 3.25 0 1 1 6.5 0 3.25 3.25 0 0 1-6.5 0ZM5.75 6.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 5.75 6.5Zm0 14.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 5.75 21Zm12.5-14.5a1.75 1.75 0 1 0-.001-3.501A1.75 1.75 0 0 0 18.25 6.5Z",
      "M5.75 16.75A.75.75 0 0 1 5 16V8a.75.75 0 0 1 1.5 0v8a.75.75 0 0 1-.75.75Z",
      "M17.5 8.75v-1H19v1a3.75 3.75 0 0 1-3.75 3.75h-7a1.75 1.75 0 0 0-1.75 1.75H5A3.25 3.25 0 0 1 8.25 11h7a2.25 2.25 0 0 0 2.25-2.25Z",
    ],
    "workflow": [
      "M1 3a2 2 0 0 1 2-2h6.5a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H7v4.063C7 16.355 7.644 17 8.438 17H12.5v-2.5a2 2 0 0 1 2-2H21a2 2 0 0 1 2 2V21a2 2 0 0 1-2 2h-6.5a2 2 0 0 1-2-2v-2.5H8.437A2.939 2.939 0 0 1 5.5 15.562V11.5H3a2 2 0 0 1-2-2Zm2-.5a.5.5 0 0 0-.5.5v6.5a.5.5 0 0 0 .5.5h6.5a.5.5 0 0 0 .5-.5V3a.5.5 0 0 0-.5-.5ZM14.5 14a.5.5 0 0 0-.5.5V21a.5.5 0 0 0 .5.5H21a.5.5 0 0 0 .5-.5v-6.5a.5.5 0 0 0-.5-.5Z",
    ],
    "check-circle": [
      "M17.28 9.28a.75.75 0 0 0-1.06-1.06l-5.97 5.97-2.47-2.47a.75.75 0 0 0-1.06 1.06l3 3a.75.75 0 0 0 1.06 0l6.5-6.5Z",
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM2.5 12a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0 9.5-9.5A9.5 9.5 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Z",
    ],
    "x-circle": [
      "M9.036 7.976a.75.75 0 0 0-1.06 1.06L10.939 12l-2.963 2.963a.75.75 0 1 0 1.06 1.06L12 13.06l2.963 2.964a.75.75 0 0 0 1.061-1.06L13.061 12l2.963-2.964a.75.75 0 1 0-1.06-1.06L12 10.939 9.036 7.976Z",
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM2.5 12a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0 9.5-9.5A9.5 9.5 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Z",
    ],
    "clock": [
      "M12.5 7.25a.75.75 0 0 0-1.5 0v5.5c0 .27.144.518.378.651l3.5 2a.75.75 0 0 0 .744-1.302L12.5 12.315V7.25Z",
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM2.5 12a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0 9.5-9.5A9.5 9.5 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Z",
    ],
    "circle-slash": [
      "M12 1c6.075 0 11 4.925 11 11s-4.925 11-11 11S1 18.075 1 12 5.925 1 12 1ZM5.834 19.227A9.464 9.464 0 0 0 12 21.5a9.5 9.5 0 0 0 9.5-9.5 9.464 9.464 0 0 0-2.273-6.166ZM2.5 12a9.464 9.464 0 0 0 2.273 6.166L18.166 4.773A9.463 9.463 0 0 0 12 2.5 9.5 9.5 0 0 0 2.5 12Z",
    ],
    "sync": [
      "M3.38 8A9.502 9.502 0 0 1 12 2.5a9.502 9.502 0 0 1 9.215 7.182.75.75 0 1 0 1.456-.364C21.473 4.539 17.15 1 12 1a10.995 10.995 0 0 0-9.5 5.452V4.75a.75.75 0 0 0-1.5 0V8.5a1 1 0 0 0 1 1h3.75a.75.75 0 0 0 0-1.5H3.38Zm-.595 6.318a.75.75 0 0 0-1.455.364C2.527 19.461 6.85 23 12 23c4.052 0 7.592-2.191 9.5-5.451v1.701a.75.75 0 0 0 1.5 0V15.5a1 1 0 0 0-1-1h-3.75a.75.75 0 0 0 0 1.5h2.37A9.502 9.502 0 0 1 12 21.5c-4.446 0-8.181-3.055-9.215-7.182Z",
    ],
    "agent": [
      "M22.5 13.919v-.278a5.097 5.097 0 0 0-4.961-5.086.858.858 0 0 1-.754-.497l-.149-.327A6.414 6.414 0 0 0 10.81 4a6.133 6.133 0 0 0-6.13 6.32l.019.628a.863.863 0 0 1-.67.869A3.263 3.263 0 0 0 1.5 14.996v.108A3.397 3.397 0 0 0 4.896 18.5h1.577a.75.75 0 0 1 0 1.5H4.896A4.896 4.896 0 0 1 0 15.104v-.108a4.761 4.761 0 0 1 3.185-4.493l-.004-.137A7.633 7.633 0 0 1 10.81 2.5a7.911 7.911 0 0 1 7.176 4.58C21.36 7.377 24 10.207 24 13.641v.278a.75.75 0 0 1-1.5 0Z",
      "m12.306 11.77 3.374 3.375a.749.749 0 0 1 0 1.061l-3.375 3.375-.057.051a.751.751 0 0 1-1.004-.051.751.751 0 0 1-.051-1.004l.051-.057 2.845-2.845-2.844-2.844a.75.75 0 1 1 1.061-1.061ZM22.5 19.8H18a.75.75 0 0 1 0-1.5h4.5a.75.75 0 0 1 0 1.5Z",
    ],
  };
  // Each sign is an Octicon on its GitHub state colour (theme token), the same pairing github.com uses.
  const SIGNS = {
    "issue:open": ["issue-opened", "open"], "issue:closed": ["issue-closed", "done"],
    "pull:open": ["git-pull-request", "open"], "pull:draft": ["git-pull-request-draft", "idle"],
    "pull:merged": ["git-merge", "done"], "pull:closed": ["git-pull-request-closed", "fail"],
    "run:queued": ["clock", "idle"], "run:running": ["sync", "run"], "run:success": ["check-circle", "ok"],
    "run:failure": ["x-circle", "fail"], "run:cancelled": ["circle-slash", "idle"],
    "agent:idle": ["agent", "idle"], "agent:running": ["agent", "agent"], "agent:success": ["check-circle", "ok"], "agent:failure": ["x-circle", "fail"],
  };
  const MAX_ENTITIES = 2000, MAX_PEOPLE = 64, MAX_FLOWS = 400, MAX_EVENTS = 50;

  // ---------- data ----------
  const text = (value, where, max = 160) => {
    if (value == null) return "";
    if (typeof value !== "string" && typeof value !== "number") fail(`${where} must be text`);
    return String(value).replace(/\s+/g, " ").trim().slice(0, max);
  };
  const oneOf = (value, allowed, where) => {
    if (!allowed.includes(value)) fail(`${where} is ${JSON.stringify(value)}; expected one of ${allowed.join(", ")}`);
    return value;
  };
  const link = (value, where) => {
    if (value == null || value === "") return "";
    if (typeof value !== "string" || !/^https?:\/\//i.test(value)) fail(`${where} must be an http(s) URL`);
    return value;
  };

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
      const person = { id, kind: "person", avatar: oneOf(o.avatar, AVATARS, `${where} avatar`), label: text(o.label, `${where} label`, 60) || (o.avatar === "mona" ? "Maintainer" : "Contributor"), visits };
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

  // ---------- layout ----------
  // One cell is one world unit. Blocks of 2 x 2 lots repeat every 3 cells, so one-cell roads run between them and
  // every lot touches a road. The town hall fills block (0, 0) and sits at the world origin.
  const PITCH = 3;
  const roadAt = k => PITCH * k - 1.5;
  const keyOf = (bx, bz) => `${bx},${bz}`;
  const lotOf = (e, bx, bz, slot) => ({ id: e.id, kind: e.kind, bx, bz, slot, x: PITCH * bx + (slot % 2) - 0.5, z: PITCH * bz + (slot >> 1) - 0.5 });

  /** Assigns every building a lot. Pass the previous layout to keep surviving buildings where they were. */
  function layout(model, previous) {
    if (!model?.byId) model = normalize(model);
    const lots = new Map(), blocks = new Map();
    blocks.set(keyOf(0, 0), { kind: "hall", bx: 0, bz: 0, slots: [HALL, HALL, HALL, HALL] });
    lots.set(HALL, { id: HALL, kind: "hall", bx: 0, bz: 0, slot: -1, x: 0, z: 0 });
    const pending = { issue: [], pull: [], run: [], agent: [] };
    for (const e of model.entities) {
      if (e.kind === "hall") continue;
      const old = previous?.lots?.get(e.id);
      if (old && old.kind === e.kind && !(old.bx === 0 && old.bz === 0)) {
        const key = keyOf(old.bx, old.bz);
        if (!blocks.has(key)) blocks.set(key, { kind: e.kind, bx: old.bx, bz: old.bz, slots: [null, null, null, null] });
        const block = blocks.get(key);
        if (block.kind === e.kind && block.slots[old.slot] == null) {
          block.slots[old.slot] = e.id; lots.set(e.id, lotOf(e, old.bx, old.bz, old.slot)); continue;
        }
      }
      pending[e.kind].push(e);
    }
    // Keep the previous zoning so new buildings move into their district's empty lots before it sprawls.
    if (previous?.blocks) for (const [key, b] of previous.blocks) if (!blocks.has(key) && KINDS.includes(b.kind)) blocks.set(key, { kind: b.kind, bx: b.bx, bz: b.bz, slots: [null, null, null, null] });
    const cost = (bx, bz, kind) => Math.hypot(bx, bz) - 0.5 * (bx * ZONES[kind][0] + bz * ZONES[kind][1]) / Math.SQRT2;
    const total = Object.values(pending).reduce((n, list) => n + Math.ceil(list.length / 4), 0) + blocks.size;
    const radius = Math.ceil(Math.sqrt(total)) + 3;
    const better = (a, b) => a.c < b.c - 1e-9 || (Math.abs(a.c - b.c) <= 1e-9 && (a.bz < b.bz || (a.bz === b.bz && a.bx < b.bx)));
    const placeOne = (kind, e) => {
      let best = null;
      for (const b of blocks.values()) if (b.kind === kind && b.slots.includes(null)) {
        const candidate = { c: cost(b.bx, b.bz, kind), bx: b.bx, bz: b.bz, block: b };
        if (!best || better(candidate, best)) best = candidate;
      }
      if (!best) {
        for (let bz = -radius; bz <= radius; bz++) for (let bx = -radius; bx <= radius; bx++) {
          if (blocks.has(keyOf(bx, bz))) continue;
          const candidate = { c: cost(bx, bz, kind), bx, bz, block: null };
          if (!best || better(candidate, best)) best = candidate;
        }
        best.block = { kind, bx: best.bx, bz: best.bz, slots: [null, null, null, null] };
        blocks.set(keyOf(best.bx, best.bz), best.block);
      }
      const slot = best.block.slots.indexOf(null);
      best.block.slots[slot] = e.id; lots.set(e.id, lotOf(e, best.bx, best.bz, slot));
    };
    // Round-robin across zones so the districts grow at the same pace.
    const cursor = { issue: 0, pull: 0, run: 0, agent: 0 };
    for (let left = KINDS.reduce((n, k) => n + pending[k].length, 0); left > 0;) {
      for (const kind of KINDS) if (cursor[kind] < pending[kind].length) { placeOne(kind, pending[kind][cursor[kind]++]); left--; }
    }
    for (const [key, b] of blocks) if (b.slots.every(s => s == null)) blocks.delete(key);
    let minBx = 0, maxBx = 0, minBz = 0, maxBz = 0;
    for (const b of blocks.values()) { minBx = Math.min(minBx, b.bx); maxBx = Math.max(maxBx, b.bx); minBz = Math.min(minBz, b.bz); maxBz = Math.max(maxBz, b.bz); }
    // One ring of parkland around the built-up area.
    return { lots, blocks, bounds: { minBx: minBx - 1, maxBx: maxBx + 1, minBz: minBz - 1, maxBz: maxBz + 1 } };
  }

  const doorOf = (lot, toward) => lot.kind === "hall"
    ? { x: toward.x >= 0 ? 1.5 : -1.5, z: 0 }
    : { x: roadAt(lot.bx + (lot.slot % 2)), z: lot.z };
  const rowNear = (z, target) => {
    const r0 = roadAt(Math.floor((z + 1.5) / PITCH)), r1 = r0 + PITCH;
    return Math.abs(z - r1) + Math.abs(r1 - target) < Math.abs(z - r0) + Math.abs(r0 - target) ? r1 : r0;
  };
  /** Manhattan route along the roads from one lot's centre to another's, as [{ x, z }] corner points. */
  function route(plan, from, to) {
    const a = plan.lots.get(String(from)), b = plan.lots.get(String(to));
    if (!a || !b) fail(`route: unknown lot ${a ? to : from}`);
    const da = doorOf(a, b), db = doorOf(b, a), row = rowNear(da.z, db.z);
    const points = [{ x: a.x, z: a.z }, da, { x: da.x, z: row }, { x: db.x, z: row }, db, { x: b.x, z: b.z }];
    const out = [];
    for (const p of points) {
      const last = out[out.length - 1];
      if (last && Math.abs(last.x - p.x) < 1e-9 && Math.abs(last.z - p.z) < 1e-9) continue;
      const prev = out[out.length - 2];
      if (prev && last && ((Math.abs(prev.x - last.x) < 1e-9 && Math.abs(last.x - p.x) < 1e-9) || (Math.abs(prev.z - last.z) < 1e-9 && Math.abs(last.z - p.z) < 1e-9))) out.pop();
      out.push({ x: p.x, z: p.z });
    }
    return out;
  }
  const lengthOf = path => path.reduce((n, p, i) => i ? n + Math.abs(p.x - path[i - 1].x) + Math.abs(p.z - path[i - 1].z) : 0, 0);
  const pointAt = (path, length, d) => {
    if (path.length < 2 || length <= 0) return path[0] || { x: 0, z: 0 };
    d = ((d % length) + length) % length;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], seg = Math.abs(b.x - a.x) + Math.abs(b.z - a.z);
      if (d <= seg || i === path.length - 1) { const t = seg ? Math.min(1, d / seg) : 0; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: Math.sign(b.x - a.x), dz: Math.sign(b.z - a.z) }; }
      d -= seg;
    }
    return path[path.length - 1];
  };

  // Height of a building's roof, for picking, labels and the camera fit.
  const towerHeight = size => 0.9 + Math.min(3.2, Math.log2(1 + size / 25) * 0.55);
  function heightOf(e) {
    if (e.kind === "hall") return 1.25;
    if (e.kind === "issue") return 0.62;
    if (e.kind === "run") return 1.1;
    if (e.kind === "agent") return 1.15;
    return e.state === "closed" ? 0.25 : towerHeight(e.size);
  }

  // ---------- viewer ----------
  const CSS = `
.ccity{--_cc-bg:var(--city-bg,var(--ui-bg,#0d1117));--_cc-fg:var(--city-fg,var(--ui-hi,#f0f6fc));--_cc-muted:var(--ui-fg,#9198a1);--_cc-line:var(--city-line,var(--ui-line,#3d444d));--_cc-accent:var(--city-accent,var(--ui-accent,#3fb950));--_cc-panel:color-mix(in srgb,var(--_cc-bg) 82%,transparent);position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:220px;background:var(--_cc-bg);color:var(--_cc-fg);font:13px var(--sans,system-ui,sans-serif);overflow:hidden;box-sizing:border-box}
.ccity *{box-sizing:border-box}.ccity button{font:600 12px var(--sans,system-ui,sans-serif);color:inherit;background:var(--_cc-panel);border:1px solid var(--_cc-line);border-radius:10px;padding:5px 10px;min-height:32px;min-width:32px;cursor:pointer;transition:background .16s,box-shadow .16s}
.ccity button:hover{background:color-mix(in srgb,var(--_cc-accent) 14%,var(--_cc-bg));box-shadow:0 2px 10px color-mix(in srgb,var(--_cc-accent) 18%,transparent)}.ccity button[aria-pressed=true]{border-color:var(--_cc-accent)}
.ccity :focus-visible{outline:2px solid var(--_cc-accent);outline-offset:-2px}
.ccity-map{position:relative;flex:1;min-height:0;overflow:hidden}.ccity-map canvas{position:absolute;inset:0;display:block;width:100%;height:100%}.ccity-gl{touch-action:none;cursor:grab}.ccity-gl.ccity-drag{cursor:grabbing}.ccity-labels{pointer-events:none}
.ccity-hud{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;align-items:flex-start;justify-content:space-between;pointer-events:none}.ccity-hud>*{pointer-events:auto}
.ccity-head{display:flex;flex-direction:column;gap:6px;min-width:0;max-width:70%}
.ccity-title{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:7px 12px;border:1px solid var(--_cc-line);border-radius:12px;background:var(--_cc-panel);backdrop-filter:blur(10px);font-weight:700;font-size:15px;max-width:100%}
.ccity-title span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ccity-chip,.ccity-pill{display:inline-flex;align-items:center;gap:6px;font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.ccity-pill{padding:2px 8px;border-radius:999px;border:1px solid currentColor}
.ccity-stats{display:flex;flex-wrap:wrap;gap:5px}.ccity-chip{padding:5px 9px;border:1px solid var(--_cc-line);border-radius:999px;background:var(--_cc-panel);backdrop-filter:blur(10px);color:var(--_cc-muted)}.ccity-chip b{color:var(--_cc-fg);font-size:12px}
.ccity-dot{display:inline-block;width:8px;height:8px;border-radius:2px;flex:none}.ccity-oct{display:inline-block;flex:none;vertical-align:-2px;margin-right:4px}.ccity-icons{display:inline-flex;gap:1px;flex:none}.ccity-icons .ccity-oct{margin:0}.ccity-face{width:15px;height:15px;border-radius:50%;border:1.5px solid;object-fit:cover;flex:none;vertical-align:-3px;box-sizing:border-box}.ccity-chip .ccity-icons{margin-right:4px;vertical-align:-3px}
.ccity-bar{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;max-width:45%}
.ccity-foot{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;align-items:flex-end;justify-content:space-between;pointer-events:none}.ccity-foot>*{pointer-events:auto}
.ccity-legend{max-width:min(380px,60%);padding:6px 10px;border:1px solid var(--_cc-line);border-radius:12px;background:var(--_cc-panel);backdrop-filter:blur(10px);font-size:12px}
.ccity-legend summary{cursor:pointer;font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-muted)}
.ccity-legend ul{margin:6px 0 2px;padding:0;list-style:none;display:grid;gap:4px}.ccity-legend li{display:flex;gap:7px;align-items:center}.ccity-legend li .ccity-dot{transform:translateY(1px)}
.ccity-ticker{flex:1;min-width:0;max-width:520px;margin-left:auto;padding:7px 12px;border:1px solid var(--_cc-line);border-radius:12px;background:var(--_cc-panel);backdrop-filter:blur(10px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
.ccity-ticker[hidden]{display:none}.ccity-ticker b{font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-accent);margin-right:8px}
.ccity-info{padding:8px 12px;min-height:34px;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-top:1px solid var(--_cc-line);font-size:12px;color:var(--_cc-muted)}
.ccity-tip{position:absolute;z-index:4;pointer-events:none;width:270px;max-width:calc(100% - 20px);padding:12px 14px;border:1px solid var(--_cc-line);border-radius:14px;background:var(--_cc-panel);backdrop-filter:blur(16px);box-shadow:0 10px 40px #0004;font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.ccity-tip[hidden]{display:none}.ccity-tip strong{display:block;font-size:14px}.ccity-tip p{margin:2px 0 8px;font:600 10px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-muted)}
.ccity-tip dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0}.ccity-tip dt{color:var(--_cc-muted)}.ccity-tip dd{margin:0;text-align:right;font-weight:600}
.ccity-sr{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ccity-sr:focus-within,.ccity-nogl .ccity-sr{z-index:5;inset:auto 10px 10px;width:calc(100% - 20px);height:auto;max-height:55%;overflow:auto;clip-path:none;white-space:normal;padding:6px;background:var(--_cc-bg);border:1px solid var(--_cc-line);border-radius:12px}
.ccity-sr button{display:block;width:100%;text-align:left;margin:2px 0}.ccity-sr h3{margin:4px 6px;font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-muted)}
.ccity-nogl-msg{position:absolute;inset:40% 10px auto;text-align:center;color:var(--_cc-muted)}
.ccity-fs{position:fixed;inset:0;z-index:2147483000;background:var(--city-bg,var(--ui-bg,#0d1117))}
@media(max-width:640px){.ccity-head{max-width:100%}.ccity-bar{max-width:100%}.ccity-hud{flex-direction:column}.ccity-legend{display:none}}
@media(prefers-reduced-motion:reduce){.ccity *{transition:none!important}}
`;

  function ui() {
    if (typeof root.CracktroDeck?.h !== "function") fail("load engine/runtime.js before creating a viewer");
    return root.CracktroDeck;
  }

  // Minimal column-major matrix helpers for an orthographic camera.
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hex = c => `#${c.slice(0, 3).map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("")}`;

  // Growable interleaved vertex buffer: position 3, normal 3, rgba 4, glow 1, born 1.
  const STRIDE = 12;
  function buffer() {
    let data = new Float32Array(STRIDE * 4096), n = 0;
    return {
      reset() { n = 0; },
      get count() { return n / STRIDE; },
      view() { return data.subarray(0, n); },
      v(x, y, z, nx, ny, nz, c, born) {
        if (n + STRIDE > data.length) { const d = new Float32Array(data.length * 2); d.set(data); data = d; }
        data[n++] = x; data[n++] = y; data[n++] = z; data[n++] = nx; data[n++] = ny; data[n++] = nz;
        data[n++] = c[0]; data[n++] = c[1]; data[n++] = c[2]; data[n++] = c[3] ?? 1; data[n++] = c[4] ?? 0; data[n++] = born;
      },
    };
  }
  function tri(g, a, b, c, col, born, center) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
    if (center) { const m = [(a[0] + b[0] + c[0]) / 3 - center[0], (a[1] + b[1] + c[1]) / 3 - center[1], (a[2] + b[2] + c[2]) / 3 - center[2]]; if (dot(n, m) < 0) n = n.map(v => -v); }
    else if (n[1] < 0) n = n.map(v => -v);
    for (const p of [a, b, c]) g.v(p[0], p[1], p[2], n[0], n[1], n[2], col, born);
  }
  const quad = (g, a, b, c, d, col, born, center) => { tri(g, a, b, c, col, born, center); tri(g, a, c, d, col, born, center); };
  function box(g, x0, y0, z0, x1, y1, z1, col, born, top = col) {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    quad(g, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], top, born, c);
    quad(g, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, born, c);
    quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, born, c);
    quad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, born, c);
    quad(g, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col, born, c);
  }
  const flat = (g, x0, z0, x1, z1, y, col, born) => quad(g, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, born);
  function gable(g, x0, z0, x1, z1, y0, y1, col, born) {
    const zm = (z0 + z1) / 2, c = [(x0 + x1) / 2, y0, zm];
    quad(g, [x0, y0, z0], [x1, y0, z0], [x1, y1, zm], [x0, y1, zm], col, born, c);
    quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, zm], [x0, y1, zm], col, born, c);
    tri(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, zm], col, born, c);
    tri(g, [x1, y0, z0], [x1, y0, z1], [x1, y1, zm], col, born, c);
  }
  function pyramid(g, x, z, r, y0, y1, col, born) {
    const c = [x, y0, z], top = [x, y1, z], p = [[x - r, y0, z - r], [x + r, y0, z - r], [x + r, y0, z + r], [x - r, y0, z + r]];
    for (let i = 0; i < 4; i++) tri(g, p[i], p[(i + 1) % 4], top, col, born, c);
  }
  function edges(g, x0, y0, z0, x1, y1, z1, col, born) {
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
      for (const y of [y0, (y0 + y1) / 2, y1]) { g.v(ax, y, az, 0, 1, 0, col, born); g.v(bx, y, bz, 0, 1, 0, col, born); }
      g.v(ax, y0, az, 0, 1, 0, col, born); g.v(ax, y1, az, 0, 1, 0, col, born);
    }
  }
  // Deterministic per-string hash for tree placement, crane phases and walker offsets.
  const hash = value => { let h = 2166136261; for (const ch of String(value)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

  // Primer semantic colours: open (green), done (purple: merged, completed), closed/failing (red), attention (amber).
  const DARK = { ok: "#3fb950", open: "#3fb950", done: "#ab7df8", run: "#d29922", fail: "#f85149", warn: "#db6d28", info: "#4493f8", agent: "#8957e5", idle: "#9198a1" };
  const LIGHT = { ok: "#1a7f37", open: "#1a7f37", done: "#8250df", run: "#9a6700", fail: "#d1242f", warn: "#bc4c00", info: "#0969da", agent: "#8957e5", idle: "#59636e" };

  const VERTEX = `
attribute vec3 aPos;attribute vec3 aNor;attribute vec4 aCol;attribute float aGlow;attribute float aBorn;
uniform mat4 uMVP;uniform vec3 uLight;uniform float uTime;varying vec4 vCol;
void main(){
  float g=aBorn<-100.0?1.0:clamp((uTime-aBorn)/0.8,0.0,1.0);
  g=1.0-pow(1.0-g,3.0);
  float d=max(dot(normalize(aNor),uLight),0.0);
  vCol=vec4(mix(aCol.rgb*(0.56+0.44*d),aCol.rgb,aGlow),aCol.a*(aBorn<-100.0?1.0:min(1.0,g*4.0)));
  gl_Position=uMVP*vec4(aPos.x,aPos.y*g,aPos.z,1.0);
}`;
  const FRAGMENT = `precision mediump float;varying vec4 vCol;void main(){gl_FragColor=vCol;}`;
  const SPRITE_VERTEX = `
attribute vec3 aPos;attribute vec2 aUV;attribute float aAlpha;uniform mat4 uMVP;varying vec2 vUV;varying float vA;
void main(){vUV=aUV;vA=aAlpha;gl_Position=uMVP*vec4(aPos,1.0);}`;
  const SPRITE_FRAGMENT = `precision mediump float;uniform sampler2D uTex;varying vec2 vUV;varying float vA;
void main(){vec4 t=texture2D(uTex,vUV);if(t.a<0.06)discard;gl_FragColor=vec4(t.rgb,t.a*vA);}`;
  // Atlas cells, 8 per row: Mona, Ducky, the five engine discs, then one Octicon sign per entry in SIGNS.
  const ATLAS_CELL = 128, ATLAS_COLS = 8, ATLAS_SLOTS = ["mona", "ducky", ...ENGINES, ...Object.keys(SIGNS)];
  const ATLAS_ROWS = Math.ceil(ATLAS_SLOTS.length / ATLAS_COLS);
  const signOf = e => e.kind === "hall" ? null : `${e.kind}:${e.state}`;
  // Height of the sign floating over a building: above the roof, crane or smoke stack.
  function signHeight(e) {
    if (e.kind === "agent") return 1.32;
    if (e.kind === "run") return 0.86;
    if (e.kind === "pull" && e.state === "open") return towerHeight(e.size) + 0.78;
    if (e.kind === "pull" && e.state === "draft") return towerHeight(e.size) + 0.3;
    return heightOf(e) + 0.3;
  }

  let tooltipId = 0;
  function view(container, input, options = {}) {
    const deck = ui(), { h } = deck, doc = container.ownerDocument, win = doc.defaultView || root;
    let model = normalize(input), plan = layout(model);
    if (!doc.getElementById("cracktro-city-css")) doc.head.appendChild(h("style", { id: "cracktro-city-css", textContent: CSS }));
    const label = options.label || `${model.name} repository city`;
    const canvas = h("canvas", { class: "ccity-gl", tabIndex: 0, role: "img", "aria-label": `${label}. Drag to pan, wheel to zoom, R to rotate, [ and ] to step through buildings. Use the building list to navigate with a keyboard.` });
    const labels = h("canvas", { class: "ccity-labels", "aria-hidden": "true" });
    const title = h("div", { class: "ccity-title" });
    const stats = h("div", { class: "ccity-stats", role: "list", "aria-label": "Repository vital signs" });
    const bar = h("div", { class: "ccity-bar", role: "toolbar", "aria-label": "City camera" });
    const legend = h("details", { class: "ccity-legend" });
    const ticker = h("div", { class: "ccity-ticker", hidden: true });
    const tooltip = h("div", { class: "ccity-tip", role: "tooltip", id: `cracktro-city-tip-${++tooltipId}`, hidden: true });
    const list = h("div", { class: "ccity-sr", role: "group", "aria-label": "Buildings" });
    const info = h("div", { class: "ccity-info", role: "status", "aria-live": "polite" });
    const map = h("div", { class: "ccity-map" }, canvas, labels,
      h("div", { class: "ccity-hud" }, h("div", { class: "ccity-head" }, title, stats), bar),
      h("div", { class: "ccity-foot" }, legend, ticker), tooltip, list);
    const host = h("div", { class: "ccity", role: "region", "aria-label": label }, map, info);
    // Keep an inherited-style probe in the slide so theme tokens still resolve after the viewer moves to full screen.
    const themeProbe = h("span", { class: "ccity", "aria-hidden": "true", style: "display:none" });
    container.append(host, themeProbe);

    const listeners = [];
    const on = (el, event, fn, opts) => { el.addEventListener(event, fn, opts); listeners.push(() => el.removeEventListener(event, fn, opts)); };
    const reducedMotion = () => options.motion === false || deck.reducedMotion?.() === true;
    const start = win.performance.now();
    const clock = () => (win.performance.now() - start) / 1000;
    let destroyed = false, active = options.active !== false, paused = !!options.paused, frame = 0, simTime = 0, lastTick = 0;
    let selected = null, hovered = null, overlay = null, marker = null, returnFocus = null, tooltipTarget = null;
    let width = 1, height = 1, ratio = 1, theme = null, born = new Map(), flash = new Map(), routes = [], walkers = [], districts = [];
    let yawStep = 0;
    const camera = { x: 0, z: 0, k: 40, yaw: Math.PI / 4, pitch: Math.PI / 6 };
    let motion = null, tickerIndex = 0, tickerAt = 0;

    // ----- theme -----
    const paint = doc.createElement("canvas"); paint.width = paint.height = 1;
    const paintCtx = paint.getContext("2d", { willReadFrequently: true });
    const colorCache = new Map();
    const rgb = (value, fallback) => {
      value = String(value || "").trim();
      if (!value) return rgb(fallback);
      if (colorCache.has(value)) return colorCache.get(value);
      let out = null;
      if (paintCtx) {
        paintCtx.clearRect(0, 0, 1, 1); paintCtx.fillStyle = "#000"; paintCtx.fillStyle = value;
        if (paintCtx.fillStyle !== "#000000" || /^#0{3,6}$|^black$/i.test(value) || /rgb\(\s*0\s*,\s*0\s*,\s*0/.test(value)) {
          paintCtx.fillRect(0, 0, 1, 1); const [r, g, b] = paintCtx.getImageData(0, 0, 1, 1).data; out = [r / 255, g / 255, b / 255];
        }
      }
      if (!out) return fallback ? rgb(fallback) : [0.5, 0.5, 0.5];
      if (colorCache.size > 256) colorCache.clear();
      colorCache.set(value, out); return out;
    };
    function readTheme() {
      const cs = win.getComputedStyle(overlay ? themeProbe : host), token = name => cs.getPropertyValue(name).trim();
      const bg = rgb(token("--city-bg") || token("--ui-bg"), "#0d1117");
      const light = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2] > 0.5;
      const semantic = light ? LIGHT : DARK;
      const fg = rgb(token("--city-fg") || token("--ui-hi"), light ? "#1f2328" : "#f0f6fc");
      const t = { light, bg, fg, muted: rgb(token("--ui-fg"), light ? "#59636e" : "#9198a1"), line: rgb(token("--city-line") || token("--ui-line"), light ? "#d1d9e0" : "#3d444d"),
        accent: rgb(token("--city-accent") || token("--ui-accent"), semantic.ok) };
      for (const name of Object.keys(DARK)) t[name] = rgb(token(`--city-${name}`), semantic[name]);
      t.ground = rgb(token("--city-ground"), hex(mix(bg, fg, light ? 0.05 : 0.045)));
      t.road = rgb(token("--city-road"), hex(mix(bg, fg, light ? 0.16 : 0.12)));
      t.building = rgb(token("--city-building"), hex(mix(bg, fg, light ? 0.3 : 0.22)));
      t.roof = rgb(token("--city-roof"), hex(mix(t.building, light ? [0, 0, 0] : fg, 0.18)));
      t.park = rgb(token("--city-park"), hex(mix(t.ground, t.ok, light ? 0.22 : 0.16)));
      t.mono = token("--mono") || "ui-monospace, SFMono-Regular, Menlo, monospace";
      t.sans = token("--sans") || "system-ui, sans-serif";
      return t;
    }
    const stateColor = (e) => {
      const s = e.kind === "pull" && e.checks && (e.state === "open" || e.state === "draft") ? e.checks : e.state;
      if (s === "closed") return e.kind === "issue" ? theme.done : theme.fail;
      return { success: theme.ok, merged: theme.done, failure: theme.fail, running: theme.run, queued: theme.idle, pending: theme.idle, cancelled: theme.idle, idle: theme.idle, open: theme.open, draft: theme.idle }[s] || theme.idle;
    };
    const failing = e => e.state === "failure" || (e.kind === "pull" && e.checks === "failure" && e.state !== "merged" && e.state !== "closed");

    // ----- WebGL -----
    let gl = null, prog = null, sprite = null, atlasTexture = null, glBuffers = null;
    const atlas = doc.createElement("canvas"); atlas.width = ATLAS_CELL * ATLAS_COLS; atlas.height = ATLAS_CELL * ATLAS_ROWS;
    const images = {};
    const assetBase = options.assets ? new URL(options.assets, doc.baseURI).href : new URL(".", SELF_URL || doc.baseURI).href;
    const staticSolid = buffer(), staticAlpha = buffer(), staticLines = buffer(), dynSolid = buffer(), dynAlpha = buffer();
    let spriteData = new Float32Array(6 * 6 * 64), spriteCount = 0;
    function compile(type, source) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) fail(`shader: ${gl.getShaderInfoLog(s)}`);
      return s;
    }
    function program(vs, fs, attributes, uniforms) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) fail(`program: ${gl.getProgramInfoLog(p)}`);
      return { p, a: Object.fromEntries(attributes.map(n => [n, gl.getAttribLocation(p, n)])), u: Object.fromEntries(uniforms.map(n => [n, gl.getUniformLocation(p, n)])) };
    }
    function initGL() {
      try { gl = canvas.getContext("webgl", { antialias: true, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false }) || canvas.getContext("experimental-webgl"); }
      catch { gl = null; }
      if (!gl || options.renderer === "none") { gl = null; return false; }
      prog = program(VERTEX, FRAGMENT, ["aPos", "aNor", "aCol", "aGlow", "aBorn"], ["uMVP", "uLight", "uTime"]);
      sprite = program(SPRITE_VERTEX, SPRITE_FRAGMENT, ["aPos", "aUV", "aAlpha"], ["uMVP", "uTex"]);
      glBuffers = { staticSolid: gl.createBuffer(), staticAlpha: gl.createBuffer(), staticLines: gl.createBuffer(), dyn: gl.createBuffer(), sprites: gl.createBuffer() };
      atlasTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    }
    function drawAtlas(useImages) {
      const ctx = atlas.getContext("2d"), aw = deck.aw, C = ATLAS_CELL, r = C / 2 - 6;
      ctx.clearRect(0, 0, atlas.width, atlas.height);
      ATLAS_SLOTS.forEach((slot, i) => {
        const cx = (i % ATLAS_COLS) * C + C / 2, cy = Math.floor(i / ATLAS_COLS) * C + C / 2;
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (SIGNS[slot]) {
          // A GitHub state badge: white Octicon on the state's emphasis colour, ringed in the city background.
          const [icon, tone] = SIGNS[slot];
          ctx.fillStyle = hex(mix(theme[tone], [0, 0, 0], theme.light ? 0 : 0.2)); ctx.fill();
          ctx.lineWidth = 7; ctx.strokeStyle = hex(theme.bg); ctx.stroke();
          const s = r * 1.12 / 24; ctx.translate(cx - r * 0.56, cy - r * 0.56); ctx.scale(s, s); ctx.fillStyle = "#ffffff";
          for (const d of OCTICONS[icon]) ctx.fill(new root.Path2D(d));
          ctx.restore();
        } else if (AVATARS.includes(slot)) {
          const ring = slot === "mona" ? theme.info : theme.ok, img = images[slot];
          ctx.fillStyle = hex(theme.building); ctx.fill(); ctx.clip();
          if (useImages && img?.complete && img.naturalWidth) {
            const s = Math.min(img.naturalWidth, img.naturalHeight);
            ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
          } else if (aw?.icons?.person) {
            ctx.translate(cx - r * 0.6, cy - r * 0.6); ctx.scale(r * 1.2 / aw.grid("person"), r * 1.2 / aw.grid("person")); ctx.fillStyle = hex(theme.fg);
            for (const d of aw.icons.person) ctx.fill(new root.Path2D(d));
          }
          ctx.restore(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = hex(ring); ctx.stroke();
        } else {
          const brand = aw?.brands?.[slot] || { bg: "#8957e5", fg: "#ffffff" };
          ctx.fillStyle = brand.bg; ctx.fill();
          if (brand.ring) { ctx.lineWidth = 5; ctx.strokeStyle = brand.ring; ctx.stroke(); }
          if (aw?.icons?.[slot]) {
            const s = r * 1.15 / aw.grid(slot); ctx.translate(cx - r * 0.575, cy - r * 0.575); ctx.scale(s, s); ctx.fillStyle = brand.fg;
            for (const d of aw.icons[slot]) ctx.fill(new root.Path2D(d), "evenodd");
          }
          ctx.restore();
        }
      });
    }
    function uploadAtlas() {
      if (!gl) return;
      gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
      try { drawAtlas(true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas); }
      catch {
        // file:// pages taint the canvas with the mascot photos; fall back to drawn person marks.
        drawAtlas(false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      }
    }
    for (const name of AVATARS) {
      const img = h("img", { alt: "", decoding: "async" });
      if (!/^file:/i.test(assetBase)) img.crossOrigin = "anonymous";
      img.onload = () => { if (!destroyed) { uploadAtlas(); schedule(); } };
      img.src = new URL(AVATAR_FILES[name], assetBase).href;
      images[name] = img;
    }

    // ----- camera -----
    function basis() {
      const { yaw, pitch } = camera, cp = Math.cos(pitch), sp = Math.sin(pitch);
      const back = [Math.sin(yaw) * cp, sp, Math.cos(yaw) * cp];
      const forward = back.map(v => -v);
      const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
      const up = [right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]];
      const eye = [camera.x + back[0] * 100, back[1] * 100, camera.z + back[2] * 100];
      return { forward, right, up, eye };
    }
    function matrix(b) {
      const { right: r, up: u, forward: f, eye } = b, hw = width / 2 / camera.k, hh = height / 2 / camera.k, n = 1, far = 260;
      const v = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
      const p = [1 / hw, 0, 0, 0, 0, 1 / hh, 0, 0, 0, 0, -2 / (far - n), 0, 0, 0, -(far + n) / (far - n), 1];
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) { let s = 0; for (let k = 0; k < 4; k++) s += p[k * 4 + row] * v[c * 4 + k]; out[c * 4 + row] = s; }
      return out;
    }
    const project = (b, x, y, z) => {
      const d = [x - b.eye[0], y - b.eye[1], z - b.eye[2]];
      return { x: width / 2 + dot(d, b.right) * camera.k, y: height / 2 - dot(d, b.up) * camera.k, depth: dot(d, b.forward) };
    };
    const ground = (b, sx, sy) => {
      const xv = (sx - width / 2) / camera.k, yv = (height / 2 - sy) / camera.k;
      const o = [b.eye[0] + b.right[0] * xv + b.up[0] * yv, b.eye[1] + b.up[1] * yv, b.eye[2] + b.right[2] * xv + b.up[2] * yv];
      const t = -o[1] / b.forward[1];
      return { x: o[0] + b.forward[0] * t, z: o[2] + b.forward[2] * t };
    };
    function extent() {
      const { minBx, maxBx, minBz, maxBz } = plan.bounds;
      return { x0: PITCH * minBx - 1.5, x1: PITCH * maxBx + 1.5, z0: PITCH * minBz - 1.5, z1: PITCH * maxBz + 1.5 };
    }
    function fitCamera(yaw = camera.yaw) {
      // Frame the built-up lots (plus a street of margin), not the parkland around them.
      let e = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
      for (const lot of plan.lots.values()) e = { x0: Math.min(e.x0, lot.x - 1.6), x1: Math.max(e.x1, lot.x + 1.6), z0: Math.min(e.z0, lot.z - 1.6), z1: Math.max(e.z1, lot.z + 1.6) };
      if (!Number.isFinite(e.x0)) e = extent();
      const saved = { ...camera };
      Object.assign(camera, { yaw, x: 0, z: 0, k: 1 });
      const b = basis(); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const x of [e.x0, e.x1]) for (const z of [e.z0, e.z1]) for (const y of [0, 2.5]) {
        const p = project(b, x, y, z); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      const k = clamp(Math.min((width * 0.9) / (x1 - x0 || 1), (height * 0.78) / (y1 - y0 || 1)), 6, 160);
      camera.k = k; const g = ground(basis(), width / 2 + ((x0 + x1) / 2 - width / 2) * k, height / 2 + ((y0 + y1) / 2 - height / 2) * k - height * 0.03);
      const target = { x: g.x, z: g.z, k, yaw };
      Object.assign(camera, saved);
      return target;
    }
    function moveTo(target, duration = 420) {
      if (reducedMotion() || duration <= 0) { Object.assign(camera, target); motion = null; schedule(); return; }
      motion = { from: { ...camera }, to: { ...camera, ...target }, at: clock(), duration: duration / 1000 }; schedule();
    }
    function fit() { moveTo(fitCamera(camera.yaw + (motion ? motion.to.yaw - camera.yaw : 0))); }
    function rotate(steps = 1) {
      yawStep = ((yawStep + steps) % 4 + 4) % 4;
      const from = motion?.to || camera, yaw = from.yaw + steps * Math.PI / 2;
      // Rotate about the point at the centre of the screen.
      const b = basis(), c = ground(b, width / 2, height / 2);
      moveTo({ yaw, x: c.x, z: c.z, k: from.k });
      announceText(`Rotated to view ${["south-east", "north-east", "north-west", "south-west"][yawStep]}.`);
    }
    function zoom(factor, sx = width / 2, sy = height / 2) {
      const b = basis(), before = ground(b, sx, sy);
      camera.k = clamp(camera.k * factor, 6, 220);
      const after = ground(basis(), sx, sy);
      camera.x += before.x - after.x; camera.z += before.z - after.z; motion = null; schedule();
    }
    function pan(dx, dy) {
      const b = basis(), a = ground(b, width / 2, height / 2), c = ground(b, width / 2 - dx, height / 2 - dy);
      camera.x += c.x - a.x; camera.z += c.z - a.z; motion = null; schedule();
    }

    // ----- scene -----
    const entityHeight = id => heightOf(model.byId.get(id));
    function rebuildRoutes() {
      routes = model.flows.map((f, i) => {
        const a = model.byId.get(f.from), b = model.byId.get(f.to);
        const from = a.kind === "person" ? HALL : a.id, to = b.kind === "person" ? HALL : b.id;
        if (from === to) return null;
        const path = route(plan, from, to), offset = ((i % 3) - 1) * 0.11;
        const shifted = path.map((p, j) => {
          if (j === 0 || j === path.length - 1) return p;
          return { x: p.x + offset, z: p.z + offset };
        });
        return { flow: f, path: shifted, length: lengthOf(shifted), seed: hash(`${f.from}>${f.to}`) };
      }).filter(Boolean);
      walkers = model.people.map(p => {
        const stops = [HALL, ...p.visits.filter(v => v !== HALL), HALL];
        const path = [];
        for (let i = 1; i < stops.length; i++) for (const q of route(plan, stops[i - 1], stops[i])) path.push(q);
        if (!path.length) path.push({ x: 0.9, z: 1.2 });
        return { person: p, path, length: lengthOf(path), seed: hash(p.id) };
      });
      const groups = {};
      for (const b of plan.blocks.values()) if (KINDS.includes(b.kind)) (groups[b.kind] ||= []).push(b);
      districts = Object.entries(groups).map(([kind, bs]) => {
        // Label the district at its block nearest the zone's diagonal, on the road in front of it.
        const d = ZONES[kind]; let best = bs[0];
        for (const b of bs) if (b.bx * d[0] + b.bz * d[1] > best.bx * d[0] + best.bz * d[1]) best = b;
        return { kind, x: PITCH * best.bx, z: PITCH * best.bz };
      });
    }
    function buildStatic() {
      staticSolid.reset(); staticAlpha.reset(); staticLines.reset();
      const T = theme, e = extent(), ALWAYS = -1000;
      const c = (rgbv, a = 1, glow = 0) => [rgbv[0], rgbv[1], rgbv[2], a, glow];
      flat(staticSolid, e.x0 - 1, e.z0 - 1, e.x1 + 1, e.z1 + 1, -0.02, c(T.ground), ALWAYS);
      const { minBx, maxBx, minBz, maxBz } = plan.bounds;
      for (let k = minBx; k <= maxBx + 1; k++) flat(staticSolid, roadAt(k) - 0.5, e.z0, roadAt(k) + 0.5, e.z1, 0, c(T.road), ALWAYS);
      for (let k = minBz; k <= maxBz + 1; k++) flat(staticSolid, e.x0, roadAt(k) - 0.5, e.x1, roadAt(k) + 0.5, 0.001, c(T.road), ALWAYS);
      const dash = c(mix(T.road, T.fg, 0.35));
      for (let k = minBx; k <= maxBx + 1; k++) for (let z = e.z0; z < e.z1; z += 0.5) if (Math.abs(((z - roadAt(0)) % PITCH + PITCH) % PITCH) > 0.6) flat(staticSolid, roadAt(k) - 0.025, z, roadAt(k) + 0.025, z + 0.22, 0.004, dash, ALWAYS);
      for (let k = minBz; k <= maxBz + 1; k++) for (let x = e.x0; x < e.x1; x += 0.5) if (Math.abs(((x - roadAt(0)) % PITCH + PITCH) % PITCH) > 0.6) flat(staticSolid, x, roadAt(k) - 0.025, x + 0.22, roadAt(k) + 0.025, 0.004, dash, ALWAYS);
      // Parks: every free lot in the map gets trees, so the city reads as a planned grid.
      for (let bz = minBz; bz <= maxBz; bz++) for (let bx = minBx; bx <= maxBx; bx++) {
        const block = plan.blocks.get(keyOf(bx, bz));
        if (block?.kind === "hall") continue;
        for (let slot = 0; slot < 4; slot++) {
          if (block?.slots[slot]) continue;
          const x = PITCH * bx + (slot % 2) - 0.5, z = PITCH * bz + (slot >> 1) - 0.5, r = hash(`${bx},${bz},${slot}`);
          flat(staticSolid, x - 0.48, z - 0.48, x + 0.48, z + 0.48, 0.003, c(T.park), ALWAYS);
          const trees = r < 0.35 ? 1 : r < 0.8 ? 2 : 0;
          for (let i = 0; i < trees; i++) {
            const tx = x + (hash(`${r}${i}x`) - 0.5) * 0.5, tz = z + (hash(`${r}${i}z`) - 0.5) * 0.5, s = 0.14 + hash(`${r}${i}s`) * 0.08;
            box(staticSolid, tx - 0.03, 0, tz - 0.03, tx + 0.03, 0.1, tz + 0.03, c(mix(T.building, T.bg, 0.3)), ALWAYS);
            pyramid(staticSolid, tx, tz, s, 0.08, 0.08 + s * 2.8, c(mix(T.park, T.ok, T.light ? 0.3 : 0.24)), ALWAYS);
          }
        }
      }
      const still = reducedMotion();
      for (const entity of model.entities) {
        const lot = plan.lots.get(entity.id), t0 = still ? ALWAYS : (born.get(entity.id) ?? ALWAYS);
        addBuilding(entity, lot, t0, c);
        const hgt = heightOf(entity), r = entity.kind === "hall" ? 0.9 : 0.4, sx = hgt * 0.32, sz = hgt * 0.2;
        const x0 = lot.x - r, x1 = lot.x + r, z0 = lot.z - r, z1 = lot.z + r, sh = c([0, 0, 0], T.light ? 0.12 : 0.28), y = 0.008;
        const hexagon = [[x0, z0], [x1, z0], [x1 + sx, z0 + sz], [x1 + sx, z1 + sz], [x0 + sx, z1 + sz], [x0, z1]];
        for (let i = 1; i < 5; i++) tri(staticAlpha, [hexagon[0][0], y, hexagon[0][1]], [hexagon[i][0], y, hexagon[i][1]], [hexagon[i + 1][0], y, hexagon[i + 1][1]], sh, ALWAYS);
      }
      for (const r of routes) {
        const col = c(T.accent, r.flow.active ? 0.38 : 0.18, 0.6), w = 0.05;
        for (let i = 1; i < r.path.length; i++) {
          const a = r.path[i - 1], b = r.path[i], y = 0.02;
          const x0 = Math.min(a.x, b.x) - w, x1 = Math.max(a.x, b.x) + w, z0 = Math.min(a.z, b.z) - w, z1 = Math.max(a.z, b.z) + w;
          flat(staticAlpha, x0, z0, x1, z1, y, col, ALWAYS);
        }
      }
    }
    function addBuilding(e, lot, t0, c) {
      const T = theme, g = staticSolid, x = lot.x, z = lot.z;
      if (e.kind === "hall") {
        const status = stateColor(e);
        box(g, x - 0.95, 0, z - 0.95, x + 0.95, 0.06, z + 0.95, c(mix(T.road, T.fg, 0.08)), t0);
        box(g, x - 0.7, 0.06, z - 0.5, x + 0.7, 0.18, z + 0.5, c(T.roof), t0);
        for (let i = 0; i < 6; i++) { const px = x - 0.6 + i * 0.24; box(g, px - 0.05, 0.18, z + 0.32, px + 0.05, 0.72, z + 0.42, c(mix(T.building, T.fg, 0.25)), t0); }
        box(g, x - 0.62, 0.18, z - 0.42, x + 0.62, 0.72, z + 0.3, c(T.building), t0, c(T.roof));
        gable(g, x - 0.72, z - 0.5, x + 0.72, z + 0.5, 0.72, 0.98, c(T.roof), t0);
        box(g, x - 0.18, 0.72, z - 0.18, x + 0.18, 1.08, z + 0.18, c(T.building), t0, c(T.roof));
        pyramid(g, x, z, 0.2, 1.08, 1.25, c(status, 1, 0.5), t0);
        box(g, x + 0.8, 0.06, z + 0.8, x + 0.83, 1.15, z + 0.83, c(mix(T.fg, T.bg, 0.4)), t0);
        return;
      }
      if (e.kind === "issue") {
        const open = e.state === "open", wall = open ? T.building : mix(T.building, T.bg, 0.35);
        box(g, x - 0.32, 0, z - 0.28, x + 0.32, 0.36, z + 0.28, c(wall), t0);
        gable(g, x - 0.36, z - 0.32, x + 0.36, z + 0.32, 0.36, 0.62, c(open ? T.roof : mix(T.roof, T.bg, 0.4)), t0);
        const win = open ? c(T.run, 1, 1) : c(mix(wall, T.bg, 0.5));
        for (const sx of [-0.16, 0.12]) {
          box(g, x + sx, 0.12, z + 0.281, x + sx + 0.08, 0.24, z + 0.29, win, t0);
          box(g, x + sx, 0.12, z - 0.29, x + sx + 0.08, 0.24, z - 0.281, win, t0);
        }
        for (const sz of [-0.14, 0.06]) {
          box(g, x + 0.321, 0.12, z + sz, x + 0.33, 0.24, z + sz + 0.08, win, t0);
          box(g, x - 0.33, 0.12, z + sz, x - 0.321, 0.24, z + sz + 0.08, win, t0);
        }
        box(g, x - 0.05, 0, z + 0.28, x + 0.05, 0.16, z + 0.3, c(mix(T.roof, T.bg, 0.3)), t0);
        return;
      }
      if (e.kind === "pull") {
        const full = towerHeight(e.size), r = 0.36, wall = T.building;
        if (e.state === "closed") {
          for (let i = 0; i < 5; i++) {
            const a = hash(`${e.id}${i}`), b = hash(`${e.id}${i}b`), s = 0.08 + a * 0.08;
            box(g, x - 0.3 + a * 0.5, 0, z - 0.3 + b * 0.5, x - 0.3 + a * 0.5 + s, 0.06 + b * 0.16, z - 0.3 + b * 0.5 + s, c(mix(T.idle, T.bg, 0.3)), t0);
          }
          return;
        }
        box(g, x - 0.42, 0, z - 0.42, x + 0.42, 0.05, z + 0.42, c(mix(T.road, T.fg, 0.06)), t0);
        if (e.state === "draft") {
          box(g, x - r, 0.05, z - r, x + r, 0.22, z + r, c(wall), t0);
          edges(staticLines, x - r, 0.22, z - r, x + r, full, z + r, c(mix(T.line, T.fg, 0.35)), t0);
          return;
        }
        const built = e.state === "open" ? Math.max(0.5, full * 0.62) : full;
        const roof = e.state === "merged" ? c(T.done, 1, 0.25) : c(T.roof);
        box(g, x - r, 0.05, z - r, x + r, built, z + r, c(wall), t0, roof);
        // Window bands: lit on merged towers, dim on construction sites.
        const band = e.state === "merged" ? c(mix(T.done, T.fg, 0.4), 1, 0.85) : c(mix(wall, T.bg, 0.45));
        for (let y = 0.22; y < built - 0.12; y += 0.22) {
          box(g, x - r + 0.05, y, z + r, x + r - 0.05, y + 0.07, z + r + 0.008, band, t0);
          box(g, x - r + 0.05, y, z - r - 0.008, x + r - 0.05, y + 0.07, z - r, band, t0);
          box(g, x + r, y, z - r + 0.05, x + r + 0.008, y + 0.07, z + r - 0.05, band, t0);
          box(g, x - r - 0.008, y, z - r + 0.05, x - r, y + 0.07, z + r - 0.05, band, t0);
        }
        if (e.state === "open") {
          edges(staticLines, x - r, built, z - r, x + r, full, z + r, c(mix(T.line, T.fg, 0.35)), t0);
          box(g, x + r - 0.06, built, z + r - 0.06, x + r, full + 0.45, z + r, c(T.run), t0);
        }
        return;
      }
      if (e.kind === "run") {
        const wall = e.state === "cancelled" ? mix(T.building, T.bg, 0.35) : T.building;
        box(g, x - 0.4, 0, z - 0.34, x + 0.24, 0.32, z + 0.34, c(wall), t0, c(T.roof));
        for (let i = 0; i < 3; i++) {
          const z0 = z - 0.34 + i * 0.227;
          gable(g, x - 0.4, z0, x + 0.24, z0 + 0.227, 0.32, 0.46, c(mix(T.roof, T.fg, 0.08)), t0);
        }
        box(g, x + 0.24, 0, z - 0.3, x + 0.4, 0.24, z - 0.05, c(mix(wall, T.bg, 0.15)), t0);
        box(g, x + 0.26, 0, z + 0.08, x + 0.38, 1.0, z + 0.2, c(mix(T.roof, T.bg, 0.2)), t0);
        box(g, x + 0.25, 0.9, z + 0.07, x + 0.39, 0.94, z + 0.21, c(stateColor(e), 1, 0.6), t0);
        const door = e.state === "running" ? c(T.run, 1, 1) : c(mix(wall, T.bg, 0.5));
        box(g, x - 0.2, 0, z + 0.34, x + 0.04, 0.2, z + 0.35, door, t0);
        return;
      }
      if (e.kind === "agent") {
        const wall = e.state === "idle" ? mix(T.building, T.bg, 0.2) : T.building;
        box(g, x - 0.38, 0, z - 0.38, x + 0.38, 0.12, z + 0.38, c(mix(T.road, T.fg, 0.08)), t0);
        box(g, x - 0.3, 0.12, z - 0.3, x + 0.3, 0.46, z + 0.3, c(wall), t0, c(T.roof));
        box(g, x - 0.301, 0.3, z - 0.301, x + 0.301, 0.36, z + 0.301, c(T.agent, 1, e.state === "running" ? 0.9 : 0.35), t0);
        pyramid(g, x, z, 0.22, 0.46, 0.64, c(mix(T.agent, T.roof, 0.55)), t0);
        box(g, x - 0.015, 0.64, z - 0.015, x + 0.015, 0.95, z + 0.015, c(mix(T.fg, T.bg, 0.3)), t0);
      }
    }
    function buildDynamic(time, still) {
      dynSolid.reset(); dynAlpha.reset(); spriteCount = 0;
      const T = theme, ALWAYS = -1000, b = basis();
      const c = (v, a = 1, glow = 0) => [v[0], v[1], v[2], a, glow];
      const pulse = still ? 1 : 0.55 + 0.45 * Math.sin(time * 4);
      for (const e of model.entities) {
        const lot = plan.lots.get(e.id), t0 = still ? ALWAYS : (born.get(e.id) ?? ALWAYS), x = lot.x, z = lot.z, seed = hash(e.id);
        const sign = signOf(e);
        if (sign && e.kind !== "agent") addSprite(b, ATLAS_SLOTS.indexOf(sign), x + (e.kind === "run" ? -0.08 : 0), signHeight(e) + (still ? 0 : Math.sin(time * 1.5 + seed * 6) * 0.025), z, Math.max(0.2, 9 / camera.k), t0);
        if (e.kind === "hall") {
          const wave = still ? 0 : Math.sin(time * 3) * 0.03;
          quad(dynSolid, [x + 0.83, 1.15, z + 0.815], [x + 0.83 + 0.34, 1.12 + wave, z + 0.815], [x + 0.83 + 0.34, 0.94 + wave, z + 0.815], [x + 0.83, 0.97, z + 0.815], c(stateColor(e), 1, 0.8), t0);
          if (e.state === "running") flat(dynAlpha, x - 1.1, z - 1.1, x + 1.1, z + 1.1, 0.03, c(T.run, 0.12 * pulse, 1), ALWAYS);
        } else if (e.kind === "pull" && e.state !== "closed") {
          const top = e.state === "draft" ? towerHeight(e.size) : e.state === "open" ? Math.max(0.5, towerHeight(e.size) * 0.62) : towerHeight(e.size);
          if (e.checks) {
            const glow = e.checks === "running" ? pulse : 0.8;
            box(dynSolid, x - 0.06, top, z - 0.06, x + 0.06, top + 0.12, z + 0.06, c(stateColor(e), 1, glow), t0);
            if (e.checks === "failure" || e.checks === "running") box(dynAlpha, x - 0.12, top - 0.02, z - 0.12, x + 0.12, top + 0.18, z + 0.12, c(stateColor(e), 0.22 * glow, 1), t0);
          }
          if (e.state === "open") {
            // A tower crane on the corner mast; the jib swings while the pull request is open.
            const full = towerHeight(e.size), mastX = x + 0.33, mastZ = z + 0.33, y = full + 0.45;
            const a = (still ? 0 : time * 0.5) + seed * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), px = -dz * 0.025, pz = dx * 0.025;
            const jib = [[mastX - dx * 0.25 + px, mastZ - dz * 0.25 + pz], [mastX + dx * 0.75 + px, mastZ + dz * 0.75 + pz], [mastX + dx * 0.75 - px, mastZ + dz * 0.75 - pz], [mastX - dx * 0.25 - px, mastZ - dz * 0.25 - pz]];
            const crane = c(T.run, 1, 0.2), cc = [mastX, y + 0.03, mastZ];
            quad(dynSolid, ...jib.map(([u, w]) => [u, y + 0.06, w]), crane, t0, cc);
            quad(dynSolid, ...jib.map(([u, w]) => [u, y, w]), crane, t0, cc);
            box(dynSolid, mastX - dx * 0.25 - 0.05, y - 0.06, mastZ - dz * 0.25 - 0.05, mastX - dx * 0.25 + 0.05, y, mastZ - dz * 0.25 + 0.05, c(mix(T.roof, T.bg, 0.2)), t0);
            const hookD = 0.35 + (still ? 0.2 : 0.2 * Math.sin(time * 0.9 + seed * 9)), hx = mastX + dx * hookD, hz = mastZ + dz * hookD;
            box(dynSolid, hx - 0.006, top + 0.25, hz - 0.006, hx + 0.006, y, hz + 0.006, c(mix(T.fg, T.bg, 0.4)), t0);
            box(dynSolid, hx - 0.045, top + 0.18, hz - 0.045, hx + 0.045, top + 0.26, hz + 0.045, c(T.building), t0);
          }
        } else if (e.kind === "run") {
          if (e.state === "running") {
            for (let i = 0; i < (still ? 2 : 5); i++) {
              const p = still ? i / 2 + 0.2 : (time * 0.45 + i / 5 + seed) % 1, s = 0.06 + p * 0.12, sx = x + 0.32 + p * 0.25, sz = z + 0.14 - p * 0.12, y = 1.0 + p * 0.9;
              box(dynAlpha, sx - s, y - s, sz - s, sx + s, y + s, sz + s, c(mix(T.fg, T.bg, 0.25), 0.45 * (1 - p), 0.3), t0);
            }
            box(dynAlpha, x + 0.2, 0.88, z + 0.02, x + 0.44, 1.06, z + 0.26, c(T.run, 0.25 * pulse, 1), t0);
          }
          if (e.state === "failure") box(dynAlpha, x + 0.2, 0.86, z + 0.01, x + 0.44, 1.1, z + 0.27, c(T.fail, 0.3, 1), t0);
        } else if (e.kind === "agent") {
          const a = (still ? 0.6 : time * 1.6) + seed * 6, dx = Math.cos(a) * 0.12, dz = Math.sin(a) * 0.12;
          quad(dynSolid, [x - dz * 0.5, 0.95, z + dx * 0.5], [x + dx - dz * 0.5, 1.05, z + dz + dx * 0.5], [x + dx + dz * 0.5, 1.05, z + dz - dx * 0.5], [x + dz * 0.5, 0.95, z - dx * 0.5], c(mix(T.fg, T.bg, 0.25)), t0, [x - dx, 1.0, z - dz]);
          box(dynSolid, x - 0.025, 0.95, z - 0.025, x + 0.025, 1.0, z + 0.025, c(stateColor(e), 1, 0.9), t0);
          if (e.state === "running" && !still) {
            const p = (time * 0.6 + seed) % 1, r = 0.35 + p * 0.5;
            for (const [x0, z0, x1, z1] of [[x - r, z - r, x + r, z - r + 0.04], [x - r, z + r - 0.04, x + r, z + r], [x - r, z - r, x - r + 0.04, z + r], [x + r - 0.04, z - r, x + r, z + r]]) flat(dynAlpha, x0, z0, x1, z1, 0.03, c(T.agent, 0.5 * (1 - p), 1), ALWAYS);
          }
          const bob = still ? 0 : Math.sin(time * 2 + seed * 6) * 0.04;
          addSprite(b, 2 + ENGINES.indexOf(e.engine), x, 1.32 + bob, z, 0.2, t0);
          // The engine mark carries the lab's identity; a small Octicon badge beside it carries its status.
          addSprite(b, ATLAS_SLOTS.indexOf(sign), x + b.right[0] * 0.2, 1.2 + bob, z + b.right[2] * 0.2, 0.1, t0);
        }
        const f = flash.get(e.id);
        if (f && !still) {
          const p = clamp((clock() - f) / 1.4, 0, 1);
          if (p < 1) { const r = 0.5 + p * 0.5; box(dynAlpha, x - r, 0, z - r, x + r, 0.02 + (1 - p) * 0.6, z + r, c(stateColor(e), 0.25 * (1 - p), 1), ALWAYS); }
          else flash.delete(e.id);
        }
      }
      for (const [id, strength] of [[hovered, 0.35], [selected, 1]]) {
        if (!id || !plan.lots.has(id)) continue;
        const lot = plan.lots.get(id), r = (id === HALL ? 1.05 : 0.5) + (id === selected && !still ? 0.03 * Math.sin(time * 5) : 0), w = 0.05, y = 0.025;
        const col = c(T.accent, strength, 1);
        flat(dynSolid, lot.x - r, lot.z - r, lot.x + r, lot.z - r + w, y, col, ALWAYS);
        flat(dynSolid, lot.x - r, lot.z + r - w, lot.x + r, lot.z + r, y, col, ALWAYS);
        flat(dynSolid, lot.x - r, lot.z - r, lot.x - r + w, lot.z + r, y, col, ALWAYS);
        flat(dynSolid, lot.x + r - w, lot.z - r, lot.x + r, lot.z + r, y, col, ALWAYS);
      }
      for (const r of routes) {
        if (!r.flow.active) continue;
        const count = Math.max(1, Math.round(r.length / 4));
        for (let i = 0; i < count; i++) {
          const p = pointAt(r.path, r.length, (still ? 0.5 : (time * 1.4 + r.seed * r.length)) + i * r.length / count), s = 0.07;
          box(dynSolid, p.x - s, 0.03, p.z - s, p.x + s, 0.03 + s * 1.6, p.z + s, c(T.accent, 1, 0.9), ALWAYS);
        }
      }
      for (const w of walkers) {
        const d = still ? (w.length * 0.5 * w.seed) : (time * 0.8 + w.seed * w.length), p = pointAt(w.path, w.length, d);
        const side = 0.18, ox = p.dz ? side : 0, oz = p.dx ? side : 0, hop = still ? 0 : Math.abs(Math.sin(time * 7 + w.seed * 9)) * 0.03;
        flat(dynAlpha, p.x + ox - 0.1, p.z + oz - 0.1, p.x + ox + 0.1, p.z + oz + 0.1, 0.03, c([0, 0, 0], 0.3), ALWAYS);
        addSprite(b, AVATARS.indexOf(w.person.avatar), p.x + ox, 0.3 + hop, p.z + oz, Math.max(0.26, 11 / camera.k), ALWAYS);
        w.at = { x: p.x + ox, z: p.z + oz };
      }
    }
    function addSprite(b, cell, x, y, z, s, t0) {
      if (spriteCount + 6 > spriteData.length / 6) { const d = new Float32Array(spriteData.length * 2); d.set(spriteData); spriteData = d; }
      // Sprites appear once their building has grown in.
      const alpha = t0 < -100 ? 1 : clamp((clock() - t0 - 0.6) / 0.3, 0, 1);
      if (alpha <= 0) return;
      const u0 = (cell % ATLAS_COLS) / ATLAS_COLS, u1 = u0 + 1 / ATLAS_COLS;
      const v0 = Math.floor(cell / ATLAS_COLS) / ATLAS_ROWS, v1 = v0 + 1 / ATLAS_ROWS;
      const corner = (sx, sy) => [x + (b.right[0] * sx + b.up[0] * sy) * s, y + b.up[1] * sy * s, z + (b.right[2] * sx + b.up[2] * sy) * s];
      const verts = [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, -1, u0, v1], [1, 1, u1, v0], [-1, 1, u0, v0]];
      for (const [sx, sy, u, v] of verts) {
        const p = corner(sx, sy), o = spriteCount * 6;
        spriteData[o] = p[0]; spriteData[o + 1] = p[1]; spriteData[o + 2] = p[2]; spriteData[o + 3] = u; spriteData[o + 4] = v; spriteData[o + 5] = alpha;
        spriteCount++;
      }
    }

    // ----- drawing -----
    let triangles = 0;
    function bindMesh() {
      const F = 4, a = prog.a;
      gl.enableVertexAttribArray(a.aPos); gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, STRIDE * F, 0);
      gl.enableVertexAttribArray(a.aNor); gl.vertexAttribPointer(a.aNor, 3, gl.FLOAT, false, STRIDE * F, 3 * F);
      gl.enableVertexAttribArray(a.aCol); gl.vertexAttribPointer(a.aCol, 4, gl.FLOAT, false, STRIDE * F, 6 * F);
      gl.enableVertexAttribArray(a.aGlow); gl.vertexAttribPointer(a.aGlow, 1, gl.FLOAT, false, STRIDE * F, 10 * F);
      gl.enableVertexAttribArray(a.aBorn); gl.vertexAttribPointer(a.aBorn, 1, gl.FLOAT, false, STRIDE * F, 11 * F);
    }
    let staticDirty = true;
    function uploadStatic() {
      for (const [name, buf] of [["staticSolid", staticSolid], ["staticAlpha", staticAlpha], ["staticLines", staticLines]]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers[name]); gl.bufferData(gl.ARRAY_BUFFER, buf.view(), gl.STATIC_DRAW);
      }
      staticDirty = false;
    }
    function render() {
      frame = 0;
      if (destroyed) return;
      const now = clock(), still = reducedMotion();
      if (motion) {
        const p = clamp((now - motion.at) / motion.duration, 0, 1), s = p * p * (3 - 2 * p);
        for (const key of ["x", "z", "k", "yaw"]) camera[key] = motion.from[key] + (motion.to[key] - motion.from[key]) * s;
        if (p >= 1) motion = null;
      }
      if (!paused && active && !still) simTime += Math.min(0.1, now - (lastTick || now));
      lastTick = now;
      if (!theme) theme = readTheme();
      if (staticDirty) { buildStatic(); if (gl) uploadStatic(); else staticDirty = false; }
      buildDynamic(simTime, still);
      const b = basis();
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(theme.bg[0], theme.bg[1], theme.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const mvp = matrix(b);
        gl.useProgram(prog.p);
        gl.uniformMatrix4fv(prog.u.uMVP, false, mvp);
        const L = [-0.42, 0.82, 0.38], ll = Math.hypot(...L); gl.uniform3f(prog.u.uLight, L[0] / ll, L[1] / ll, L[2] / ll);
        gl.uniform1f(prog.u.uTime, now);
        gl.disable(gl.BLEND); gl.depthMask(true);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.staticSolid); bindMesh(); gl.drawArrays(gl.TRIANGLES, 0, staticSolid.count);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.staticLines); bindMesh(); gl.drawArrays(gl.LINES, 0, staticLines.count);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.dyn); gl.bufferData(gl.ARRAY_BUFFER, dynSolid.view(), gl.DYNAMIC_DRAW); bindMesh(); gl.drawArrays(gl.TRIANGLES, 0, dynSolid.count);
        if (spriteCount) {
          gl.enable(gl.BLEND);
          gl.useProgram(sprite.p); gl.uniformMatrix4fv(sprite.u.uMVP, false, mvp);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTexture); gl.uniform1i(sprite.u.uTex, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.sprites); gl.bufferData(gl.ARRAY_BUFFER, spriteData.subarray(0, spriteCount * 6), gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(sprite.a.aPos); gl.vertexAttribPointer(sprite.a.aPos, 3, gl.FLOAT, false, 24, 0);
          gl.enableVertexAttribArray(sprite.a.aUV); gl.vertexAttribPointer(sprite.a.aUV, 2, gl.FLOAT, false, 24, 12);
          gl.enableVertexAttribArray(sprite.a.aAlpha); gl.vertexAttribPointer(sprite.a.aAlpha, 1, gl.FLOAT, false, 24, 20);
          gl.drawArrays(gl.TRIANGLES, 0, spriteCount);
          for (const n of Object.values(sprite.a)) gl.disableVertexAttribArray(n);
          gl.useProgram(prog.p);
        }
        gl.enable(gl.BLEND); gl.depthMask(false);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.staticAlpha); bindMesh(); gl.drawArrays(gl.TRIANGLES, 0, staticAlpha.count);
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffers.dyn); gl.bufferData(gl.ARRAY_BUFFER, dynAlpha.view(), gl.DYNAMIC_DRAW); bindMesh(); gl.drawArrays(gl.TRIANGLES, 0, dynAlpha.count);
        gl.depthMask(true);
        triangles = (staticSolid.count + staticAlpha.count + dynSolid.count + dynAlpha.count + spriteCount) / 3;
      }
      drawLabels(b);
      tickTicker(now, still);
      const growing = !still && [...born.values()].some(t => now - t < 1.6);
      if (!destroyed && (motion || growing || (active && !paused && !still) || flash.size)) schedule();
    }
    function schedule() { if (!frame && !destroyed) frame = win.requestAnimationFrame(render); }
    function drawLabels(b) {
      const ctx = labels.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height);
      const T = theme, fg = hex(T.fg), bg = hex(T.bg);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `600 ${clamp(camera.k * 0.2, 9, 12)}px ${T.mono}`;
      if (camera.k >= 20) for (const d of districts) {
        const p = project(b, d.x, 0, d.z);
        ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = hex(T.muted);
        ctx.fillText(DISTRICTS[d.kind].toUpperCase().split("").join("\u2009"), p.x, p.y); ctx.restore();
      }
      const tag = (text, x, y, color, strong, icon) => {
        ctx.font = `${strong ? 700 : 600} ${strong ? 13 : 11}px ${strong ? T.sans : T.mono}`;
        const g = icon ? 18 : 0, w = ctx.measureText(text).width + 14 + g;
        ctx.fillStyle = bg; ctx.globalAlpha = 0.88; roundRect(ctx, x - w / 2, y - 11, w, 22, 11); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = strong ? fg : color; ctx.fillText(text, x + g / 2, y + 0.5);
        if (icon) {
          ctx.save(); ctx.translate(x - w / 2 + 7, y - 7); ctx.scale(14 / 24, 14 / 24); ctx.fillStyle = color;
          for (const d of OCTICONS[icon]) ctx.fill(new root.Path2D(d));
          ctx.restore();
        }
      };
      for (const e of model.entities) {
        const lot = plan.lots.get(e.id);
        if (e.kind === "hall") { const top = project(b, lot.x, heightOf(e) + 0.25, lot.z); tag(`${e.label}  ${{ success: "\u2713", failure: "!", running: "\u25CF", pending: "\u25CB" }[e.state]}`, top.x, top.y - 6, hex(stateColor(e)), true, "git-branch"); }
        else if (failing(e) && e.state !== "failure") {
          // Failing checks on a PR add a "!" beside its sign, so colour is never the only cue (failed runs already show x-circle).
          const r = clamp(camera.k * 0.12, 6, 10), top = project(b, lot.x, signHeight(e), lot.z), x = top.x + clamp(camera.k * 0.2, 9, 16);
          ctx.beginPath(); ctx.arc(x, top.y - r * 0.6, r, 0, Math.PI * 2); ctx.fillStyle = hex(T.fail); ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = bg; ctx.stroke();
          ctx.font = `800 ${Math.round(r * 1.5)}px ${T.sans}`; ctx.fillStyle = "#ffffff"; ctx.fillText("!", x, top.y - r * 0.6 + 0.5);
        }
      }
      for (const id of [hovered, selected]) {
        const e = id && model.byId.get(id);
        if (!e || e.kind === "hall") continue;
        if (e.kind === "person") { const w = walkers.find(v => v.person === e); if (w?.at) { const p = project(b, w.at.x, 0.5, w.at.z); tag(e.label, p.x, p.y - 10, hex(T.accent)); } continue; }
        const lot = plan.lots.get(id), top = project(b, lot.x, signHeight(e), lot.z);
        tag(short(e.label, 34), top.x, top.y - clamp(camera.k * 0.2, 9, 16) - 14, hex(id === selected ? T.accent : T.muted), false, SIGNS[signOf(e)]?.[0]);
      }
    }
    const roundRect = (ctx, x, y, w, hh, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    const short = (s, n) => s.length > n ? `${s.slice(0, n - 1)}\u2026` : s;

    // ----- picking -----
    function hull(points) {
      points.sort((a, b) => a.x - b.x || a.y - b.y);
      const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lower = [], upper = [];
      for (const p of points) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
      for (const p of points.slice().reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
      return lower.slice(0, -1).concat(upper.slice(0, -1));
    }
    function inside(poly, x, y) {
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        if ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) < 0) return false;
      }
      return poly.length > 2;
    }
    function pick(x, y) {
      const b = basis();
      for (const w of walkers) if (w.at) { const p = project(b, w.at.x, 0.3, w.at.z); if (Math.hypot(p.x - x, p.y - y) < Math.max(11, camera.k * 0.28)) return w.person.id; }
      let best = null, depth = Infinity;
      for (const e of model.entities) {
        const lot = plan.lots.get(e.id), r = e.kind === "hall" ? 0.95 : 0.42, top = heightOf(e) + (e.kind === "agent" ? 0.35 : 0);
        const corners = [];
        for (const cx of [lot.x - r, lot.x + r]) for (const cz of [lot.z - r, lot.z + r]) for (const cy of [0, top]) corners.push(project(b, cx, cy, cz));
        if (!inside(hull(corners), x, y)) continue;
        const d = project(b, lot.x, top / 2, lot.z).depth;
        if (d < depth) { depth = d; best = e.id; }
      }
      return best;
    }

    // ----- HUD -----
    const swatch = color => h("span", { class: "ccity-dot", style: `background:${color}` });
    const SVG = "http://www.w3.org/2000/svg";
    // An inline Octicon in the given colour; decorative, so the adjacent text always carries the meaning.
    const octicon = (name, color) => {
      const svg = doc.createElementNS(SVG, "svg");
      for (const [k, v] of [["class", "ccity-oct"], ["viewBox", "0 0 24 24"], ["width", "14"], ["height", "14"], ["fill", color], ["aria-hidden", "true"], ["focusable", "false"]]) svg.setAttribute(k, v);
      for (const d of OCTICONS[name]) { const path = doc.createElementNS(SVG, "path"); path.setAttribute("d", d); svg.appendChild(path); }
      return svg;
    };
    // The mascot photo in a ring of its role colour (Mona maintainer blue, Ducky contributor green), as in the aw kit.
    const face = name => h("img", { class: "ccity-face", alt: "", src: new URL(AVATAR_FILES[name], assetBase).href, style: `border-color:${hex(name === "mona" ? theme.info : theme.ok)}` });
    const STATE_TEXT = { success: "passing", failure: "failing", running: "running", pending: "pending" };
    function describe(e) {
      if (e.kind === "person") return `${e.avatar === "mona" ? "Mona" : "Ducky"} (${e.label})${e.visits.length ? `, working on ${e.visits.length} lot${e.visits.length === 1 ? "" : "s"}` : ""}`;
      if (e.kind === "hall") return `Default branch ${e.label}: ${STATE_TEXT[e.state]}`;
      let s = `${KIND_NAMES[e.kind]} ${e.label}: ${e.state}`;
      if (e.kind === "pull" && e.checks) s += `, checks ${e.checks}`;
      if (e.kind === "agent") s += `, ${ENGINE_NAMES[e.engine]}`;
      return s;
    }
    function refreshHud() {
      const T = theme || readTheme(), s = summarize(model), hall = model.branch;
      title.replaceChildren(h("span", {}, model.name),
        h("span", { class: "ccity-pill", style: `color:var(--city-${hall.state === "success" ? "ok" : hall.state === "failure" ? "fail" : hall.state === "running" ? "run" : "idle"},${hex(stateColor(hall))})` },
          `${hall.label} ${{ success: "\u2713", failure: "!", running: "\u25CF", pending: "\u25CB" }[hall.state]} ${STATE_TEXT[hall.state]}`));
      const chip = (icon, color, value, text) => h("span", { class: "ccity-chip", role: "listitem" }, typeof icon === "string" ? octicon(icon, color) : icon, h("b", {}, String(value)), text);
      stats.replaceChildren(
        chip("issue-opened", hex(T.open), s.openIssues, "open issues"),
        chip("git-pull-request", hex(T.open), s.openPulls + s.drafts, `PRs${s.drafts ? ` (${s.drafts} draft)` : ""}`),
        chip("git-merge", hex(T.done), s.merged, "merged"),
        chip("sync", hex(T.run), s.running, "builds running"),
        chip("x-circle", hex(T.fail), s.failing, `${s.failing ? "! " : ""}failing`),
        chip("agent", hex(T.agent), `${s.activeAgents}/${s.agents}`, "agents active"),
        chip(h("span", { class: "ccity-icons" }, face("mona"), face("ducky")), "", s.people, "people"));
      const row = (icons, text) => h("li", {}, h("span", { class: "ccity-icons" }, ...icons.map(([name, color]) => name ? octicon(name, hex(color)) : swatch(hex(color)))), text);
      legend.replaceChildren(h("summary", {}, "Legend"), h("ul", {},
        row([["issue-opened", T.open], ["issue-closed", T.done]], "House: issue, open or closed"),
        row([["git-pull-request-draft", T.idle], ["git-pull-request", T.open], ["git-merge", T.done], ["git-pull-request-closed", T.fail]], "Tower: pull request (scaffold = draft, crane = open, purple roof = merged, rubble = closed)"),
        row([["clock", T.idle], ["sync", T.run], ["check-circle", T.ok], ["x-circle", T.fail]], "Factory: Actions run (smoke = in progress)"),
        row([["agent", T.agent]], "Lab: agentic workflow, with its engine mark"),
        row([["git-branch", stateColor(model.branch)]], "Town hall: default branch and its build"),
        row([[null, T.accent]], "Packets: process flows between lots"),
        h("li", {}, h("span", { class: "ccity-icons" }, face("mona"), face("ducky")), "Mona and Ducky: people (mascots, not real users)")));
      const groups = [["hall", "Town hall"], ["issue", "Issues"], ["pull", "Pull requests"], ["run", "Actions runs"], ["agent", "Agentic workflows"], ["person", "People"]];
      list.replaceChildren(...groups.flatMap(([kind, heading]) => {
        const items = kind === "person" ? model.people : model.entities.filter(e => e.kind === kind);
        if (!items.length) return [];
        return [h("h3", {}, heading), ...items.map(e => {
          const b = h("button", { type: "button", "aria-pressed": String(e.id === selected), "data-id": e.id }, describe(e));
          b.addEventListener("click", () => select(e.id, true));
          b.addEventListener("focus", () => { const r = b.getBoundingClientRect(); showTooltip(e.id, { x: r.right, y: r.top }, b); });
          b.addEventListener("blur", () => { if (tooltipTarget === b) hideTooltip(); });
          return b;
        })];
      }));
      tickerIndex = Math.max(0, model.events.length - 1); tickerAt = 0; tickTicker(clock(), true);
    }
    function tickTicker(now, still) {
      const events = model.events;
      ticker.hidden = !events.length;
      if (!events.length) return;
      if (!still && active && !paused && now - tickerAt > 6) { tickerIndex = (tickerIndex + 1) % events.length; tickerAt = now; }
      else if (tickerAt && now - tickerAt <= 6 && ticker.dataset.index === String(tickerIndex)) return;
      if (!tickerAt) tickerAt = now;
      const e = events[tickerIndex];
      ticker.dataset.index = String(tickerIndex);
      ticker.replaceChildren(h("b", {}, "Advisor"), e.time ? `${e.time} \u00B7 ${e.text}` : e.text);
    }
    function announceText(text) { info.textContent = text; }
    function hideTooltip() { tooltip.hidden = true; tooltipTarget?.removeAttribute("aria-describedby"); tooltipTarget = null; }
    function showTooltip(id, point, target = canvas) {
      const e = id && model.byId.get(id);
      if (!e) { hideTooltip(); return; }
      if (tooltipTarget !== target) tooltipTarget?.removeAttribute("aria-describedby");
      tooltipTarget = target; target.setAttribute("aria-describedby", tooltip.id);
      const fields = [];
      if (e.kind === "person") { fields.push(["Mascot", e.avatar === "mona" ? "Mona" : "Ducky"]); fields.push(["Visits", e.visits.map(v => model.byId.get(v)?.label || v).join(", ") || "Town hall"]); }
      else fields.push([e.kind === "run" || e.kind === "agent" || e.kind === "hall" ? "Status" : "State", e.kind === "hall" ? STATE_TEXT[e.state] : e.state]);
      if (e.kind === "issue") { if (e.labels.length) fields.push(["Labels", e.labels.join(", ")]); if (e.assignee) fields.push(["Assignee", ENGINE_NAMES[e.assignee] || (e.assignee === "mona" ? "Mona" : "Ducky")]); }
      if (e.kind === "pull") {
        if (e.checks) fields.push(["Checks", e.checks]);
        if (e.review) fields.push(["Review", e.review]);
        fields.push(["Size", `${e.size.toLocaleString()} lines`]);
        if (e.author) fields.push(["Author", ENGINE_NAMES[e.author] || (e.author === "mona" ? "Mona" : "Ducky")]);
        if (e.closes) fields.push(["Closes", model.byId.get(e.closes).label]);
      }
      if (e.kind === "agent") fields.push(["Engine", ENGINE_NAMES[e.engine]]);
      if ((e.kind === "run" || e.kind === "agent") && e.for) fields.push(["For", model.byId.get(e.for).label]);
      const inflows = model.flows.filter(f => f.to === e.id).length, outflows = model.flows.filter(f => f.from === e.id).length;
      if (inflows + outflows) fields.push(["Flows", `${inflows} in / ${outflows} out`]);
      tooltip.replaceChildren(h("p", {}, `${KIND_NAMES[e.kind]} \u00B7 ${BUILDINGS[e.kind]}`), h("strong", {}, e.kind === "person" ? (e.avatar === "mona" ? "Mona" : "Ducky") : e.label),
        h("dl", {}, ...fields.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)])));
      tooltip.hidden = false;
      const rect = map.getBoundingClientRect(), sx = map.clientWidth / (rect.width || 1), sy = map.clientHeight / (rect.height || 1);
      const x = (point.x - rect.left) * sx, y = (point.y - rect.top) * sy;
      tooltip.style.left = `${clamp(x + 16, 10, Math.max(10, map.clientWidth - tooltip.offsetWidth - 10))}px`;
      tooltip.style.top = `${clamp(y + 16, 10, Math.max(10, map.clientHeight - tooltip.offsetHeight - 10))}px`;
    }
    function select(id, center = false) {
      id = id == null ? null : String(id);
      if (id && !model.byId.has(id)) fail(`select: unknown id ${id}`);
      selected = id;
      for (const b of list.querySelectorAll("button[data-id]")) b.setAttribute("aria-pressed", String(b.dataset.id === id));
      const e = id && model.byId.get(id);
      announceText(e ? describe(e) : `${model.name}: ${model.entities.length - 1} buildings.`);
      if (e && center) focus(id);
      schedule(); options.onSelect?.(e || null);
      return e || null;
    }
    function focus(id) {
      const e = model.byId.get(String(id));
      if (!e) fail(`focus: unknown id ${id}`);
      const at = e.kind === "person" ? (walkers.find(w => w.person === e)?.at || { x: 0, z: 0 }) : plan.lots.get(e.id);
      moveTo({ x: at.x, z: at.z, k: Math.max(camera.k, 60) });
    }
    function step(delta) {
      const order = [...model.entities.map(e => e.id), ...model.people.map(p => p.id)];
      const i = selected ? order.indexOf(selected) : -1;
      select(order[((i + delta) % order.length + order.length) % order.length], true);
    }

    // ----- input -----
    const pointers = new Map();
    let gesture = null, moved = false;
    const position = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (width / (r.width || 1)), y: (e.clientY - r.top) * (height / (r.height || 1)) }; };
    const rebase = () => {
      const ps = [...pointers.values()];
      gesture = ps.length ? { camera: { ...camera }, center: ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : ps[0], distance: ps.length > 1 ? Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y) : 0 } : null;
    };
    on(canvas, "pointerdown", e => {
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture?.(e.pointerId); pointers.set(e.pointerId, position(e)); moved = false; rebase();
    });
    on(canvas, "pointermove", e => {
      const p = position(e);
      if (!pointers.has(e.pointerId)) {
        const id = pick(p.x, p.y);
        if (e.pointerType !== "touch") showTooltip(id, { x: e.clientX, y: e.clientY });
        if (hovered !== id) { hovered = id; schedule(); }
        return;
      }
      pointers.set(e.pointerId, p);
      const ps = [...pointers.values()], center = ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : p;
      if (!moved && Math.hypot(center.x - gesture.center.x, center.y - gesture.center.y) < 4 && ps.length < 2) return;
      moved = true; hideTooltip(); canvas.classList.add("ccity-drag");
      Object.assign(camera, gesture.camera); motion = null;
      if (ps.length > 1 && gesture.distance > 0) zoom(Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y) / gesture.distance, gesture.center.x, gesture.center.y);
      pan(center.x - gesture.center.x, center.y - gesture.center.y);
    });
    const endPointer = (e, activate) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId); rebase(); canvas.classList.remove("ccity-drag");
      if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (activate && !moved) { const p = position(e); select(pick(p.x, p.y)); }
    };
    on(canvas, "pointerup", e => endPointer(e, true));
    on(canvas, "pointercancel", e => endPointer(e, false));
    on(canvas, "pointerleave", e => { if (e.pointerType !== "touch") hideTooltip(); if (hovered) { hovered = null; schedule(); } });
    on(canvas, "dblclick", e => { const p = position(e); zoom(1.6, p.x, p.y); });
    on(canvas, "wheel", e => { e.preventDefault(); const p = position(e); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0025), p.x, p.y); }, { passive: false });
    const button = (text, hint, action) => { const b = h("button", { type: "button", title: hint, "aria-label": hint }, text); on(b, "click", action); bar.appendChild(b); return b; };
    button("\u27F2", "Rotate left (Shift+R)", () => rotate(-1));
    button("\u27F3", "Rotate right (R)", () => rotate(1));
    button("\u2212", "Zoom out (-)", () => zoom(1 / 1.4));
    button("+", "Zoom in (+)", () => zoom(1.4));
    button("Fit", "Fit the city (0)", () => fit());
    const pauseButton = button("Pause", "Pause the simulation (P)", () => pause(!paused));
    const fullButton = button("Full screen", "Toggle full screen (F)", () => fullscreen(!overlay));
    function pause(value = true) {
      paused = !!value;
      pauseButton.textContent = paused ? "Play" : "Pause";
      pauseButton.setAttribute("aria-pressed", String(paused));
      const hint = paused ? "Resume the simulation (P)" : "Pause the simulation (P)";
      pauseButton.title = hint; pauseButton.setAttribute("aria-label", hint);
      lastTick = 0; schedule(); return paused;
    }
    function fullscreen(value) {
      if (destroyed || !!value === !!overlay) return !!overlay;
      if (value) {
        returnFocus = doc.activeElement;
        const cs = win.getComputedStyle(host);
        overlay = h("div", { class: "ccity-fs", role: "dialog", "aria-modal": "true", "aria-label": `${label}, full screen` });
        for (const token of ["--ui-bg", "--ui-fg", "--ui-hi", "--ui-line", "--ui-accent", "--sans", "--mono", "--city-bg", "--city-fg", "--city-line", "--city-accent", "--city-ground", "--city-road", "--city-building", "--city-roof", "--city-park", ...Object.keys(DARK).map(k => `--city-${k}`)]) {
          const value = cs.getPropertyValue(token); if (value) overlay.style.setProperty(token, value);
        }
        marker = doc.createComment("cracktro-city"); host.before(marker);
        overlay.appendChild(host); doc.body.appendChild(overlay); canvas.focus();
      } else {
        marker.replaceWith(host); marker = null; overlay.remove(); overlay = null;
        if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
        returnFocus = null;
      }
      fullButton.textContent = overlay ? "Exit full screen" : "Full screen";
      fullButton.setAttribute("aria-pressed", String(!!overlay)); resize(); return !!overlay;
    }
    on(host, "keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); if (!tooltip.hidden) hideTooltip(); else if (selected) select(null); else fullscreen(false); return; }
      if (overlay && e.key === "Tab") {
        const all = [...host.querySelectorAll("button,summary,canvas[tabindex]")].filter(el => el.offsetParent !== null || el === canvas);
        const first = all[0], last = all[all.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target !== canvas && (e.key === " " || e.key === "Enter")) return;
      let handled = true;
      if (e.key === "+" || e.key === "=") zoom(1.4);
      else if (e.key === "-" || e.key === "_") zoom(1 / 1.4);
      else if (e.key === "0") fit();
      else if (e.key === "r") rotate(1);
      else if (e.key === "R") rotate(-1);
      else if (e.key.toLowerCase() === "p") pause(!paused);
      else if (e.key.toLowerCase() === "f") fullscreen(!overlay);
      else if (e.key === "]") step(1);
      else if (e.key === "[") step(-1);
      else if (e.key === "Enter" && selected) focus(selected);
      else if (e.key.startsWith("Arrow") && e.target === canvas) pan(e.key === "ArrowLeft" ? 60 : e.key === "ArrowRight" ? -60 : 0, e.key === "ArrowUp" ? 60 : e.key === "ArrowDown" ? -60 : 0);
      else handled = false;
      if (handled) { hideTooltip(); e.preventDefault(); }
    });
    // Keep wheel and pointer input from becoming deck gestures.
    for (const event of ["wheel", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend"]) on(host, event, e => e.stopPropagation());
    on(canvas, "webglcontextlost", e => { e.preventDefault(); win.cancelAnimationFrame(frame); frame = 0; });
    on(canvas, "webglcontextrestored", () => { initGL(); uploadAtlas(); staticDirty = true; schedule(); });

    function resize() {
      const r = canvas.getBoundingClientRect();
      width = Math.max(1, canvas.clientWidth || r.width); height = Math.max(1, canvas.clientHeight || r.height);
      ratio = Math.min(2, win.devicePixelRatio || 1);
      for (const c of [canvas, labels]) { c.width = Math.round(width * ratio); c.height = Math.round(height * ratio); }
      schedule();
    }
    const observer = new win.ResizeObserver(() => {
      const fresh = !width || width === 1;
      resize();
      if (fresh && width > 1) Object.assign(camera, fitCamera());
    });
    observer.observe(canvas);
    const themeObserver = new win.MutationObserver(() => { theme = readTheme(); staticDirty = true; uploadAtlas(); refreshHud(); schedule(); });
    for (let ancestor = container; ancestor; ancestor = ancestor.parentElement) themeObserver.observe(ancestor, { attributes: true, attributeFilter: ["style", "class", "data-skin", "data-scheme"] });

    // ----- start -----
    theme = readTheme();
    const hasGL = initGL();
    if (!hasGL) {
      host.classList.add("ccity-nogl"); canvas.setAttribute("aria-label", `${label}. WebGL is unavailable; use the building list.`);
      map.appendChild(h("p", { class: "ccity-nogl-msg" }, "WebGL is unavailable, so the city is shown as a list."));
    } else uploadAtlas();
    function seedBirths(previous) {
      const now = clock();
      for (const e of model.entities) if (!previous || !previous.has(e.id)) {
        const lot = plan.lots.get(e.id);
        born.set(e.id, previous ? now : now + 0.15 + Math.min(1.4, Math.hypot(lot.x, lot.z) * 0.06));
      }
    }
    seedBirths(null); rebuildRoutes(); refreshHud(); announceText(`${model.name}: ${model.entities.length - 1} buildings, ${model.people.length} people.`);
    resize(); Object.assign(camera, fitCamera()); pause(paused);

    function update(state) {
      const next = normalize(state), before = model.byId;
      model = next; plan = layout(model, plan);
      for (const id of [...born.keys()]) if (!model.byId.has(id)) born.delete(id);
      for (const e of model.entities) {
        const old = before.get(e.id);
        if (old && (old.state !== e.state || old.checks !== e.checks)) flash.set(e.id, clock());
      }
      seedBirths(before);
      if (selected && !model.byId.has(selected)) selected = null;
      if (hovered && !model.byId.has(hovered)) hovered = null;
      rebuildRoutes(); staticDirty = true; refreshHud(); schedule();
      return api;
    }
    const api = {
      el: host,
      get model() { return model; },
      get layout() { return plan; },
      update, select: id => select(id), focus, rotate, zoom: f => zoom(f), fit, pause, fullscreen, pick: (x, y) => pick(x, y),
      isFullscreen: () => !!overlay, isPaused: () => paused,
      locate(id) {
        const e = model.byId.get(String(id));
        if (!e) return null;
        const at = e.kind === "person" ? walkers.find(w => w.person === e)?.at : plan.lots.get(e.id);
        if (!at) return null;
        const p = project(basis(), at.x, e.kind === "person" ? 0.3 : heightOf(e) / 2, at.z);
        return { x: p.x, y: p.y };
      },
      camera: () => ({ x: camera.x, z: camera.z, zoom: camera.k, yaw: Math.round(camera.yaw * 180 / Math.PI), pitch: Math.round(camera.pitch * 180 / Math.PI) }),
      stats: () => ({ entities: model.entities.length, people: model.people.length, flows: model.flows.length, blocks: plan.blocks.size, triangles: Math.round(triangles), renderer: gl ? "webgl" : "none" }),
      /** Renders now and returns a PNG data URL of the map, labels included. */
      snapshot() {
        render();
        const out = doc.createElement("canvas"); out.width = canvas.width; out.height = canvas.height;
        const ctx = out.getContext("2d"); if (gl) ctx.drawImage(canvas, 0, 0); ctx.drawImage(labels, 0, 0);
        return out.toDataURL("image/png");
      },
      resume() { active = true; lastTick = 0; schedule(); },
      cancel() { active = false; hideTooltip(); win.cancelAnimationFrame(frame); frame = 0; motion = null; render(); win.cancelAnimationFrame(frame); frame = 0; },
      destroy() {
        if (destroyed) return;
        fullscreen(false); destroyed = true; observer.disconnect(); themeObserver.disconnect();
        win.cancelAnimationFrame(frame); for (const remove of listeners) remove();
        pointers.clear(); gl?.getExtension("WEBGL_lose_context")?.loseContext(); host.remove(); themeProbe.remove();
      },
    };
    if (options.select != null) select(options.select);
    if (options.focus != null) focus(options.focus);
    if (options.screen) fullscreen(true);
    schedule();
    return api;
  }

  function slide(options) {
    if (!options?.id || options.data == null) fail("slide requires id and data");
    const { h } = ui();
    const el = h(options.embed ? "div" : "section", { class: options.embed ? "ccity-embed" : "slide ccity-slide", style: "position:relative;width:100%;height:100%;" });
    let viewer = null;
    return {
      id: options.id, group: options.group || "city", el, notes: options.notes, reading: options.reading,
      get viewer() { return viewer; },
      enter() {
        if (viewer) viewer.resume();
        else viewer = view(el, typeof options.data === "function" ? options.data() : options.data, { ...options, screen: false, label: options.title });
        if (options.screen) viewer.fullscreen(true);
      },
      leave() { viewer?.fullscreen(false); viewer?.cancel(); },
      destroy() { viewer?.destroy(); viewer = null; },
    };
  }

  return { normalize, layout, route, summarize, view, slide, HALL, engines: ENGINES, avatars: AVATARS };
});
