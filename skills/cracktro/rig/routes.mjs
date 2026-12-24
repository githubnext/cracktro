import { levels, roles } from "../story/model-routing.mjs";

/** @param {keyof typeof roles} role */
export function route(role, index = 0) {
  const [hint] = roles[role];
  const models = levels[hint].models;
  return { model: models[index % models.length], label: role };
}

export const pitchLenses = ["audience journey", "mechanics", "surprise or tradeoff"];

export function completePitches(pitches) {
  const text = value => typeof value === "string" && value.trim().length > 0;
  const list = values => Array.isArray(values) && values.length > 0 && values.every(text);
  return pitches.length === pitchLenses.length && pitches.every(pitch =>
    pitch && text(pitch.hook) && text(pitch.thesis) && text(pitch.payoff) &&
    list(pitch.questions) && list(pitch.evidenceIds) && Array.isArray(pitch.caveats) &&
    pitch.caveats.every(text));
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
