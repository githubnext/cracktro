import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkArgument } from "./coordinate.mjs";
import { isMain } from "../is-main.mjs";

const researchRoles = ["paper", "repository", "data", "literature", "assessment"];
const sha256 = /^[a-f\d]{64}$/i;
const text = value => typeof value === "string" && value.trim().length > 0;
const uniqueIds = rows => Array.isArray(rows) && rows.every(row => text(row?.id)) &&
  new Set(rows.map(row => row.id)).size === rows.length;

function readJson(file, phase, errors) {
  if (!existsSync(file)) {
    errors.push(`missing ${phase} artifact: ${file}`);
    return null;
  }
  try {
    const value = JSON.parse(readFileSync(file, "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("expected a JSON object");
    return value;
  } catch (error) {
    errors.push(`invalid ${phase} artifact ${file}: ${error.message}`);
    return null;
  }
}

function pinnedDigest(source) {
  const documents = Array.isArray(source?.documents) ? source.documents : [];
  const digest = source?.document?.sha256 ??
    documents.find(document => document?.format === "pdf")?.sha256 ??
    documents[0]?.sha256;
  return sha256.test(digest ?? "") ? digest.toLowerCase() : "";
}

function checkPin(artifact, phase, digest, errors) {
  if (!text(artifact?.sourceDigest) || !sha256.test(artifact.sourceDigest)) {
    errors.push(`${phase}: missing valid sourceDigest`);
  } else if (artifact.sourceDigest.toLowerCase() !== digest) {
    errors.push(`${phase}: sourceDigest does not match the pinned paper`);
  }
}

function checkResearch(artifact, phase, digest, errors) {
  if (!artifact) return;
  checkPin(artifact, phase, digest, errors);
  if (!text(artifact.summary) && !(Array.isArray(artifact.findings) && artifact.findings.length)) {
    errors.push(`${phase}: report needs a summary or findings`);
  }
}

function checkFigures(inventory, evidenceIds, digest, errors) {
  if (!inventory) return [];
  checkPin(inventory, "figure inventory", digest, errors);
  if (!Array.isArray(inventory.figures)) {
    errors.push("figure inventory: figures must be an array (use [] with noFiguresReason when the paper has no figures)");
    return [];
  }
  if (!inventory.figures.length && !text(inventory.noFiguresReason)) {
    errors.push("figure inventory: empty inventory needs noFiguresReason");
  }
  if (!uniqueIds(inventory.figures)) {
    errors.push("figure inventory: figures need unique nonempty IDs");
    return [];
  }
  const validFigures = [];
  for (const figure of inventory.figures) {
    if (!Array.isArray(figure.panels) || !figure.panels.length) {
      errors.push(`figure inventory: ${figure.id} needs at least one panel`);
      continue;
    }
    if (!uniqueIds(figure.panels)) {
      errors.push(`figure inventory: ${figure.id} panels need unique nonempty IDs`);
      continue;
    }
    let valid = true;
    for (const panel of figure.panels) {
      if (!Array.isArray(panel.evidence) || !panel.evidence.length ||
          panel.evidence.some(id => !evidenceIds.has(id))) {
        errors.push(`figure inventory: ${figure.id}/${panel.id} needs dossier evidence IDs`);
        valid = false;
      }
      if (!text(panel.takeaway)) {
        errors.push(`figure inventory: ${figure.id}/${panel.id} needs a visual takeaway`);
        valid = false;
      }
    }
    if (valid) validFigures.push(figure);
  }
  return validFigures;
}

function checkSelection(selection, digest, errors) {
  if (!selection) return;
  checkPin(selection, "story selection", digest, errors);
  const { candidates, judge, selected } = selection;
  if (!Array.isArray(candidates) || candidates.length < 2 || !uniqueIds(candidates)) {
    errors.push("story selection: needs at least two uniquely identified pitch candidates");
    return;
  }
  if (!text(selected) || !candidates.some(candidate => candidate.id === selected)) {
    errors.push("story selection: selected must identify one pitch candidate");
  }
  if (!Array.isArray(judge?.criteria) || !judge.criteria.length ||
      !Array.isArray(judge?.reasons) || !judge.reasons.length ||
      !Array.isArray(judge?.rejectedAlternatives)) {
    errors.push("story selection: judge record needs criteria, reasons, and rejectedAlternatives");
    return;
  }
  const rejected = new Set(judge.rejectedAlternatives.map(item => item?.candidate));
  for (const candidate of candidates) {
    if (candidate.id !== selected && (!rejected.has(candidate.id) ||
        !text(judge.rejectedAlternatives.find(item => item?.candidate === candidate.id)?.reason))) {
      errors.push(`story selection: judge record must explain rejected pitch ${candidate.id}`);
    }
  }
}

function checkFigurePlan(plan, figures, digest, errors) {
  if (!plan) return;
  checkPin(plan, "figure-to-slide plan", digest, errors);
  if (!Array.isArray(plan.mappings)) {
    errors.push("figure-to-slide plan: mappings must be an array");
    return;
  }
  const mapped = new Set();
  const known = new Set(figures.flatMap(figure =>
    (figure.panels ?? []).map(panel => `${figure.id}/${panel.id}`)));
  for (const mapping of plan.mappings) {
    const key = `${mapping?.figureId}/${mapping?.panelId}`;
    if (!text(mapping?.figureId) || !text(mapping?.panelId) ||
        !Array.isArray(mapping?.slideIds) || !mapping.slideIds.length ||
        mapping.slideIds.some(id => !text(id)) || new Set(mapping.slideIds).size !== mapping.slideIds.length ||
        !text(mapping?.objective)) {
      errors.push(`figure-to-slide plan: invalid mapping ${key}`);
      continue;
    }
    if (!known.has(key)) {
      errors.push(`figure-to-slide plan: unknown figure panel ${key}`);
      continue;
    }
    if (mapped.has(key)) {
      errors.push(`figure-to-slide plan: duplicate mapping for ${key}`);
      continue;
    }
    mapped.add(key);
  }
  for (const figure of figures) {
    for (const panel of figure.panels ?? []) {
      if (!mapped.has(`${figure.id}/${panel.id}`)) {
        errors.push(`figure-to-slide plan: no slide mapping for ${figure.id}/${panel.id}`);
      }
    }
  }
}

export function checkPaperPhases({ sourceFile, workDir }) {
  const errors = [];
  if (!sourceFile || !workDir) return ["usage: provide --source and a work directory"];

  const source = readJson(resolve(sourceFile), "pinned source", errors);
  const digest = pinnedDigest(source);
  if (source && !digest) errors.push(`pinned source ${sourceFile}: no valid PDF/document SHA-256`);

  const root = resolve(workDir);
  if (!digest) return errors;
  for (const role of researchRoles) {
    checkResearch(readJson(join(root, "research", `${role}.json`), `${role} research`, errors),
      `${role} research`, digest, errors);
  }

  const dossier = readJson(join(root, "dossier.json"), "scientific dossier", errors);
  const evidenceIds = new Set();
  if (dossier) {
    checkPin(dossier, "scientific dossier", digest, errors);
    try {
      checkArgument(dossier);
      for (const evidence of dossier.evidence) evidenceIds.add(evidence.id);
    } catch (error) {
      errors.push(`scientific dossier: ${error.message}`);
    }
  }

  const figures = checkFigures(readJson(join(root, "figure-inventory.json"), "figure inventory", errors),
    evidenceIds, digest, errors);
  checkSelection(readJson(join(root, "story-selection.json"), "story selection", errors), digest, errors);
  checkFigurePlan(readJson(join(root, "figure-plan.json"), "figure-to-slide plan", errors),
    figures, digest, errors);
  return errors;
}

function main(argv) {
  let values, positionals;
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { source: { type: "string" }, help: { type: "boolean", short: "h" } },
    }));
  } catch (error) {
    console.error(`error: ${error.message}`);
    return 1;
  }
  if (values.help) {
    console.log("Usage: node <skill-dir>/paper/check.mjs --source <discovery.json|index.json> <work-dir>");
    console.log("Checks the pinned-source research, dossier, figure inventory, story selection, and figure plan before production.");
    return 0;
  }
  if (positionals.length !== 1 || !values.source) {
    console.error("error: usage: node <skill-dir>/paper/check.mjs --source <discovery.json|index.json> <work-dir>");
    return 1;
  }
  const errors = checkPaperPhases({ sourceFile: values.source, workDir: positionals[0] });
  for (const error of errors) console.error(`error: ${error}`);
  console.log(`paper phase check: ${errors.length ? "blocked" : "ready"} (${errors.length} error(s))`);
  return errors.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
