// The issue permit: the form the city opens when the player builds an issue on an empty lot (or presses I). It is
// prefilled from what the issue is about (see suggestIssue), takes a title, label stickers and an assignee, files the
// issue in the world (a zoned plot is staked out on the chosen lot, or in the issues district) and offers the same
// issue as a prefilled GitHub "new issue" link. Clicking an issue's plot reopens the permit to edit that issue: its
// title, labels, assignee and whether it is open or closed.
"use strict";

const { ENGINE_NAMES } = require("./catalog.js");
const { LABELS, MAX_TITLE, aboutOf, suggestIssue, newIssueUrl } = require("./issues.js");

const ASSIGNEES = [["", "Nobody"], ["mona", "Mona"], ["ducky", "Ducky"], ["copilot", "Copilot"]];
let forms = 0;

/**
 * Creates the permit form. env: { h, octicon, world, links (false hides the GitHub link), onFile(id, issue),
 * onEdit(id, issue, changed), onOpen(), onClose() }. Returns { el, open(target, lot), edit(id), close(), refresh(),
 * isOpen, editing }. Editing needs world.editIssue.
 */
function createIssueForm(env) {
  const { h, octicon, world } = env;
  const n = ++forms;
  let draft = suggestIssue(null), lot = null, returnFocus = null, error = "", editing = null;
  const heading = h("h2", { id: `ccity-is-title-${n}` }, "File an issue");
  const about = h("p", { class: "ccity-is-about" });
  const close = h("button", { type: "button", class: "ccity-wf-x", title: "Cancel (Escape)", "aria-label": "Cancel the issue (Escape)" }, octicon("x", "currentColor"));
  const title = h("input", { type: "text", id: `ccity-is-name-${n}`, class: "ccity-is-name", maxlength: String(MAX_TITLE), required: "", autocomplete: "off", placeholder: "What needs doing?" });
  const stickers = h("div", { class: "ccity-is-chips", role: "group", "aria-label": "Labels" });
  const people = h("div", { class: "ccity-is-chips", role: "group", "aria-label": "Assignee" });
  const states = h("div", { class: "ccity-is-chips", role: "group", "aria-label": "State" });
  const stateField = h("div", { class: "ccity-is-state", hidden: true }, h("h3", {}, "State"), states);
  const status = h("p", { class: "ccity-is-status", role: "status", "aria-live": "polite" });
  const github = h("a", { class: "ccity-is-gh", target: "_blank", rel: "noopener noreferrer", hidden: true },
    octicon("globe", "currentColor"), "Open on GitHub \u2197");
  const cancel = h("button", { type: "button" }, "Cancel");
  const submit = h("button", { type: "submit", class: "ccity-is-file" });
  const form = h("form", { class: "ccity-is-form", novalidate: "" },
    h("label", { for: title.id }, "Title"), title,
    h("h3", {}, "Labels"), stickers,
    h("h3", {}, "Assignee"), people,
    stateField,
    status,
    h("div", { class: "ccity-is-actions" }, github, cancel, submit));
  const el = h("div", { class: "ccity-wf ccity-is", role: "dialog", "aria-modal": "true", "aria-labelledby": heading.id, hidden: true },
    h("div", { class: "ccity-wf-head" }, h("div", {}, heading, about), close), form);

  const chip = (text, pressed, color, onClick) => {
    const b = h("button", { type: "button", class: "ccity-is-chip", "aria-pressed": String(pressed) },
      ...(color ? [h("span", { class: "ccity-is-dot", style: `background:${color}`, "aria-hidden": "true" })] : []), text);
    b.addEventListener("click", () => { onClick(); render(b.textContent); });
    return b;
  };
  function render(focusText) {
    const model = world.model, target = draft.about ? model.byId.get(draft.about) : null, issue = editing && model.byId.get(editing);
    const where = lot ? "on the lot you picked" : "in the issues district";
    const named = e => `${e.label}${e.ref ? ` (${e.ref})` : ""}`;
    heading.textContent = issue ? "Edit issue" : "File an issue";
    close.setAttribute("aria-label", issue ? "Cancel the edit (Escape)" : "Cancel the issue (Escape)");
    about.textContent = issue ? `${issue.ref || "Zoned plot"}${target ? `, about ${named(target)}` : ""}`
      : target ? `About: ${named(target)}, ${where}` : `A new zoned plot ${where}`;
    submit.replaceChildren(...(issue ? [octicon("pencil", "currentColor"), "Save issue"] : [octicon("issue-opened", "currentColor"), "File issue"]));
    stateField.hidden = !issue;
    if (issue) states.replaceChildren(...[["open", "Open"], ["closed", "Closed"]].map(([id, text]) => chip(text, draft.state === id, "", () => { draft.state = id; })));
    const labels = [...new Set([...Object.keys(LABELS), ...draft.labels])];
    stickers.replaceChildren(...labels.map(l => chip(l, draft.labels.includes(l), LABELS[l] || "", () => {
      draft.labels = draft.labels.includes(l) ? draft.labels.filter(x => x !== l) : [...draft.labels, l];
    })));
    const who = ASSIGNEES.some(([id]) => id === draft.assignee) ? ASSIGNEES : [...ASSIGNEES, [draft.assignee, ENGINE_NAMES[draft.assignee] || draft.assignee]];
    people.replaceChildren(...who.map(([id, text]) => chip(text, draft.assignee === id, "", () => { draft.assignee = id; })));
    status.textContent = error;
    const url = env.links === false ? "" : issue ? issue.url : newIssueUrl(model, { ...draft, title: title.value.trim() });
    github.hidden = !url;
    if (url) github.href = url;
    if (focusText) [...el.querySelectorAll(".ccity-is-chip")].find(b => b.textContent === focusText && b.isConnected)?.focus({ preventScroll: true });
  }

  title.addEventListener("input", () => { error = ""; render(); });
  close.addEventListener("click", () => api.close());
  cancel.addEventListener("click", () => api.close());
  form.addEventListener("submit", e => {
    e.preventDefault();
    const issue = { title: title.value, labels: draft.labels, assignee: draft.assignee, about: draft.about };
    let id = editing, changed = null;
    try {
      if (id) changed = world.editIssue(id, { ...issue, state: draft.state }, "You");
      else id = world.fileIssue(issue, "You", lot ? { lot } : undefined);
    } catch (err) {
      error = String(err.message).replace(/^CracktroCity: ((fileIssue|editIssue): )?/, "");
      error = error.charAt(0).toUpperCase() + error.slice(1);
      render(); title.focus(); return;
    }
    const saved = world.model.byId.get(id);
    if (changed) { api.close(); if (changed.length) env.onEdit?.(id, saved, changed); return; }
    api.close(false);
    env.onFile?.(id, saved);
  });

  const api = {
    el,
    get isOpen() { return !el.hidden; },
    /** The id of the issue being edited, or null. */
    get editing() { return el.hidden ? null : editing; },
    /** Opens the permit prefilled for target (an entity, a person or null), to stake the plot on lot (see lotAt) or null. */
    open(target, at = null) {
      editing = null;
      return show(suggestIssue(target || null), at, target || null);
    },
    /** Opens the permit to edit the issue id; returns false when it is not an issue or the world cannot edit issues. */
    edit(id) {
      const issue = world.model.byId.get(String(id));
      if (issue?.kind !== "issue" || typeof world.editIssue !== "function") return false;
      editing = issue.id;
      return show({ title: issue.label, labels: issue.labels, assignee: issue.assignee || "", about: aboutOf(world.model, issue.id), state: issue.state }, null, issue);
    },
    close(restore = true) {
      if (el.hidden) return;
      el.hidden = true;
      if (restore && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null; env.onClose?.();
    },
    refresh() {
      if (el.hidden) return;
      if (editing && world.model.byId.get(editing)?.kind !== "issue") { api.close(false); return; }
      if (draft.about && !world.model.byId.has(draft.about)) draft.about = "";
      render();
    },
  };
  function show(next, at, target) {
    if (el.hidden) returnFocus = el.ownerDocument.activeElement;
    draft = { ...next, labels: [...next.labels] }; lot = at;
    title.value = draft.title; error = ""; el.hidden = false;
    render(); env.onOpen?.(target);
    title.focus({ preventScroll: true });
    if (title.value) title.select();
    return true;
  }
  return api;
}

module.exports = { createIssueForm };
