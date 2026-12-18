import { readFileSync } from "node:fs";

const source = path => readFileSync(new URL(path, import.meta.url), "utf8").replaceAll("\r\n", "\n");

/** Build an offline, file://-ready deck. Only carry the public card fields into playback. */
export function playback({ subject, year, mode, stories }) {
  const cards = stories.map(({ id, band, headline, detail, limitation, chart, points, evidence }) => ({
    id, band, headline, detail, limitation, chart,
    points: points.map(({ label, value }) => ({ label, value })),
    evidence,
  }));
  // Inert template text, not executable JS. Escape HTML delimiters before parsing, even for file://.
  const data = JSON.stringify({ subject, year, mode, stories: cards })
    .replaceAll("&", "\\u0026").replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");
  const files = new Map([
    ["index.html", source("playback/index.html").replace("{{report}}", () => data)],
    ["deck.css", source("playback/deck.css")],
    ["deck.js", source("playback/deck.js")],
    ["engine/LICENSE", source("../LICENSE")],
  ]);
  for (const file of ["runtime.js", "pdf.js", "debug.js", "diagnose.js"]) {
    files.set(`engine/${file}`, source(`../engine/${file}`));
  }
  return files;
}
