import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { audits, dimensions, optimize, runChild, verify } from "./experiment.mjs";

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
      if (role === "liveness") {
        const pass = revision !== "structural";
        return { revision, pass, evidence: "motion extract", liveness: { complete: true, pass, chartFailures: [] } };
      }
      if (audits.includes(role))
        return { revision, pass: true, evidence: "log" };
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

test("retain only a verified improvement and block a quiet variant before playtest", async t => {
  const { config, host } = await setup(t);
  const { best, stop } = await optimize(config, host);
  assert.equal(stop, "target");
  assert.equal(best.revision, "minimal");
  assert.equal(best.scores.transfer, 0.5);
  const log = (await readFile(config.ledger, "utf8")).trim().split("\n").map(JSON.parse);
  assert.deepEqual(log.filter(row => row.decision).map(row => row.decision), ["baseline", "improved", "blocked"]);
  assert.doesNotMatch(JSON.stringify(log), /bank/);
  assert.equal(log.find(row => row.decision === "blocked").result.reports.liveness.pass, false);
});

test("unmapped jobs and new proposal lenses cannot silently inherit a model", () => {
  const launch = () => assert.fail("unexpected dispatch");
  assert.throws(() => runChild(launch, "new-job", {}), /Missing child model route: new-job/);
  assert.throws(() => runChild(launch, "propose", { lens: "new" }), /Missing child model route: propose:new/);
});

