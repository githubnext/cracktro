// The issue permit: the form the city opens when the player builds an issue on an empty lot (or presses I). It is
// prefilled from what the issue is about (see suggestIssue), takes a title, label stickers and an assignee, files the
// issue in the world (a zoned plot is staked out on the chosen lot, or in the issues district) and offers the same
// issue as a prefilled GitHub "new issue" link.
"use strict";

const { ENGINE_NAMES } = require("./catalog.js");
const { LABELS, MAX_TITLE, suggestIssue, newIssueUrl } = require("./issues.js");

const ASSIGNEES = [["", "Nobody"], ["mona", "Mona"], ["ducky", "Ducky"], ["copilot", "Copilot"]];
let forms = 0;

/**
 * Creates the permit form. env: { h, octicon, world, links (false hides the GitHub link), onFile(id, issue),
 * onOpen(), onClose() }. Returns { el, open(target, lot), close(), refresh(), isOpen }.
 */
function createIssueForm(env) {
  const { h, octicon, world } = env;
  const n = ++forms;
  let draft = suggestIssue(null), lot = null, returnFocus = null, error = "";
  const heading = h("h2", { id: `ccity-is-title-${n}` }, "File an issue");
  const about = h("p", { class: "ccity-is-about" });
  const close = h("button", { type: "button", class: "ccity-wf-x", title: "Cancel (Escape)", "aria-label": "Cancel the issue (Escape)" }, octicon("x", "currentColor"));
  const title = h("input", { type: "text", id: `ccity-is-name-${n}`, class: "ccity-is-name", maxlength: String(MAX_TITLE), required: "", autocomplete: "off", placeholder: "What needs doing?" });
  const stickers = h("div", { class: "ccity-is-chips", role: "group", "aria-label": "Labels" });
  const people = h("div", { class: "ccity-is-chips", role: "group", "aria-label": "Assignee" });
  const status = h("p", { class: "ccity-is-status", role: "status", "aria-live": "polite" });
  const github = h("a", { class: "ccity-is-gh", target: "_blank", rel: "noopener noreferrer", hidden: true },
    octicon("globe", "currentColor"), "Open on GitHub \u2197");
  const cancel = h("button", { type: "button" }, "Cancel");
  const submit = h("button", { type: "submit", class: "ccity-is-file" }, octicon("issue-opened", "currentColor"), "File issue");
  const form = h("form", { class: "ccity-is-form", novalidate: "" },
    h("label", { for: title.id }, "Title"), title,
    h("h3", {}, "Labels"), stickers,
    h("h3", {}, "Assignee"), people,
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
    const model = world.model, target = draft.about ? model.byId.get(draft.about) : null;
    const where = lot ? "on the lot you picked" : "in the issues district";
    about.textContent = target ? `About: ${target.label}${target.ref ? ` (${target.ref})` : ""}, ${where}` : `A new zoned plot ${where}`;
    const labels = [...new Set([...Object.keys(LABELS), ...draft.labels])];
    stickers.replaceChildren(...labels.map(l => chip(l, draft.labels.includes(l), LABELS[l] || "", () => {
      draft.labels = draft.labels.includes(l) ? draft.labels.filter(x => x !== l) : [...draft.labels, l];
    })));
    const who = ASSIGNEES.some(([id]) => id === draft.assignee) ? ASSIGNEES : [...ASSIGNEES, [draft.assignee, ENGINE_NAMES[draft.assignee] || draft.assignee]];
    people.replaceChildren(...who.map(([id, text]) => chip(text, draft.assignee === id, "", () => { draft.assignee = id; })));
    status.textContent = error;
    const url = env.links === false ? "" : newIssueUrl(model, { ...draft, title: title.value.trim() });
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
    let id;
    try { id = world.fileIssue(issue, "You", lot ? { lot } : undefined); } catch (err) {
      error = String(err.message).replace(/^CracktroCity: (fileIssue: )?/, "");
      error = error.charAt(0).toUpperCase() + error.slice(1);
      render(); title.focus(); return;
    }
    const filed = world.model.byId.get(id);
    api.close(false);
    env.onFile?.(id, filed);
  });

  const api = {
    el,
    get isOpen() { return !el.hidden; },
    /** Opens the permit prefilled for target (an entity, a person or null), to stake the plot on lot (see lotAt) or null. */
    open(target, at = null) {
      if (el.hidden) returnFocus = el.ownerDocument.activeElement;
      draft = suggestIssue(target || null); lot = at;
      draft.labels = [...draft.labels];
      title.value = draft.title; error = ""; el.hidden = false;
      render(); env.onOpen?.(target || null);
      title.focus({ preventScroll: true });
      if (title.value) title.select();
      return true;
    },
    close(restore = true) {
      if (el.hidden) return;
      el.hidden = true;
      if (restore && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null; env.onClose?.();
    },
    refresh() {
      if (el.hidden) return;
      if (draft.about && !world.model.byId.has(draft.about)) draft.about = "";
      render();
    },
  };
  return api;
}

module.exports = { createIssueForm };
