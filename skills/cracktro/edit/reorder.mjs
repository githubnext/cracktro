import { parseSlides } from "../build/slides.js";

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^### .*\{#([^{}\s]+)\}\s*$/;
const PLACEMENT = /<meta name="cracktro-slide-placement" content="([^"]*)">\r?\n?/;

export function readPlacement(html) {
  const content = PLACEMENT.exec(html)?.[1];
  return content ? JSON.parse(decodeURIComponent(content)) : {};
}

export function writePlacement(html, placement) {
  const tag = `<meta name="cracktro-slide-placement" content="${encodeURIComponent(JSON.stringify(placement))}">`;
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  if (PLACEMENT.test(html)) return html.replace(PLACEMENT, () => tag + eol);
  if (!/<\/head>/i.test(html)) throw new Error("index.html needs a head for saved slide placement");
  return html.replace(/<\/head>/i, close => eol + tag + eol + close);
}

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

function reorderSections(markdown, ids) {
  const { preamble, sections } = slideSections(markdown);
  const byId = new Map(sections.map(s => [s.id, s]));
  const ordered = ids.filter(id => byId.has(id));
  const included = new Set(ordered);
  let at = 0;
  const order = sections.map(section => included.has(section.id) ? byId.get(ordered[at++]) : section);
  if (order.every((section, i) => section === sections[i])) return markdown;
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

export function organizeDeck(markdown, html, files, { before, after } = {}) {
  const known = new Set(files);
  const read = bands => {
    if (!Array.isArray(bands) || !bands.length) throw new Error("A layout needs bands");
    const groups = new Map(), slides = new Map(), order = [];
    const add = (id, group, parent) => {
      if (!known.has(id) || slides.has(id)) throw new Error(`Unknown or duplicate slide #${id}`);
      slides.set(id, { group, parent });
      order.push(id);
    };
    for (const row of bands) {
      if (typeof row?.group !== "string" || !row.group || groups.has(row.group) || !Array.isArray(row.slides))
        throw new Error("Invalid or duplicate band");
      if (row.header !== undefined && (typeof row.header !== "string" || known.has(row.header)))
        throw new Error("Invalid band header");
      if (row.chapters !== undefined && (!Array.isArray(row.chapters) || row.chapters.length < 2 ||
        row.chapters.some((n, i) => !Number.isSafeInteger(n) || (i === 0 ? n !== 0 : n <= row.chapters[i - 1]))))
        throw new Error("Invalid chapter positions");
      groups.set(row.group, row);
      if (row.header) order.push(row.header);
      for (const slide of row.slides) {
        if (!Array.isArray(slide?.kids)) throw new Error("Invalid slide");
        add(slide.id, row.group, null);
        for (const kid of slide.kids) add(kid, row.group, slide.id);
      }
    }
    if (new Set(order).size !== order.length) throw new Error("Duplicate band header");
    return { groups, slides, order };
  };
  const old = read(before), next = read(after);
  if (!next.slides.size || next.slides.size !== old.slides.size || [...old.slides.keys()].some(id => !next.slides.has(id)))
    throw new Error("The draft must keep every slide");
  for (const [group, row] of old.groups) if (row.header && next.groups.get(group)?.header !== row.header)
    throw new Error("Band headers cannot move");
  for (const [group, row] of next.groups) if (row.header && old.groups.get(group)?.header !== row.header)
    throw new Error("Band headers cannot be added");
  const previous = readPlacement(html);
  const placements = new Map(previous.slides);
  const chapters = new Map(previous.chapters);
  for (const [id, value] of next.slides) {
    const prior = old.slides.get(id);
    if (value.group !== prior.group || value.parent !== prior.parent) placements.set(id, value);
  }
  for (const [group, row] of old.groups) {
    const tops = next.groups.get(group)?.slides ?? [];
    if (row.chapters && row.slides.some(({ id }, i) => tops[i]?.id !== id))
      chapters.set(group, row.chapters);
  }
  return {
    markdown: reorderSections(markdown, next.order),
    ids: [...next.slides.keys(), ...files.filter(id => !next.slides.has(id))],
    placement: { bands: after.filter(row => row.slides.length).map(row => row.group), slides: [...placements], chapters: [...chapters] },
  };
}
