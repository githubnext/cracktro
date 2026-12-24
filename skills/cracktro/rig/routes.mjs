import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { levels, roles } from "../story/model-routing.mjs";
import { modelKey } from "./models.mjs";
import { findingProblem, validCopy } from "./packets.mjs";

function assignmentTag(context) {
  const ref = context.input?.assignments?.[0]?.ref;
  return Number.isSafeInteger(ref) ? `, first assignment ${ref}` : "";
}

/** @returns {import("rig").AgentAddon} */
function failureReporter(stage) {
  return async (context, next) => {
    let returned = false;
    try {
      await next();
      returned = true;
    } finally {
      if (!returned || context.error || context.nextPrompt) {
        const kind = !returned ? "request" : context.nextPrompt ? "repair" :
          context.error?.kind === "parse" ? "parse" : "validation";
        // Rig errors can quote private values. Only emit known schema paths.
        const field = context.error?.kind === "validation" && context.error.message.match(
          /output validation failed: (\$(?:\.(?:headline|subhead|revealHeadline|captions|issues|ref|defect|fix|id|evidenceId)|\[\d+\])*): (missing required field|expected)\b/);
        const detail = field ? `, ${field[1]} ${field[2] === "expected" ? "invalid value" : "missing"}` : "";
        console.error(`Rig ${stage}: ${kind}, turn ${context.turn}, response chars ${context.response?.length ?? 0}${detail}${assignmentTag(context)}`);
      }
    }
  };
}

export const reportEditorFailure = failureReporter("editor");
export const reportDraftFailure = failureReporter("draft");

/** @type {import("rig").AgentAddon} */
export async function repairChallenge(context, next) {
  await next();
  if (!context.completed || context.error || context.nextPrompt) return;
  const issues = context.output.issues;
  const problems = issues.map(findingProblem);
  const index = problems.findIndex(Boolean);
  if (index < 0) return;
  // Leave mixed replies intact: resolveChallenge keeps good findings and blocks the rest.
  const retry = context.turn < context.maxTurns && problems.every(Boolean);
  console.error(`Rig challenge: ${retry ? "repair" : "blocked"}, turn ${context.turn}${assignmentTag(context)}, ` +
    `issues[${index}].${problems[index]}, incomplete ${problems.filter(Boolean).length}/${issues.length}`);
  if (retry) {
    context.completed = false;
    context.output = undefined;
    context.nextPrompt = `Your findings contained blank or placeholder text. Recheck the original scene.
Return only JSON with an issues array. For each real issue give the assigned integer ref,
a specific defect and a concrete fix. If no actionable defect exists, return {"issues":[]}.
Never insert a dummy issue to fill the schema.`;
  }
}

const envFile = new URL("../env.sh", import.meta.url);
const configured = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : null;

/** @param {keyof typeof roles} role */
export function route(role, index = 0) {
  const [hint] = roles[role];
  const key = modelKey(role);
  const models = configured ? configured[key]?.split(",") : levels[hint].models;
  if (!models?.every(Boolean)) throw new Error(`No configured model for ${role} (${key}) in env.sh`);
  return { model: models[index % models.length], label: role };
}

/**
 * @template Copy
 * @param {(model: string) => Promise<Copy | null>} write
 * @param {string[]} models
 */
export async function draftWithRetry(write, models, evidence = []) {
  const choices = [...new Set(models.slice(0, 2))];
  for (const [index, model] of choices.entries()) {
    const copy = await write(model);
    if (copy && validCopy(copy, evidence)) return copy;
    console.error(`Rig draft: ${copy ? "invalid copy" : "missing reply"}, ${choices[index + 1] ? "retrying" : "blocked"}`);
  }
  return null;
}

export function draftModels() {
  const primary = route("Slide producer").model;
  return configured ? [primary, route("Slide producer", 1).model] : [primary];
}

export const pitchLenses = ["audience journey", "mechanics", "surprise or tradeoff"];

const text = value => typeof value === "string" && value.trim().length > 0;

function completePitch(pitch) {
  const list = values => Array.isArray(values) && values.length > 0 && values.every(text);
  return pitch && text(pitch.hook) && text(pitch.thesis) && text(pitch.payoff) &&
    list(pitch.questions) && list(pitch.evidenceIds) && Array.isArray(pitch.caveats) &&
    pitch.caveats.every(text);
}

export function completePitches(pitches) {
  return pitches.length === pitchLenses.length && pitches.every(completePitch);
}

export function completeProposal(proposal) {
  return completePitch(proposal?.arc) && text(proposal.rationale);
}

/**
 * @template {{id: string}} Item
 * @template Reply
 * @param {Item[]} items
 * @param {typeof import("rig").parallel} parallel
 * @param {(item: Item) => Promise<Reply | null>} run
 */
export async function batches(items, parallel, run) {
  const ids = items.map(item => item.id);
  if (ids.some(id => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error("Expected distinct, nonblank slide IDs");
  }
  const results = [];
  for (let i = 0; i < items.length; i += 4) {
    const batch = items.slice(i, i + 4);
    const replies = await parallel(batch.map(item => () => run(item)));
    for (const [j, item] of batch.entries()) {
      const reply = replies[j];
      results.push(reply == null ? { id: item.id, blocked: true } : { id: item.id, reply });
    }
  }
  return results;
}
