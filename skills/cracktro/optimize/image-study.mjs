import { readFileSync } from "node:fs";
import { isMain } from "../is-main.mjs";
import { conditions } from "../playtest/image-study.mjs";

const fractions = ["comprehension", "unaidedRecall", "transfer"];
const ratings = ["originality", "professionalism", "genericAI", "corporateSuitability", "continuity"];
const measures = [...fractions, ...ratings, "messageSeconds"];
const nonnegative = n => Number.isFinite(n) && n >= 0;

// One preregistered channel and one fixed protocol per file. No individual data in output.
export function summarize({ channel, pin, slots, production, margin, minCell, consent, verified }) {
  if (!["human", "proxy"].includes(channel) || !pin?.trim() ||
      !Number.isSafeInteger(minCell) || minCell < 1 ||
      (channel === "human" && (consent !== true || minCell < 5)) ||
      !nonnegative(margin) || margin > 1 || !Array.isArray(slots) || !slots.length)
    throw new Error("Incomplete study protocol");
  const groups = new Map();
  const blocks = new Map();
  for (const { block, arm, outcome } of slots) {
    if (!Number.isSafeInteger(block) || block < 1 || !Object.hasOwn(conditions, arm))
      throw new Error("Invalid assignment");
    if (!blocks.has(block)) blocks.set(block, new Set());
    if (blocks.get(block).has(arm)) throw new Error("Repeated arm in block");
    blocks.get(block).add(arm);
    if (!groups.has(arm)) groups.set(arm, []);
    if (outcome != null) {
      if (outcome.channel !== channel || outcome.pin !== pin) throw new Error("Incomparable visit");
      for (const k of measures) {
        const n = outcome[k];
        if (n == null) continue;
        if (!nonnegative(n) || (fractions.includes(k) && n > 1) ||
            (ratings.includes(k) && (!Number.isInteger(n) || n < 1 || n > 5)))
          throw new Error(`Invalid ${k}`);
      }
      groups.get(arm).push(outcome);
    }
  }
  if (!groups.has("a") || !groups.has("c") || [...blocks.values()].some(b => b.size !== groups.size))
    throw new Error("Unbalanced assignment; retain slots with missing outcomes");
  const arms = {};
  for (const [arm, visits] of groups) {
    const summary = arms[arm] = {};
    for (const k of measures) {
      const values = visits.map(v => v[k]).filter(n => n != null);
      summary[k] = values.length < minCell ? null :
        { n: values.length, mean: values.reduce((a, b) => a + b, 0) / values.length };
    }
    const cost = production?.[arm];
    for (const k of ["generationUSD", "generationSeconds"]) {
      if (cost?.[k] != null && !nonnegative(cost[k])) throw new Error(`Invalid ${k}`);
      summary[k] = cost?.[k] ?? null;
    }
  }
  const contrasts = {};
  for (const [arm, reference] of ["ba", "ca", "da", "cb", "cd", "ec"]) {
    if (!arms[arm] || !arms[reference]) continue;
    const contrast = contrasts[`${arm}-${reference}`] = { decision: "incomplete" };
    if (verified?.[arm] !== true || verified?.[reference] !== true) {
      contrast.decision = "blocked";
      continue;
    }
    const complete = [arm, reference].every(key => measures.every(k => arms[key][k]?.n === blocks.size));
    if (!complete) continue;
    const deltas = Object.fromEntries(measures.map(k => [k, arms[arm][k].mean - arms[reference][k].mean]));
    contrast.deltas = deltas;
    const regression = measures.some(k => ["genericAI", "messageSeconds"].includes(k) ? deltas[k] > 0 : deltas[k] < 0);
    contrast.decision = regression ? "regression" :
      deltas.transfer > 0 && deltas.transfer + Number.EPSILON >= margin ? "confirm" : "no gain";
  }
  return { channel, pin, assignedPerArm: blocks.size, arms, contrasts };
}

if (isMain(import.meta.url)) console.log(JSON.stringify(summarize(JSON.parse(readFileSync(process.argv[2], "utf8"))), null, 2));
