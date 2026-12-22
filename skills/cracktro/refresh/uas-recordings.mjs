#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Acquires Unified Agent Session (UAS) recordings with `gh aw logs --format jsonl` and writes sanitized presentation
// copies plus a provenance manifest for the UAS explorer (../uas-explorer.md). Guide: ./uas-recordings.md.
//
//   node <skill-dir>/refresh/uas-recordings.mjs --runs 47742106044,47812047778 [-r github/gh-aw] [--out <dir>]
//   node <skill-dir>/refresh/uas-recordings.mjs --from /tmp/awlogs --log /tmp/awlogs.jsonl   (offline: reuse a download)
//
// Publishes only sanitizer output (free text measured then removed, long identifiers hashed, people dropped), refuses
// to write when the credential scan still finds anything, and keeps run metadata to an allow-list (never `actor`).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import createDebug from "../debug.mjs";
import { SANITIZER_VERSION, findSecrets, sanitizeJsonl } from "../uas/sanitize.mjs";

const dbg = createDebug("cracktro:uas");
const UAS = createRequire(import.meta.url)("../engine/uas.js");
const SKILL = fileURLToPath(new URL("..", import.meta.url));
export const DEFAULT_OUT = join(SKILL, "uas", "recordings");
export const MANIFEST_FORMAT = "cracktro.uas.recordings/v1";
// Run-record fields copied into the manifest. Everything else (actor, local paths, branch names, graders) is dropped.
export const RUN_FIELDS = [
  "run_id", "number", "workflow_name", "workflow_path", "engine_id", "model", "requested_model", "model_selection_source",
  "status", "conclusion", "failure_kind", "duration", "token_usage", "aic", "aic_coverage", "turns", "safe_items_count",
  "created_at", "updated_at", "url", "event", "repository", "head_sha", "run_attempt",
];

const slug = s => String(s || "run").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sha256 = s => createHash("sha256").update(s).digest("hex");

/** Splits `gh aw logs --format jsonl` stdout into run records, the summary and progress lines. */
export function readLog(text) {
  const runs = new Map();
  let summary = null, skipped = 0;
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) continue;
    let o;
    try { o = JSON.parse(line); } catch { skipped++; continue; }
    if (o?.type === "run" && o.run?.run_id != null) runs.set(String(o.run.run_id), o.run);
    else if (o?.type === "summary") summary = o.data || null;
  }
  dbg("log parsed: %d run record(s), summary %s, %d unparsable line(s) ignored", runs.size, summary ? "present" : "absent", skipped);
  return { runs, summary };
}

/** Allow-listed run metadata. */
export const pickRun = run => Object.fromEntries(RUN_FIELDS.filter(k => run?.[k] != null).map(k => [k, run[k]]));

/** Episode membership for a run (how gh aw logs related it to other runs), without workflow refs of other repositories. */
export function episodeOf(summary, runId) {
  const ep = (summary?.episodes || []).find(e => (e.run_ids || []).map(String).includes(String(runId)));
  if (!ep) return null;
  return {
    kind: ep.kind ?? null, confidence: ep.confidence ?? null, runIds: (ep.run_ids || []).map(String),
    roots: (ep.recorded_roots || []).map(r => ({ runId: String(r.run_id), observed: !!r.observed })),
    coverage: ep.coverage?.status ?? null,
  };
}

/**
 * Sanitizes one downloaded run into a recording entry. Throws when the published copy still matches a credential
 * pattern, so nothing unsafe is written.
 */
export function prepare({ id, text, run, summary, acquiredAt, command, tool }) {
  const { text: clean, stats } = sanitizeJsonl(text, { runId: id });
  const leaks = findSecrets(clean);
  dbg("run %s sanitized: %d chars in, %d chars out, %d credential-like leftover(s)", id, text.length, clean.length, leaks.length);
  if (leaks.length) throw new Error(`run ${id}: ${leaks.length} credential-like strings survived sanitizing (${leaks.join(", ")})`);
  const T = UAS.build([{ text: clean, name: id }]);
  const S = UAS.structure(T);
  const meta = pickRun(run || {});
  const file = `${slug(meta.workflow_name || "run")}-${id}.jsonl`;
  return {
    file,
    text: clean,
    entry: {
      id: `${slug(meta.workflow_name || "run")}-${id}`,
      file,
      title: `${meta.workflow_name || "Run"} #${meta.number ?? id} (${meta.conclusion || meta.status || "unknown"})`,
      synthetic: false,
      source: { tool, command, repository: meta.repository || null, runId: id, url: meta.url || null, acquiredAt },
      run: meta,
      episode: episodeOf(summary, id),
      schema: { specVersion: UAS.SPEC_VERSION, formatVersion: S.recordings[0].diagnostics.formatVersion, eventTypes: S.catalogs.types.length, unknownTypes: Object.keys(S.recordings[0].diagnostics.unknownTypes).sort(), nativeTypes: Object.keys(S.recordings[0].diagnostics.nativeTypes).sort() },
      sanitizer: { version: SANITIZER_VERSION, ...stats },
      sha256: sha256(clean),
      stats: { events: S.events, durationMs: S.duration, sessions: S.sessions.filter(s => s.kind === "agent" || s.kind === "subagent").length, ...S.counts },
      capabilities: S.capabilities.filter(c => c.supported).map(c => c.id),
      gaps: S.capabilities.filter(c => !c.supported).map(c => c.id),
    },
  };
}

