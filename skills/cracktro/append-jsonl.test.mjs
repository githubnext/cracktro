import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { appendJsonLine } from "./append-jsonl.mjs";

test("journal preserves prior bytes and refuses to append to a torn record", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-journal-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "trial.jsonl");
  const prior = '{ "stage": "setup" }\n';
  writeFileSync(file, prior);
  const cli = fileURLToPath(new URL("./append-jsonl.mjs", import.meta.url));
  execFileSync(process.execPath, [cli, file], { input: JSON.stringify({ note: "a\nb" }, null, 2) });
  assert.equal(readFileSync(file, "utf8"), prior + '{"note":"a\\nb"}\n');
  const interrupted = prior + '{"stage":';
  writeFileSync(file, interrupted);
  assert.throws(() => appendJsonLine(file, { stage: "review" }), /Unterminated/);
  assert.equal(readFileSync(file, "utf8"), interrupted);
});
