import { appendFile } from "node:fs/promises";
import { audits, modelHint } from "./model-routing.mjs";

export { audits };
export const profiles = ["novice", "practitioner", "researcher", "explorer"];
export const dimensions = ["coverage", "coherence", "progression", "comprehension", "transfer",
  "usability", "engagement", "accessibility", "reproducibility"];

// Keep routing out of the child input, especially the blind playtest protocol.
export function runChild(run, role, input) {
  return run(role, input, { modelHint: modelHint(role, input) });
}

export async function batch(items, width, visit) {
  const results = [];
  for (let i = 0; i < items.length; i += width) {
    const group = await Promise.allSettled(items.slice(i, i + width).map((item, j) => visit(item, i + j)));
    const failed = group.find(r => r.status === "rejected");
    if (failed) throw failed.reason;
    results.push(...group.map(r => r.value));
  }
  return results;
}

export async function verify(revision, run, { interaction } = {}) {
  if (!revision) throw new Error("Missing revision");
  const reports = await batch(audits, 2, role => runChild(run, role, {
    revision, ...(role === "interaction" && interaction && { paper: interaction }),
  }));
  return Object.fromEntries(reports.map((report, i) => {
    if (report?.revision !== revision || !report.evidence || typeof report.pass !== "boolean")
      throw new Error(`Missing or stale ${audits[i]} report`);
    if (audits[i] === "interaction" && interaction) {
      const { operableControls, exceptionApplied } = report;
      const hasException = typeof interaction.interactionException?.reason === "string" &&
        interaction.interactionException.reason.trim() !== "" &&
        typeof interaction.interactionException.disclosure === "string" &&
        interaction.interactionException.disclosure.trim() !== "";
      if (!Number.isSafeInteger(operableControls) || operableControls < 0 ||
          typeof exceptionApplied !== "boolean" ||
          exceptionApplied !== (operableControls === 0 && hasException) ||
          (operableControls === 0 && !hasException && report.pass))
        throw new Error("Missing or inconsistent paper interaction audit");
    }
    if (audits[i] === "liveness" && (typeof report.liveness?.complete !== "boolean" ||
        typeof report.liveness.pass !== "boolean" || !Array.isArray(report.liveness.chartFailures) ||
        (report.pass && (!report.liveness.complete || !report.liveness.pass || report.liveness.chartFailures.length))))
      throw new Error("Missing or inconsistent liveness verdict");
    return [audits[i], report];
  }));
}

export async function playtest({ url, protocol, sealed }, run, sessions = new Set()) {
  if (!url || !protocol || !sealed) throw new Error("Missing preview, protocol or sealed assessment");
  const visits = await batch(profiles, 2, profile => runChild(run, "playtester", { url, profile, protocol }));
  if (new Set(visits.map(v => v.session)).size !== profiles.length ||
      visits.some(v => typeof v.session !== "string" || !v.session || sessions.has(v.session) ||
        !v.trace || !Array.isArray(v.observations)))
    throw new Error("Require independent rendered visits");
  for (const visit of visits) sessions.add(visit.session);
  // Resume each tester without browser access. Only the grader opens the key.
  return batch(visits, 2, async (visit, index) => {
    const result = await runChild(run, "assess", { session: visit.session, sealed });
    for (const key of ["assisted", "comprehension", "transfer", "reasoning"])
      if (!fraction(result[key])) throw new Error(`Missing or invalid ${key}`);
    return { profile: profiles[index], trace: visit.trace, observations: visit.observations,
      assisted: result.assisted, comprehension: result.comprehension,
      reasoning: result.reasoning, transfer: result.transfer };
  });
}

const fraction = n => Number.isFinite(n) && n >= 0 && n <= 1;

const discovery = "verifiedDiscovery";
const adventureMeasures = ["coverage", "roleFitness", discovery, "uncertainty"];

function validPin({ pin, channel }) {
  return typeof pin === "string" && pin.trim() !== "" && ["synthetic", "human"].includes(channel);
}

