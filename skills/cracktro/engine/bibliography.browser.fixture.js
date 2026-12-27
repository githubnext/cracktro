const { h, create, reveal } = CracktroDeck;
const paper = {
  ref: "paper", role: "supporting", locator: "Section 3", claim: "The first claim", note: "See the comparison.",
  record: {
    title: "An example <paper>", author: [{ family: "Chen", given: "A." }],
    issued: { "date-parts": [[2026, 2, 5]] }, DOI: "10.1000/example", URL: "https://example.org/paper",
    volume: "12", issue: "3", "publisher-place": "Paris",
  },
};
const data = {
  ref: "data", role: "data-source", step: 1, element: "chart", display: "inline",
  record: { title: "Observations", author: [{ literal: "Data Lab" }], URL: "javascript:void(0)" },
};
const many = Array.from({ length: 20 }, (_, i) => ({
  ...paper, ref: `work-${i + 1}`, record: { ...paper.record, title: `Reference ${i + 1}` },
}));
const first = h("section", { class: "slide" }, h("h1", {}, "First claim"), h("p", { id: "chart", "data-step": 1 }, "Chart"));
const exported = { paper: '@article{paper,\n  title = {{An example <paper>}}\n}\n', data: '@misc{data,\n  title = {{Observations}}\n}\n' };
const params = new URLSearchParams(location.search);
if (params.has("pdfChart")) {
  window.CracktroImages = { assets: [{ id: "fig-2", path: "assets/avatars/beacon.jpg",
    width: 160, height: 160, source: "authentic", alt: "Original Figure 2" }] };
  Object.assign(paper, { chart: "fig-2", locator: "page 3, Figure 2", note: "CC BY 4.0", step: 1 });
}
if (params.has("historical")) {
  window.CracktroImages = { assets: [{ id: "paper", path: "assets/avatars/beacon.jpg",
    width: 160, height: 160, source: "authentic", alt: "Example portrait" },
  { id: "map", path: "assets/avatars/beacon.jpg", width: 160, height: 160, source: "authentic", alt: "Example map" }] };
  first.append(h("button", { type: "button", id: "sitter" }, "View sitter"));
  if (params.has("gallery")) first.append(h("button", { type: "button", id: "map-target" }, "View map"));
}
if (params.has("credit")) first.append(h("footer", {}, CracktroDeck.hbib("paper", "Chen (2026)"), " · schematic"));
if (params.has("sourceLine")) first.append(h("footer", { "data-bibliography-refs": "paper  work-1" },
  "Chen (2026) · Sections 3 and 4 · schematic, not data"));
if (params.has("surfaces")) first.append(CracktroDeck.s("svg", {
  style: "position:absolute;right:7%;bottom:7%;width:260px;height:50px", viewBox: "0 0 260 50", "aria-hidden": "true",
}, CracktroDeck.s("line", { x1: 0, y1: 25, x2: 260, y2: 25, stroke: "red", "stroke-width": 4 })));
const noIndex = params.has("noIndex");
const works = h("section", { class: "slide" },
  h("header", {}, h("h1", {}, "Bibliography"), h("nav", { "data-bibliography-downloads": "", "aria-label": "Citation downloads" })));
const mountIndex = () => {
  if (!works.querySelector("[data-bibliography-index]")) works.append(h("div", { "data-bibliography-index": "" }));
};
if (!params.has("many")) mountIndex();
const copied = h("output", { id: "copied", hidden: true });
document.body.append(copied);
Object.defineProperty(navigator, "clipboard", { value: {
  async writeText(text) {
    if (noIndex) throw new Error("Clipboard permission denied");
    copied.textContent = text;
  },
} });
const appendix = h("output", { id: "appendix", hidden: true });
document.body.append(appendix);
new MutationObserver(records => {
  for (const record of records) for (const node of record.addedNodes) {
    if (node.matches?.(".cr-bib-page")) appendix.textContent = node.textContent;
  }
}).observe(document.body, { childList: true, subtree: true });
window.deck = create({
  skins: params.has("surfaces") ? { default: {}, academic: CracktroDeck.skins.academic, science: CracktroDeck.skins.science, business: CracktroDeck.skins.business } : undefined,
  themes: params.has("themed") ? { Discussion: { base: [40, 20, 60], accent: ["#ff7b72", "#f85149", "#ffa198", "#8e1519"], pattern: "dots", glow: 2 } } : undefined,
  type: params.has("themed") ? { display: "Georgia, serif" } : undefined,
  css: ".slide { padding: 8%; font-size: 36px; display: grid; grid-template-rows: auto 1fr; } [data-bibliography-index] { max-height: 410px; }",
  slides: [
    { id: "first", group: "Research", el: first, notes: "Why: Review the results.", ...reveal(first, 1) },
    { id: "second", group: "Discussion", el: h("section", { class: "slide" }, h("h1", {}, "Other claim")) },
    noIndex ? { id: params.has("collision") ? "bibliography" : "uncited", group: "Discussion", el: h("section", { class: "slide" }, h("h1", {}, "Conclusion")) } :
      { id: "works", group: "Discussion", el: works, enter: mountIndex },
  ],
  captions: { reading: params.has("uncited") ? {} : {
    first: { heading: "First claim", bibliography: params.has("historical") ? [
      { ...paper, role: "attribution", note: "Example rights notice", display: "historical", element: "sitter" }, data,
      ...(params.has("gallery") ? [{ ...paper, ref: "map", role: "attribution", display: "historical", element: "map-target",
        note: "Map rights notice", record: { ...paper.record, title: "A map", URL: "https://example.org/map" } }] : []),
    ] : params.has("sourceLine") ? [
      { ...paper, display: "footer" },
      { ...paper, display: "inline", element: "chart", step: 1, locator: "Section 4" },
      { ...many[0], display: "footer" },
      { ...many[1], display: "footer" },
      data,
    ] : params.has("many") ? many : params.has("duplicatesInline") ? [
      { ...paper, display: "inline", element: "chart", step: 2 },
      { ...paper, display: "inline", element: "chart", step: 1, locator: "Section 4" },
    ] : params.has("duplicates") ? [
      { ...paper, display: "inline", element: "chart", step: 1 },
      { ...paper, display: "footer", locator: "Section 4", claim: "Another claim" },
      data,
    ] : [{ ...paper, display: "footer" }, data], bibliographyBibtex: exported },
    second: { heading: "Other claim", bibliography: [{ ...paper, claim: "The second claim", role: "methodology" }] },
    works: { heading: "Bibliography", bibliographyIndex: true },
  } },
});
