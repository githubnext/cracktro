import { select } from '../d3-selection/d3-selection.js';

const title = "Keep B, not its slot";
const steps = ["Join B and D by ID. The exact checked node 02 moves from slot 2 to slot 1; the next list is B, D."];

window.CracktroDeck.slide({
  id: "finale", scope: true,
  css: `
    .finale-bench { --gap:24px; display:grid; gap:16px; }
    .finale-prompt { display:flex; align-items:baseline; justify-content:space-between; gap:24px; }
    .finale-prompt h3 { font-size:42px; }
    .finale-prompt code { color:var(--ink); font:720 39px/1 var(--mono); }
    .finale-board { position:relative; height:285px; }
    .finale-slots { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:var(--gap); height:100%; }
    .finale-slot { padding:0 15px; display:grid; grid-template-rows:43px 1fr; }
    .finale-slot::after { content:""; border:2px dashed var(--rule); border-radius:3px; }
    .finale-list { position:absolute; inset:43px 0 0; padding:0; }
    .finale-list .d3-row { position:absolute; inset:0 auto 0 0; display:grid;
      width:calc((100% - 2 * var(--gap)) / 3); padding:22px 28px;
      grid-template-rows:auto 1fr auto; justify-items:start; align-items:center;
      border:2px solid var(--rule); border-block-start:10px solid var(--ink);
      transform:translateX(calc(var(--tile-slot) * (100% + var(--gap)))); }
    .finale-list [data-d3-checked="true"] { background:var(--mint); border-block-start-color:var(--pine); z-index:1; }
    .finale-new { animation:finale-enter .35s ease-out .5s both paused; }
    @keyframes finale-enter { from { opacity:0; translate:0 14px; } to { opacity:1; translate:none; } }
    .cr-still .finale-new { animation:none; }
    .finale-trail { color:var(--pine); font:750 24px/1 var(--mono); }
    .finale-list .d3-check { color:var(--pine); font:800 31px/1 var(--mono); }
    .finale-record { font-size:98px; line-height:1; }
    .finale-serial { color:var(--ink); font:750 30px/1 var(--mono); }
    .finale-proof { min-height:59px; display:flex; align-items:center; gap:25px; padding:10px 18px;
      border-inline-start:8px solid var(--pine); background:var(--surface); font-weight:680; }
    .finale-proof code { color:var(--pine); font:750 29px/1 var(--mono); }
  `,
  build({ h, s, stepper, workbench }) {
    const original = ["A", "B", "C"].map(id => ({ id }));
    const next = ["B", "D"].map(id => ({ id }));
    const serials = { A: "01", B: "02", C: "03", D: "04" };
    const list = h("ol", { class: "finale-list", role: "list", "aria-label": "Live keyed list", "data-d3-lane": "key" });
    const proof = h("div", { class: "finale-proof", role: "status" });
    const route = h("span", { class: "finale-trail" });
    const foot = h("span", {});
    const visual = h("div", { class: "finale-bench" },
      h("div", { class: "finale-prompt" }, h("h3", {}, "Next list: ", h("code", {}, "[B, D]")),
        route),
      h("div", { class: "finale-board" },
        h("div", { class: "finale-slots", "aria-hidden": "true" },
          [1, 2, 3].map(slot => h("div", { class: "finale-slot d3-status" }, `SLOT ${slot}`))),
        list),
      proof);
    const el = workbench({
      id: "finale", kicker: "ONE LAST MOVE / SYNTHETIC", title,
      lead: "Reset to A, B, C. Only B and D are next. Which native node will take the first slot?",
      visual, foot,
    });
    let originalChecked;

    return {
      el, group: "finale",
      ...stepper(1, { el, describe: steps, onStep(step) {
        select(list).selectAll("li.d3-row").data(step ? next : original, d => d.id).join(
          enter => enter.append(record => {
            const serial = serials[record.id];
            const checked = serial === "02";
            return h("li", { class: `d3-row d3-tween cr-motion${record.id === "D" ? " finale-new" : ""}`, "data-cr-chart-mark": "",
              "data-d3-node": serial, "data-d3-checked": String(checked) },
            h("span", { class: "finale-serial d3-mark" }, `NODE ${serial}`),
            h("strong", { class: "finale-record" }),
            h("span", { class: checked ? "d3-check" : "d3-status" }, checked ? "✓ CHECKED" : "No check"));
          }),
        ).attr("data-d3-id", d => d.id)
          .style("--tile-slot", (_d, i) => i)
          .select(".finale-record").text(d => d.id);
        originalChecked ??= list.querySelector('[data-d3-checked="true"]');
        const same = list.firstElementChild === originalChecked;
        route.textContent = step ? "NODE 02: SLOT 2 → SLOT 1" : "MATCH BY ID";
        if (step) {
          proof.replaceChildren(h("code", {}, `firstNode === checkedNode → ${same}`),
            h("span", {}, "Same checked node, one slot to the left."));
        } else {
          proof.textContent = "Node 02 is checked. Where will that exact element go?";
        }
        foot.textContent = step ? "If state belongs to the item, key by the item." : "Press Right to make the move.";
      } }),
      notes: "What: A shorter synthetic list moves the checked B tile into slot 1 without replacing it.\nWhy: Matching B by ID saves the actual native element that already owns the check.\nWhen: Give a repeatable item a stable key when its state should follow it rather than the slot.",
    };
  },
});
