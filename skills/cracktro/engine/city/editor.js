// The agent factory editor, a crafting table in the GitHub / Cracktro style: Octicon blocks from an inventory go into
// a shapeless 3x3 crafting grid (one on: trigger, tools:, the markdown body prompt, safe-outputs:) and craft the
// agent factory in the result slot. Labels use the gh-aw frontmatter keys. Every change edits the workflow live.
"use strict";

const { TRIGGERS, TOOLS, OUTPUTS, ENGINE_NAMES } = require("./catalog.js");
const { toMarkdown } = require("./workflow.js");

const GRID = 9;
// Ingredients that shape the agent's body rather than its tools; richer ones (RAG, skills...) join here later.
const INGREDIENTS = { prompt: ["Prompt", "book", "done"] };
// Each group is [prefix, gh-aw section, description, blocks, octicon]; the section is the frontmatter key (the
// prompt is the markdown body below the frontmatter) and block ids are the keys inside it.
const GROUPS = [
  ["on", "on", "trigger", TRIGGERS, "zap"],
  ["do", "tools", "agent tools", TOOLS, "tools"],
  ["in", "body", "markdown body", INGREDIENTS, "stack"],
  ["out", "safe-outputs", "write actions", OUTPUTS, "check-circle"],
];
const CATALOG = Object.fromEntries(GROUPS.map(([prefix, , , blocks]) => [prefix, blocks]));
const SECTION = Object.fromEntries(GROUPS.map(([prefix, section]) => [prefix, section]));
const DRAG = "application/x-cracktro-block";
let editors = 0;

const blockOf = key => { const [prefix, id] = key.split(/:(.*)/s); return { prefix, id, block: CATALOG[prefix]?.[id] }; };

/**
 * env: { h, octicon(name, color), tone(name) => css colour, world, branch() => name, onChange(agent), onOpen(agent), onDispatch(ok),
 *   onClose() }.
 * Returns { el, open(id), close(), refresh(), get id() }.
 */
