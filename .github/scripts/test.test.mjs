import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./test.sh", import.meta.url));

test("CI test runner generates the demo, skips consumer-only checks and propagates failures", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-ci-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "skills/cracktro"), { recursive: true });
  mkdirSync(join(dir, ".github/scripts"), { recursive: true });
  writeFileSync(join(dir, "skills/cracktro/scaffold.mjs"), 'import { writeFileSync } from "node:fs"; writeFileSync("demo-ready", "");');
  const fixture = join(dir, "skills/cracktro/fixture.test.mjs");
  writeFileSync(fixture, `
    import { test } from "node:test";
    import { existsSync } from "node:fs";
    import assert from "node:assert/strict";
    test("demo is generated first", () => assert.ok(existsSync("demo-ready")));
    test("checking the voice track needs no Python interpreter", () => assert.fail());
    test("encode the exact slide collection in deck order as the runtime decodes it", () => assert.fail());
  `);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = () => spawnSync("sh", [script], { cwd: dir, env, encoding: "utf8" });
  const success = run();
  assert.equal(success.status, 0, success.stdout + success.stderr);

  writeFileSync(fixture, 'import { test } from "node:test"; test("failure", () => { throw new Error("expected failure"); });');
  const failure = run();
  assert.notEqual(failure.status, 0);
  assert.match(failure.stdout, /expected failure/);
});
