import { select } from '../d3-selection/d3-selection.js';

const title = "Same count. One node leaves.";
const steps = [
  "Match by ID before changing the visible list: C and A update, D enters, and B exits.",
  "Apply the join. C and A keep their nodes, D gets node 04, and checked node 02 is removed. The list still contains three tiles.",
];

window.CracktroDeck.slide({
  id: "replace", scope: true,
  css: `
    .replace-grid .d3-lane { display:grid; gap:13px; grid-template-rows:auto 272px auto; }
    .replace-grid h3 { font-size:37px; }
    .replace-list { position:relative; padding:0; }
    .replace-list .d3-row { position:absolute; inset:0 0 auto; height:84px; display:grid;
      grid-template-columns:164px 1fr auto; align-items:center; gap:14px;
      border:2px solid var(--rule); border-inline-start:8px solid var(--ink);
      transform:translateY(var(--tile-y)); }
    .replace-list [data-d3-checked="true"] { background:var(--mint); border-inline-start-color:var(--pine); z-index:1; }
    .replace-list [data-d3-route="exit"] { border-inline-start-color:var(--rust); background:var(--peach); }
    .replace-list [data-d3-route="enter"] { border-inline-start-color:var(--pine); }
    .replace-serial { font:750 31px/1 var(--mono); }
    .replace-record { font-size:51px; line-height:1; }
    .replace-list .d3-check { font-size:27px; white-space:nowrap; }
    .replace-routes { list-style:none; padding:0; display:grid; gap:10px; grid-template-rows:repeat(3,84px); }
    .replace-route { display:grid; grid-template-columns:62px 146px 1fr; align-items:center;
      gap:12px; padding:0 20px; border:2px dashed var(--rule); }
    .replace-route strong { font-size:45px; }
    .replace-route[data-d3-route] { border-style:solid; border-inline-start:8px solid var(--pine); }
    .replace-route[data-d3-route="enter"] { background:var(--mint); }
    .replace-out[data-d3-route="exit"] { color:var(--rust); }
    .replace-result { font:750 28px/1 var(--mono); color:var(--pine); text-transform:uppercase; }
    .replace-out { min-height:32px; }
  `,
  build({ h, s, stepper, workbench }) {
    const original = ["A", "B", "C"].map(id => ({ id }));
    const next = ["C", "A", "D"].map(id => ({ id }));
    const serials = { A: "01", B: "02", C: "03", D: "04" };
    const key = d => d.id;
    const list = h("ol", { class: "replace-list", role: "list", "aria-label": "Live nodes", "data-d3-lane": "key" });
    const count = h("p", { class: "d3-status" });
    const out = h("p", { class: "d3-status replace-out" });
    const status = h("span", { role: "status" });
    const routes = next.map(({ id }) => {
      const result = h("span", { class: "replace-result" });
      const detail = h("span", { class: "d3-status" });
      const row = h("li", { class: "replace-route" }, h("strong", {}, id), result, detail);
      return { id, row, result, detail };
    });
    const el = workbench({
      id: "replace", kicker: "MEMBERSHIP TEST / SYNTHETIC", title,
      lead: "A, B, C becomes C, A, D. Which earlier tiles can D3 keep when it matches by ID?",
      visual: h("div", { class: "d3-lanes replace-grid" },
        h("section", { class: "d3-lane" }, h("h3", {}, "Live list"), list, count),
        h("section", { class: "d3-lane" }, h("h3", {}, "Incoming IDs"),
          h("ul", { class: "replace-routes", role: "list" }, routes.map(route => route.row)), out)),
      foot: status,
    });
    let pending, results, exiting;
    let applied = false;

    function match(data) {
      if (new Set(data.map(key)).size !== data.length) throw new Error("This demo requires unique IDs.");
      return select(list).selectAll("li.d3-row").data(data, key);
    }

    function commit(update) {
      update.join(
        enter => enter.append(record => {
          const serial = serials[record.id];
          const checked = serial === "02";
          return h("li", { class: "d3-row d3-tween cr-motion", "data-cr-chart-mark": "",
            "data-d3-node": serial, "data-d3-checked": String(checked) },
          h("span", { class: "replace-serial d3-mark" }, `NODE ${serial}`),
          h("strong", { class: record.id === "D" ? "replace-record d3-slide-in cr-motion" : "replace-record" }),
          h("span", { class: checked ? "d3-check" : "d3-status" }, checked ? "✓ CHECKED" : "No check"));
        }),
        update => update,
        exit => exit.remove(),
      ).attr("data-d3-id", key)
        .style("--tile-y", (_d, i) => `${i * 94}px`)
        .select(".replace-record").text(key);
    }

    function onStep(step) {
      if (!list.firstElementChild || (applied && step < 2)) {
        commit(match(original));
        pending = undefined;
        applied = false;
      }
      if (step === 0) {
        pending = undefined;
        select(list).selectAll("li.d3-row").attr("data-d3-route", null);
      } else if (!pending) {
        // .data() finds the matches now; .join() will change the visible list on the next beat.
        pending = match(next);
        results = new Map();
        pending.each(function(d) { results.set(d.id, { type: "update", node: this }); });
        pending.enter().each(d => results.set(d.id, { type: "enter" }));
        exiting = pending.exit().node();
        pending.exit().attr("data-d3-route", "exit");
      }
      if (step === 2 && !applied) {
        commit(pending);
        applied = true;
      }
      for (const { id, row, result, detail } of routes) {
        const route = step ? results.get(id) : null;
        const tile = step === 2 ? list.querySelector(`[data-d3-id="${id}"]`) : null;
        select(row).attr("data-d3-route", route?.type ?? null);
        if (tile) select(tile).attr("data-d3-route", route.type);
        result.textContent = route?.type ?? "—";
        detail.textContent = !route ? "Find its match" : route.type === "enter"
          ? tile ? `New node ${tile.dataset.d3Node}` : "No old node"
          : `${tile === route.node ? "Kept" : "Matches"} node ${route.node.dataset.d3Node}`;
      }
      select(out).attr("data-d3-route", step ? "exit" : null);
      out.textContent = step
        ? `EXIT · B · node ${exiting.dataset.d3Node} · ${exiting.parentNode === list ? "no incoming B" : "removed"}`
        : "Next: match old nodes to incoming IDs.";
      count.textContent = `${list.children.length} native HTML tiles`;
      status.textContent = [
        "Predict what happens to the checked node, then press Right.",
        "The matches are known. Press Right to apply them.",
        "Still three tiles, but the checked node is gone.",
      ][step];
    }

    return {
      el, group: "mechanism",
      ...stepper(2, { el, describe: steps, onStep }),
      notes: "What: In this synthetic list, replacing B with D keeps the count at three but changes which nodes exist.\nWhy: D3 partitions the keyed join into update for matching IDs, enter for unmatched incoming IDs, and exit for unmatched old nodes.\nWhen: Check the membership, not the length, when you expect a node to survive.",
    };
  },
});
