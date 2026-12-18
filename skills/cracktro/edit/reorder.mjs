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
  const moving = sections.filter(s => ids.includes(s.id));
  const rest = sections.filter(s => !ids.includes(s.id));
  const at = rest.findIndex(s => before.includes(s.id));
  return joinSections(markdown, preamble, [...rest.slice(0, at), ...moving, ...rest.slice(at)]);
}

function joinSections(markdown, preamble, order) {
  const eol = markdown.includes("\r\n") ? "\r\n" : "\n";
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
  return mapChapters(source, ids => ids.map(id => id === a ? b : id === b ? a : id));
}

function mapChapters(source, remap) {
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
    const tuples = /(\[\s*)(["'])([^"'\\]+)\2(?=\s*,)/g;
    const original = source.slice(open, end + 1);
    const ids = remap([...original.matchAll(tuples)].map(match => match[3]));
    let i = 0;
    const list = original.replace(tuples, (_, lead, q) => `${lead}${q}${ids[i++]}${q}`);
    out += source.slice(from, open) + list;
    from = end + 1;
  }
  return out + source.slice(from);
}

// A row contains [head, ...examples] columns. Never take file names or source fragments from the client.
function placements(rows, files) {
  const result = new Map(), groups = new Set();
  if (!Array.isArray(rows)) throw new Error("Expected a slide map");
  for (const { group, header, columns } of rows) {
    if (typeof group !== "string" || !group || Object.hasOwn(Object.prototype, group) || groups.has(group))
      throw new Error("Invalid or duplicate band");
    groups.add(group);
    if (!Array.isArray(columns) || (header && !columns.length)) throw new Error(`Add a slide to ${group} before saving`);
    for (const column of columns) {
      if (!Array.isArray(column) || !column.length) throw new Error("Expected a nonempty column");
      for (const id of column) {
        if (!files.has(id) || result.has(id)) throw new Error(`Unknown or duplicate slide #${id}`);
        result.set(id, id === column[0] ? { group } : { group, parent: column[0] });
      }
    }
  }
  if (result.size !== files.size) throw new Error("The slide map must include every slide file exactly once");
  return result;
}

export function arrangeSlides(markdown, source, ids, { original, rows }) {
  const files = new Set(ids);
  const before = placements(original, files), after = placements(rows, files);
  const { preamble, sections } = slideSections(markdown);
  const remaining = new Map(sections.map(section => [section.id, section]));
  const order = [];
  const take = id => {
    const section = remaining.get(id);
    if (!section) throw new Error(`Missing or duplicate slides.md section #${id}`);
    order.push(section);
    remaining.delete(id);
  };
  const added = [];
  for (const row of rows) {
    const old = original.find(r => r.group === row.group);
    if (old) {
      if (old.header !== row.header) throw new Error("Cannot change existing band headers");
      if (row.header) take(row.header);
    } else {
      const { group, title } = row;
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group) || group !== row.header || sections.some(s => s.id === group) ||
          typeof title !== "string" || !title.trim() || /[\r\n{}]/.test(title)) throw new Error("Invalid new band name or id");
      added.push(`${JSON.stringify(group)}: [${JSON.stringify(title)}, "", "${group}"]`);
      const text = `### ${title} {#${group}}\n\n#### Summary\n\nBand header: ${title}.\n\n#### Keywords\n\n${group}\n\n#### Captions\n\n- Let's explore ${title}.\n- Here is what we'll cover.\n`;
      order.push({ text: markdown.includes("\r\n") ? text.replaceAll("\n", "\r\n") : text });
    }
    row.columns.flat().forEach(take);
  }
  if (remaining.size || original.some(r => !rows.some(row => row.group === r.group)))
    throw new Error("The slide map does not match slides.md");
  const next = joinSections(markdown, preamble, order);

  // Preserve chapter slots, clamping later starts when a band shrinks.
  source = mapChapters(source, starts => {
    const old = original.find(r => r.columns[0]?.[0] === starts[0]);
    if (!old) throw new Error("Cannot match chapter starts to the original map");
    const columns = rows.find(r => r.group === old.group).columns;
    if (columns.length < starts.length) throw new Error(`${old.group} needs at least one main slide per chapter`);
    return starts.map((id, i) => {
      const slot = old.columns.findIndex(c => c[0] === id);
      if (slot < 0) throw new Error(`Cannot find chapter start #${id}`);
      return columns[Math.min(slot, columns.length - starts.length + i)][0];
    });
  });
  const fields = [];
  const changes = [...after].filter(([id, p]) => p.group !== before.get(id).group || p.parent !== before.get(id).parent);
  if (changes.length) {
    const field = /\bpositions: (\{[^\r\n]*\}), \/\/ slide map/;
    const match = field.exec(source);
    const positions = match ? JSON.parse(match[1]) : {};
    for (const [id, p] of changes) positions[id] = p;
    const line = `positions: ${JSON.stringify(positions)}, // slide map`;
    if (match) source = source.replace(field, () => line);
    else if (/\bpositions\s*:/.test(source)) throw new Error("Cannot overwrite custom positions in deck.js");
    else fields.push(line);
  }
  if (added.length) {
    const bands = /\bbands\s*:\s*BANDS\b/.test(source) ? /\bconst\s+BANDS\s*=\s*\{/g : /\bbands\s*:\s*\{/g;
    const count = [...source.matchAll(bands)].length;
    if (!count && !/\bbands\s*:/.test(source)) fields.push(`bands: { ${added.join(", ")} },`);
    else if (count === 1) source = source.replace(bands, start => `${start} ${added.join(", ")},`);
    else throw new Error("Expected one literal BANDS or bands object in deck.js");
  }
  if (fields.length) {
    const create = /\bCracktroDeck\.(?:create|load)\(\s*\{/g;
    if ([...source.matchAll(create)].length !== 1) throw new Error("Expected one CracktroDeck.create or load config in deck.js");
    const eol = source.includes("\r\n") ? "\r\n" : "\n";
    source = source.replace(create, (start, at) => {
      const end = source.slice(at + start.length);
      return start + fields.map(line => `${eol}    ${line}`).join("") + (/^\r?\n/.test(end) ? "" : eol);
    });
  }
  return { next, source };
}
