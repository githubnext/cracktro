import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { RIG_PIN, bootstrap, checkInstall, checkProbe } from "./setup.mjs";

function rigRoot(t, { pin = RIG_PIN, sdk = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "rig-bootstrap-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, ".agents/skills/rig");
  for (const path of ["eslint", "node_modules/@types/node", "node_modules/@microsoft/copilot-sdk", "node_modules/typescript/bin"]) {
    mkdirSync(join(root, path), { recursive: true });
  }
  writeFileSync(join(root, "SKILL.md"), `---\nmetadata:\n    github-pinned: ${pin}\nname: rig\n---\n`);
  for (const file of ["rig.ts", "eslint/lint.js", "node_modules/@types/node/package.json", "node_modules/typescript/bin/tsc"]) {
    writeFileSync(join(root, file), "");
  }
  if (sdk) writeFileSync(join(root, "node_modules/@microsoft/copilot-sdk/package.json"), "{}");
  const work = join(dir, "work");
  mkdirSync(work);
  return { root, work };
}

function deps(work, { models = { status: 0 }, probe = { status: 0, stdout: '{"ready":["A","B"]}\n' } } = {}) {
  const calls = [];
  return {
    calls,
    fingerprint: () => "f".repeat(64),
    createScratch: () => work,
    run: (_command, args) => {
      calls.push(args.join(" "));
      if (args[0] === "rig/models.mjs") {
        if (models.status === 0) writeFileSync(join(work, "env.sh"), "# BLOCKED: no compatible model for Theme designer\nexport CRACKTRO_RIG_LAYOUT_SCOUT=probe-model\n");
        return { stdout: "", stderr: "", ...models };
      }
      return { stderr: "", ...probe };
    },
  };
}

test("bootstrap reports missing SDK and incompatible Rig without installing", t => {
  const missing = rigRoot(t, { sdk: false });
  assert.throws(() => checkInstall(missing.root), /copilot-sdk/);
  assert.equal(bootstrap({ root: missing.root }).status, "missing-dependencies");
  const old = rigRoot(t, { pin: "v0.1.9" });
  const report = bootstrap({ root: old.root });
  assert.equal(report.status, "incompatible-rig");
  assert.match(report.error, /v0\.1\.9/);
  assert.equal(bootstrap({ root: join(old.root, "absent") }).status, "missing-install");
});

test("bootstrap discovers models once, probes through the guard and stamps the scratch", t => {
  const { root, work } = rigRoot(t);
  const d = deps(work);
  const report = bootstrap({ root, env: {} }, d);
  assert.equal(report.status, "ready", report.error);
  assert.deepEqual(report.probeRoute, { model: "probe-model", targetEffort: "low" });
  assert.ok(Number.isInteger(report.probeElapsedMs) && report.probeElapsedMs >= 0);
  assert.deepEqual(d.calls, ["rig/models.mjs", "--import ./readonly.mjs node_modules/rig/run.ts rig/ready.ts --server"]);
  assert.deepEqual(report.blockedRoles, ["no compatible model for Theme designer"]);
  assert.equal(report.attempts, 1);
  assert.equal(JSON.parse(readFileSync(join(work, "bootstrap.json"), "utf8")).fingerprint, "f".repeat(64));

  const again = bootstrap({ root, work, env: {} }, { ...d, run: () => assert.fail("reuse must not run inference") });
  assert.equal(again.status, "ready");
  assert.equal(again.reused, true);
  assert.equal(again.attempts, 0);
  assert.equal(again.probeElapsedMs, 0);
  const changed = bootstrap({ root, work }, { ...d, fingerprint: () => "e".repeat(64) });
  assert.equal(changed.status, "stale-bootstrap");
});

test("bootstrap blocks on missing model routes, early probes and wrong answers", t => {
  const a = rigRoot(t);
  const models = bootstrap({ root: a.root, env: {} }, deps(a.work, { models: { status: 1, stderr: "No compatible Rig models advertised\n" } }));
  assert.equal(models.status, "models-unavailable");
  assert.equal(models.probe, "unknown");

  const b = rigRoot(t);
  assert.equal(bootstrap({ root: b.root, work: b.work }, deps(b.work)).status, "probe-before-setup");
  writeFileSync(join(b.work, "env.sh"), "export CRACKTRO_RIG_EDITOR=other\n");
  const noScout = deps(b.work);
  assert.equal(bootstrap({ root: b.root }, noScout).status, "models-unavailable");
  assert.deepEqual(noScout.calls, []);

  const c = rigRoot(t);
  const wrong = bootstrap({ root: c.root, env: { COPILOT_SDK_URI: "tcp://x" } }, deps(c.work, { probe: { status: 0, stdout: '{"ready":["A","B","C"]}' } }));
  assert.equal(wrong.status, "probe-mismatch");

  const d = rigRoot(t);
  const failed = bootstrap({ root: d.root, env: {} }, deps(d.work, { probe: { status: 1, stdout: "", stderr: "auth expired\n" } }));
  assert.equal(failed.status, "inference-failed");
  assert.match(failed.error, /auth expired/);
  assert.equal(checkProbe("noise\n{\"ready\":[\"A\",\"B\"]}\n"), true);
  assert.equal(checkProbe("not json"), false);
});
