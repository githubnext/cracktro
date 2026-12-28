import { select } from "../d3-selection/d3-selection.js";

const title = "Inspect the checked node.";
const steps = [
  "Separate the three identities: n2 is the native list element that owns the check, B is its bound record, and row 2 is only its position.",
  "Inspect the CSS rule on the same n2 element: its class paints the background; neither the bound record nor the slot paints it.",
];

window.CracktroDeck.slide({
  id: "inspect",
  scope: true,
  css: `
    .inspect-bench { display:grid; grid-template-columns:minmax(0,1fr) 102px minmax(0,1fr); align-items:center; }
    .inspect-panel { min-height:420px; padding:22px 28px 24px; background:var(--surface); border:2px solid var(--rule); }
    .inspect-panel h3 { font:750 24px/1.2 var(--mono); letter-spacing:.08em; text-transform:uppercase; }
    .inspect-board { display:grid; grid-template-columns:112px minmax(0,1fr); gap:16px; margin-top:24px; }
    .inspect-slots, .inspect-list { display:grid; grid-template-rows:84px 112px 84px; gap:10px; }
    .inspect-slots span { display:grid; align-items:center; }
    .inspect-list { padding:0; }
    .inspect-tile { list-style:none; display:grid; grid-template-columns:142px 1fr auto; align-items:center; gap:12px;
      padding:0 18px; border:2px solid var(--rule); border-inline-start:7px solid var(--ink); }
    .inspect-checked { background-color:var(--mint); }
    .inspect-serial { font:780 44px/1 var(--mono); color:var(--ink); }
    .inspect-checked .inspect-serial { font-size:68px; letter-spacing:-.08em; }
    .inspect-record { font-size:48px; line-height:1; }
    .inspect-tile .d3-check { font-size:26px; white-space:nowrap; }
    .inspect-probe { width:100%; display:block; }
    .inspect-probe path { transform:translateX(-16px); }
    [data-step="1"] .inspect-probe path, [data-step="2"] .inspect-probe path { transform:translateX(0); }
    .inspect-fields { margin:19px 0 0; }
    .inspect-fields > div { min-height:64px; display:grid; grid-template-columns:220px minmax(0,1fr); align-items:center;
      column-gap:10px; border-top:2px solid var(--rule); }
    .inspect-fields dt { color:var(--muted); font:700 23px/1 var(--mono); text-transform:uppercase; }
    .inspect-fields dd { display:flex; align-items:center; justify-content:space-between; gap:10px;
      margin:0; font:750 30px/1 var(--mono); white-space:nowrap; }
    .inspect-detail { color:var(--pine); font:700 22px/1 var(--mono); white-space:nowrap; }
    .inspect-css { min-height:116px; padding:15px 17px; border:2px solid var(--rule); background:var(--paper); }
    .inspect-css small { display:block; margin-bottom:9px; color:var(--muted); font:700 21px/1 var(--mono); }
    .inspect-css code { font:650 24px/1.1 var(--mono); }
    .inspect-css p { font:630 26px/1.2 var(--sans); }
  `,
  build: ({ h, s, stepper, workbench }) => {
    const records = ["A", "B", "C"].map(id => ({ id }));
    const list = h("ol", { class: "inspect-list", role: "list", "aria-label": "Original list, before sorting" });
    const tiles = select(list).selectAll("li").data(records).join(enter => enter.append((record, index) => {
      const serial = `n${index + 1}`;
      const checked = index === 1;
      return h("li", {
        class: checked ? "inspect-tile inspect-checked" : "inspect-tile",
        "data-d3-node": serial,
        "data-d3-checked": String(checked),
      },
      h("span", { class: "inspect-serial", "aria-label": `Node ${serial}` }, serial),
      h("strong", { class: "inspect-record" }, record.id),
      h("span", { class: checked ? "d3-check" : "d3-status" }, checked ? "✓ CHECKED" : "No check"));
    }));
    const target = tiles.filter('[data-d3-checked="true"]');
    const node = target.node();
    const serial = node.dataset.d3Node;
    const position = Array.from(list.children).indexOf(node) + 1;
    const fields = [
      ["Native element", `${serial} · <${node.localName}>`, "OWNS CHECK"],
      ["Record data", `{id: "${target.datum().id}"}`, "BOUND DATA"],
      ["List slot", `row ${position}`, "POSITION ONLY"],
    ].map(([label, value, meaning]) => {
      const detail = h("span", { class: "inspect-detail", hidden: true }, meaning);
      return {
        detail,
        row: h("div", {}, h("dt", {}, label), h("dd", {}, value, detail)),
      };
    });
    const rule = h("div", { class: "d3-slide-in cr-motion", hidden: true },
      h("code", {}, ".inspect-checked {"),
      h("br"),
      h("code", {}, "  background-color: var(--mint); }"));
    const hint = h("p");
    const foot = h("span", { role: "status" });
    const visual = h("div", { class: "inspect-bench" },
      h("section", { class: "inspect-panel" }, h("h3", {}, "Before sorting"),
        h("div", { class: "inspect-board" },
          h("div", { class: "inspect-slots d3-status", "aria-hidden": "true" },
            records.map((_, i) => h("span", {}, `ROW ${i + 1}`))),
          list)),
      s("svg", { class: "inspect-probe", viewBox: "0 0 102 420", "aria-hidden": "true" },
        s("path", {
          class: "d3-tween cr-motion", d: "M24 223H39Q51 223 51 211V116Q51 104 63 104H91M75 88 91 104 75 120",
          fill: "none", stroke: "var(--pine)", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round",
        })),
      h("section", { class: "inspect-panel" }, h("h3", {}, "Node inspector"),
        h("dl", { class: "inspect-fields" }, fields.map(field => field.row)),
        h("div", { class: "inspect-css" }, h("small", {}, "BROWSER CSS · ON THE SELECTED ELEMENT"), hint, rule)));
    const el = workbench({
      id: "inspect", kicker: "BEFORE THE SORT / SYNTHETIC", title,
      lead: "Record B, row 2 and node n2 line up. Only the node owns the check.",
      visual, foot,
    });

    return {
      group: "identity",
      notes: "What: Inspect the checked native <li>, its bound synthetic record and its current position before sorting.\nWhy: The local check and CSS belong to the element; the record and the slot can change independently of that element.\nWhen: Before predicting either sort, name the thing whose state should persist.",
      el,
      ...stepper(steps.length, { el, describe: steps, onStep(step) {
        for (const { detail } of fields) detail.hidden = step === 0;
        hint.hidden = step === 2;
        rule.hidden = step !== 2;
        hint.textContent = step === 0 ? "Next: separate the element, record and slot." : "Next: check what paints the element.";
        foot.textContent = [
          "Start with n2 (node 02). The check is attached there.",
          "n2 owns the check. B is bound data. Row 2 is only a position.",
          "Browser DevTools can inspect the native node and its matching CSS rule.",
        ][step];
      } }),
    };
  },
});