function adventureSummary(evidence, revision, plan) {
  if (evidence?.status === "incomparable") return { status: "incomparable" };
  if (!evidence || evidence.status === "missing" || adventureMeasures.some(key => evidence[key] == null))
    return { status: "missing" };
  if (evidence.revision !== revision || evidence.pin !== plan.pin || evidence.channel !== plan.channel ||
      evidence.independent !== true || evidence.comparable !== true ||
      (plan.channel === "human" && evidence.consent !== true) ||
      !adventureMeasures.every(key => fraction(evidence[key]))) return { status: "incomparable" };
  // Only release cleared aggregate measures, never the grader's supporting records.
  const { coverage, roleFitness, verifiedDiscovery, uncertainty } = evidence;
  return { revision, pin: plan.pin, channel: plan.channel, independent: true, comparable: true,
    ...(plan.channel === "human" && { consent: true }), coverage, roleFitness, verifiedDiscovery, uncertainty };
}

function outcome(result, metric) {
  if (metric !== discovery) return result.scores[metric];
  return Math.max(0, result.adventure.verifiedDiscovery - result.adventure.uncertainty);
}

export function compare(base, variant, metric, margin) {
  if (audits.some(role => variant.reports[role]?.pass !== true)) return "blocked";
  if (metric === discovery) {
    if (!base.adventure) return "missing";
    const a = adventureSummary(base.adventure, base.revision, base.adventure);
    if (a.status) return a.status;
    if (!validPin(a)) return "incomparable";
    const b = adventureSummary(variant.adventure, variant.revision, a);
    if (b.status) return b.status;
    if (b.coverage < a.coverage || b.roleFitness < a.roleFitness ||
        b.verifiedDiscovery < a.verifiedDiscovery) return "regression";
  }
  if (dimensions.some(key => !fraction(variant.scores[key]) || !fraction(base.scores[key])))
    throw new Error("Incomplete evaluation");
  if (dimensions.some(key => variant.scores[key] < base.scores[key])) return "regression";
  const incumbent = metric === discovery
    ? Math.min(1, base.adventure.verifiedDiscovery + base.adventure.uncertainty)
    : base.scores[metric];
  const gain = outcome(variant, metric) - incumbent;
  if (metric === discovery && gain <= 0 && variant.adventure.verifiedDiscovery > base.adventure.verifiedDiscovery)
    return "uncertain";
  return gain > 0 && gain + Number.EPSILON >= margin ? "improved" : "plateau";
}

