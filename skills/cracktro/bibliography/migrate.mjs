import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tokenizeJS } from "../build/lint.js";
import { loadSlides } from "../build/slides.js";
import { isMain } from "../is-main.mjs";

export function matchesWork(href, record) {
  if (href === `#bibliography&ref=${encodeURIComponent(record.id)}`) return true;
  if (href === record.URL || (record.DOI && href === `https://doi.org/${record.DOI}`)) return true;
  const pdf = /^https:\/\/arxiv\.org\/pdf\/([\w./-]+?)(?:\.pdf)?(?:#page=\d+)?$/.exec(href);
  return pdf && record.archive === "arXiv" && pdf[1] === record.archive_location;
}

// Only replace simple, static credits. Never execute slide modules or guess a
// work from a title, an author name or the position of a reference in the list.
export function migrateLinks(source, uses) {
  const tokens = tokenizeJS(source);
  const edits = [];
  for (let i = 0; i < tokens.length; i++) {
    const tag = tokens[i + 2]?.value;
    if (tokens[i].text !== "h" || [".", "?."].includes(tokens[i - 1]?.text) ||
        tokens[i + 1]?.text !== "(" || !["a", "p", "span", "div", "footer", "cite"].includes(tag) ||
        tokens[i + 3]?.text !== "," || tokens[i + 4]?.text !== "{") continue;
    const attrs = new Map();
    let j = i + 5;
    while (tokens[j + 1]?.text === ":" && tokens[j + 2]?.string && !tokens[j + 2].dynamic) {
      const key = tokens[j].value ?? tokens[j].text;
      if (attrs.has(key)) break;
      attrs.set(key, tokens[j + 2]);
      j += 3;
      if (tokens[j]?.text !== ",") break;
      j++;
    }
    const label = tokens[j + 2];
    if (tokens[j]?.text !== "}" || tokens[j + 1]?.text !== "," || !label?.string ||
        label.dynamic || tokens[j + 3]?.text !== ")") continue;
    const id = attrs.get("data-bibliography-refs")?.value;
    const href = attrs.get("href")?.value;
    const allowed = tag === "a" ? ["data-bibliography-refs", "href", "target", "rel"]
      : ["data-bibliography-refs", "class"];
    if ([...attrs.keys()].some(key => !allowed.includes(key)) || Boolean(id) === Boolean(href)) continue;
    const refs = new Set(uses.filter(use => id ? use.ref === id : matchesWork(href, use.record)).map(use => use.ref));
    if (refs.size !== 1) continue;
    const link = `CracktroDeck.hbib(${JSON.stringify([...refs][0])}, ${label.text})`;
    const wrapper = attrs.has("class") ? `{ class: ${attrs.get("class").text} }` : "{}";
    edits.push([tokens[i].offset, tokens[j + 3].offset + 1,
      tag === "a" ? link : `h(${tokens[i + 2].text}, ${wrapper}, ${link})`]);
  }
  for (const [start, end, replacement] of edits.reverse())
    source = source.slice(0, start) + replacement + source.slice(end);
  return source;
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const write = args[0] === "--write";
  if (write) args.shift();
  if (!args.length || args.some(arg => arg.startsWith("-")))
    throw new Error("Usage: node bibliography/migrate.mjs [--write] DECK_DIR ...");
  for (const dir of args) {
    for (const { id, frozen, bibliography, summary } of loadSlides(join(dir, "slides.md"))) {
      if (frozen || !bibliography?.length) continue;
      const file = join(dir, "deck", `${id}.js`);
      if (!existsSync(file) && /^Band header \(/.test(summary)) continue;
      const source = readFileSync(file, "utf8");
      const result = migrateLinks(source, bibliography);
      if (source === result) continue;
      if (write) writeFileSync(file, result);
      console.log(`${write ? "Updated" : "Would update"} ${file}`);
    }
  }
}
