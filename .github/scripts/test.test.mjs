import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./test.sh", import.meta.url));

test("DOM lint skips only installation failures", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-dom-lint-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const check = fileURLToPath(new URL("./dom-lint/check.sh", import.meta.url));
  writeFileSync(join(dir, "npm"), '#!/bin/sh\necho "$1"\nif [ "$1" = "$FAIL" ]; then exit 7; fi\n', { mode: 0o755 });
  for (const [fail, status, calls] of [
    ["ci", 0, "ci"], ["test", 7, "ci\ntest"], ["run", 7, "ci\ntest\nrun"], ["", 0, "ci\ntest\nrun"],
  ]) {
    const result = spawnSync("sh", [check], {
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, FAIL: fail }, encoding: "utf8",
    });
    assert.equal(result.status, status);
    assert.equal(result.stdout.trim(), calls);
    assert.equal(result.stderr.includes("Skipping DOM lint"), fail === "ci");
  }
});

test("fast CI and main-only performance tests use separate workflows", () => {
  const ci = readFileSync(new URL("../workflows/ci.yml", import.meta.url), "utf8");
  const perf = readFileSync(new URL("../workflows/cp.yml", import.meta.url), "utf8");
  assert.match(ci, /^  pull_request:\s*$/m);
  assert.match(ci, /^  push:\n    branches: \[main\]$/m);
  assert.match(ci, /run: sh \.github\/scripts\/test\.sh fast/);
  assert.doesNotMatch(ci, /run: sh \.github\/scripts\/test\.sh perf/);
  assert.match(perf, /^  push:\n    branches: \[main\]$/m);
  assert.doesNotMatch(perf, /^  pull_request(?:_target)?:/m);
  assert.match(perf, /^    if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'$/m);
  assert.match(perf, /run: sh \.github\/scripts\/test\.sh perf/);
});

test("daily deck refresh prepares history and the Chromium sandbox", () => {
  const workflow = readFileSync(new URL("../workflows/daily-cracktro-deck-refresh.md", import.meta.url), "utf8");
  const lock = readFileSync(new URL("../workflows/daily-cracktro-deck-refresh.lock.yml", import.meta.url), "utf8");
  assert.match(workflow, /^checkout:\n  fetch-depth: 0$/m);
  assert.match(workflow, /run: sudo sysctl -w kernel\.apparmor_restrict_unprivileged_userns=0/);
  assert.match(workflow, /sh \.github\/scripts\/test\.sh fast/);
  assert.match(workflow, /Repo memory\s+is persisted by a later workflow job/);
  assert.match(lock, /name: Checkout repository \(gh-aw default\)[\s\S]*?persist-credentials: false\n          fetch-depth: 0/);
  assert.match(lock, /name: Allow Chromium sandbox\n        run: sudo sysctl -w kernel\.apparmor_restrict_unprivileged_userns=0[\s\S]*?name: Configure Git credentials/);
});

test("daily deck refresh permits standalone validation commands", () => {
  const workflow = readFileSync(new URL("../workflows/daily-cracktro-deck-refresh.md", import.meta.url), "utf8");
  const lock = readFileSync(new URL("../workflows/daily-cracktro-deck-refresh.lock.yml", import.meta.url), "utf8");
  const policy = JSON.parse(lock.match(/GH_AW_PI_TOOL_POLICY: '([^']+)'/)[1]);
  for (const command of ["node --test:*", "node --check:*", "node skills/cracktro/scaffold.mjs:*", "sh .github/scripts/test.sh fast"]) {
    assert.ok(workflow.includes(`    - "${command}"`), `workflow must allow ${command}`);
    assert.ok(policy.bash.includes(command), `compiled policy must allow ${command}`);
  }
  assert.match(workflow, /each as a standalone command; all four are allowed/);
  assert.match(workflow, /denied compound command does not mean these are blocked; rerun them alone first/);
});

test("loop validation runs core tests without scaffolding and reports failures", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-loop-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const skill = join(dir, "skills/cracktro");
  mkdirSync(join(skill, "build"), { recursive: true });
  mkdirSync(join(skill, "engine"));
  writeFileSync(join(skill, "scaffold.mjs"), 'throw new Error("unexpected scaffold");');
  const failingTest = name => `import { test } from "node:test"; test("${name}", () => { throw new Error("${name}"); });`;
  writeFileSync(join(skill, "build/unrelated.test.mjs"), failingTest("unexpected unrelated test"));

  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = () => spawnSync("sh", [script, "loop"], { cwd: dir, env, encoding: "utf8" });
  const selected = ["build/build", "engine/runtime", "engine/lazy-engine"];
  for (const file of selected) {
    writeFileSync(join(skill, `${file}.test.mjs`), 'import { test } from "node:test"; test("passes", () => {});');
  }
  const success = run();
  assert.equal(success.status, 0, success.stdout + success.stderr);
  assert.match(success.stdout, /^\.\.\.\s*$/);

  writeFileSync(join(skill, "engine/runtime.test.mjs"), failingTest("core regression"));
  const failure = run();
  assert.equal(failure.status, 1, failure.stdout + failure.stderr);
  assert.match(failure.stdout + failure.stderr, /core regression/);
});

