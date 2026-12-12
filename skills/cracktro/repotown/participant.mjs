import { readFile } from "node:fs/promises";

// Only public, release-built phone assets cross onto the participant listener.
export async function participantAssets() {
  const files = [["phone.html", "text/html"], ["phone.js", "text/javascript"], ["phone.css", "text/css"]];
  return new Map(await Promise.all(files.map(async ([name, type]) =>
    [`/repotown/${name}`, [await readFile(new URL(`../engine/repotown/${name}`, import.meta.url)), `${type}; charset=utf-8`]])));
}
