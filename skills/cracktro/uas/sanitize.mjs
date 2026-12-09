// Publication sanitizer for Unified Agent Session (UAS) JSONL recordings (UAS spec T-UAS-049: redaction operates on
// publication copies). Rule-based and conservative: free text is measured then removed, long opaque identifiers are
// hashed consistently (so correlation survives), personal fields are dropped and every kept string is scanned for
// credentials. Never mutates its input.
import { createHash } from "node:crypto";

export const SANITIZER_VERSION = 1;

// Keys whose values are message, prompt, tool or payload text: their size is measured (UTF-16 chars and UTF-8 bytes
// of the original, JSON-serialized when not a string) into a sibling `_redacted` object, then the value is removed.
export const MEASURE_KEYS = new Set([
  "content", "detailedContent", "contentBlocks", "input", "arguments", "result", "command", "prompt", "body", "text",
  "summary", "reasoning", "reasoningText", "reasoningOpaque", "encryptedContent", "transformedContent", "instructions",
  "details", "alternatives", "title", "query", "stringValue",
]);
// Keys that carry either a short status token (kept, e.g. `result: "success"`) or free text (measured and removed).
export const LOOSE_KEYS = new Set(["result", "reason", "message", "description", "pattern", "error"]);
const TOKEN = /^[\w.:/@+-]{1,40}$/;
// Keys removed outright: people, local paths, links that identify people's comments.
export const DROP_KEYS = new Set([
  "actor", "triggering_actor", "login", "email", "authorization", "cookie", "password", "secret", "cwd",
  "status_comment_url", "comment_id", "comment_node_id", "comment_updated_at", "gitRoot",
]);
// Event types dropped: the conclusion checkpoint signs the unredacted bytes and cannot verify a redacted copy.
export const DROP_TYPES = new Set(["session.checkpoint"]);

const SECRET = /(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[abpors]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b[Bb]earer\s+[A-Za-z0-9._~+/-]{16,}=*)/g;
const FREE_TEXT_MIN = 48;
const OPAQUE_MAX = 96;

const measure = v => {
  const s = typeof v === "string" ? v : JSON.stringify(v) ?? "";
  return { chars: s.length, bytes: Buffer.byteLength(s, "utf8"), ...(typeof v === "string" ? {} : { json: true }) };
};
// Structured values made only of numbers, booleans and nulls (token counters such as `input: { tokenCount }`) are
// measurements, not text, and are kept.
const hasText = v => typeof v === "string" || (Array.isArray(v) ? v.some(hasText) : !!v && typeof v === "object" && Object.values(v).some(hasText));
export const hashId = s => `h:${createHash("sha256").update(s).digest("hex").slice(0, 16)}`;

/**
 * Sanitizes one parsed event (any JSON value) and returns a new value plus counters.
 * @param {any} event @param {{ secrets: number, measured: number, hashed: number, dropped: number }} [stats]
 */
export function sanitizeEvent(event, stats = { secrets: 0, measured: 0, hashed: 0, dropped: 0 }) {
  const walk = (v, key) => {
    if (Array.isArray(v)) return v.map(x => walk(x, key));
    if (v && typeof v === "object") {
      const out = {};
      let red = null;
      for (const [k, x] of Object.entries(v)) {
        if (DROP_KEYS.has(k)) { stats.dropped++; continue; }
        if (k === "_redacted") { red = { ...(red || {}), ...x }; continue; }
        const loose = LOOSE_KEYS.has(k) && (typeof x !== "string" || !TOKEN.test(x)) && (k !== "error" || typeof x === "string");
        if ((MEASURE_KEYS.has(k) || loose) && x !== "" && hasText(x)) {
          (red ||= {})[k] = measure(x);
          stats.measured++;
          continue;
        }
        if (typeof x === "string" && /\s/.test(x.trim()) && x.length >= FREE_TEXT_MIN) {
          (red ||= {})[k] = measure(x);
          stats.measured++;
          continue;
        }
        out[k] = walk(x, k);
      }
      if (red) out._redacted = red;
      return out;
    }
    if (typeof v === "string") {
      let s = v.replace(SECRET, () => { stats.secrets++; return "[redacted:secret]"; });
      if (s.length > OPAQUE_MAX && !/\s/.test(s) && !/^https:\/\/github\.com\//.test(s)) { stats.hashed++; s = hashId(s); }
      return s;
    }
    return v;
  };
  return walk(event, "");
}

/**
 * Sanitizes a UAS JSONL text. Malformed lines are dropped and counted (never published raw), event order is preserved.
 * @param {string} text
 */
export function sanitizeJsonl(text, { compact = true, thin = true, runId = "" } = {}) {
  const stats = { lines: 0, events: 0, malformed: 0, droppedEvents: 0, thinned: 0, secrets: 0, measured: 0, hashed: 0, dropped: 0, checkpoint: null };
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    stats.lines++;
    let e;
    try { e = JSON.parse(line); } catch { stats.malformed++; continue; }
    if (!e || typeof e !== "object" || Array.isArray(e)) { stats.malformed++; continue; }
    if (DROP_TYPES.has(e.type)) {
      stats.droppedEvents++;
      if (e.type === "session.checkpoint") stats.checkpoint = { algorithm: e.data?.algorithm, digest: e.data?.digest, eventCount: e.data?.eventCount };
      continue;
    }
    if (thin && thinned(e, runId)) { stats.thinned++; continue; }
    const clean = sanitizeEvent(e, stats);
    if (compact && clean.provenance && typeof clean.provenance === "object") clean.provenance = compactProvenance(clean.provenance);
    out.push(JSON.stringify(clean));
    stats.events++;
  }
  return { text: out.length ? out.join("\n") + "\n" : "", stats };
}

// Thinning removes records that carry no information of their own in a presentation copy: firewall markers that echo
// another UAS record (`data.event` names a dotted UAS type, the full record is kept), debug-level proxy lifecycle
// markers, and experiment state rows from other runs (historical timestamps that would stretch the timeline).
const DEBUG_MARKERS = new Set(["request_shape", "auth_inject", "token_track_start", "token_track_end", "TRACK_START", "TRACK_END", "model_validation_step"]);
/** @param {any} e @param {string} runId */
export function thinned(e, runId) {
  if (e.type === "firewall.event") {
    const kind = e.data?.event;
    return typeof kind === "string" && (kind.includes(".") || DEBUG_MARKERS.has(kind));
  }
  if (e.type === "experiment.state") return !!runId && e.data?.runId != null && String(e.data.runId) !== String(runId);
  return false;
}

// Presentation copies keep the provenance fields replay needs (source component, phase, attempt, source index and the
// millisecond timestamp) and drop runner paths and the duplicated native record.
const PROVENANCE_KEEP = ["component", "phase", "attemptId", "startupAttemptId", "index", "timestampMs"];
export const compactProvenance = p => Object.fromEntries(PROVENANCE_KEEP.filter(k => p[k] !== undefined).map(k => [k, p[k]]));

/** Returns credential-looking substrings still present in a text (an empty list means the scan passed). */
export const findSecrets = text => [...String(text).matchAll(SECRET)].map(m => m[0].slice(0, 12) + "…");
