// Host owns child creation, private artifact transport and serial Git integration.
// Pass artifact handles, not transcripts or a shared mutable workspace.
import { audits, batch, runChild, verify } from "../story/experiment.mjs";

const text = value => typeof value === "string" && value.trim();
const experimentNeeds = ["estimate", "mechanism-under-load", "policy-comparison", "not-required"];

function checkDesignGate(plan, designs, dossier) {
  if (designs.length !== plan.bands.length) throw new Error("Missing band design");
  for (const [index, band] of plan.bands.entries()) {
    const need = band.experimentNeed;
    if (!need || !experimentNeeds.includes(need.kind) ||
        (need.kind === "not-required" && !text(need.reason)))
      throw new Error(`Missing experiment need for band ${index + 1}`);
    if (need.kind === "not-required") continue;
    const experiment = designs[index]?.experiment;
    if (experiment?.status === "included") {
      if (!text(experiment.prediction) || !text(experiment.observable) ||
          !Array.isArray(experiment.controls) || !experiment.controls.length ||
          experiment.controls.some(control => control?.audienceOperable !== true ||
            !text(control.name) || !text(control.operation)))
        throw new Error(`Incomplete experiment for band ${index + 1}`);
    } else if (experiment?.status === "exception") {
      if (!["simplification", "recording"].includes(experiment.method) ||
          !text(experiment.reason) || experiment.disclosed !== true)
        throw new Error(`Undisclosed experiment exception for band ${index + 1}`);
    } else {
      throw new Error(`Missing experiment or exception for band ${index + 1}`);
    }
  }
  if (dossier.interactionException !== undefined &&
      (!dossier.interactionException || !text(dossier.interactionException.reason) ||
        !text(dossier.interactionException.disclosure)))
    throw new Error("Invalid zero-control interaction exception");
}

export function checkArgument({ questions, claims, evidence }) {
  for (const rows of [questions, claims, evidence]) {
    if (!Array.isArray(rows) || !rows.length || rows.some(row => !text(row.id)) ||
        new Set(rows.map(row => row.id)).size !== rows.length) throw new Error("Invalid argument IDs");
  }
  for (const q of questions) {
    if (!text(q.question) || !claims.some(c => c.question === q.id)) throw new Error(`Unanswered question: ${q.id}`);
  }
  for (const e of evidence) {
    if (![e.reference, e.version, e.locator, e.result, e.limit].every(text) ||
        !["reported", "reproduced", "reanalyzed", "synthetic", "hypothetical"].includes(e.kind) ||
        (["reproduced", "reanalyzed"].includes(e.kind) && ![e.inputs, e.revision, e.run].every(text)) ||
        !claims.some(c => c.support?.includes(e.id) || c.challenge?.includes(e.id)))
      throw new Error(`Invalid or unused evidence: ${e.id}`);
  }
  const byId = new Map(evidence.map(e => [e.id, e]));
  for (const c of claims) {
    if (![c.statement, c.warrant, c.assumptions, c.competitors, c.counterexamples, c.uncertainty,
      c.negative, c.scope, c.implications, c.open].every(text) || !questions.some(q => q.id === c.question) ||
      !Array.isArray(c.support) || !c.support.length || !Array.isArray(c.challenge) ||
      ![...c.support, ...c.challenge].every(id => byId.has(id)) ||
      !c.support.some(id => byId.get(id).kind === c.kind))
      throw new Error(`Unsupported claim: ${c.id}`);
  }
}

export async function author({ source, audience, adventure = false }, { run, select, prepare, integrate }) {
  if (!source || !audience) throw new Error("Require paper and audience");
  const brief = { source, audience };
  const [assessment, paper, repository, data, literature] = await batch(
    ["assessment", "paper", "repository", "data", "literature"], 4, role => runChild(run, role, structuredClone(brief)));
  if (!assessment?.sealed || !assessment.formative) throw new Error("Missing independent assessment");
  if (![paper, repository, data, literature].every(Boolean)) throw new Error("Missing research report");
  const dossier = await runChild(run, "synthesis", { ...brief, paper, repository, data, literature, ...(adventure && { adventure }) });
  if (!dossier) throw new Error("Missing scientific dossier");
  if (adventure) checkArgument(dossier);
  const common = { dossier, audience };
  const arcs = await batch(["mechanism", "counterexample", "consequence"], 3,
    lens => runChild(run, "storyteller", { ...common, lens }));
  if (!arcs.every(Boolean)) throw new Error("Missing story candidate");
  const review = await runChild(run, "narrative-review", { ...common, arcs });
  if (!review) throw new Error("Missing narrative review");
  const plan = await select({ ...common, arcs, review });
  if (!plan.bands?.length || plan.bands.some(band => !band.slides?.length))
    throw new Error("Empty narrative");
  const ids = plan.bands.flatMap(band => band.slides);
  if (new Set(ids).size !== ids.length || ids.some(id => typeof id !== "string" || !id.trim()))
    throw new Error("Invalid or duplicate slide id");
  if (adventure) {
    const mapped = new Set();
    for (const band of plan.bands) {
      if (![band.question, band.arc, band.payoff].every(text) || !Array.isArray(band.claims) || !band.claims.length)
        throw new Error("Missing band argument");
      for (const { claim, slide } of band.claims) {
        if (!band.slides.includes(slide) || !dossier.claims.some(c => c.id === claim))
          throw new Error("Broken claim-to-slide link");
        mapped.add(claim);
      }
    }
    if (mapped.size !== dossier.claims.length) throw new Error("Incomplete argument coverage");
  }
  const designs = await batch(plan.bands, 4, band =>
    runChild(run, "design", { ...common, band, formative: assessment.formative }));
  if (!designs.every(Boolean)) throw new Error("Missing band design");
  checkDesignGate(plan, designs, dossier);
  let revision = await prepare({ ...common, plan, designs });
  if (!revision) throw new Error("Missing shell revision");
  const slides = plan.bands.flatMap((band, i) => band.slides.map(id => ({ id, band, design: designs[i] })));
  for (let i = 0; i < slides.length; i += 4) {
    const group = slides.slice(i, i + 4);
    const base = revision;
    const patches = await batch(group, 4, (slide, j) => runChild(run, "slide", {
      ...common, ...slide, revision, previous: ids[i + j - 1], next: ids[i + j + 1],
    }));
    for (const [j, patch] of patches.entries()) {
      if (patch?.id !== group[j].id || patch.base !== base || !patch.commit)
        throw new Error(`Wrong slide or base for ${group[j].id}`);
      const next = await integrate(revision, patch);
      if (!next || next === revision) throw new Error(`Integration failed for ${patch.id}`);
      revision = next;
    }
  }
  const reports = await verify(revision, run, {
    interaction: { interactionException: dossier.interactionException ?? null },
  });
  return { revision, reports, sealed: assessment.sealed, ready: audits.every(role => reports[role].pass) };
}
