window.CracktroDeck.slide({
  id:"instruments", scope:true,
  css:`
    .instrument-study { display:grid; grid-template-rows:474px 68px 62px; gap:16px; }
    .instrument-study > svg { display:block; width:100%; height:100%; }
    .instrument-tools { display:flex; align-items:center; gap:14px; }
    .instrument-tools button { font-size:26px; padding-inline:16px; }
    .instrument-verdict { align-self:center; border-left:7px solid var(--teal); padding-left:20px; font-weight:680; }
    .instrument-advance { --cr-tween:opacity .36s ease-out, transform .36s ease-out; }
    .instrument-study.is-question .instrument-detail { visibility:hidden; }
    .instrument-study.is-question .instrument-advance { opacity:0; transform:translateY(10px); }
    .slide.dc .instrument-tools button.primary:disabled { color:var(--paper); background:var(--teal); border-color:var(--teal); }
  `,
  build({ frame, chart, labels, h, s, button, showMath, stepper, hbib, preview, ink, muted, teal, amber, rule }) {
    const campuses = ["EDU1", "EDU2", "EDU3"];
    const enterprises = ["PRV1", "PRV2"];
    const cloud = ["CLD1", "CLD2", "CLD3", "CLD4", "CLD5"];
    const sniffers = [1, 1, 1, 0, 4, 0, 0, 0, 0, 0];
    const sites = [...campuses, ...enterprises, ...cloud];
    const text = labels(690, 28);
    const line = (d, stroke = rule, width = 4, dash) =>
      s("path", { d, fill:"none", stroke, "stroke-width":width, "stroke-dasharray":dash });
    const box = (x, y, width, height, stroke = rule, fill = "var(--paper)", radius = 10) =>
      s("rect", { x, y, width, height, rx:radius, fill, stroke, "stroke-width":3 });
    const mark = (x, y) => line(`M${x - 8} ${y} l6 6 11 -13`, teal, 4);
    const center = (x, y, value, size, fill) => text(x, y, value, size, fill, "middle");
    const trace = (...children) => s("g", {
      class:"instrument-advance cr-motion", "data-cr-chart-mark":"",
    }, ...children);
    const tier = (y, label) => s("g", {}, box(124, y, 225, 56, ink), center(236.5, y + 37, label, 27, ink));
    const siteX = i => 814 + i * 88;
    const cohort = (start, end, caption) => s("g", {},
      line(`M${siteX(start) - 39} 86 H${siteX(end) + 39}`),
      center((siteX(start) + siteX(end)) / 2, 73, caption, 23, muted));
    const topology = s("g", {},
      text(24, 39, "Canonical topology", 28, ink),
      line("M236 129 V154 M236 210 V235 M236 291 V315 M108 315 H365 M108 315 V334 M365 315 V334"),
      tier(73, "Core"), tier(154, "Aggregation"), tier(235, "Edge"),
      box(36, 334, 144, 56), center(108, 371, "Rack", 26, ink),
      box(293, 334, 144, 56), center(365, 371, "Rack", 26, ink),
      line("M349 96 H415 V253 H349 M349 173 H415 M415 161 H506", teal, 3),
      line("M349 113 H451 V266 H349 M451 227 H506", amber, 3, "7 7"),
      trace(line("M349 278 H398 V293 H506", teal, 5)),
      text(24, 442, "Schematic, not every site’s layout", 24, muted));
    const overlapColumn = sniffers.findIndex((count, i) => count && i >= campuses.length);
    const coverage = s("g", {},
      text(517, 39, "Measurement coverage by site", 28, ink),
      cohort(0, 2, "UNIVERSITY"), cohort(3, 4, "ENTERPRISE"), cohort(5, 9, "CLOUD · ONE OPERATOR"),
      ...sites.map((site, i) => center(siteX(i), 120, site, 23, ink)),
      line("M517 187 H1646 M517 253 H1646 M517 319 H1646", rule, 2),
      text(517, 168, "Bytes in / out", 26, teal),
      text(517, 234, "Generic discards", 26, amber),
      ...sites.map((_, i) => mark(siteX(i), 159)),
      ...sites.map((_, i) => i >= 3
        ? center(siteX(i), 236, "●", 23, amber)
        : center(siteX(i), 234, "–", 24, muted)),
      trace(box(siteX(overlapColumn) - 33, 207, 66, 105, amber, "none"),
        text(517, 300, "Packet timestamps", 26, teal), ...sniffers.map((count, i) => count
        ? s("g", {}, box(siteX(i) - 23, 268, 46, 39, teal, teal, 7),
          center(siteX(i), 297, String(count), 25, "var(--paper)"))
        : center(siteX(i), 300, "–", 24, muted))),
      text(517, 360, "✓ / ● collected     – not collected", 23, muted),
      s("g", { class:"instrument-detail" },
        text(1010, 360, "Number = traced switches at that site", 23, muted),
        text(517, 407, "Byte counters: all 10 sites  ·  Discards: 7 of 10 sites, enterprise and cloud", 27, ink),
        text(517, 449, "Packet traces: 7 edge switches across 4 of 10 sites, none in cloud", 27, teal)));
    const art = preview(chart(1664, 474, {}, topology, coverage), "visual");

    const reveal = () => window.CracktroDeck.deck().step(1);
    const choices = ["Byte counters", "Discard counters", "Packet traces"].map(label => button(label, () => choose(label)));
    const verdict = h("p", { class:"instrument-verdict", role:"status" }, "Choose the instrument that can resolve packet spacing.");
    function choose(label) {
      if (label === "Packet traces") reveal();
      else verdict.textContent = label === "Byte counters"
        ? "Byte counters total traffic between polls; they do not timestamp packets."
        : "Discard counters total dropped packets; they do not timestamp arrivals.";
    }
    const math = showMath({
      title:"Count sites and switches separately",
      steps:[
        { text:"Benson, Akella & Maltz (2010), §3.1 and Tables 2–3. Count sites by cohort, not the number of devices in each site. These are exact reported coverage counts, not estimates." },
        { text:"S is the number of studied sites. E, P and C count university, private enterprise and commercial cloud sites, respectively. Byte counters were polled at every site; discards were polled only in P and C.", math:"S = E + P + C = 3 + 2 + 5 = 10; D = P + C = 2 + 5 = 7" },
        { text:"N is the number of trace sites; L is the number of sniffing locations. Count the named sites once each, then sum switch locations. The highlighted cells are the four site-level addends.", math:"N = 3 + 1 = 4; L = 1 + 1 + 1 + 4 = 7" },
        { text:"The trace sites are EDU1, EDU2, EDU3 and PRV2. The only trace site with discard polls is PRV2. The paper does not match those two measurements on the same link at the same time." },
        { text:"The byte polls were spaced 1–30 minutes and covered at least 10 days per site. Mirrored packet traces span 12 hours across multiple days and the authors binned results at 10 µs. That bin width is not a measured burst duration." },
        { text:"The network is an original schematic of Figure 1, not a site map. Section 3.3 describes two-tier designs for EDU1, EDU2 and PRV1, a star for EDU3, and a three-tier design for PRV2. Cloud topology was inferred from configurations and operator descriptions." },
      ],
    });
    const detail = h("div", { class:"instrument-study is-question" },
      art, h("div", { class:"instrument-tools", role:"group", "aria-label":"Which instrument resolves packet spacing?" }, ...choices, math), verdict);
    const el = frame("Audit the template  /  Measurement coverage", "Check coverage before linking events",
      "Byte totals and packet timing answer different questions.",
      detail, h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · Fig. 1, Tables 1–3"));
    return {
      el, group:"template", stepNav:true,
      ...stepper(1, { el, describe:["Reveal the packet-timing sites and the PRV2 overlap."], onStep:i => {
        detail.classList.toggle("is-question", i === 0);
        art.setAttribute("aria-label", i > 0
          ? "Byte counters cover all 10 sites. Discard polls cover 7 of 10 sites: both enterprise and all cloud sites. Traces cover 7 edge switches at 4 of 10 sites: 1 each at EDU1 through EDU3 and 4 at PRV2; none in cloud."
          : "Canonical rack-to-core network. Byte counters cover every studied site. Generic discard counters cover enterprise and cloud.");
        choices.forEach((choice, index) => {
          choice.disabled = i > 0;
          choice.classList.toggle("primary", i > 0 && index === 2);
        });
        verdict.textContent = i > 0
          ? "Only PRV2 has both traces and discard counts. No same-link, same-time match was shown."
          : "Choose the instrument that can resolve packet spacing.";
      } }),
      notes:"What: Polls cover more sites than mirrored packet traces.\nWhy: A discard count does not say when a burst happened or why a packet was dropped.\nWhen: Ask which instrument gives packet spacing, then reveal the edge-switch coverage and the single overlapping site.",
    };
  },
});
