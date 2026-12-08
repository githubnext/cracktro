import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";

const source = readFileSync(new URL("./debug.js", import.meta.url), "utf8");

// A fresh copy of debug.js in its own global, as a browser classic script (no module, no process) or Node CommonJS.
const load = ({ env = {}, search = "", storage = {}, node = true } = {}) => {
  const out = [];
  const context = { URLSearchParams, performance, console: { debug: (...a) => out.push(a), error: (...a) => out.push(a) } };
  if (node) context.process = { versions: { node: "22" }, env };
  else {
    context.location = { search };
    context.localStorage = { getItem: k => storage[k] ?? null };
  }
  context.globalThis = context;
  vm.runInNewContext(source, context);
  const debug = context.CracktroDebug;
  debug.log = (...a) => out.push(a);
  return { debug, out };
};

test("DEBUG patterns enable namespaces with wildcards and exclusions", () => {
  const { debug, out } = load({ env: { DEBUG: "cracktro:*,-cracktro:audio other" } });
  const nav = debug("cracktro:nav"), audio = debug("cracktro:audio"), other = debug("other"), off = debug("else");
  assert.deepEqual([nav.enabled, audio.enabled, other.enabled, off.enabled], [true, false, true, false]);
  nav("go %d", 3);
  audio("muted");
  off("hidden");
  assert.equal(out.length, 1);
  assert.equal(out[0][0], "cracktro:nav go %d");
  assert.equal(out[0][1], 3);
  assert.match(out[0][2], /^\+\d+ms$/);
});

test("CRACKTRO_DEBUG takes precedence over DEBUG", () => {
  const { debug } = load({ env: { DEBUG: "*", CRACKTRO_DEBUG: "cracktro:tts" } });
  assert.equal(debug("cracktro:tts").enabled, true);
  assert.equal(debug("cracktro:nav").enabled, false);
});

test("disabled loggers skip lazy message builders; enable() updates existing loggers", () => {
  const { debug, out } = load();
  const log = debug("cracktro:build");
  let calls = 0;
  log(() => (calls++, ["expensive", 1]));
  assert.equal(calls, 0);
  assert.equal(out.length, 0);
  debug.enable("cracktro:*");
  assert.equal(log.enabled, true);
  log(() => (calls++, ["expensive", 1]));
  assert.equal(calls, 1);
  assert.deepEqual(out[0].slice(0, 2), ["cracktro:build expensive", 1]);
  assert.equal(log.extend("deck").namespace, "cracktro:build:deck");
  assert.equal(debug.disable(), "cracktro:*");
  assert.equal(log.enabled, false);
});

test("browsers read ?debug= before localStorage and style the namespace", () => {
  const { debug, out } = load({ node: false, search: "?debug=cracktro:nav", storage: { debug: "*" } });
  assert.equal(debug("cracktro:pdf").enabled, false);
  debug("cracktro:nav")("go");
  assert.equal(out[0][0], "%ccracktro:nav%c go");
  assert.match(out[0][1], /^color:#/);
  assert.equal(load({ node: false, search: "?debug" }).debug("cracktro:x").enabled, true);
  assert.equal(load({ node: false, storage: { debug: "cracktro:a" } }).debug("cracktro:a").enabled, true);
});

test("debug.mjs loads in Node whatever the host package's module type", () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-debug-"));
  try {
    mkdirSync(join(dir, "engine"));
    copyFileSync(new URL("../debug.mjs", import.meta.url), join(dir, "debug.mjs"));
    copyFileSync(new URL("./debug.js", import.meta.url), join(dir, "engine/debug.js"));
    writeFileSync(join(dir, "run.mjs"), 'import createDebug from "./debug.mjs"; createDebug("cracktro:t")("hi %s", "there");\n');
    const run = (env = {}) => spawnSync(process.execPath, [join(dir, "run.mjs")], { env: { ...process.env, DEBUG: "", CRACKTRO_DEBUG: "", ...env }, encoding: "utf8" });
    for (const type of ["module", "commonjs"]) {
      writeFileSync(join(dir, "package.json"), JSON.stringify({ type }));
      const quiet = run();
      assert.equal(quiet.status, 0, quiet.stderr);
      assert.equal(quiet.stderr, "", type);
      const loud = run({ DEBUG: "cracktro:*" });
      assert.equal(loud.status, 0, loud.stderr);
      assert.match(loud.stderr, /^cracktro:t hi there \+0ms\n$/, type);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
