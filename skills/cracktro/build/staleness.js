// Slide staleness: the agent-only `#### Evidence` field of a slides file section (../staleness.md) and the
// deterministic score that says how far a slide's factual claims may have drifted from the evidence they rest on.
// Independent of Story Rank (rank.js): neither reads nor writes the other's field.
// Dependency-free and git-free: callers (../staleness/staleness.mjs) collect per-dependency diff statistics and pass
// them in, so every function here is pure and every result is plain JSON.

// Evidence kinds a dependency may declare; the default weight is the kind's importance to factual claims.
export const KINDS = Object.freeze(["code", "docs", "config", "data"]);

// Initial heuristic weights (staleness.md "Configuration"): calibrate them against real verification outcomes.
export const DEFAULTS = Object.freeze({
  // Days for the temporal component to reach 0.5; it approaches 1 as the verification ages.
  halfLifeDays: 180,
  // Blend of evidence drift and temporal decay in the final score.
  weights: Object.freeze({ drift: 0.75, decay: 0.25 }),
  // Default importance of each dependency kind; a dependency's `weight=N` overrides it.
  kinds: Object.freeze({ code: 3, data: 3, config: 2, docs: 1 }),
  // Minimum drift of a renamed dependency, even when its content is unchanged.
  renamePenalty: 0.25,
  // Fraction of a dependency's verified size that must churn (added + deleted lines) for full drift.
  saturation: 0.5,
  // Freshness workflow defaults: slides reviewed per run and the minimum score worth reviewing.
  budget: 3,
  threshold: 0.3,
});

const LINE = /^\s*([a-z]+)\s*:\s*(.*?)\s*$/;
const SHA = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const WEIGHT = /^weight=(\d+(?:\.\d+)?)$/;

/**
 * @typedef {"code" | "docs" | "config" | "data"} Kind
 * @typedef {{ kind: Kind, path: string, weight?: number }} Dependency
 * @typedef {{ verified?: { rev: string, date: string }, bibliography?: string, dependencies: Dependency[] }} Evidence
 * @typedef {typeof DEFAULTS} Config
 * @typedef {{ status: "unchanged" | "modified" | "renamed" | "deleted" | "added", added?: number, deleted?: number, baseLines?: number, renamedTo?: string }} Change
 * @typedef {{ kind: Kind, path: string, weight: number, status: Change["status"] | "unknown", drift: number, churn?: number, baseLines?: number, renamedTo?: string }} DependencyDrift
 * @typedef {{ score: number, drift: number, decay: number, ageDays: number | null, verified: Evidence["verified"] | null, dependencies: DependencyDrift[], reasons: string[] }} Staleness
 */

/**
 * Parses a `#### Evidence` field: an optional `verified: <sha> <YYYY-MM-DD>` line and repeatable
 * `<kind>: <repo-relative path> [weight=N]` dependency lines. Blank lines are ignored.
 * @param {{ index: number, text: string }[]} lines
 * @param {{ fail: (index: number, message: string) => never, heading: string, index: number }} at
 * @returns {Evidence}
 */
export function parseEvidence(lines, { fail, heading, index }) {
  const label = `"${heading}"`;
  /** @type {Evidence} */
  const evidence = { dependencies: [] };
  const seen = new Set();
  for (const line of lines) {
    if (!line.text.trim()) continue;
    const match = LINE.exec(line.text);
    if (!match) fail(line.index, `Evidence for ${label} must be "key: value" lines (verified, ${KINDS.join(", ")}): ${line.text}`);
    const [, key, value] = /** @type {RegExpExecArray} */ (match);
    if (key === "bibliography") {
      if (evidence.bibliography || !/^[a-f0-9]{12}$/.test(value)) fail(line.index, `invalid or duplicate bibliography fingerprint for ${label}`);
      evidence.bibliography = value;
      continue;
    }
    if (key === "verified") {
      if (evidence.verified) fail(line.index, `repeated Evidence key "verified" for ${label}`);
      const [rev, date, ...rest] = value.split(/\s+/);
      if (!SHA.test(rev || "") || !DATE.test(date || "") || rest.length) {
        fail(line.index, `Evidence "verified" for ${label} must be "<full commit sha> <YYYY-MM-DD>": ${value}`);
      }
      evidence.verified = { rev, date };
      continue;
    }
    if (!KINDS.includes(key)) fail(line.index, `unknown Evidence key "${key}" for ${label} (expected verified, ${KINDS.join(", ")})`);
    const parts = value.split(/\s+/).filter(Boolean);
    /** @type {Dependency} */
    const dependency = { kind: /** @type {Kind} */ (key), path: normalizePath(parts[0] || "") };
    if (!dependency.path) fail(line.index, `empty Evidence path for ${label}`);
    if (dependency.path.startsWith("../") || dependency.path === "..") {
      fail(line.index, `Evidence path for ${label} must be repository-relative: ${parts[0]}`);
    }
    for (const option of parts.slice(1)) {
      const weight = WEIGHT.exec(option);
      if (!weight) fail(line.index, `unknown Evidence option for ${label} (expected weight=N): ${option}`);
      dependency.weight = Number(/** @type {RegExpExecArray} */ (weight)[1]);
    }
    if (seen.has(dependency.path)) fail(line.index, `duplicate Evidence path "${dependency.path}" for ${label}`);
    seen.add(dependency.path);
    evidence.dependencies.push(dependency);
  }
  if (!evidence.verified && !evidence.dependencies.length) fail(index, `empty Evidence for ${label} (expected "verified:" or dependency lines)`);
  return evidence;
}

