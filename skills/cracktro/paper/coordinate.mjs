// Host owns child creation, private artifact transport and serial Git integration.
// Pass artifact handles, not transcripts or a shared mutable workspace.
import { audits, batch, verify } from "../story/experiment.mjs";

export async function author({ source, audience }, { run, select, prepare, integrate }) {
  if (!source || !audience) throw new Error("Require paper and audience");
  const brief = { source, audience };
  const [assessment, paper, repository, data, literature] = await batch(
    ["assessment", "paper", "repository", "data", "literature"], 4, role => run(role, structuredClone(brief)));
  if (!assessment?.sealed || !assessment.formative) throw new Error("Missing independent assessment");
  if (![paper, repository, data, literature].every(Boolean)) throw new Error("Missing research report");
  const dossier = await run("synthesis", { ...brief, paper, repository, data, literature });
  if (!dossier) throw new Error("Missing scientific dossier");
  const common = { dossier, audience };
  const arcs = await batch(["mechanism", "counterexample", "consequence"], 3,
    lens => run("storyteller", { ...common, lens }));
  if (!arcs.every(Boolean)) throw new Error("Missing story candidate");
  const review = await run("narrative-review", { ...common, arcs });
  if (!review) throw new Error("Missing narrative review");
  const plan = await select({ ...common, arcs, review });
  if (!plan.bands?.length || plan.bands.some(band => !band.slides?.length))
    throw new Error("Empty narrative");
  const ids = plan.bands.flatMap(band => band.slides);
  if (new Set(ids).size !== ids.length || ids.some(id => typeof id !== "string" || !id.trim()))
    throw new Error("Invalid or duplicate slide id");
  const designs = await batch(plan.bands, 4, band =>
    run("design", { ...common, band, formative: assessment.formative }));
  if (!designs.every(Boolean)) throw new Error("Missing band design");
  let revision = await prepare({ ...common, plan, designs });
  if (!revision) throw new Error("Missing shell revision");
  const slides = plan.bands.flatMap((band, i) => band.slides.map(id => ({ id, band, design: designs[i] })));
  for (let i = 0; i < slides.length; i += 4) {
    const group = slides.slice(i, i + 4);
    const base = revision;
    const patches = await batch(group, 4, (slide, j) => run("slide", {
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
  const reports = await verify(revision, run);
  return { revision, reports, sealed: assessment.sealed, ready: audits.every(role => reports[role].pass) };
}
