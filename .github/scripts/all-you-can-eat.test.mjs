import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(new URL("../workflows/all-you-can-eat.lock.yml", import.meta.url), "utf8");

test("scheduled eval checks for an open draft by workflow identity", () => {
  const cron = workflow.match(/^  schedule:\s*\n    - cron: "([^"]+)"/m)?.[1];
  assert.match(cron ?? "", /^(?:[0-9]|[12][0-9])\/30 \* \* \* \*$/);
  const openPrQuery = workflow.match(/^\s+GH_AW_SKIP_QUERY: (".*")$/m)?.[1];
  assert.equal(JSON.parse(openPrQuery), 'is:pr is:open "gh-aw-workflow-id: all-you-can-eat" in:body');
  assert.match(workflow, /^  pre_activation:\s*\n[^\n]*\n(?:[^\n]+\n)*?    if: github.ref_name == github.event.repository.default_branch$/m);
});

test("eval can publish only a bounded draft patch and reports blockers without issues", () => {
  const config = workflow.match(/^\s+GH_AW_SAFE_OUTPUTS_CONFIG: (".*")$/m)?.[1];
  const { create_pull_request: pr } = JSON.parse(JSON.parse(config));
  assert.equal(pr.max, 1);
  assert.equal(pr.draft, true);
  assert.equal(pr.expires, 168);
  assert.equal(pr.fallback_as_issue, false);
  assert.deepEqual(pr.allowed_files, ["skills/cracktro/**"]);
  assert.match(workflow, /GH_AW_REPORT_INCOMPLETE_CREATE_ISSUE: "false"/);
});