// Repository-relative POSIX path without leading `./` or a trailing slash.
export function normalizePath(/** @type {string} */ path) {
  return path.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "").replace(/\/+$/, "").replace(/^\/+/, "");
}

/**
 * The `#### Evidence` field body (without its heading): `verified` first, then dependencies in a stable order.
 * @param {Evidence} evidence
 * @returns {string}
 */
export function formatEvidence(evidence) {
  const out = [];
  if (evidence.verified) out.push(`verified: ${evidence.verified.rev} ${evidence.verified.date}`);
  if (evidence.bibliography) out.push(`bibliography: ${evidence.bibliography}`);
  const sorted = [...evidence.dependencies].sort(
    (a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0),
  );
  for (const dep of sorted) out.push(`${dep.kind}: ${dep.path}${dep.weight === undefined ? "" : ` weight=${dep.weight}`}`);
  return out.join("\n");
}

/**
 * Merges a partial configuration (staleness.md "Configuration") over DEFAULTS; rejects invalid values.
 * @param {Record<string, any>} [partial]
 * @returns {Config}
 */
export function resolveConfig(partial = {}) {
  const config = {
    ...DEFAULTS,
    ...partial,
    weights: { ...DEFAULTS.weights, ...(partial.weights || {}) },
    kinds: { ...DEFAULTS.kinds, ...(partial.kinds || {}) },
  };
  const nonNegative = (/** @type {string} */ name, /** @type {unknown} */ value) => {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error(`staleness config: ${name} must be a non-negative number`);
  };
  nonNegative("halfLifeDays", config.halfLifeDays);
  if (!(config.halfLifeDays > 0)) throw new Error("staleness config: halfLifeDays must be positive");
  nonNegative("weights.drift", config.weights.drift);
  nonNegative("weights.decay", config.weights.decay);
  if (config.weights.drift + config.weights.decay === 0) throw new Error("staleness config: weights.drift + weights.decay must be positive");
  for (const kind of KINDS) nonNegative(`kinds.${kind}`, config.kinds[kind]);
  nonNegative("renamePenalty", config.renamePenalty);
  if (config.renamePenalty > 1) throw new Error("staleness config: renamePenalty must be at most 1");
  nonNegative("saturation", config.saturation);
  if (!(config.saturation > 0)) throw new Error("staleness config: saturation must be positive");
  nonNegative("budget", config.budget);
  nonNegative("threshold", config.threshold);
  return /** @type {Config} */ (config);
}

const clamp = (/** @type {number} */ value) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1);
const round = (/** @type {number} */ value) => Math.round(value * 1000) / 1000;

/**
 * Drift of one dependency, 0 (unchanged) to 1 (deleted, added since verification, or fully rewritten).
 * @param {Change | undefined} change
 * @param {Config} config
 * @returns {number}
 */
export function dependencyDrift(change, config) {
  if (!change) return 1;
  if (change.status === "deleted" || change.status === "added") return 1;
  if (change.status === "unchanged") return 0;
  const churn = (change.added || 0) + (change.deleted || 0);
  const base = Math.max(1, change.baseLines || 0);
  const magnitude = clamp(churn / (base * config.saturation));
  return change.status === "renamed" ? Math.max(clamp(config.renamePenalty), magnitude) : magnitude;
}

/**
 * Temporal decay, 0 at verification and approaching 1: `1 - 2^(-ageDays / halfLifeDays)`.
 * @param {number} ageDays
 * @param {Config} config
 */
export function temporalDecay(ageDays, config) {
  return clamp(1 - 2 ** (-Math.max(0, ageDays) / config.halfLifeDays));
}

// Whole days from `from` (YYYY-MM-DD) to `now` (Date or YYYY-MM-DD), never negative.
export function ageDays(/** @type {string} */ from, /** @type {Date | string} */ now) {
  const end = typeof now === "string" ? Date.parse(`${now}T00:00:00Z`) : Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((end - Date.parse(`${from}T00:00:00Z`)) / 86400000));
}

/**
 * Scores one slide. `changes` maps each dependency path to its Change between the verified revision and the head;
 * a missing entry counts as unknown (full drift). `baseline: false` marks a verified revision that git cannot resolve.
 * @param {{ evidence?: Evidence, changes?: Record<string, Change>, now: Date | string, config?: Config, baseline?: boolean }} input
 * @returns {Staleness}
 */