export async function optimize({ baseline, protocol, sealed, metric, margin, target, budget, ledger, adventure }, host) {
  for (const key of ["iterations", "sessions", "milliseconds", "units", "patience"])
    if (!Number.isSafeInteger(budget[key]) || budget[key] < 1) throw new Error(`Invalid budget: ${key}`);
  const plan = adventure === undefined ? undefined : { pin: adventure?.pin, channel: adventure?.channel };
  if (!(plan ? validPin(plan) && metric === discovery : dimensions.includes(metric)) ||
      !fraction(margin) || !fraction(target) || !protocol || !sealed)
    throw new Error("Invalid experiment protocol");
  if (budget.milliseconds > 2147483647) throw new Error("Timeout exceeds timer range");
  const signal = AbortSignal.timeout(budget.milliseconds);
  const sessions = new Set();
  const revisions = new Set();
  const used = { sessions: 0, units: 0, iterations: 0 };
  const log = entry => appendFile(ledger, JSON.stringify({ ...entry, used }) + "\n", { mode: 0o600 });
  const exhausted = new Error("budget");
  const run = async (role, input, { modelHint }) => {
    const units = host.cost(role, input, { modelHint });
    const count = host.sessionCount ? host.sessionCount(role, input) : 1;
    if (![units, count].every(n => Number.isSafeInteger(n) && n > 0))
      throw new Error(`Invalid reservation: ${role}`);
    if (signal.aborted || used.sessions + count > budget.sessions || used.units + units > budget.units)
      throw exhausted;
    used.sessions += count;
    used.units += units;
    await log({ role, units, count });
    signal.throwIfAborted();
    let cancel;
    const deadline = new Promise((_, reject) => {
      cancel = () => reject(exhausted);
      signal.addEventListener("abort", cancel, { once: true });
    });
    try {
      return await Promise.race([host.run(role, structuredClone(input), { signal, units, count, modelHint }), deadline]);
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  };
  const evaluate = async candidate => {
    const { revision, url } = candidate;
    if (revisions.has(revision)) throw new Error(`Repeated revision: ${revision}`);
    revisions.add(revision);
    const auditsResult = await verify(revision, run);
    const reports = plan ? Object.fromEntries(audits.map(role => [role, { pass: auditsResult[role].pass }])) : auditsResult;
    if (audits.some(role => !reports[role].pass)) return { revision, reports };
    const visits = await playtest({ url, protocol, sealed }, run, sessions);
    const aggregate = await runChild(run, "aggregate", { revision, reports: auditsResult, visits, protocol,
      ...(plan && { adventure: { ...plan } }) });
    const { scores, findings } = aggregate;
    if (!Array.isArray(findings)) throw new Error("Missing prioritized findings");
    for (const key of ["comprehension", "transfer"])
      scores[key] = visits.reduce((sum, v) => sum + v[key], 0) / visits.length;
    if (dimensions.some(key => !fraction(scores[key]))) throw new Error("Incomplete evaluation");
    if (plan) {
      const summary = adventureSummary(aggregate.adventure, revision, plan);
      if (summary.status) return { revision, reports, adventure: summary };
      const measured = Object.fromEntries(dimensions.map(key => [key, scores[key]]));
      return { revision, reports, scores: measured, adventure: summary };
    }
    return { revision, reports, visits, scores, findings };
  };
  let best, stale = 0, stop = "iterations";
  if (!host.agents) throw new Error("Missing agent configuration");
  await log({ baseline: baseline.revision, protocol, metric, margin, target, budget, agents: host.agents, adventure: plan });
  try {
    best = await evaluate(baseline);
    await log({ decision: "baseline", result: best });
    if (best.adventure?.status) throw new Error(`Baseline adventure evidence: ${best.adventure.status}`);
    if (!best.scores) throw new Error("Baseline failed verification");
    while (used.iterations < budget.iterations && outcome(best, metric) < target && stale < budget.patience) {
      used.iterations++;
      const parent = best.revision;
      const proposals = await batch(["minimal", "structural"], 2, lens =>
        runChild(run, "propose", { parent, lens, metric, findings: plan ? [best.adventure] : best.findings }));
      let winner = best;
      for (const proposal of proposals) {
        if (!["slide", "band", "deck"].includes(proposal.level) || !proposal.change)
          throw new Error("Unbounded proposal");
        const variant = await runChild(run, "modify", { parent, proposal });
        if (variant.revision === parent) throw new Error("Unchanged variant");
        await log({ parent, proposal: plan ? { level: proposal.level } : proposal, revision: variant.revision });
        const result = await evaluate(variant);
        signal.throwIfAborted();
        const decision = compare(best, result, metric, margin);
        await log({ parent, result, decision });
        if (decision === "improved" && outcome(result, metric) > outcome(winner, metric)) winner = result;
      }
      stale = winner === best ? stale + 1 : 0;
      await log({ parent, retained: winner.revision });
      best = winner;
    }
    if (outcome(best, metric) >= target) stop = "target";
    else if (stale >= budget.patience) stop = "plateau";
  } catch (error) {
    if (error !== exhausted && !(signal.aborted && error === signal.reason)) {
      await log({ stop: "error", retained: best?.scores ? best.revision : undefined });
      throw error;
    }
    stop = "budget";
  }
  await log({ stop, retained: best?.revision });
  return { best, stop, used };
}