/** Merges new entries into an existing manifest (same id replaces), keeping synthetic fixtures and groups. */
export function mergeManifest(old, entries, extra = {}) {
  const byId = new Map((old?.recordings || []).map(r => [r.id, r]));
  for (const e of entries) byId.set(e.id, e);
  return {
    format: MANIFEST_FORMAT,
    note: "Sanitized UAS presentation copies. Free text is measured and removed; see ../../uas-explorer.md (Recordings).",
    updated: extra.updated || new Date().toISOString(),
    recordings: [...byId.values()].sort((a, b) => Number(a.synthetic) - Number(b.synthetic) || a.id.localeCompare(b.id)),
    groups: extra.groups || old?.groups || [],
  };
}

function ghVersion() {
  try { return execFileSync("gh", ["aw", "version"], { encoding: "utf8" }).trim().split("\n")[0]; } catch (e) {
    dbg("gh aw version failed (%s); provenance tool left empty", e?.code || e?.name);
    return null;
  }
}

export async function main(argv = process.argv.slice(2), log = console.error) {
  const { values } = parseArgs({
    args: argv,
    options: {
      runs: { type: "string" }, repo: { type: "string", short: "r", default: process.env.REPO || "github/gh-aw" },
      from: { type: "string" }, log: { type: "string" }, out: { type: "string", default: DEFAULT_OUT },
      group: { type: "string" }, "group-title": { type: "string" }, help: { type: "boolean", short: "h" },
    },
  });
  if (values.help || (!values.runs && !values.from)) {
    dbg("usage shown (help=%s, runs=%s, from=%s)", !!values.help, !!values.runs, !!values.from);
    log("Usage: uas-recordings.mjs --runs <id,id> [-r owner/repo] [--out dir] [--group id --group-title text] | --from <logs dir> [--log stdout.jsonl]");
    return values.help ? 0 : 2;
  }
  const out = resolve(values.out);
  let dir = values.from && resolve(values.from), logText = values.log ? readFileSync(values.log, "utf8") : "", temp = null;
  const ids = (values.runs || "").split(/[\s,]+/).filter(Boolean);
  const tool = ghVersion();
  const command = `printf '%s\\n' ${ids.join(" ") || "<run-id>"} | gh aw logs --stdin --format jsonl -r ${values.repo} --artifacts usage -o <dir>`;
  dbg("mode %s: %d run id(s), repo %s, out %s", dir ? "offline (--from)" : "gh aw logs", ids.length, values.repo, out);
  if (!dir) {
    temp = dir = mkdtempSync(join(tmpdir(), "cracktro-uas-"));
    log(`gh aw logs: ${ids.length} run(s) from ${values.repo}`);
    const t0 = Date.now();
    logText = execFileSync("gh", ["aw", "logs", "--stdin", "--format", "jsonl", "-r", values.repo, "--artifacts", "usage", "-o", dir], {
      input: ids.join("\n") + "\n", encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "inherit"],
    });
    dbg("gh aw logs finished in %dms, %d chars of stdout", Date.now() - t0, logText.length);
  }
  try {
    const { runs, summary } = readLog(logText);
    const found = readdirSync(dir).filter(n => /^run-\d+$/.test(n)).map(n => n.slice(4));
    const wanted = ids.length ? ids : found;
    dbg("download dir has %d run folder(s); processing %d (%s)", found.length, wanted.length, ids.length ? "requested ids" : "all found");
    const acquiredAt = new Date().toISOString();
    const prepared = [];
    for (const id of wanted) {
      const p = join(dir, `run-${id}`, "usage", "aw_session.jsonl");
      if (!existsSync(p)) { dbg("run %s: %s missing, skipping", id, p); log(`run ${id}: no usage/aw_session.jsonl (skipped)`); continue; }
      const x = prepare({ id, text: readFileSync(p, "utf8"), run: runs.get(id), summary, acquiredAt, command, tool });
      prepared.push(x);
      log(`run ${id}: ${x.entry.stats.events} events, ${x.entry.sanitizer.measured} fields measured, ${x.entry.capabilities.length} capabilities`);
    }
    if (!prepared.length) throw new Error("no recordings prepared");
    mkdirSync(out, { recursive: true });
    for (const x of prepared) writeFileSync(join(out, x.file), x.text);
    const manifestPath = join(out, "manifest.json");
    const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null;
    dbg("manifest %s: %s", manifestPath, old ? `merging into ${old.recordings?.length ?? 0} existing recording(s)` : "new");
    let groups = old?.groups || [];
    if (values.group) {
      dbg("group %s set to %d recording(s)", values.group, prepared.length);
      groups = groups.filter(g => g.id !== values.group);
      groups.push({ id: values.group, title: values["group-title"] || values.group, recordings: prepared.map(x => x.entry.id), relation: "selected together; no causal link is implied unless an episode records one" });
    }
    writeFileSync(manifestPath, JSON.stringify(mergeManifest(old, prepared.map(x => x.entry), { groups }), null, 2) + "\n");
    log(`wrote ${prepared.length} recording(s) and manifest.json to ${out}`);
    return 0;
  } finally {
    if (temp) rmSync(temp, { recursive: true, force: true });
  }
}

if (isMain(import.meta.url)) {
  main().then(code => process.exit(code), e => { console.error(e.message); process.exit(1); });
}