test("reserve and launch the large model only for structural story planning", async t => {
  const { config, host } = await setup(t);
  const run = host.run;
  const launches = [];
  host.cost = (role, input, { modelHint }) => modelHint.tier === "large" ? 5 : 1;
  host.run = (role, input, { modelHint, units }) => {
    assert.equal(modelHint.reasoning_effort, "high");
    assert.equal(units, modelHint.tier === "large" ? 5 : 1);
    if (modelHint.tier === "large") launches.push([role, input.lens]);
    else assert.equal(modelHint.tier, "small");
    return run(role, input);
  };
  await optimize(config, host);
  assert.deepEqual(launches, [["propose", "structural"]]);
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

test("liveness audit cannot pass without a complete passing verdict", async () => {
  for (const liveness of [
    undefined, { complete: false, pass: false, chartFailures: [] }, { complete: true, pass: false, chartFailures: [] },
    { complete: true, pass: true }, { complete: true, pass: true, chartFailures: [{ id: "chart", reason: "static" }] },
  ]) {
    await assert.rejects(verify("head", role => ({
      revision: "head", pass: true, evidence: "log", ...(role === "liveness" && { liveness }),
    })), /liveness verdict/);
  }
});

test("paper interaction audit fails zero-operable-control decks without a dossier exception", async () => {
  const audit = (pass, operableControls, exceptionApplied) => role => ({
    revision: "head", pass, evidence: "rendered control audit",
    ...(role === "interaction" && { operableControls, exceptionApplied }),
    ...(role === "liveness" && { liveness: { complete: true, pass: true, chartFailures: [] } }),
  });
  const noException = { interactionException: null };
  const failed = await verify("head", audit(false, 0, false), { interaction: noException });
  assert.equal(failed.interaction.pass, false);
  await assert.rejects(verify("head", audit(true, 0, false), { interaction: noException }),
    /paper interaction audit/);
  const exception = { interactionException: { reason: "Recording only", disclosure: "Explained on slide 2" } };
  const excepted = await verify("head", audit(true, 0, true), { interaction: exception });
  assert.equal(excepted.interaction.pass, true);
  assert.equal((await verify("head", audit(true, 2, false), { interaction: noException })).interaction.pass, true);
});

test("reserve nested producer sessions before editing either variant", async t => {
  const { config, host } = await setup(t);
  config.budget.sessions = 18;
  host.sessionCount = role => role === "modify" ? 3 : 1;
  const result = await optimize(config, host);
  assert.equal(result.stop, "budget");
  assert.equal(result.used.sessions, 18);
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

async function adventureTrial(t, change = evidence => evidence) {
  const { config, host } = await setup(t);
  config.metric = "verifiedDiscovery";
  config.adventure = { pin: "inventory-v1", channel: "human" };
  const run = host.run;
  host.run = async (role, input) => {
    if (role !== "assess") assert.doesNotMatch(JSON.stringify(input), /bank/);
    if (role === "propose") assert.doesNotMatch(JSON.stringify(input), /private|capture/);
    const output = await run(role, input);
    if (role === "playtester") output.observations.push("private");
    if (role === "assess") output.key = "bank";
    if (role === "aggregate") {
      assert.deepEqual(input.adventure, config.adventure);
      output.findings.push("private");
      output.scores.extra = "private";
      output.scores.verifiedDiscovery = 1;
      output.adventure = change({
        ...input.adventure, revision: input.revision, independent: true, consent: true, comparable: true,
        coverage: 0.8, roleFitness: 0.9, verifiedDiscovery: input.revision === "base" ? 0.5 : 1,
        uncertainty: 0, notes: "private",
      });
    }
    return output;
  };
  return { config, host };
}

test("discovery accepts a decimal margin exactly but not a smaller gain", async t => {
  for (const value of [0.7, 0.69999]) {
    const { config, host } = await adventureTrial(t, e => ({
      ...e, verifiedDiscovery: e.revision === "base" ? 0.6 : value,
    }));
    config.budget.iterations = 1;
    assert.equal((await optimize(config, host)).best.revision, value === 0.7 ? "minimal" : "base");
  }
});

test("discovery uses cleared independent measures and preserves the audit veto", async t => {
  const { config, host } = await adventureTrial(t);
  const { best, stop } = await optimize(config, host);
  assert.equal(stop, "target");
  assert.equal(best.revision, "minimal");
  assert.equal(best.adventure.verifiedDiscovery, 1);
  const ledger = await readFile(config.ledger, "utf8");
  assert.match(ledger, /"blocked"/);
  assert.doesNotMatch(ledger + JSON.stringify(best), /private|capture|bank/);
});

test("unverified, noisy or regressing adventure outcomes retain the parent", async t => {
  for (const [patch, decision] of [
    [null, "missing"], [{ verifiedDiscovery: undefined }, "missing"],
    [{ verifiedDiscovery: 0 }, "regression"], [{ roleFitness: 0.8 }, "regression"],
    [{ coverage: 0.7 }, "regression"], [{ uncertainty: 0.5 }, "uncertain"],
    [{ uncertainty: 0.45 }, "plateau"], [{ verifiedDiscovery: 0.5, engineCount: 100 }, "plateau"],
    [{ pin: "other" }, "incomparable"], [{ revision: "base" }, "incomparable"],
    [{ channel: "synthetic" }, "incomparable"], [{ independent: false }, "incomparable"],
    [{ consent: false }, "incomparable"], [{ comparable: false }, "incomparable"],
    [{ uncertainty: -1 }, "incomparable"], [{ verifiedDiscovery: NaN }, "incomparable"],
  ]) {
    const { config, host } = await adventureTrial(t, evidence =>
      evidence.revision === "base" ? evidence : patch && { ...evidence, ...patch });
    const { best, stop } = await optimize(config, host);
    assert.equal(stop, "plateau");
    assert.equal(best.revision, "base");
    const rows = (await readFile(config.ledger, "utf8")).trim().split("\n").map(JSON.parse);
    assert.equal(rows.find(row => row.result?.revision === "minimal").decision, decision);
  }
});

test("adventure rejects proxy objectives and missing baseline evidence before proposing", async t => {
  const { config, host } = await adventureTrial(t, () => undefined);
  await assert.rejects(optimize({ ...config, metric: "engagement" }, host), /Invalid experiment/);
  await assert.rejects(optimize({ ...config, adventure: { pin: " ", channel: "human" } }, host), /Invalid experiment/);
  await assert.rejects(optimize(config, host), /Baseline adventure evidence: missing/);
  assert.doesNotMatch(await readFile(config.ledger, "utf8"), /propose|retained/);
});

test("synthetic discovery compares both interval bounds and uses the lower bound for target", async t => {
  const { config, host } = await adventureTrial(t, evidence => ({
    ...evidence, consent: undefined, uncertainty: evidence.revision === "base" ? 0.25 : 0.1,
  }));
  config.adventure.channel = "synthetic";
  config.budget.iterations = 1;
  config.margin = 0.2;
  const result = await optimize(config, host);
  assert.equal(result.best.revision, "base");
  assert.equal(result.stop, "plateau");
  config.ledger += ".second";
  config.margin = 0.1;
  const repeat = await optimize(config, host);
  assert.equal(repeat.best.revision, "minimal");
  assert.equal(repeat.stop, "iterations");
});

test("an incomplete sibling round rolls back even a qualifying discovery gain", async t => {
  const { config, host } = await adventureTrial(t);
  config.budget.sessions = 35;
  const { best, stop } = await optimize(config, host);
  assert.equal(stop, "budget");
  assert.equal(best.revision, "base");
  assert.match(await readFile(config.ledger, "utf8"), /"improved"/);
});
