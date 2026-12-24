import { readFileSync } from "node:fs";

export const sections = {
  paper: ["paper/dump.md", "Read selectively"],
  favicon: ["default-deck-theme.md", "Favicon"],
  discovery: ["story-craft.md", "1. Discover the story (stage 3)"],
  structure: ["story-craft.md", "2. Narrative structure (stage 4, `narrative.structure`)"],
  beats: ["story-craft.md", "5. Beats"],
  arc: ["story-craft.md", "6. Band and deck composition"],
  adventure: ["adventure.md", "Plan from the question outward"],
  synthesis: ["story-pitches.md", "Synthesize, don't vote"],
  evidence: ["story-evidence.md", "Three levels: never promote a fact"],
  copy: ["content-rules.md", "Reusable rules"],
  captions: ["voice.md", "Write the voice script first (mandatory)"],
  metaphor: ["story-delight.md", "Metaphor through mechanics"],
  alternatives: ["story-delight.md", "Eleven-star exploration"],
  charts: ["story-delight.md", "Data slides: visualization concepts"],
  interaction: ["interaction-design.md", "Match the action to the question"],
  motion: ["visual-language-motion.md", "4. Composition and animation"],
  visual: ["visual-language-record.md", "9. Review tests"],
  editorial: ["story-review.md", "Tests"],
  transitions: ["story-review.md", "Deck pass"],
  payoff: ["adventure.md", "Review the route, not a highlight reel"],
};

export const guideFiles = new Set(Object.values(sections).map(([file]) => file));
export const topics = Object.keys(sections);
export const toolName = "read_cracktro_guide";
export const keywordToolName = "list_cracktro_keywords";

// Resolve only reviewed headings at startup. Tool arguments never become paths.
const excerpts = new Map();
for (const [topic, [file, heading]] of Object.entries(sections)) {
  const markdown = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const section = markdown.split(/^## /m).find(part => part.split(/\r?\n/, 1)[0] === heading);
  if (!section?.slice(heading.length).trim()) throw new Error(`Missing Cracktro guide: ${file} / ${heading}`);
  excerpts.set(topic, `${file} / ${section.trim()}`);
}

let instructions;
function snapshot() {
  return instructions ??= JSON.parse(readFileSync(new URL("./instructions.json", import.meta.url), "utf8"));
}

/** @param {{filter?: string}} input */
export function listKeywords({ filter = "" } = {}) {
  const needle = filter.trim().toLowerCase();
  const rows = [];
  for (const [file, , keywords] of snapshot()) {
    if (file.toLowerCase().includes(needle) || keywords.toLowerCase().includes(needle)) {
      rows.push(`${file}: ${keywords}`);
    }
  }
  return rows.join("\n") || "No matching guide keywords.";
}

function grepGuides(query) {
  const needle = query.trim().toLowerCase();
  if (!needle || needle.length > 120 || /[\r\n]/.test(needle)) {
    throw new Error("Use a single search phrase of 1-120 characters");
  }
  const hits = [];
  for (const [file, text] of snapshot()) {
    if (!text.toLowerCase().includes(needle)) continue;
    const lines = text.split("\n");
    for (const [i, line] of lines.entries()) {
      const at = line.toLowerCase().indexOf(needle);
      if (at < 0) continue;
      if (hits.length === 10) return hits.join("\n\n") + "\n\nMore matches; narrow the phrase.";
      const start = Math.max(0, at - 100);
      hits.push(`${file}:${i + 1}: ${line.slice(start, start + 360)}\n${lines[i + 1]?.slice(0, 180) ?? ""}`.trimEnd());
    }
  }
  return hits.join("\n\n") || "No matching instruction lines.";
}

/** @param {{topic?: string, grep?: string}} input */
export function readGuide({ topic, grep }) {
  if ((topic === undefined) === (grep === undefined)) throw new Error("Supply exactly one of topic or grep");
  if (grep !== undefined) return grepGuides(grep);
  const text = excerpts.get(topic);
  if (!text) throw new Error(`Unknown Cracktro topic. Choose: ${topics.join(", ")}`);
  return text;
}
