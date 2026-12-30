import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const digest = data => createHash("sha256").update(data).digest("hex");
const hashFiles = names => digest(JSON.stringify(names.map(name =>
  [name, digest(readFileSync(new URL(name, import.meta.url)))])));

// Include the actual parser and layout implementations, not a release label:
// editing a parser, icon, schema or solver must invalidate old projections.
function implementation() {
  const modules = readdirSync(new URL(".", import.meta.url)).filter(name =>
    name.endsWith(".mjs") && !name.endsWith(".test.mjs")).sort();
  return {
    parser: hashFiles([...modules, "../uas/sanitize.mjs"]),
    schema: hashFiles(["model.mjs", "../diagram/spec.mjs", "../icons/catalog.json"]),
    compiler: hashFiles(["projection.mjs", "tour.mjs", "../diagram/index.mjs", "../diagram/geometry.mjs",
      "../diagram/sequence.mjs", "../diagram/time.mjs", "../graph/diagram.mjs", "../graph/layout.mjs",
      "../engine/graph.js", "../engine/msagl.js", "../icons/registry.js"]),
  };
}

export function createCache(dir, metrics) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const hashes = implementation();
  return (inputs, build) => {
    const key = digest(JSON.stringify({ ...hashes, source: digest(JSON.stringify(inputs)) }));
    const file = join(dir, `${key}.json`);
    if (existsSync(file)) {
      const { checksum, value } = JSON.parse(readFileSync(file, "utf8"));
      if (checksum !== digest(JSON.stringify(value))) throw new Error(`Damaged cache entry: ${file}`);
      metrics.hits++;
      return value;
    }
    const value = build();
    const tmp = join(dir, `${randomUUID()}.tmp`);
    writeFileSync(tmp, JSON.stringify({ checksum: digest(JSON.stringify(value)), value }), { flag: "wx", mode: 0o600 });
    renameSync(tmp, file);
    metrics.misses++;
    return value;
  };
}