export function scoreSlide({ evidence, changes = {}, now, config = DEFAULTS, baseline = true }) {
  /** @type {string[]} */
  const reasons = [];
  const verified = evidence?.verified || null;
  if (!verified) {
    reasons.push(evidence ? "never verified: no `verified:` line" : "never verified: no Evidence field");
    return { score: 1, drift: 1, decay: 1, ageDays: null, verified: null, dependencies: plain(evidence, config), reasons };
  }
  const age = ageDays(verified.date, now);
  const decay = temporalDecay(age, config);
  if (!baseline) {
    reasons.push(`verified revision ${verified.rev.slice(0, 12)} is not in the local history (shallow clone or rewritten history)`);
    return { score: 1, drift: 1, decay: round(decay), ageDays: age, verified, dependencies: plain(evidence, config), reasons };
  }
  /** @type {DependencyDrift[]} */
  const dependencies = [];
  let weighted = 0,
    total = 0;
  for (const dep of evidence?.dependencies || []) {
    const change = changes[dep.path];
    const weight = dep.weight ?? config.kinds[dep.kind];
    const drift = dependencyDrift(change, config);
    /** @type {DependencyDrift} */
    const entry = { kind: dep.kind, path: dep.path, weight, status: change ? change.status : "unknown", drift: round(drift) };
    if (change && (change.status === "modified" || change.status === "renamed")) {
      entry.churn = (change.added || 0) + (change.deleted || 0);
      entry.baseLines = change.baseLines || 0;
    }
    if (change?.renamedTo) entry.renamedTo = change.renamedTo;
    dependencies.push(entry);
    weighted += weight * drift;
    total += weight;
    if (entry.status === "deleted") reasons.push(`${dep.kind} ${dep.path} was deleted`);
    else if (entry.status === "renamed") reasons.push(`${dep.kind} ${dep.path} was renamed to ${change?.renamedTo}`);
    else if (entry.status === "added") reasons.push(`${dep.kind} ${dep.path} did not exist at the verified revision`);
    else if (entry.status === "unknown") reasons.push(`${dep.kind} ${dep.path} has no change data (treated as fully drifted)`);
    else if (entry.status === "modified") reasons.push(`${dep.kind} ${dep.path} changed ${entry.churn} of ${entry.baseLines} lines`);
  }
  if (!dependencies.length) reasons.push("no evidence dependencies: drift is 0, only temporal decay applies");
  else if (total === 0) reasons.push("every evidence dependency has weight 0: drift is 0");
  const drift = total ? clamp(weighted / total) : 0;
  const { drift: wd, decay: wt } = config.weights;
  const score = clamp((wd * drift + wt * decay) / (wd + wt));
  reasons.push(`verified ${verified.date} at ${verified.rev.slice(0, 12)} (${age} days ago)`);
  return { score: round(score), drift: round(drift), decay: round(decay), ageDays: age, verified, dependencies, reasons };
}

// Unscored dependency list for slides whose drift cannot be measured.
function plain(/** @type {Evidence | undefined} */ evidence, /** @type {Config} */ config) {
  return (evidence?.dependencies || []).map(dep => ({ kind: dep.kind, path: dep.path, weight: dep.weight ?? config.kinds[dep.kind], status: /** @type {"unknown"} */ ("unknown"), drift: 1 }));
}

/**
 * Git-free verification summary for the build's `--check` diagnostics: how many slides carry a manifest and a
 * baseline, and the oldest baseline's temporal decay. Evidence drift needs git; see ../staleness/staleness.mjs.
 * @param {{ id: string, evidence?: Evidence, frozen?: string }[]} slides
 * @param {{ now?: Date | string, config?: Config }} [options]
 */
export function verificationSummary(slides, { now = new Date(), config = DEFAULTS } = {}) {
  const verified = slides.filter(slide => slide.evidence?.verified);
  const oldest = verified.reduce((a, b) => (/** @type {any} */ (b.evidence).verified.date < /** @type {any} */ (a.evidence).verified.date ? b : a), verified[0]);
  const date = oldest?.evidence?.verified?.date;
  const age = date ? ageDays(date, now) : null;
  return {
    total: slides.length,
    manifests: slides.filter(slide => slide.evidence?.dependencies.length).length,
    verified: verified.length,
    never: slides.filter(slide => !slide.evidence?.verified).map(slide => slide.id),
    oldest: oldest && date ? { id: oldest.id, date, ageDays: age, decay: round(temporalDecay(/** @type {number} */ (age), config)) } : null,
  };
}

// One diagnostics line for `cli.mjs --check`.
export function formatSummary(/** @type {ReturnType<typeof verificationSummary>} */ s) {
  const oldest = s.oldest ? `; oldest #${s.oldest.id} verified ${s.oldest.date} (${s.oldest.ageDays} days, decay ${s.oldest.decay.toFixed(2)})` : "";
  return `staleness: ${s.verified}/${s.total} slides verified, ${s.manifests} with evidence manifests${oldest}; run staleness/staleness.mjs score for evidence drift`;
}
