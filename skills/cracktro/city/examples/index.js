(() => {
  "use strict";
  const { h } = CracktroDeck, status = document.querySelector(".city-status");

  // A seeded simulation of one repository's day. Every issue, pull request, run and agent below is SYNTHETIC.
  const random = (seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  })(7);
  const pick = list => list[Math.floor(random() * list.length)];
  const TITLES = ["Flaky login test", "Dark mode contrast", "Docs: install on Windows", "Cache misses on CI", "Crash on empty config",
    "Add --json output", "Slow startup", "Typos in README", "Retry network calls", "Upgrade toolchain", "Bad error message", "Timezone bug",
    "Missing alt text", "Lint warnings", "Memory leak in watcher", "Support ARM runners"];
  // What each agent factory is wired to: its intake shows the trigger and its docks the safe outputs. Click one to edit it.
  const WORKFLOWS = {
    "aw-triage": { on: "issues", outputs: ["add-labels", "add-comment"] },
    "aw-ci-doctor": { on: "pull_request", tools: ["bash", "github"], outputs: ["add-comment"] },
    "aw-docs": { on: "push", tools: ["edit", "cache-memory", "repo-memory"], memoryBranch: "memory/docs", outputs: ["add-comment"] },
    "aw-tests": { on: "workflow_dispatch", tools: ["bash", "edit"], outputs: ["create-pull-request"] },
  };
  const sim = {
    clock: 9 * 60, next: 101, issues: [], pulls: [], runs: [], events: [],
    agents: [
      { id: "aw-triage", name: "Issue triage", engine: "copilot", status: "idle", for: null, busy: 0 },
      { id: "aw-ci-doctor", name: "CI doctor", engine: "claude", status: "idle", for: null, busy: 0 },
      { id: "aw-docs", name: "Daily docs", engine: "codex", status: "idle", for: null, busy: 0, memory: 3 },
      { id: "aw-tests", name: "Test improver", engine: "copilot", status: "idle", for: null, busy: 0 },
    ],
    branch: "success",
    // The aw-docs repo-memory branch: a data center whose files open in its content pane.
    notes: ["# Daily docs", "- README: install section is current", "- city.md: data schema reviewed"],
  };
  const time = () => `${String(Math.floor(sim.clock / 60) % 24).padStart(2, "0")}:${String(sim.clock % 60).padStart(2, "0")}`;
  const log = text => { sim.events.push({ time: time(), text }); if (sim.events.length > 12) sim.events.shift(); };
  const id = prefix => `${prefix}${sim.next++}`;
  // Synthetic issue, pull request and run numbers, as GitHub would show them ("#104").
  const num = value => Number(value.slice(value.lastIndexOf("-") + 1));
  const open = list => list.filter(item => item.state === "open" || item.state === "draft");
  const queueRun = (name, target) => {
    const run = { id: id("run-"), name, status: "queued", for: target, age: 0 };
    sim.runs.push(run);
    return run;
  };

  function ready(pull) {
    Object.assign(pull, { state: "open", checks: "pending", review: "pending" });
    queueRun("CI", pull.id);
    log(`${pull.id} is ready for review; CI queued`);
  }
  function merge(pull, by) {
    pull.state = "merged";
    const issue = sim.issues.find(i => i.id === pull.closes);
    if (issue) issue.state = "closed";
    queueRun("CI", "branch");
    log(`${by} merged ${pull.id}${issue ? ` and closed ${issue.id}` : ""}`);
  }

  const actions = [
    // Someone files an issue.
    () => open(sim.issues).length < 9 && (() => {
      const issue = { id: id("issue-"), title: pick(TITLES), state: "open", assignee: null, by: random() < 0.6 ? "ducky" : "mona" };
      sim.issues.push(issue);
      log(`${issue.by === "mona" ? "Maintainer" : "Contributor"} opened issue ${issue.id}: ${issue.title}`);
    })(),
    // An idle agentic workflow picks up an unassigned issue.
    () => {
      const agent = sim.agents.find(a => a.status !== "running" && a.id !== "aw-ci-doctor"), issue = open(sim.issues).find(i => !i.assignee);
      if (!agent || !issue) return false;
      Object.assign(agent, { status: "running", for: issue.id, busy: 2 + Math.floor(random() * 3), guidance: "" });
      issue.assignee = agent.engine;
      log(`${agent.name} (${agent.engine}) started on ${issue.id}`);
    },
    // A running agent finishes and opens a draft pull request.
    () => {
      const agent = sim.agents.find(a => a.status === "running" && --a.busy <= 0);
      if (!agent) return false;
      const target = agent.for;
      const failed = random() < 0.15;
      Object.assign(agent, { status: failed ? "failure" : "success" });
      if (failed) { log(`${agent.name} could not finish ${target}`); return; }
      // A workflow with cache-memory or repo-memory remembers each finished run: its memory addon fills up.
      if (agent.memory != null) agent.memory = Math.min(8, agent.memory + 1);
      if (agent.id === "aw-docs") sim.notes = [sim.notes[0], ...sim.notes.slice(1).slice(-10), `- ${target || "main"}: checked the docs`];
      if (target?.startsWith("issue-")) {
        const pull = { id: id("pull-"), title: `Fix: ${agent.guidance || sim.issues.find(i => i.id === target)?.title || target}`, state: "draft", size: 20 + Math.floor(random() * 600), checks: null, review: null, author: agent.engine, closes: target };
        sim.pulls.push(pull);
        log(`${agent.name} opened draft ${pull.id}`);
      } else log(`${agent.name} pushed a fix to ${target}`);
      if (target?.startsWith("pull-")) { const run = queueRun("CI", target); log(`CI queued for ${target} (${run.id})`); }
    },
    // A contributor opens a pull request by hand.
    () => open(sim.pulls).length < 7 && random() < 0.5 && (() => {
      const pull = { id: id("pull-"), title: pick(["Improve docs", "Refactor parser", "Bump dependency", "Add example"]), state: "open", size: 5 + Math.floor(random() * 300), checks: "pending", review: "pending", author: "ducky", closes: null };
      sim.pulls.push(pull);
      queueRun("CI", pull.id);
      log(`Contributor opened ${pull.id}; CI queued`);
    })(),
    // Drafts become ready for review and start CI.
    () => {
      const pull = sim.pulls.find(p => p.state === "draft");
      if (!pull) return false;
      ready(pull);
    },
    // Actions runners pick up queued runs and finish running ones.
    () => {
      const running = sim.runs.find(r => r.status === "running"), queued = sim.runs.find(r => r.status === "queued");
      if (!running && !queued) return false;
      if (running) {
        running.status = random() < 0.75 ? "success" : "failure";
        const pull = sim.pulls.find(p => p.id === running.for);
        if (pull) pull.checks = running.status;
        if (running.for === "branch") { sim.branch = running.status; log(`main is ${running.status === "success" ? "green" : "red"} (${running.id})`); }
        else log(`${running.name} ${running.status === "success" ? "passed" : "failed"} on ${running.for}`);
      }
      if (queued) { queued.status = "running"; const pull = sim.pulls.find(p => p.id === queued.for); if (pull) pull.checks = "running"; if (queued.for === "branch") sim.branch = "running"; }
    },
    // CI doctor investigates a red pull request.
    () => {
      const doctor = sim.agents.find(a => a.id === "aw-ci-doctor"), pull = open(sim.pulls).find(p => p.checks === "failure");
      if (!pull || doctor.status === "running") return false;
      Object.assign(doctor, { status: "running", for: pull.id, busy: 2 });
      pull.checks = "pending";
      log(`CI doctor is investigating ${pull.id}`);
    },
    // The maintainer reviews and merges green pull requests.
    () => {
      const pull = open(sim.pulls).find(p => p.state === "open" && p.checks === "success");
      if (!pull) return false;
      if (pull.review !== "approved") { pull.review = random() < 0.8 ? "approved" : "changes"; log(`Maintainer ${pull.review === "approved" ? "approved" : "requested changes on"} ${pull.id}`); if (pull.review === "changes") queueRun("CI", pull.id); return; }
      merge(pull, "Maintainer");
    },
  ];

  function tick() {
    sim.clock += 3 + Math.floor(random() * 6);
    for (const r of sim.runs) r.age++;
    for (const a of sim.agents) if (a.status === "success" || a.status === "failure") if (random() < 0.4) Object.assign(a, { status: "idle", for: null });
    // Try a couple of actions from a shuffled start so the city keeps several stories going at once.
    const start = Math.floor(random() * actions.length);
    let done = 0;
    for (let i = 0; i < actions.length && done < 2; i++) if (actions[(start + i) % actions.length]() !== false) done++;
    // Old history leaves town so the map stays readable.
    const finished = p => p.state === "merged" || p.state === "closed";
    while (sim.pulls.filter(finished).length > 4) sim.pulls.splice(sim.pulls.findIndex(finished), 1);
    while (sim.issues.filter(i => i.state === "closed").length > 4) sim.issues.splice(sim.issues.findIndex(i => i.state === "closed"), 1);
    sim.runs = sim.runs.filter(r => r.status === "queued" || r.status === "running" || r.age < 8).slice(-12);
  }

  let demoWorld;
  // The viewer's state: references to anything that has left town are dropped.
  function snapshot() {
    const ids = new Set(["branch", ...sim.issues.map(i => i.id), ...sim.pulls.map(p => p.id), ...sim.runs.map(r => r.id), ...sim.agents.map(a => a.id)]);
    const has = value => value && ids.has(value) ? value : undefined;
    const active = id => sim.runs.some(r => r.for === id && (r.status === "running" || r.status === "queued"));
    const flows = [];
    for (const a of sim.agents) if (has(a.for)) flows.push({ from: a.for, to: a.id, label: "assigned", active: a.status === "running" });
    for (const p of sim.pulls) if (has(p.closes) && p.state !== "closed") flows.push({ from: p.closes, to: p.id, label: "fixes", active: p.state !== "merged" });
    for (const r of sim.runs) if (has(r.for)) flows.push({ from: r.for, to: r.id, label: "checks", active: r.status === "running" || r.status === "queued" });
    for (const p of sim.pulls) if (p.state === "merged") flows.push({ from: p.id, to: "branch", label: "merged", active: active("branch") });
    const hot = sim.pulls.filter(p => p.state === "open").map(p => p.id).slice(-3);
    const filed = sim.issues.filter(i => i.state === "open").map(i => i.id).slice(-3);
    const waiting = demoWorld?.model.byId.get("triage-pool")?.items ?? sim.issues.slice(-4).map(i => ({ id: i.id, title: i.title, target: i.id }));
    return {
      name: "octo-org/hello-city",
      // No host: the numbers are synthetic, so the city shows them without linking to github.com.
      host: false,
      branch: { name: "main", status: sim.branch },
      issues: sim.issues.map(i => ({ id: i.id, number: num(i.id), title: i.title, state: i.state, assignee: i.assignee || undefined, labels: ["synthetic"] })),
      pulls: sim.pulls.map(p => ({ id: p.id, number: num(p.id), title: p.title, state: p.state, size: p.size, checks: p.checks || undefined, review: p.review || undefined, author: p.author, closes: has(p.closes) })),
      runs: sim.runs.map(r => ({ id: r.id, number: num(r.id), name: r.name, status: r.status, for: has(r.for) })),
      agents: sim.agents.map(a => ({ id: a.id, name: a.name, engine: a.engine, status: a.status, for: has(a.for), memory: a.memory, workflow: WORKFLOWS[a.id] })),
      memories: [{ id: "memory/docs", files: [{ path: "notes.md", content: `${sim.notes.join("\n")}\n` }, { path: "style.md", content: "Use sentence case for headings.\nKeep examples runnable.\n" }] }],
      queues: [{ id: "triage-pool", name: "Triage backlog", agent: "aw-triage", items: waiting.filter(item => has(item.target)) }],
      // Power towers strung by ecosystem: healthy, outdated (breaking down) and Dependabot alerts (sparking).
      dependencies: [
        { id: "dep-react", name: "react", version: "18.3.1", latest: "18.3.1", ecosystem: "npm" },
        { id: "dep-lodash", name: "lodash", version: "4.17.20", latest: "4.17.21", ecosystem: "npm" },
        { id: "dep-axios", name: "axios", version: "0.21.1", latest: "1.7.9", severity: "high", number: 3, ecosystem: "npm" },
        { id: "dep-vite", name: "vite", version: "5.4.0", latest: "5.4.0", ecosystem: "npm" },
        { id: "dep-actions-checkout", name: "actions/checkout", version: "v4", latest: "v4", ecosystem: "actions" },
        { id: "dep-actions-node", name: "actions/setup-node", version: "v3", latest: "v4", ecosystem: "actions" },
        { id: "dep-actions-cache", name: "actions/cache", version: "v4", latest: "v4", ecosystem: "actions" },
        { id: "dep-requests", name: "requests", version: "2.31.0", latest: "2.32.3", severity: "moderate", number: 5, ecosystem: "pip" },
        { id: "dep-jinja2", name: "jinja2", version: "3.1.2", latest: "3.1.5", severity: "critical", number: 8, ecosystem: "pip" },
        { id: "dep-numpy", name: "numpy", version: "2.1.0", latest: "2.1.0", ecosystem: "pip" },
      ],
      people: [
        { id: "mona", avatar: "mona", label: "Maintainer", visits: ["branch", ...hot] },
        { id: "ducky-1", avatar: "ducky", label: "Contributor", visits: filed.length ? filed : ["branch"] },
        { id: "ducky-2", avatar: "ducky", label: "Contributor", visits: [...hot.slice(0, 1), ...filed.slice(0, 2), "branch"] },
      ],
      flows,
      events: sim.events.map(e => ({ ...e, text: `${e.text} (simulated)` })),
    };
  }

  try {
    for (let i = 0; i < 36; i++) tick();
    const themeTokens = (bg, fg, muted, line, accent, extra = {}) => ({ "--ui-bg": bg, "--ui-hi": fg, "--ui-fg": muted, "--ui-line": line, "--ui-accent": accent, ...extra });
    // Cracktro deck skins on Primer palettes: the city derives its ground, roads and buildings from the same tokens as the slides.
    const skins = {
      night: { title: "Night shift", scheme: "dark", tokens: themeTokens("#0d1117", "#f0f6fc", "#9198a1", "#3d444d", "#3fb950") },
      daylight: { title: "Daylight", scheme: "light", tokens: themeTokens("#f6f8fa", "#1f2328", "#59636e", "#d1d9e0", "#0969da") },
      dimmed: { title: "Dark dimmed", scheme: "dark", tokens: themeTokens("#212830", "#d1d7e0", "#9198a1", "#3d444d", "#478be6", { "--city-ground": "#262c36", "--city-road": "#3d444d" }) },
      contrast: { title: "High contrast", scheme: "dark", tokens: themeTokens("#010409", "#ffffff", "#b7bdc8", "#9ea7b3", "#71b7ff", { "--city-ok": "#26cd4d", "--city-open": "#26cd4d", "--city-fail": "#ff6a69", "--city-done": "#b780ff", "--city-run": "#f0b72f" }) },
    };
    // The city as a small game: the predefined town game on a hand-drawn map (one character per block) with pinned
    // items and a reviewer NPC.
    const game = CracktroCity.defineGame({
      game: "town",
      seed: "hello-city",
      map: {
        grid: `
          ~~~~~~~~
          1iii*pp2
          .iii*pp.
          *q==H==*
          .aa*rrr.
          .aa*rrr.
        `,
        // Pins hold a block for specific items, named like GitHub does: "#12", "owner/repo#12" or a URL.
        pins: { 1: "#101", 2: "#116" },
        districts: { pull: "Review row" },
      },
      // Behaviour binds to people here, so the repository data stays portable. Games and scripts are picked by name
      // (CracktroCity.games, CracktroCity.scripts); a new game is a game file, such as game.js next to this one.
      cast: { mona: "reviewer", "ducky-1": "wander" },
    });
    let viewer = null, timer = 0;
    // Opened from the URL `serve.mjs --city-read` or `--city-write` printed, the city follows the real repository
    // instead (see city.md, For real mode); otherwise real is null and the seeded simulation runs.
    const real = CracktroCity.live();
    CracktroDeck.slide({
      id: "repo-city",
      build() {
        const city = CracktroCity.slide(real ? {
          id: "repo-city", embed: true, live: real, title: "Live GitHub repository",
          notes: "LIVE: the repository's real GitHub state, polled by serve.mjs with gh. In write mode the permit, Merge and Run workflow act on GitHub for real.",
        } : {
          id: "repo-city", embed: true, data: snapshot, title: "octo-org/hello-city", game,
          notes: "SYNTHETIC: every issue, pull request, run and agent here is simulated by a seeded script.",
        });
        const themePicker = h("select", { class: "city-theme", "aria-label": "Cracktro theme" },
          ...Object.entries(skins).map(([value, skin]) => h("option", { value }, skin.title)));
        themePicker.addEventListener("change", () => window.demoDeck.skin(themePicker.value));
        const stepButton = h("button", { type: "button", title: "Advance the simulation one step", hidden: !!real }, "Step");
        // The mode and repository arrive with the first poll.
        const eyebrow = h("p", { class: "city-eyebrow" }, real ? "For real \u00B7 connecting to GitHub\u2026" : "Illustrative / synthetic repository");
        real?.on(() => { if (real.repo) eyebrow.textContent = `For real \u00B7 ${real.repo} \u00B7 ${real.tasks ? "R&D (presenter)" : real.mode === "write" ? "read & write" : "read only"}`; });
        stepButton.addEventListener("click", () => { tick(); viewer?.update(snapshot()); });
        const el = h("section", { class: "slide city-demo" },
          h("header", { class: "city-top" },
            h("div", {},
              eyebrow,
              h("h1", {}, "Your repo is a city."),
              h("p", {}, "Issues are zoned plots, pull requests are constructions, Actions are factories and agentic workflows are agent factories you can click to craft. Click an empty lot to build. Mona and Ducky walk the roads.")),
            h("div", { class: "city-controls" }, themePicker, stepButton)),
          h("main", { class: "city-map" }, city.el),
          h("footer", { class: "city-source" }, real
            ? "LIVE state from GitHub, polled with gh on real clock time; Mona is you, Ducky stands for other contributors."
            : "SYNTHETIC state from a seeded simulation; no real repository, people or runs are shown."));
        return {
          id: "repo-city", group: "city", el,
          enter() {
            city.enter();
            if (real) return;
            // Keep player actions in the demo's source of truth across its periodic snapshots.
            if (!viewer) {
              const world = city.viewer.world;
              demoWorld = world;
              world.on("pull:ready", e => {
                const pull = sim.pulls.find(p => p.id === e.id && p.state === "draft");
                if (pull) ready(pull);
              });
              world.on("pull:merged", e => {
                const pull = sim.pulls.find(p => p.id === e.id && p.state === "open");
                if (pull) merge(pull, e.by);
              });
              world.on("comment:added", e => { if (e.text) log(`${e.by} on ${e.target}: ${e.text}`); });
              world.on("agent:steered", e => {
                const agent = sim.agents.find(a => a.id === e.id && a.status === "running");
                if (agent) agent.guidance = e.text;
                log(`${e.by} to ${e.id}: ${e.text}`);
              });
            }
            viewer = city.viewer;
            window.demoViewer = viewer;
            // The city opens in full screen; Escape (or F) returns to the slide with its theme and step controls.
            viewer.fullscreen(true);
            clearInterval(timer);
            timer = setInterval(() => { if (!viewer.isPaused() && !document.hidden) { tick(); viewer.update(snapshot()); } }, 2400);
          },
          leave() { clearInterval(timer); city.leave(); },
        };
      },
    });
    // A second, deliberately small city: one pull request reviewed by two developers (Mona and Ducky) and the Copilot
    // code reviewer, one step per press. SYNTHETIC like the rest of the demo.
    const REVIEW = [
      { text: "Ducky opens a pull request.", focus: "pull-41", pull: { state: "open", checks: "pending", review: "pending" }, ci: "queued", copilot: "idle", ducky: ["pull-41"], mona: ["branch"] },
      { text: "CI starts and Copilot is requested as a reviewer.", focus: "aw-review", pull: { state: "open", checks: "running", review: "pending" }, ci: "running", copilot: "running", ducky: ["pull-41"], mona: ["branch"] },
      { text: "Copilot suggests changes; CI passes.", focus: "pull-41", pull: { state: "open", checks: "success", review: "changes" }, ci: "success", copilot: "success", ducky: ["pull-41", "aw-review"], mona: ["branch"] },
      { text: "Ducky pushes the suggested fix; CI runs again.", focus: "run-41", pull: { state: "open", checks: "running", review: "pending" }, ci: "running", copilot: "idle", ducky: ["pull-41"], mona: ["branch"] },
      { text: "Mona reviews and approves.", focus: "pull-41", pull: { state: "open", checks: "success", review: "approved" }, ci: "success", copilot: "idle", ducky: ["pull-41"], mona: ["pull-41"] },
      { text: "Mona merges; main redeploys.", focus: "branch", pull: { state: "merged", checks: "success", review: "approved" }, ci: "success", copilot: "idle", ducky: ["branch"], mona: ["pull-41", "branch"], branch: "running" },
    ];
    const reviewState = step => {
      const s = REVIEW[step];
      return {
        name: "octo-org/pr-review",
        branch: { name: "main", status: s.branch || "success" },
        issues: [{ id: "issue-40", title: "Search box loses focus", state: step === REVIEW.length - 1 ? "closed" : "open", assignee: "ducky", labels: ["synthetic"] }],
        pulls: [{ id: "pull-41", title: "Keep focus in the search box", size: 90, author: "ducky", closes: "issue-40", ...s.pull }],
        runs: [{ id: "run-41", name: "CI", status: s.ci, for: "pull-41" }],
        agents: [{ id: "aw-review", name: "Copilot code review", engine: "copilot", status: s.copilot, for: step >= 1 && step <= 2 ? "pull-41" : undefined }],
        people: [
          { id: "mona", avatar: "mona", label: "Maintainer", visits: s.mona },
          { id: "ducky", avatar: "ducky", label: "Contributor", visits: s.ducky },
        ],
        flows: [
          { from: "issue-40", to: "pull-41", label: "fixes", active: step < REVIEW.length - 1 },
          { from: "pull-41", to: "run-41", label: "checks", active: s.ci === "running" || s.ci === "queued" },
          ...(step >= 1 && step <= 2 ? [{ from: "pull-41", to: "aw-review", label: "review", active: step === 1 }, { from: "aw-review", to: "pull-41", label: "suggestions", active: step === 2 }] : []),
          ...(step === 4 ? [{ from: "pull-41", to: "branch", label: "approved", active: true }] : []),
          ...(step === REVIEW.length - 1 ? [{ from: "pull-41", to: "branch", label: "merged", active: true }] : []),
        ],
        events: REVIEW.slice(0, step + 1).map(r => ({ text: `${r.text} (synthetic)` })),
      };
    };
    CracktroDeck.slide({
      id: "pr-review",
      build() {
        let step = 0, viewer = null;
        const city = CracktroCity.slide({ id: "pr-review", embed: true, data: () => reviewState(step), title: "octo-org/pr-review" });
        const caption = h("p", { class: "city-step", "aria-live": "polite" });
        const back = h("button", { type: "button", title: "Previous step" }, "←");
        const next = h("button", { type: "button", title: "Next step" }, "→");
        const show = () => {
          caption.replaceChildren(h("b", {}, `${step + 1}/${REVIEW.length}`), " ", REVIEW[step].text);
          back.disabled = step === 0; next.disabled = step === REVIEW.length - 1;
          if (!viewer) return;
          viewer.update(reviewState(step));
          viewer.select(REVIEW[step].focus);
        };
        const go = d => { const to = Math.max(0, Math.min(REVIEW.length - 1, step + d)); if (to === step) return false; step = to; show(); return true; };
        back.addEventListener("click", () => go(-1));
        next.addEventListener("click", () => go(1));
        const el = h("section", { class: "slide city-demo" },
          h("header", { class: "city-top" },
            h("div", {},
              h("p", { class: "city-eyebrow" }, "Illustrative / synthetic pull request"),
              h("h1", {}, "One pull request, three reviewers."),
              h("p", {}, "Two developers, Mona and Ducky, and the Copilot code reviewer take one change from open to merged. Press → to step.")),
            h("div", { class: "city-controls" }, back, next)),
          caption,
          h("main", { class: "city-map" }, city.el),
          h("footer", { class: "city-source" }, "SYNTHETIC: no real repository, people or runs are shown."));
        show();
        return {
          id: "pr-review", group: "city", el,
          enter(dir) {
            step = dir < 0 ? REVIEW.length - 1 : 0;
            city.enter();
            viewer = city.viewer;
            window.demoViewer = viewer;
            show();
          },
          leave() { city.leave(); },
          steps: () => [step, REVIEW.length - 1],
          onNext: () => go(1),
          onPrev: () => go(-1),
        };
      },
    });
    // Features as buildings: each pull request is a floor. Mona and Ducky play the built-in build game as developers:
    // they rework shoddy floors, approve blocked ones, merge, mark drafts ready and start new floors. SYNTHETIC.
    const FEATURES = {
      name: "octo-org/feature-floors",
      host: false,
      features: [{ id: "feat-search", title: "Search" }, { id: "feat-dark", title: "Dark mode" }, { id: "feat-export", title: "Export" }],
      pulls: [
        { id: "pull-50", title: "Search index", state: "merged", review: "approved", checks: "success", author: "mona", feature: "feat-search", health: 92 },
        { id: "pull-51", title: "Search filters", state: "merged", review: "approved", checks: "success", author: "ducky", feature: "feat-search", health: 74 },
        { id: "pull-52", title: "Search ranking", state: "open", checks: "success", author: "copilot", feature: "feat-search", health: 38 },
        { id: "pull-53", title: "Search history", state: "draft", author: "ducky", feature: "feat-search", health: 70 },
        { id: "pull-60", title: "Dark palette", state: "merged", review: "approved", checks: "success", author: "claude", feature: "feat-dark", health: 81 },
        { id: "pull-61", title: "Dark mode toggle", state: "closed", author: "pi", feature: "feat-dark", health: 22 },
        { id: "pull-62", title: "Dark mode images", state: "open", checks: "success", author: "codex", feature: "feat-dark", health: 77 },
      ],
      people: [{ id: "mona", avatar: "mona", label: "Maintainer" }, { id: "ducky", avatar: "ducky", label: "Contributor" }],
      events: [{ text: "Copilot opened a shoddy Search ranking floor (synthetic)" }],
    };
    CracktroDeck.slide({
      id: "feature-floors",
      build() {
        const city = CracktroCity.slide({ id: "feature-floors", embed: true, data: FEATURES, title: "octo-org/feature-floors", game: { game: "build", seed: "floors" } });
        const el = h("section", { class: "slide city-demo" },
          h("header", { class: "city-top" },
            h("div", {},
              h("p", { class: "city-eyebrow" }, "Illustrative / synthetic features"),
              h("h1", {}, "Features rise floor by floor."),
              h("p", {}, "Each pull request is a floor: drafts are wireframes, merged floors are lit, closed ones fall away. Unapproved floors block their building until Mona or Ducky approves; cracked floors have low health and get reworked first."))),
          h("main", { class: "city-map" }, city.el),
          h("footer", { class: "city-source" }, "SYNTHETIC: no real repository, people or pull requests are shown."));
        return {
          id: "feature-floors", group: "city", el,
          enter() { city.enter(); window.demoViewer = city.viewer; },
          leave() { city.leave(); },
        };
      },
    });
    // History replay: history.json is a playlist mined from this repository with city/history.mjs (see city.md,
    // History playlists). The slide fetches it on enter and steps through it while active.
    CracktroDeck.slide({
      id: "history",
      build() {
        const caption = h("p", { class: "city-step", "aria-live": "polite" }, "Loading history…");
        const city = CracktroCity.slide({ id: "history", embed: true, playlist: "history.json", title: "githubnext/cracktro",
          replay: { interval: 1, loop: true, onFrame: ({ position, length, frame }) => caption.replaceChildren(
            h("b", {}, `${position}/${length}`), " ", frame ? `${frame.time}: ${frame.text}` : "Start") } });
        const pause = h("button", { type: "button", title: "Pause or resume the replay" }, "Pause");
        pause.addEventListener("click", () => {
          const player = city.player;
          if (!player) return;
          if (player.playing) player.pause(); else player.play();
          pause.textContent = player.playing ? "Pause" : "Play";
        });
        const el = h("section", { class: "slide city-demo" },
          h("header", { class: "city-top" },
            h("div", {},
              h("p", { class: "city-eyebrow" }, "Replayed history"),
              h("h1", {}, "A repository's history, replayed."),
              h("p", {}, "Issues open and close and pull requests land as the city replays the repository's recent history.")),
            h("div", { class: "city-controls" }, pause)),
          caption,
          h("main", { class: "city-map" }, city.el),
          h("footer", { class: "city-source" }, "Mined from githubnext/cracktro issues and pull requests with city/history.mjs; people are shown as Mona and Ducky."));
        return {
          id: "history", group: "city", el,
          enter() { city.enter(); pause.textContent = "Pause"; city.loading?.then(() => { window.demoViewer = city.viewer; }); },
          leave() { city.leave(); },
        };
      },
    });
    // Repo picker: starts empty by default, reopens saved cities from IndexedDB, or follows a public repository
    // anonymously and read only through the GitHub REST API.
    CracktroDeck.slide({
      id: "repo-picker",
      build() {
        const city = CracktroCity.slide({ id: "repo-picker", embed: true, picker: { repos: ["githubnext/cracktro"] }, data: FEATURES, title: "Pick a repository" });
        const el = h("section", { class: "slide city-demo" },
          h("header", { class: "city-top" },
            h("div", {},
              h("p", { class: "city-eyebrow" }, "Repo picker"),
              h("h1", {}, "Start empty, or open a repository."),
              h("p", {}, "An empty synthetic city is the default. Saved cities reopen from IndexedDB; a public repository is followed anonymously and read only."))),
          h("main", { class: "city-map" }, city.el),
          h("footer", { class: "city-source" }, "Every city is saved in one IndexedDB database for this deployment."));
        return {
          id: "repo-picker", group: "city", el,
          enter() { city.enter(); window.demoViewer = city.viewer; },
          leave() { city.leave(); },
        };
      },
    });
    status.remove();
    window.citySim = { tick, snapshot };
    // Deck sound puts the sound button in the toolbar (and M); the city's music and cues follow it.
    window.demoDeck = CracktroDeck.create({ css: "", skins, skin: "night", loader: false, sound: CracktroDeck.synth({ muted: true }) });
    const syncTheme = () => { const picker = document.querySelector(".city-theme"); if (picker) picker.value = window.demoDeck.skin(); };
    syncTheme();
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin"] });
  } catch (error) {
    console.error(error);
    status.textContent = `City demo failed: ${error.message}`;
    status.setAttribute("role", "alert");
    if (!status.isConnected) document.body.prepend(status);
  }
})();
