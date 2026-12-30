#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { inspectNormalizedArchitecture } from "../diagram/index.mjs";
import { createCache } from "./cache.mjs";
import { importSource } from "./importers.mjs";
import { normalizeModel } from "./model.mjs";
import { readSource, scan } from "./scan.mjs";

const usage = `Usage: architecture scan REPO | import FILE [--format ID] | normalize MODEL | views MODEL | inspect MODEL | compile MODEL (--view ID | --tour FILE) [--strict]
Options: --out FILE, --cache DIR, --metrics`;

function report(model) {
  const { version, id, entities, relationships, views, losses, ambiguities, conflicts, foreign } = model;
  const projections = views.map(view => {
    const { scene, diagnostics } = inspectNormalizedArchitecture(model, { view: view.id });
    return { id: view.id, kind: view.kind, family: scene?.family, pages: scene?.pages.length, diagnostics };
  });
  return {
    version, id, entities: entities.length, relationships: relationships.length,
    byStatus: Object.fromEntries(Object.entries(Object.groupBy(relationships, r => r.status)).map(([k, v]) => [k, v.length])),
    views: projections, losses, ambiguities, conflicts, foreign,
  };
}

function processFile(command, file, options, cache) {
  const { text } = readSource(file);
  const tour = options.tour && readSource(options.tour).text;
  const source = relative(process.cwd(), file).split(sep).join("/");
  const build = () => {
    const input = command === "import" ? importSource(source, text, options.format) : JSON.parse(text);
    const model = normalizeModel(input);
    switch (command) {
      case "import":
      case "normalize": return model;
      case "views": return model.views;
      case "inspect": return report(model);
      case "compile": return inspectNormalizedArchitecture(model, { view: options.view, tour: options.tour ? JSON.parse(tour) : undefined });
    }
  };
  return cache ? cache([command, source, text, options.format, options.view, tour], build) : build();
}

export function runArchitecture(args) {
  const start = performance.now();
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    view: { type: "string" }, tour: { type: "string" }, format: { type: "string" },
    out: { type: "string" }, cache: { type: "string" }, strict: { type: "boolean" },
    metrics: { type: "boolean" }, help: { type: "boolean", short: "h" },
  } });
  if (values.help) return console.log(usage);
  const [command, file] = positionals;
  if (positionals.length !== 2 || !["scan", "import", "normalize", "views", "compile", "inspect"].includes(command) ||
      Object.values(values).includes("") || (values.format && command !== "import") ||
      (command === "compile" ? !!values.view === !!values.tour : values.view || values.tour || values.strict))
    throw new Error(usage);
  if (command === "scan" && values.cache) {
    const path = relative(file, values.cache);
    if (!isAbsolute(path) && path !== ".." && !path.startsWith(`..${sep}`))
      throw new Error("Choose a trusted cache outside the scanned repository");
  }
  const metrics = { command, hits: 0, misses: 0 };
  const cache = values.cache && createCache(values.cache, metrics);
  let result = command === "scan" ? scan(file, { out: values.out && resolve(values.out), cache }) :
    processFile(command, file, values, cache);
  if (command === "compile") {
    const { scene, diagnostics } = result;
    if (!scene || (values.strict && diagnostics.length)) {
      console.error(JSON.stringify({ ok: false, diagnostics }));
      process.exitCode = 1;
      return;
    }
    if (diagnostics.length) console.error(JSON.stringify({ ok: true, diagnostics }));
    result = scene;
  }
  const data = JSON.stringify(result, null, command === "compile" ? 0 : 2) + "\n";
  if (values.out) writeFileSync(values.out, data);
  else process.stdout.write(data);
  if (values.metrics) console.error(JSON.stringify({ ...metrics,
    ms: performance.now() - start, bytes: Buffer.byteLength(data) }));
}

if (isMain(import.meta.url)) {
  try {
    runArchitecture(process.argv.slice(2));
  } catch (error) {
    console.error(JSON.stringify({ ok: false, error: error.message }));
    process.exitCode = 1;
  }
}
