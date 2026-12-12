// GitHub references: link entities back to github.com (or GitHub Enterprise) and resolve "#12", "owner/repo#12" or a
// GitHub URL to the building that shows it, so maps, scripts and viewer calls can name real issues, pulls, runs and
// Dependabot alerts.
"use strict";

const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const URL_PATH = /^https?:\/\/[^/?#]+\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)(?:\/(issues|pull|actions\/runs|security\/dependabot)\/(\d+))?\/?(?:[?#].*)?$/i;
const KIND_OF_PATH = { issues: ["issue"], pull: ["pull"], "actions/runs": ["run", "agent"], "security/dependabot": ["dependency"] };

/**
 * Parses a reference: "#12" and "owner/repo#12" name an issue or pull request; an issue, pull request, Actions run or
 * Dependabot alert URL names that item, and a repository URL names its default branch (the town hall). Anything else is an entity id.
 * Returns { repo, number, kinds } or { id }.
 */
function parseRef(value) {
  const s = String(value).trim();
  let m = /^#(\d+)$/.exec(s);
  if (m) return { repo: "", number: Number(m[1]), kinds: ["issue", "pull"] };
  m = /^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)$/.exec(s);
  if (m) return { repo: m[1].toLowerCase(), number: Number(m[2]), kinds: ["issue", "pull"] };
  m = URL_PATH.exec(s);
  if (m) return m[2] ? { repo: m[1].toLowerCase(), number: Number(m[3]), kinds: KIND_OF_PATH[m[2].toLowerCase()] } : { repo: m[1].toLowerCase(), number: 0, kinds: ["hall"] };
  return { id: s };
}

/** Finds the entity a reference names in a normalized model: an exact id first, then a GitHub reference. */
function resolveRef(model, value) {
  if (value == null || value === "") return null;
  const exact = model.byId.get(String(value));
  if (exact) return exact;
  const ref = parseRef(value);
  if (ref.id != null) return null;
  const repo = ref.repo || model.repo.toLowerCase();
  if (!repo) return null;
  for (const e of model.entities) {
    if (!ref.kinds.includes(e.kind) || (e.repo || model.repo).toLowerCase() !== repo) continue;
    if (e.kind === "hall" ? ref.number === 0 : e.number === ref.number) return e;
  }
  return null;
}

/** The GitHub URL of an entity: its own url, else one derived from host, repository and number. */
function urlOf(e, host, repo) {
  if (e.url) return e.url;
  repo = e.repo || repo;
  if (!host || !repo) return "";
  const base = `${host}/${repo}`;
  if (e.kind === "hall") return e.label ? `${base}/tree/${e.label.split("/").map(encodeURIComponent).join("/")}` : base;
  if (!e.number) return "";
  return `${base}/${e.kind === "issue" ? "issues" : e.kind === "pull" ? "pull" : e.kind === "dependency" ? "security/dependabot" : "actions/runs"}/${e.number}`;
}

/** The short label of a reference: "#12" in the city's repository, "owner/repo#12" elsewhere, "run 123" for runs and "alert 4" for Dependabot alerts. */
function refOf(e, repo) {
  if (!e.number) return "";
  if (e.kind === "issue" || e.kind === "pull") return `${e.repo && e.repo !== repo ? e.repo : ""}#${e.number}`;
  return `${e.repo && e.repo !== repo ? `${e.repo} ` : ""}${e.kind === "dependency" ? "alert" : "run"} ${e.number}`;
}

module.exports = { REPO, parseRef, resolveRef, urlOf, refOf };