test("CI test runner selects suites, generates the demo, and propagates failures", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-ci-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "skills/cracktro/perf"), { recursive: true });
  mkdirSync(join(dir, "skills/cracktro/build"), { recursive: true });
  mkdirSync(join(dir, "skills/cracktro/engine"), { recursive: true });
  mkdirSync(join(dir, ".github/scripts"), { recursive: true });
  writeFileSync(join(dir, "skills/cracktro/scaffold.mjs"), 'import { writeFileSync } from "node:fs"; writeFileSync("demo-ready", "");');
  writeFileSync(
    join(dir, "skills/cracktro/perf/perf.mjs"),
    'export const findChrome = () => process.env.FIXTURE_NO_CHROME ? undefined : "/fixture/chrome";'
  );
  const fast = join(dir, "skills/cracktro/build/fixture.test.mjs");
  const workspace = join(dir, "skills/cracktro/workspace.test.mjs");
  writeFileSync(workspace, "");
  const browser = join(dir, "skills/cracktro/build/fixture.browser.test.mjs");
  const bench = join(dir, "skills/cracktro/engine/bench.test.mjs");
  const perf = join(dir, "skills/cracktro/fixture.perf.test.mjs");
  const legacyPerf = join(dir, "skills/cracktro/perf/perf.test.mjs");
  writeFileSync(fast, `
    import { test } from "node:test";
    import { existsSync } from "node:fs";
    import assert from "node:assert/strict";
    test("demo is generated first", () => assert.ok(existsSync("demo-ready")));
    test("@browser integration is skipped", () => { throw new Error("browser failure"); });
    test("@slow timing check is skipped", () => { throw new Error("slow failure"); });
  `);
  writeFileSync(perf, 'import { test } from "node:test"; test("perf failure", () => { throw new Error("perf failure"); });');
  writeFileSync(legacyPerf, 'import { test } from "node:test"; test("legacy perf failure", () => { throw new Error("legacy perf failure"); });');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.FIXTURE_NO_CHROME;
  const run = (args = [], extraEnv = {}) => spawnSync("sh", [script, ...args], { cwd: dir, env: { ...env, ...extraEnv }, encoding: "utf8" });

  const fastSuccess = run();
  assert.equal(fastSuccess.status, 0, fastSuccess.stdout + fastSuccess.stderr);
  assert.doesNotMatch(fastSuccess.stdout, /perf failure|browser failure|slow failure/);

  writeFileSync(browser, "");
  writeFileSync(bench, "");
  writeFileSync(join(dir, "node"), '#!/bin/sh\nprintf "%s\\n" "$*"\n', { mode: 0o755 });
  const isolated = run(["fast"], { PATH: `${dir}:${env.PATH}` });
  assert.equal(isolated.status, 0, isolated.stderr);
  const relative = name => `skills/cracktro/${name}`;
  const [scaffold, parallel, ...extra] = isolated.stdout.trim().split("\n");
  assert.equal(scaffold, relative("scaffold.mjs"));
  assert.equal(parallel, `--test --test-concurrency=4 --test-skip-pattern=@browser|@slow ${relative("build/fixture.test.mjs")} ${relative("workspace.test.mjs")}`);
  assert.deepEqual(extra, []);
  const full = run(["full"], { PATH: `${dir}:${env.PATH}` });
  assert.equal(full.status, 0, full.stderr);
  const [, fullParallel, fullSerial, ...fullExtra] = full.stdout.trim().split("\n");
  assert.deepEqual(fullParallel.split(" ").slice(1).sort(), [relative("build/fixture.test.mjs"), relative("workspace.test.mjs")]);
  assert.deepEqual(fullSerial.split(" ").slice(0, 2), ["--test", "--test-concurrency=1"]);
  assert.deepEqual(fullSerial.split(" ").slice(2).sort(), [
    relative("build/fixture.browser.test.mjs"), relative("engine/bench.test.mjs"),
  ]);
  assert.deepEqual(fullExtra, []);
  writeFileSync(browser, 'import { test } from "node:test"; test("browser failure", () => { throw new Error("browser failure"); });');
  const browserFailure = run(["fast"]);
  assert.equal(browserFailure.status, 0, browserFailure.stdout + browserFailure.stderr);
  assert.doesNotMatch(browserFailure.stdout, /browser failure/);
  const fullBrowserFailure = run(["full"]);
  assert.notEqual(fullBrowserFailure.status, 0);
  assert.match(fullBrowserFailure.stdout, /browser failure/);

  writeFileSync(fast, 'import { test } from "node:test"; test("fast failure", () => { throw new Error("fast failure"); });');
  writeFileSync(perf, `
    import { test } from "node:test";
    import { existsSync, writeFileSync } from "node:fs";
    import assert from "node:assert/strict";
    test("perf runs after the demo is generated", () => {
      assert.ok(existsSync("demo-ready"));
      writeFileSync("perf-ran", "");
    });
  `);
  writeFileSync(legacyPerf, `
    import { test } from "node:test";
    import { writeFileSync } from "node:fs";
    test("legacy perf file runs", () => writeFileSync("legacy-perf-ran", ""));
  `);
  const perfSuccess = run(["perf"]);
  assert.equal(perfSuccess.status, 0, perfSuccess.stdout + perfSuccess.stderr);
  assert.ok(existsSync(join(dir, "perf-ran")));
  assert.ok(existsSync(join(dir, "legacy-perf-ran")));
  assert.doesNotMatch(perfSuccess.stdout, /fast failure|browser failure|bench\.test\.mjs/);

  const fastFailure = run(["fast"]);
  assert.notEqual(fastFailure.status, 0);
  assert.match(fastFailure.stdout, /fast failure/);

  writeFileSync(perf, 'import { test } from "node:test"; test("perf failure", () => { throw new Error("perf failure"); });');
  const perfFailure = run(["perf"]);
  assert.notEqual(perfFailure.status, 0);
  assert.match(perfFailure.stdout, /perf failure/);

  const noChrome = run(["perf"], { FIXTURE_NO_CHROME: "1" });
  assert.notEqual(noChrome.status, 0);
  assert.match(noChrome.stderr, /require Chrome or Chromium/);

  rmSync(perf);
  rmSync(legacyPerf);
  const noPerfTests = run(["perf"]);
  assert.notEqual(noPerfTests.status, 0);
  assert.match(noPerfTests.stderr, /No perf test files found/);

  for (const args of [["all"], ["fast", "perf"]]) {
    const invalid = run(args);
    assert.equal(invalid.status, 2);
    assert.match(invalid.stderr, /Usage:/);
  }
});