function createEditor(env) {
  const { h, octicon, tone, world } = env;
  const n = ++editors;
  let id = null, returnFocus = null, note = "", promptOpen = false;
  const heading = h("h2", { id: `ccity-wf-title-${n}` });
  const meta = h("p", { class: "ccity-wf-meta" });
  const close = h("button", { type: "button", class: "ccity-wf-x", title: "Close (Escape)", "aria-label": "Close the crafting table (Escape)" }, octicon("x", "currentColor"));
  const grid = h("div", { class: "ccity-wf-grid", role: "group", "aria-label": "Crafting grid: click or drag a block out to remove it" });
  const result = h("button", { type: "button", class: "ccity-wf-slot ccity-wf-result", "data-key": "result" });
  const name = h("p", { class: "ccity-wf-name", "aria-hidden": "true" });
  const recipe = h("p", { class: "ccity-wf-recipe", role: "status", "aria-live": "polite" });
  const chest = h("div", { class: "ccity-wf-chest", role: "group", "aria-label": "Inventory: click or drag a block into the crafting grid" });
  const prompt = h("textarea", { class: "ccity-wf-prompt", id: `ccity-wf-prompt-${n}`, rows: 3, placeholder: "Write the agent's instructions (the workflow markdown body)" });
  const book = h("div", { class: "ccity-wf-book", hidden: true }, h("label", { for: prompt.id }, octicon("book", "currentColor"), "Prompt"), prompt);
  const copy = h("button", { type: "button", title: "Copy the gh-aw workflow markdown", "aria-label": "Copy the gh-aw workflow markdown" }, octicon("copy", "currentColor"), "Copy gh-aw");
  const status = h("span", { class: "ccity-wf-status", role: "status", "aria-live": "polite" });
  // gh-aw cost guardrails in AI Credits: empty means the game default.
  const cap = (key, text, about) => h("input", { type: "number", min: "1", step: "1", inputmode: "numeric", class: "ccity-wf-cap", "data-key": key, title: about, "aria-label": `${text}: ${about}` });
  const maxAic = cap("max-ai-credits", "max-ai-credits", "AI Credits one run may spend before it fails");
  const maxDailyAic = cap("max-daily-ai-credits", "max-daily-ai-credits", "AI Credits a game day of runs may spend before the factory stalls");
  const caps = h("div", { class: "ccity-wf-caps" }, octicon("credit-card", "currentColor"),
    h("label", {}, h("span", { class: "ccity-wf-key" }, "max-ai-credits:"), maxAic),
    h("label", {}, h("span", { class: "ccity-wf-key" }, "max-daily-ai-credits:"), maxDailyAic));
  const markdown = h("pre", { class: "ccity-wf-md" });
  const el = h("div", { class: "ccity-wf", role: "dialog", "aria-modal": "true", "aria-labelledby": heading.id, hidden: true },
    h("div", { class: "ccity-wf-head" }, h("div", {}, heading, meta), close),
    h("div", { class: "ccity-wf-table" },
      h("h3", {}, octicon("workflow", "currentColor"), "Crafting"),
      h("div", { class: "ccity-wf-craft" }, grid, h("span", { class: "ccity-wf-arrow", "aria-hidden": "true" }, octicon("arrow-right", "currentColor")), result),
      name, recipe),
    book,
    h("div", { class: "ccity-wf-table ccity-wf-inv" }, h("h3", {}, octicon("package", "currentColor"), "Inventory"), chest),
    caps,
    h("div", { class: "ccity-wf-foot" }, copy, status),
    h("details", { class: "ccity-wf-preview" }, h("summary", {}, "gh-aw markdown"), markdown));

  const agent = () => (id && world.model.byId.get(id)?.kind === "agent" ? world.model.byId.get(id) : null);
  // The shapeless recipe: the trigger first, then ingredients, tools and safe outputs, in the grid's reading order.
  const items = wf => [`on:${wf.on}`, ...(promptOpen || wf.prompt ? ["in:prompt"] : []), ...wf.tools.map(t => `do:${t}`), ...wf.outputs.map(o => `out:${o}`)];
  // "safe-outputs: create-issue · Create issue"; the prompt is the markdown body rather than a frontmatter key.
  const yaml = key => { const { prefix, id: block } = blockOf(key); return prefix === "in" ? "markdown body" : `${SECTION[prefix]}: ${block}`; };
  const label = key => { const { block } = blockOf(key); return block ? `${yaml(key)} \u00B7 ${block[0]}` : key; };
  const keyed = text => h("span", { class: "ccity-wf-key" }, text);

  function edit(patch) {
    const a = agent();
    if (!a) return;
    world.setWorkflow(a.id, { ...a.workflow, ...patch });
    env.onChange?.(agent());
  }
  function place(key) {
    const a = agent();
    if (!a) return;
    const wf = a.workflow, { prefix, id: block } = blockOf(key), has = items(wf).includes(key);
    note = "";
    if (prefix === "on") { if (!has) edit({ on: block }); else note = `on: ${block} is already the trigger`; render(); return; }
    if (has) { remove(key); return; }
    if (items(wf).length >= GRID) { note = "The crafting grid is full: take a block out first"; render(); return; }
    if (prefix === "in") { promptOpen = true; render(); prompt.focus(); return; }
    if (prefix === "do") edit({ tools: [...wf.tools, block] });
    else edit({ outputs: [...wf.outputs, block] });
  }
  function remove(key) {
    const a = agent();
    if (!a) return;
    const wf = a.workflow, { prefix, id: block } = blockOf(key);
    note = "";
    if (prefix === "on") { note = "Every workflow needs an on: trigger: pick another one from the inventory to swap it"; render(); return; }
    if (prefix === "in") { promptOpen = false; if (wf.prompt) edit({ prompt: "" }); else render(); return; }
    if (prefix === "do") edit({ tools: wf.tools.filter(t => t !== block) });
    else edit({ outputs: wf.outputs.filter(o => o !== block) });
  }

  // A block is an Octicon on its tone.
  const item = (oct, tint) => h("span", { class: "ccity-wf-item", style: `background:${tone(tint)}` }, octicon(oct, "#ffffff"));
  function slot(key, where, attrs, onClick) {
    const { block } = blockOf(key);
    const b = h("button", { type: "button", class: "ccity-wf-slot", "data-key": `${where}:${key}`, title: label(key), draggable: "true", ...attrs }, item(block[1], block[2]));
    b.addEventListener("click", onClick);
    b.addEventListener("dragstart", e => { e.dataTransfer.setData(DRAG, `${where}|${key}`); e.dataTransfer.effectAllowed = "move"; });
    for (const event of ["mouseenter", "focus"]) b.addEventListener(event, () => { name.textContent = label(key); });
    for (const event of ["mouseleave", "blur"]) b.addEventListener(event, () => { name.textContent = ""; });
    return b;
  }
  function dropZone(zone, where, fn) {
    zone.addEventListener("dragover", e => { if (e.dataTransfer.types.includes(DRAG)) { e.preventDefault(); zone.classList.add("ccity-wf-over"); } });
    zone.addEventListener("dragleave", () => zone.classList.remove("ccity-wf-over"));
    zone.addEventListener("drop", e => {
      zone.classList.remove("ccity-wf-over");
      const [from, key] = (e.dataTransfer.getData(DRAG) || "").split(/\|(.*)/s);
      if (!key || from === where) return;
      e.preventDefault(); fn(key);
    });
  }
  dropZone(grid, "grid", key => { if (!items(agent()?.workflow || { tools: [], outputs: [] }).includes(key)) place(key); });
  dropZone(chest, "inv", key => remove(key));

  function render() {
    const a = agent();
    if (!a) return;
    const wf = a.workflow, doc = el.ownerDocument, focusKey = el.contains(doc.activeElement) ? doc.activeElement.dataset?.key : null;
    heading.textContent = a.label;
    meta.replaceChildren(`Agent factory \u00B7 `, keyed(`engine: ${a.engine}`), ` \u00B7 ${a.state}`);
    meta.title = ENGINE_NAMES[a.engine];
    const placed = items(wf);
    grid.replaceChildren(...Array.from({ length: GRID }, (_, i) => placed[i]
      ? slot(placed[i], "grid", { "data-kind": blockOf(placed[i]).prefix, "aria-label": blockOf(placed[i]).prefix === "on" ? label(placed[i]) : `Remove ${label(placed[i])}` }, () => remove(placed[i]))
      : h("span", { class: "ccity-wf-slot ccity-wf-empty", "aria-hidden": "true" })));
    chest.replaceChildren(...GROUPS.flatMap(([prefix, section, about, blocks, oct]) => [
      h("h4", {}, octicon(oct, "currentColor"), ...(prefix === "in" ? [about] : [keyed(`${section}:`), ` \u00B7 ${about}`])),
      h("div", { class: "ccity-wf-row" }, ...Object.keys(blocks).map(block => {
        const key = `${prefix}:${block}`, on = placed.includes(key);
        return slot(key, "inv", { "aria-pressed": String(on), "aria-label": label(key) }, () => place(key));
      })),
    ]));
    // The recipe in frontmatter terms: on: issues · tools: github, edit · safe-outputs: create-issue (+ markdown body).
    const s = world.workflowStatus(a.id), parts = [`on: ${wf.on}`];
    if (wf.tools.length) parts.push(`tools: ${wf.tools.join(", ")}`);
    parts.push(`safe-outputs: ${wf.outputs.join(", ") || "none"}`);
    if (wf.prompt) parts.push("markdown body");
    const sentence = `${parts.join(" \u00B7 ")}.`;
    recipe.replaceChildren(...parts.flatMap((part, i) => (i ? [" \u00B7 ", keyed(part)] : [keyed(part)])));
    result.replaceChildren(item("agent", "agent"), ...(s.queued ? [h("span", { class: "ccity-wf-count" }, String(s.queued))] : []));
    result.classList.toggle("ccity-wf-running", s.running);
    result.title = s.running ? "Running" : "Click to run the crafted workflow";
    result.setAttribute("aria-label", `Crafted agent factory: ${sentence} ${s.running ? "Running." : "Run it now."}`);
    book.hidden = !(promptOpen || wf.prompt);
    if (doc.activeElement !== prompt) prompt.value = wf.prompt;
    const spend = s.maxDailyAic == null ? "" : ` \u00B7 ${s.today}/${s.maxDailyAic} AIC today`;
    status.textContent = note || ((s.broken ? "Broken: the monthly AI Credits budget ran out" : s.stalled ? "Stalled: max-daily-ai-credits reached, resumes tomorrow"
      : s.running ? "Running" : s.queued ? `${s.queued} queued` : a.state === "success" ? "Last run succeeded" : a.state === "failure" ? "Last run failed" : "Idle") + spend);
    caps.hidden = s.maxDailyAic == null;
    for (const [input, key] of [[maxAic, "maxAic"], [maxDailyAic, "maxDailyAic"]]) {
      if (doc.activeElement !== input) input.value = wf[key] ?? "";
      input.placeholder = String(s[key] ?? "");
    }
    markdown.textContent = toMarkdown(a, env.branch?.() || "main");
    if (focusKey) (el.querySelector(`[data-key="${focusKey}"]`) || (focusKey.startsWith("grid:") ? el.querySelector(`[data-key="inv:${focusKey.slice(5)}"]`) : null))?.focus();
  }

  close.addEventListener("click", () => api.close());
  prompt.addEventListener("change", () => edit({ prompt: prompt.value }));
  result.addEventListener("click", () => {
    const a = agent();
    if (!a) return;
    const ok = world.dispatch(a.id);
    note = ok ? "" : world.workflowStatus(a.id).broken ? "Broken until next month: the AI Credits budget ran out" : "The run queue is full";
    render(); env.onDispatch?.(ok);
  });
  for (const [input, key] of [[maxAic, "maxAic"], [maxDailyAic, "maxDailyAic"]]) input.addEventListener("change", () => {
    const value = input.value.trim() === "" ? null : Number(input.value);
    if (value != null && !(Number.isFinite(value) && value > 0)) { note = `${input.dataset.key} must be a positive number of AI Credits`; render(); return; }
    note = ""; edit({ [key]: value });
  });
  copy.addEventListener("click", () => {
    const text = markdown.textContent, nav = el.ownerDocument.defaultView?.navigator;
    const done = ok => { note = ok ? "Copied the gh-aw markdown" : "Copy failed: open the gh-aw markdown below"; render(); note = ""; };
    if (nav?.clipboard?.writeText) nav.clipboard.writeText(text).then(() => done(true), () => done(false));
    else done(false);
  });

  const api = {
    el,
    get id() { return el.hidden ? null : id; },
    open(next) {
      const e = world.model.byId.get(String(next));
      if (e?.kind !== "agent") return false;
      const opening = el.hidden;
      if (opening) returnFocus = el.ownerDocument.activeElement;
      if (id !== e.id) promptOpen = false;
      id = e.id; note = ""; el.hidden = false; render();
      if (opening) env.onOpen?.(e);
      (grid.querySelector("button") || close).focus({ preventScroll: true });
      return true;
    },
    close() {
      if (el.hidden) return;
      if (el.ownerDocument.activeElement === prompt && agent() && prompt.value !== agent().workflow.prompt) edit({ prompt: prompt.value });
      el.hidden = true; id = null; promptOpen = false;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null; env.onClose?.();
    },
    refresh() { if (el.hidden) return; if (!agent()) api.close(); else render(); },
  };
  return api;
}

module.exports = { createEditor, INGREDIENTS };
