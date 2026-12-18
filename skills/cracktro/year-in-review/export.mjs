import { createHash, randomBytes } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { discover } from "./analysis.mjs";
import { minimize } from "./privacy.mjs";
import { playback } from "./playback.mjs";
import { compose, evidence } from "./story.mjs";

const json = value => JSON.stringify(value, null, 2) + "\n";
const read = file => JSON.parse(readFileSync(file, "utf8"));
const write = (file, data) => writeFileSync(file, data, { flag: "wx", mode: 0o600 });

export function prepare(raw, policy, key) {
  const report = discover(minimize(raw, policy, key));
  return { ...report, evidence: evidence(report) };
}

export function bundle(report, plan) {
  const deck = compose(report, plan);
  const files = playback(deck);
  files.set("evidence.json", json({ coverage: report.coverage, sources: report.sources, timelines: report.timelines,
    claims: evidence({ stories: deck.stories.slice(1, -1) }) }));
  return files;
}

// Reject *every* extra or changed byte, including sidecars, hidden files and links.
// Reconstruct expected bytes privately; never trust a manifest in the candidate.
export function validate(root, expected) {
  const pending = new Set(expected.keys());
  function visit(path, prefix) {
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      if (prefix && ![...expected.keys()].some(name => name.startsWith(`${prefix}/`))) throw Error("Unexpected directory");
      for (const name of readdirSync(path)) visit(join(path, name), prefix ? `${prefix}/${name}` : name);
    } else if (!stat.isFile() || stat.nlink !== 1 || !pending.delete(prefix) ||
               !readFileSync(path).equals(Buffer.from(expected.get(prefix)))) throw Error("Unapproved output");
  }
  visit(root, "");
  if (pending.size) throw Error("Incomplete output");
}

export function emit(root, files) {
  mkdirSync(root, { mode: 0o700 });
  for (const [name, data] of files) {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    write(file, data);
  }
  validate(root, files);
}

function main() {
  const string = { type: "string" };
  const { positionals: [action], values: v } = parseArgs({ allowPositionals: true, options: {
    raw: string, policy: string, key: string, out: string, plan: string,
  } });
  if (!["prepare", "build", "validate"].includes(action) || !v.raw || !v.key || !v.out)
    throw Error("Expected prepare|build|validate --raw FILE --key FILE --out DIR [--policy FILE] [--plan FILE]");
  const raw = readFileSync(v.raw);
  const policy = v.policy ? read(v.policy) : {};
  const snapshot = createHash("sha256").update(raw).update(json(policy)).digest("hex");
  const session = action === "prepare" ? { snapshot, key: randomBytes(32).toString("hex") } : read(v.key);
  if (session.snapshot !== snapshot) throw Error("Snapshot or privacy policy differs from the approved handoff");
  const report = prepare(JSON.parse(raw), policy, Buffer.from(session.key, "hex"));
  if (action === "prepare") write(v.key, json(session));
  const files = action === "prepare" ? new Map([["report.json", json(report)]]) : bundle(report, v.plan ? read(v.plan) : undefined);
  if (action === "validate") validate(v.out, files);
  else emit(v.out, files);
}

if (isMain(import.meta.url)) {
  try {
    main();
  } catch (error) {
    const mismatch = error.message === "Snapshot or privacy policy differs from the approved handoff";
    console.error(mismatch ? "Snapshot or privacy policy differs from the approved handoff" : "Export failed; do not publish. See SKILL.md.");
    process.exitCode = 1;
  }
}
