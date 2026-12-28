import { select } from '../d3-selection/d3-selection.js';

const title = "Same order. Different checked labels.";
const steps = ["Sort both lists to C, A, B. Node 02 is still checked in both lists: it now shows A by index and still shows B by key."];

window.CracktroDeck.slide({
  id: "join", scope: true,
  css: `
    .join-grid .d3-lane { display:grid; gap:16px; }
    .join-heading { display:flex; align-items:baseline; justify-content:space-between; gap:16px; }
    .join-heading h3 { font-size:37px; }
    .join-heading code { color:var(--muted); font:650 24px/1 var(--mono); white-space:nowrap; }
    .join-board { position:relative; display:grid; gap:10px; grid-template-rows:repeat(3,84px); }
    .join-slot { width:54px; display:grid; align-items:center; }
    .join-list { position:absolute; inset:0 0 0 54px; padding:0; }
    .join-list .d3-row { position:absolute; inset:0 0 auto; height:84px; display:grid;
      grid-template-columns:164px 1fr auto; align-items:center; gap:14px;
      border:2px solid var(--rule); border-inline-start:8px solid var(--ink);
      transform:translateY(var(--tile-y)); }
    .join-list [data-d3-checked="true"] { background:var(--mint); border-inline-start-color:var(--pine); z-index:1; }
    .join-serial { color:var(--ink); font:750 31px/1 var(--mono); }
    .join-record { font-size:51px; line-height:1; }
    .join-list .d3-check { min-width:144px; text-align:end; font-size:27px; white-space:nowrap; }
    .join-foot { display:flex; flex:1; gap:24px; align-items:center; justify-content:space-between; }
    .join-foot .cr-evb { flex:none; display:inline-flex; align-items:center; gap:9px; width:auto; height:44px;
      padding:0 12px; opacity:1; color:var(--muted); border:1px solid var(--rule);
      font:650 21px/1 var(--mono); white-space:nowrap; }
    .join-foot .cr-evb:is(:hover, :focus-visible) { color:var(--ink); background:var(--mint); }
  `,
  build({ h, s, stepper, workbench }) {
    const original = ["A", "B", "C"].map(id => ({ id }));
    const sorted = ["C", "A", "B"].map(id => ({ id }));
    const lanes = [
      { id: "index", label: "By index", code: ".data(next)" },
      { id: "key", label: "By stable key", code: ".data(next, d => d.id)", key: d => d.id },
    ].map(lane => {
      const list = h("ol", { class: "join-list", role: "list", "aria-label": lane.label, "data-d3-lane": lane.id });
      const status = h("p", { class: "d3-status" });
      const card = h("section", { class: "d3-lane" },
        h("div", { class: "join-heading" }, h("h3", {}, lane.label), h("code", {}, lane.code)),
        h("div", { class: "join-board" },
          [1, 2, 3].map(slot => h("span", { class: "join-slot d3-status", "aria-hidden": "true" }, String(slot))),
          list),
        status);
      return { ...lane, list, status, card, stamped: null };
    });
    const status = h("span", { role: "status" });
    const evidence = window.CracktroDeck.evidence({
      kind: "code",
      file: "src/selection/join.js",
      title: "Modern join: exit, merge, order",
      first: 9,
      lines: [
        "  if (onupdate != null) {",
        "    update = onupdate(update);",
        "    if (update) update = update.selection();",
        "  }",
        "  if (onexit == null) exit.remove(); else onexit(exit);",
        "  return enter && update ? enter.merge(update).order() : update;",
      ],
      mark: [13, 14],
      href: "https://github.com/d3/d3-selection/blob/ec6aa4a8eaa7d52eeb7a085190ebccdfc12a14b1/src/selection/join.js?plain=1#L9-L14",
      note: "The default exit removes old nodes; the return orders the merged enter and update selections. D3 Selection contributors, ISC.",
    });
    evidence.append("Show evidence");
    const el = workbench({
      id: "join", kicker: "SORT TEST / SYNTHETIC", title,
      lead: "Sort both lists to C, A, B. Which record will sit on the checked node in each list?",
      visual: h("div", { class: "d3-lanes join-grid" }, lanes.map(lane => lane.card)),
      foot: h("div", { class: "join-foot" }, status, evidence),
    });

    function render(lane, data, didSort) {
      select(lane.list).selectAll("li.d3-row").data(data, lane.key).join(
        enter => enter.append((_record, i) => {
          const serial = String(i + 1).padStart(2, "0");
          const checked = i === 1;
          return h("li", { class: "d3-row d3-tween cr-motion", "data-cr-chart-mark": "",
            "data-d3-node": serial, "data-d3-checked": String(checked) },
          h("span", { class: "join-serial d3-mark" }, `NODE ${serial}`),
          h("strong", { class: "join-record" }),
          h("span", { class: checked ? "d3-check" : "d3-status" }, checked ? "✓ CHECKED" : "No check"));
        }),
      ).attr("data-d3-id", d => d.id)
        .style("--tile-y", (_d, i) => `${i * 94}px`)
        .select(".join-record").text(d => d.id);
      const stamped = lane.list.querySelector('[data-d3-checked="true"]');
      lane.stamped ??= stamped;
      const same = stamped === lane.stamped;
      const { d3Node, d3Id } = stamped.dataset;
      lane.status.textContent = didSort
        ? `${same ? "Same node" : "New node"} ${d3Node} · now shows ${d3Id}`
        : `Node ${d3Node} starts with ${d3Id}`;
    }

    return {
      el, group: "identity",
      ...stepper(1, { el, describe: steps, onStep(step) {
        for (const lane of lanes) render(lane, step ? sorted : original, step === 1);
        status.textContent = step
          ? "Index kept the slots. Key moved the nodes."
          : "Make your prediction, then press Right to sort.";
      } }),
      notes: "What: The same synthetic sort gives two identical label sequences, but the checks land on different records.\nWhy: Index matches existing nodes by position; a stable key matches by record ID. Both keep the check on the same native node.\nWhen: Choose by what the state belongs to: a position or an item. Press Left to run the comparison again.",
    };
  },
});
