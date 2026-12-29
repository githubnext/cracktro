import { randomInt } from "node:crypto";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { checkImages, renderImages } from "../build/images.js";
import { isMain } from "../is-main.mjs";

export const conditions = {
  a: "image-free",
  b: "generic generated",
  c: "directed generated",
  d: "existing illustration",
  e: "directed generated + simulation",
};

export function availableConditions() {
  function load(dir, script, name) {
    const manifest = checkImages(fileURLToPath(new URL(dir, import.meta.url)));
    const expected = renderImages(manifest).replace("CracktroImages", name);
    if (script && readFileSync(new URL(dir + script, import.meta.url), "utf8").trim() !== expected.trim())
      throw new Error(`Stale study asset index: ${script}`);
    return manifest.assets;
  }
  const assets = [
    ...load("../images/examples/", null, "CracktroImages"),
    ...load("./", "controls.js", "CracktroControls"),
  ];
  const find = (id, source) => {
    const matches = assets.filter(a => a.id === id);
    if (matches.length > 1 || (matches.length && matches[0].source !== source))
      throw new Error(`Invalid study source for ${id}`);
    return matches[0];
  };
  const directed = find("parcel", "generated");
  const generic = find("generic-parcel", "generated");
  if (generic && generic.sha256 === directed?.sha256) throw new Error("Duplicate control stimulus");
  const available = { a: true, b: generic, c: directed, d: find("package", "authentic"), e: directed };
  return Object.keys(conditions).filter(key => available[key]);
}

// A complete randomized block per profile/cohort. Each slot gets a different reader.
export function allocate(blocks, arms = availableConditions()) {
  if (!Number.isSafeInteger(blocks) || blocks < 1 || blocks > 10000) throw new Error("Invalid block count");
  if (!arms.includes("a") || !arms.includes("c") || new Set(arms).size !== arms.length ||
      arms.some(arm => !Object.hasOwn(conditions, arm))) throw new Error("Invalid study arms");
  const slots = [];
  for (let block = 1; block <= blocks; block++) {
    const pool = [...arms];
    while (pool.length) {
      const [arm] = pool.splice(randomInt(pool.length), 1);
      slots.push({ block, arm, path: `playtest/study.html?v=${arm}` });
    }
  }
  return { unavailable: Object.keys(conditions).filter(k => !arms.includes(k)), slots };
}

if (isMain(import.meta.url)) console.log(JSON.stringify(allocate(Number(process.argv[2] ?? 1)), null, 2));
