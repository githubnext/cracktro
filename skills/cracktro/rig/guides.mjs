import { readFileSync } from "node:fs";

export const sections = {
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

// Resolve only reviewed headings at startup. Tool arguments never become paths.
const excerpts = new Map();
for (const [topic, [file, heading]] of Object.entries(sections)) {
  const markdown = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const section = markdown.split(/^## /m).find(part => part.split(/\r?\n/, 1)[0] === heading);
  if (!section?.slice(heading.length).trim()) throw new Error(`Missing Cracktro guide: ${file} / ${heading}`);
  excerpts.set(topic, `${file} / ${section.trim()}`);
}

/** @param {{topic: string}} input */
export function readGuide({ topic }) {
  const text = excerpts.get(topic);
  if (!text) throw new Error(`Unknown Cracktro topic. Choose: ${topics.join(", ")}`);
  return text;
}
