import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkResult } from "./check-result.mjs";

test("verify a scalar zero without treating an empty or missing dataset as zero", () => {
  assert.deepEqual(checkResult({ value: [{ Count: 0 }] }, ["Count"], 1), { rows: 1 });
  assert.throws(() => checkResult({ value: [] }, ["Count"]), /Empty Kusto dataset/);
  assert.throws(() => checkResult("Operation completed successfully", ["Count"]), /Missing Kusto dataset/);
  assert.throws(() => checkResult({ value: [{ Count: 0 }], error: {} }, ["Count"]), /contains an error/);
});

test("check every row against the expected columns and enforce the row budget", () => {
  const result = { value: [{ Kind: "A", Count: 2 }, { Kind: "B", Count: 1 }] };
  assert.deepEqual(checkResult(result, ["Kind", "Count"], 2), { rows: 2 });
  assert.throws(() => checkResult(result, ["Count"], 1), /exceeds the expected row limit/);
  assert.throws(() => checkResult(result, ["Count"], 1001), /max rows/);
  assert.throws(() => checkResult({ value: [...result.value, { Kind: "C" }] }, ["Count"]), /row 3/);
});

test("CLI emits only a row count and fails safely on a status-only response", t => {
  const folder = mkdtempSync(join(tmpdir(), "cracktro-adx-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const path = join(folder, "result.json");
  const script = fileURLToPath(new URL("./check-result.mjs", import.meta.url));
  const run = () => execFileSync(process.execPath, [script, path, "--column", "Events", "--max-rows", "2"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  writeFileSync(path, '{"value":[{"Events":4},{"Events":92}]}');
  assert.deepEqual(JSON.parse(run()), { rows: 2 });
  writeFileSync(path, "Operation completed successfully: opaque payload");
  assert.throws(run, { status: 1, stdout: "", stderr: "Kusto result is not valid JSON\n" });
});
