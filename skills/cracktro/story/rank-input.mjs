export function rankingURL(value) {
  const url = new URL(value);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw new Error("Deck URL must use http:, https: or file:.");
  const modes = new Set(["kiosk", "sound", "cc", "voice", "embed", "presenter", "motion"]);
  for (const key of modes) url.searchParams.delete(key);
  url.searchParams.set("motion", "1");
  url.hash = url.hash.slice(1).split("&").filter((part, i) => {
    if (i === 0 && !part.includes("=")) return true;
    try { return !modes.has(decodeURIComponent(part.split("=")[0])); } catch { return true; }
  }).join("&");
  return url.href;
}

// Motion checks also apply to liveness. Review inputs additionally need the same
// heading that --verify-current will use to recompute the fingerprint.
export function extractErrors(extract, slides) {
  const ids = list => (list.length > 8 ? `${list.slice(0, 8).join(", ")} and ${list.length - 8} more` : list.join(", "));
  const old = extract.filter(r => !r.motion || !r.final || (!r.motion.reduced && r.stepMotion === undefined)).map(r => r.id);
  const reduced = extract.filter(r => r.motion?.reduced || r.motion?.accessibility).map(r => r.id);
  const errors = [];
  if (old.length) errors.push(`records without motion, step-motion or final-frame state (${ids(old)}): re-extract with the current story/rank-extract.js on an updated runtime`);
  if (reduced.length) errors.push(`records taken under reduced motion or for an accessibility review (${ids(reduced)}): an accessibility review is not a ranking input; re-extract with ?motion=1 and the system reduced-motion setting off`);
  if (slides) {
    const headings = new Map(slides.map(slide => [slide.id, slide.heading]));
    for (const { id, heading } of extract) {
      const expected = headings.get(id);
      if (expected !== undefined && heading !== expected)
        errors.push(`${id}: rendered heading ${JSON.stringify(heading)} does not match Markdown heading ${JSON.stringify(expected)}; align them, run scaffold.mjs --reading to refresh captions, then re-extract`);
    }
  }
  return errors;
}
