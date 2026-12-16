// Deterministic slide reordering for `serve.mjs --edit`: moves whole `### <Heading> {#<id>}` sections of slides.md;
// the server then re-syncs index.html's deck/<id>.js script tags in the new order (as scaffold.mjs --sync-scripts does).
import { parseSlides } from "../build/slides.js";

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^### .*\{#([^{}\s]+)\}\s*$/;

/**
 * Splits slides.md into its free-form preamble and one section per slide, each from its `###` line up to the next.
 * As in build/slides.js, code fences matter only in the preamble, before the first slide.
 * @param {string} markdown
 */
export function slideSections(markdown) {
  /** @type {{ id: string, text: string }[]} */
  const sections = [];
  let preamble = "";
  let fenced = false;
  for (const line of markdown.split(/(?<=\n)/)) {
    const bare = line.replace(/\r?\n$/, "");
    if (!sections.length && FENCE.test(bare)) fenced = !fenced;
    const m = !fenced && HEADING.exec(bare);
    if (m) sections.push({ id: m[1], text: line });
    else if (sections.length) sections[sections.length - 1].text += line;
    else preamble += line;
  }
  return { preamble, sections };
}

/**
 * Moves the `ids` sections (kept in their current relative order) to just before the earliest `before` section.
 * The edit client moves a slide left as `{ ids: slide, before: previous }` and right as `{ ids: next, before: slide }`,
 * so the earlier position, and with it each band's first appearance, never moves later.
 * @param {string} markdown
 * @param {{ ids: string[], before: string[] }} move
 */
export function moveSlides(markdown, { ids, before } = /** @type {any} */ ({})) {
  if (!Array.isArray(ids) || !ids.length || !Array.isArray(before) || !before.length) throw new Error("move needs non-empty ids and before lists");
  if ([...ids, ...before].some(id => typeof id !== "string")) throw new Error("slide ids must be strings");
  if (ids.some(id => before.includes(id))) throw new Error("a slide cannot move before itself");
  const { preamble, sections } = slideSections(markdown);
  const known = new Set(sections.map(s => s.id));
  const missing = [...ids, ...before].find(id => !known.has(id));
  if (missing) throw new Error(`slides.md has no slide #${missing}`);
  const eol = markdown.includes("\r\n") ? "\r\n" : "\n";
  const moving = sections.filter(s => ids.includes(s.id));
  const rest = sections.filter(s => !ids.includes(s.id));
  const at = rest.findIndex(s => before.includes(s.id));
  const order = [...rest.slice(0, at), ...moving, ...rest.slice(at)];
  // Every section but the last ends with a blank line, so a former last section keeps its separation.
  const body = order.map((s, i) => {
    let text = s.text.endsWith("\n") ? s.text : s.text + eol;
    if (i < order.length - 1 && !/\n[ \t]*\r?\n$/.test(text)) text += eol;
    return text;
  }).join("");
  const result = (preamble + body).replace(/\s+$/, "") + (markdown.endsWith("\n") ? eol : "");
  parseSlides(result);
  return result;
}

/**
 * Swaps slide ids `a` and `b` where they head a `["<id>", "<caption>"]` tuple inside a `chapters: [...]` array, so a
 * band's chapter boundaries stay at their positions when the two slides trade places. Returns the source unchanged
 * when neither id heads a chapter.
 * @param {string} source deck.js
 * @param {string} a
 * @param {string} b
 */
export function swapChapterIds(source, a, b) {
  let out = "", from = 0;
  for (const m of source.matchAll(/\bchapters\s*:\s*\[/g)) {
    const open = m.index + m[0].length - 1;
    if (open < from) continue;
    let depth = 0, end = open, quote = "";
    for (; end < source.length; end++) {
      const c = source[end];
      if (quote) {
        if (c === "\\") end++;
        else if (c === quote) quote = "";
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "[") depth++;
      else if (c === "]" && --depth === 0) break;
    }
    const list = source.slice(open, end + 1).replace(/(\[\s*)(["'])([^"'\\]+)\2(?=\s*,)/g, (all, lead, q, id) =>
      id === a ? `${lead}${q}${b}${q}` : id === b ? `${lead}${q}${a}${q}` : all);
    out += source.slice(from, open) + list;
    from = end + 1;
  }
  return out + source.slice(from);
}
