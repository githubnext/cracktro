import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { detect, registry } from "./registry.mjs";
import { extractEvidence, summarizeEvidence } from "./evidence.mjs";

const ignored = new Set([".git", "node_modules", "vendor", ".cache", ".venv", "coverage", "dist", "target"]);
const privateFile = /^(?:\.env|\.npmrc$|\.netrc$|id_(?:rsa|ed25519|ecdsa|dsa)$)|\.(?:key|pem|p12|pfx)$/i;
const maxBytes = 4 * 1024 * 1024;

export function readSource(path, inventory = false, stat = lstatSync(path)) {
  if (!stat.isFile()) throw new Error(`Expected a regular file: ${path}`);
  if (stat.size > maxBytes) {
    if (inventory) return { text: "", reason: "over 4 MiB" };
    throw new Error(`Source exceeds 4 MiB: ${path}`);
  }
  const bytes = readFileSync(path);
  if (bytes.includes(0)) {
    if (inventory) return { text: "", reason: "binary" };
    throw new Error(`Expected a text file: ${path}`);
  }
  return { text: bytes.toString("utf8").replace(/^\uFEFF/, "") };
}

// Never check out, import, or run the repository. Keep source locations relative to
// the selected root, including when the checkout lives on a different platform.
export function scan(root, { out, cache } = {}) {
  root = resolve(root);
  if (!lstatSync(root).isDirectory()) throw new Error(`Expected a repository directory: ${root}`);
  const files = [], evidence = [], skipped = [];
  function walk(dir, prefix) {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name), file = prefix + name;
      if (path === out || ignored.has(name) || privateFile.test(name)) continue;
      const stat = lstatSync(path);
      if (stat.isDirectory()) {
        walk(path, `${file}/`);
        continue;
      }
      if (!stat.isFile()) {
        skipped.push({ file, reason: "link or special file" });
        continue;
      }
      const { text, reason } = readSource(path, true, stat);
      if (reason) skipped.push({ file, reason });
      const analyze = () => ({ formats: detect(file, text), observations: text ? extractEvidence(file, text) : [] });
      const { formats, observations } = cache ? cache(["scan", file, text], analyze) : analyze();
      if (formats.length || observations.length) files.push({ file, formats });
      for (const item of observations) evidence.push(item);
    }
  }
  walk(root, "");
  const detected = new Set(files.flatMap(f => f.formats.map(match => match.format)));
  const unsupported = registry.filter(r => detected.has(r.id) && !r.parser).map(r => r.id);
  return { version: 1, registry, files, unsupported, skipped, evidence, ...summarizeEvidence(evidence) };
}
