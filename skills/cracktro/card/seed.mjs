import { readFileSync } from "node:fs";
import { createSlidesFile } from "../build/slides.js";
import { validCopy } from "../rig/packets.mjs";

// Produce only editable Markdown in fresh scratch, never slide code or a replacement deck.
export function seedSlides({ scenes }, file) {
  const line = value => value.trim().replace(/\s+/gu, " ");
  const sections = scenes.map(({ slide: { id }, copy }) => {
    if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !copy || !validCopy(copy)) {
      throw new Error(`Invalid starter slide: ${id}`);
    }
    return [
      `### ${line(copy.headline)} {#${id}}`,
      `#### Summary\n\n${line(copy.subhead)}`,
      `#### Keywords\n\n${id}`,
      `#### Captions\n\n${copy.captions.map(text => `- ${line(text)}`).join("\n")}`,
    ].join("\n\n");
  });
  createSlidesFile(file, sections.join("\n\n") + "\n");
}

if (import.meta.main) {
  const [input, file] = process.argv.slice(2);
  if (!input || !file) throw new Error("Usage: seed.mjs APPROVED-CHALLENGE-INPUT NEW-INDEX.md");
  seedSlides(JSON.parse(readFileSync(input, "utf8")), file);
}
