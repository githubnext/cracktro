import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { audits, dimensions, optimize, verify } from "./experiment.mjs";

async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), "cracktro-experiment-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = {
    ledger: join(dir, "ledger.jsonl"), protocol: { task: "predict" }, sealed: "bank",
    baseline: { revision: "base", url: "base" }, metric: "usability", margin: 0.1, target: 1,
    budget: { iterations: 3, sessions: 100, units: 100, milliseconds: 5000, patience: 1 },
  };
  const host = {
    agents: "fixture", cost: () => 1,
    async run(role, input) {
      const { revision, url } = input;
      if (audits.includes(role))
        return { revision, pass: revision !== "structural" || role !== "fidelity", evidence: "log" };
      if (role === "playtester") {
        assert.deepEqual(Object.keys(input).sort(), ["profile", "protocol", "url"]);
        assert.notEqual(url, "structural");
        return { session: url + input.profile, trace: "capture", observations: [] };
      }
      if (role === "assess") return { assisted: 1, comprehension: 0.75, transfer: 0.5, reasoning: 1 };
      if (role === "aggregate") {
        const scores = Object.fromEntries(dimensions.map(key => [key, 1]));
        if (revision === "base") scores.usability = 0.5;
        return { scores, findings: ["ambiguous label"] };
      }
      if (role === "propose") return { level: "slide", change: input.lens };
      if (role === "modify") return { revision: input.proposal.change, url: input.proposal.change };
      assert.fail(role);
    },
  };
  return { config, host };
}

test("retain only a verified improvement and log the scientifically invalid alternative", async t => {
  const { config, host } = await setup(t);
  const { best, stop } = await optimize(config, host);
  assert.equal(stop, "target");
  assert.equal(best.revision, "minimal");
  assert.equal(best.scores.transfer, 0.5);
  const log = (await readFile(config.ledger, "utf8")).trim().split("\n").map(JSON.parse);
  assert.deepEqual(log.filter(row => row.decision).map(row => row.decision), ["baseline", "improved", "blocked"]);
  assert.doesNotMatch(JSON.stringify(log), /bank/);
});

test("regression in a separate dimension vetoes a gain and triggers plateau stop", async t => {
  const { config, host } = await setup(t);
  const run = host.run;
  host.run = async (role, input) => {
    const output = await run(role, input);
    if (role === "aggregate" && input.revision === "minimal") output.scores.coverage = 0.25;
    return output;
  };
  const result = await optimize(config, host);
  assert.equal(result.stop, "plateau");
  assert.equal(result.best.revision, "base");
  assert.match(await readFile(config.ledger, "utf8"), /"regression"/);
});

test("parallel dispatch respects reservations and rejects stale reports", async t => {
  const { config, host } = await setup(t);
  config.budget.units = 3;
  host.cost = () => 2;
  const result = await optimize(config, host);
  assert.equal(result.stop, "budget");
  assert.equal(result.used.sessions, 1);
  assert.equal(result.best, undefined);
  await assert.rejects(verify("new", () => ({ revision: "old", pass: true, evidence: "log" })), /stale/);
});

test("reserve nested producer sessions before editing either variant", async t => {
  const { config, host } = await setup(t);
  config.budget.sessions = 18;
  host.sessionCount = role => role === "modify" ? 3 : 1;
  const result = await optimize(config, host);
  assert.equal(result.stop, "budget");
  assert.equal(result.used.sessions, 17);
  assert.equal(result.best.revision, "base");
});

test("deadline cancels the host job without retaining an unverified revision", async t => {
  const { config, host } = await setup(t);
  config.budget.milliseconds = 30;
  host.run = (role, input, { signal }) => new Promise(resolve => {
    const timer = setTimeout(resolve, 1000);
    signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  });
  const result = await optimize(config, host);
  assert.equal(result.stop, "budget");
  assert.equal(result.best, undefined);
});
