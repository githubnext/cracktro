#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { inspect, schema } from "./index.mjs";
import { diagnostic } from "./spec.mjs";
import { fromUAS } from "./uas.mjs";

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true,
    options: { out: { type: "string" }, strict: { type: "boolean" }, uas: { type: "string" } } });
  const [command, file] = positionals;
  if (command === "schema" && positionals.length === 2) {
    const data = JSON.stringify(schema(file), null, 2) + "\n";
    if (values.out) writeFileSync(values.out, data);
    else process.stdout.write(data);
    return;
  }
  if (!["validate", "compile", "inspect"].includes(command) || positionals.length !== 2)
    throw new Error("Usage: node diagram/cli.mjs schema FAMILY | validate|compile|inspect FILE [--strict] [--out FILE] [--uas sequence|timeline|waterfall]");
  const raw = readFileSync(file, "utf8");
  const input = values.uas ? fromUAS(raw, values.uas) : JSON.parse(raw);
  const { diagnostics, scene } = inspect(input);
  const ok = !!scene && (!values.strict || !diagnostics.length);
  const report = { ok, diagnostics, family: input?.family, pages: scene?.pages.length, steps: scene && scene.poses.length - 1 };
  if (command === "compile") {
    if (ok) {
      const data = JSON.stringify(scene) + "\n";
      if (values.out) writeFileSync(values.out, data);
      else process.stdout.write(data);
    }
    if (!ok || values.out || diagnostics.length) console.error(JSON.stringify(report));
  } else {
    console.log(JSON.stringify(command === "inspect" ? { ...report, scene } : report, null, 2));
  }
  if (!ok) process.exitCode = 1;
}

try {
  if (process.argv[2] === "architecture") {
    const { runArchitecture } = await import("../architecture/cli.mjs");
    runArchitecture(process.argv.slice(3));
  } else main();
} catch (error) {
  console.error(JSON.stringify({ ok: false, diagnostics: [diagnostic("input", "$", error.message, "Check the command, file and source format")] }));
  process.exitCode = 1;
}
