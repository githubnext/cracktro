import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import vm from "node:vm";

import { demoOptions } from "./soundtrack-demos.mjs";

const root = resolve(import.meta.dirname, "../..");

test("demoOptions normalizes default, string, and object path options", () => {
  assert.deepEqual(demoOptions("attention"), {
    path: "demos/attention",
    startsMuted: false,
  });
  assert.deepEqual(demoOptions("Spatial studies", "skills/cracktro/cracktro3d/examples"), {
    path: "skills/cracktro/cracktro3d/examples",
    startsMuted: false,
  });
  assert.deepEqual(demoOptions("sarsop", { path: "demos/sarsop/public", startsMuted: true }), {
    path: "demos/sarsop/public",
    startsMuted: true,
  });
  assert.throws(() => demoOptions("bad", ""), /non-empty/);
  assert.throws(() => demoOptions("bad", 42), /path string or options object/);
});

function extractDemoCalls(source) {
  const calls = [];
  const marker = "\n  await demo(";
  let from = 0;
  while ((from = source.indexOf(marker, from)) !== -1) {
    let i = from + "\n  await ".length;
    const start = i;
    i += "demo".length;
    let depth = 0;
    let quote = "";
    for (; i < source.length; i++) {
      const ch = source[i];
      if (quote) {
        if (ch === "\\") i++;
        else if (ch === quote) quote = "";
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
        continue;
      }
      if (ch === "/" && source[i + 1] === "/") {
        while (i < source.length && source[i] !== "\n") i++;
        continue;
      }
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth === 0) {
          calls.push(source.slice(start, i + 1));
          from = i + 1;
          break;
        }
      }
    }
  }
  return calls;
}

test("every soundtrack-demos.browser.test.mjs demo target resolves to an existing index.html", () => {
  const source = readFileSync(join(import.meta.dirname, "soundtrack-demos.browser.test.mjs"), "utf8");
  const calls = extractDemoCalls(source);
  assert.ok(calls.length >= 15, `expected demo registrations, found ${calls.length}`);

  for (const call of calls) {
    let captured;
    vm.runInNewContext(call, {
      demo(name, _id, _listen, _quietIds, options) {
        captured = { name, ...demoOptions(name, options) };
      },
    });
    const indexPath = join(root, captured.path, "index.html");
    assert.ok(existsSync(indexPath), `${captured.name}: missing ${captured.path}/index.html`);
  }
});
