import { appendFile } from "node:fs/promises";

export const profiles = ["novice", "practitioner", "researcher", "explorer"];
export const audits = ["fidelity", "numbers", "simulation", "story", "interaction", "accessibility"];
export const dimensions = ["coverage", "coherence", "progression", "comprehension", "transfer",
  "usability", "engagement", "accessibility", "reproducibility"];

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

export async function verify(revision, run) {
  if (!revision) throw new Error("Missing revision");
  const reports = await batch(audits, 2, role => run(role, { revision }));
  return Object.fromEntries(reports.map((report, i) => {
    if (report?.revision !== revision || !report.evidence || typeof report.pass !== "boolean")
      throw new Error(`Missing or stale ${audits[i]} report`);
    return [audits[i], report];
  }));
}

export async function playtest({ url, protocol, sealed }, run, sessions = new Set()) {
  if (!url || !protocol || !sealed) throw new Error("Missing preview, protocol or sealed assessment");
  const visits = await batch(profiles, 2, profile => run("playtester", { url, profile, protocol }));
  if (new Set(visits.map(v => v.session)).size !== profiles.length ||
      visits.some(v => typeof v.session !== "string" || !v.session || sessions.has(v.session) ||
        !v.trace || !Array.isArray(v.observations)))
    throw new Error("Require independent rendered visits");
  for (const visit of visits) sessions.add(visit.session);
  // Resume each tester without browser access. Only the grader opens the key.
  return batch(visits, 2, async (visit, index) => {
    const result = await run("assess", { session: visit.session, sealed });
    for (const key of ["assisted", "comprehension", "transfer", "reasoning"])
      if (!fraction(result[key])) throw new Error(`Missing or invalid ${key}`);
    return { profile: profiles[index], trace: visit.trace, observations: visit.observations,
      assisted: result.assisted, comprehension: result.comprehension,
      reasoning: result.reasoning, transfer: result.transfer };
  });
}

const fraction = n => Number.isFinite(n) && n >= 0 && n <= 1;

export function compare(base, variant, metric, margin) {
  if (audits.some(role => variant.reports[role]?.pass !== true)) return "blocked";
  if (dimensions.some(key => !fraction(variant.scores[key]) || !fraction(base.scores[key])))
    throw new Error("Incomplete evaluation");
  if (dimensions.some(key => variant.scores[key] < base.scores[key])) return "regression";
  const gain = variant.scores[metric] - base.scores[metric];
  return gain > 0 && gain >= margin ? "improved" : "plateau";
}

export async function optimize({ baseline, protocol, sealed, metric, margin, target, budget, ledger }, host) {
  for (const key of ["iterations", "sessions", "milliseconds", "units", "patience"])
    if (!Number.isSafeInteger(budget[key]) || budget[key] < 1) throw new Error(`Invalid budget: ${key}`);
  if (!dimensions.includes(metric) || !fraction(margin) || !fraction(target) || !protocol || !sealed)
    throw new Error("Invalid experiment protocol");
  if (budget.milliseconds > 2147483647) throw new Error("Timeout exceeds timer range");
  const signal = AbortSignal.timeout(budget.milliseconds);
  const sessions = new Set();
  const revisions = new Set();
  const used = { sessions: 0, units: 0, iterations: 0 };
  const log = entry => appendFile(ledger, JSON.stringify({ ...entry, used }) + "\n", { mode: 0o600 });
  const exhausted = new Error("budget");
  const run = async (role, input) => {
    const units = host.cost(role, input);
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
      return await Promise.race([host.run(role, structuredClone(input), { signal, units, count }), deadline]);
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  };
  const evaluate = async candidate => {
    const { revision, url } = candidate;
    if (revisions.has(revision)) throw new Error(`Repeated revision: ${revision}`);
    revisions.add(revision);
    const reports = await verify(revision, run);
    if (audits.some(role => !reports[role].pass)) return { revision, reports };
    const visits = await playtest({ url, protocol, sealed }, run, sessions);
    const { scores, findings } = await run("aggregate", { revision, reports, visits, protocol });
    if (!Array.isArray(findings)) throw new Error("Missing prioritized findings");
    for (const key of ["comprehension", "transfer"])
      scores[key] = visits.reduce((sum, v) => sum + v[key], 0) / visits.length;
    if (dimensions.some(key => !fraction(scores[key]))) throw new Error("Incomplete evaluation");
    return { revision, reports, visits, scores, findings };
  };
  let best, stale = 0, stop = "iterations";
  if (!host.agents) throw new Error("Missing agent configuration");
  await log({ baseline: baseline.revision, protocol, metric, margin, target, budget, agents: host.agents });
  try {
    best = await evaluate(baseline);
    await log({ decision: "baseline", result: best });
    if (!best.scores) throw new Error("Baseline failed verification");
    while (used.iterations < budget.iterations && best.scores[metric] < target && stale < budget.patience) {
      used.iterations++;
      const parent = best.revision;
      const proposals = await batch(["minimal", "structural"], 2, lens =>
        run("propose", { parent, lens, metric, findings: best.findings }));
      let winner = best;
      for (const proposal of proposals) {
        if (!["slide", "band", "deck"].includes(proposal.level) || !proposal.change)
          throw new Error("Unbounded proposal");
        const variant = await run("modify", { parent, proposal });
        if (variant.revision === parent) throw new Error("Unchanged variant");
        await log({ parent, proposal, revision: variant.revision });
        const result = await evaluate(variant);
        signal.throwIfAborted();
        const decision = compare(best, result, metric, margin);
        await log({ parent, result, decision });
        if (decision === "improved" && result.scores[metric] > winner.scores[metric]) winner = result;
      }
      stale = winner === best ? stale + 1 : 0;
      await log({ parent, retained: winner.revision });
      best = winner;
    }
    if (best.scores[metric] >= target) stop = "target";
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
