import { select } from '../d3-selection/d3-selection.js';

const records = [
  { id: "a", value: 3 },
  { id: "b", value: 7 },
  { id: "c", value: 5 },
];

window.CracktroDeck.slide({
  id: "paper-title",
  scope: true,
  css: `
    .d3-paper-title .d3-heading h1 { font-size:120px; line-height:1.18; letter-spacing:-.025em; }
    .d3-paper-title .d3-heading p { color:var(--ink); font-size:36px; max-width:1500px; }
    .d3-paper-title .d3-heading p strong { color:var(--pine); font-weight:740; }
    .pt-body { height:100%; display:grid; grid-template-columns:minmax(0,860px) minmax(0,1fr); gap:48px; align-items:center; }
    .pt-credits { display:grid; gap:20px; align-content:center; }
    .pt-authors { font:700 40px/1.18 var(--sans); letter-spacing:-.015em; }
    .pt-credits sup { color:var(--pine); font:750 .6em/0 var(--mono); }
    .pt-affil { color:var(--muted); font-size:29px; line-height:1.24; }
    .pt-meta { display:grid; gap:10px; padding:16px 0 0; border-top:2px solid var(--rule); font-size:27px; line-height:1.25; }
    .pt-meta dt { color:var(--muted); font:650 19px/1 var(--mono); letter-spacing:.08em; text-transform:uppercase; }
    .pt-meta dd { margin:0 0 6px; }
    .pt-meta a { color:var(--ink); text-decoration-color:var(--pine); text-underline-offset:4px; }
    .pt-meta code { font:650 25px/1.2 var(--mono); }
    .pt-head { font:700 22px/1 var(--mono); letter-spacing:.1em; fill:var(--muted); }
    .pt-call { font:700 27px/1 var(--mono); fill:var(--pine); }
    .pt-record { font:750 30px/1 var(--mono); fill:var(--ink); }
    .pt-tag { font:700 24px/1 var(--mono); fill:var(--muted); }
    .pt-value { font:800 28px/1 var(--mono); fill:var(--surface); }
    .pt-chip, .pt-node { animation:pt-fade .4s ease-out both paused; }
    .pt-packet { opacity:0; animation:pt-travel .8s cubic-bezier(.3,.1,.3,1) both paused; }
    .pt-bar { transform-box:fill-box; transform-origin:left center; animation:pt-grow .55s cubic-bezier(.2,.7,.2,1) both paused; }
    @keyframes pt-fade { from { opacity:0; transform:translateX(-16px); } to { opacity:1; transform:none; } }
    @keyframes pt-travel {
      0% { opacity:0; transform:none; }
      15% { opacity:1; }
      85% { opacity:1; transform:translateX(206px); }
      100% { opacity:0; transform:translateX(206px); }
    }
    @keyframes pt-grow { from { transform:scaleX(0); } to { transform:none; } }
    .pt-node { animation-delay:.2s; } .pt-packet { animation-delay:.45s; } .pt-bar { animation-delay:1.15s; }
    .pt-row:nth-of-type(2) .pt-chip { animation-delay:.22s; } .pt-row:nth-of-type(2) .pt-node { animation-delay:.42s; }
    .pt-row:nth-of-type(2) .pt-packet { animation-delay:.67s; } .pt-row:nth-of-type(2) .pt-bar { animation-delay:1.37s; }
    .pt-row:nth-of-type(3) .pt-chip { animation-delay:.44s; } .pt-row:nth-of-type(3) .pt-node { animation-delay:.64s; }
    .pt-row:nth-of-type(3) .pt-packet { animation-delay:.89s; } .pt-row:nth-of-type(3) .pt-bar { animation-delay:1.59s; }
    .cr-still :is(.pt-chip,.pt-node,.pt-packet,.pt-bar) { animation:none; }
    @media (prefers-reduced-motion: reduce) { :is(.pt-chip,.pt-node,.pt-packet,.pt-bar) { animation:none; } }
  `,
  build: ({ h, s, svgLabel, stepper, workbench }) => {
    const text = svgLabel();
    const rowY = i => 104 + i * 132;
    const visual = s("svg", {
      viewBox: "0 0 900 500", role: "img",
      "aria-label": "Three data records, values 3, 7 and 5, are joined one-to-one to three native SVG rect elements; each rectangle's width comes from its record.",
    },
    text(20, 34, "DATA", { class: "pt-head" }),
    text(410, 34, "DOCUMENT (DOM)", { class: "pt-head" }),
    text(196, 492, ".data(records).join(\"rect\")", { class: "pt-call" }));

    select(visual).selectAll("g.pt-row").data(records, d => d.id).join(
      enter => enter.append((d, i) => {
        const y = rowY(i);
        const width = d.value * 50;
        return s("g", { class: "pt-row" },
          s("g", { class: "pt-chip" },
            s("rect", { x: 20, y: y - 40, width: 160, height: 80, rx: 8, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 3 }),
            text(100, y + 11, `{v: ${d.value}}`, { class: "pt-record", "text-anchor": "middle" })),
          s("path", { d: `M188 ${y}H394`, stroke: "var(--rule)", "stroke-width": 4, "stroke-dasharray": "3 11", "stroke-linecap": "round", fill: "none" }),
          s("circle", { class: "pt-packet", cx: 188, cy: y, r: 13, fill: "var(--pine)" }),
          s("g", { class: "pt-node" },
            text(410, y - 34, "<rect>", { class: "pt-tag" }),
            s("rect", { x: 410, y: y - 22, width: 470, height: 56, fill: "none", stroke: "var(--rule)", "stroke-width": 2, "stroke-dasharray": "8 8" })),
          s("g", { class: "pt-bar" },
            s("rect", { x: 410, y: y - 22, width, height: 56, fill: "var(--pine)" }),
            text(410 + width - 16, y + 16, String(d.value), { class: "pt-value", "text-anchor": "end" })));
      }),
    );

    const credits = h("div", { class: "pt-credits" },
      h("p", { class: "pt-authors" },
        "Michael Bostock", h("sup", {}, "1"), ", Vadim Ogievetsky", h("sup", {}, "1"), " and Jeffrey Heer", h("sup", {}, "1")),
      h("p", { class: "pt-affil" }, h("sup", {}, "1"), " Computer Science Department of Stanford University, Stanford, CA 94305"),
      h("dl", { class: "pt-meta" },
        h("dt", {}, "Venue · year"),
        h("dd", {}, h("a", { href: "https://idl.uw.edu/papers/d3" },
          "IEEE Transactions on Visualization and Computer Graphics 17(12), 2301–2309 · 2011")),
        h("dt", {}, "DOI"),
        h("dd", {}, h("a", { href: "https://doi.org/10.1109/TVCG.2011.185" }, h("code", {}, "10.1109/TVCG.2011.185"))),
        h("dt", {}, "Code (paper ref. [6])"),
        h("dd", {}, "d3.js, cited as ", h("code", {}, "mbostock.github.com/d3/"), " · now ",
          h("a", { href: "https://github.com/d3/d3" }, h("code", {}, "github.com/d3/d3")))));

    const el = workbench({
      id: "paper-title",
      kicker: "THE PAPER · 2011",
      title: "D³: Data-Driven Documents",
      lead: h("span", {}, "Bind data ", h("strong", {}, "straight to the page’s own elements"), ", with no toolkit scenegraph in between."),
      visual: h("div", { class: "pt-body" }, credits, visual),
      previewVisual: visual,
      foot: h("span", {}, "Press → to start"),
    });
    return {
      group: "paper",
      notes: "What: The paper's title, authors, affiliation, venue, DOI and code link, with three records joining to three native rect elements.\nWhy: D3's central claim is representational transparency: data is bound to the standard DOM rather than a toolkit-specific scenegraph.\nWhen: Read the title and authors, then move on to the checkmark bet.",
      el,
      ...stepper(0, { el }),
    };
  },
});
