window.CracktroDeck.slide({
  id:"bins", scope:true,
  css:`
    .bins-study { display:grid; grid-template-rows:64px 208px 1fr; gap:14px; }
    .bins-controls { display:flex; align-items:center; gap:22px; }
    .bins-controls > span { color:var(--muted); font-size:27px; }
    .bins-strip { display:block; width:100%; height:208px; }
    .bins-detail { display:grid; grid-template-columns:1.06fr 1fr; gap:40px; }
    .bins-detail[hidden], .bins-opening[hidden] { display:none; }
    .bins-opening { border-top:2px solid var(--rule); padding-top:22px; color:var(--muted); }
    .bins-detail > div { border-top:2px solid var(--rule); padding-top:9px; }
    .bins-detail h3 { color:inherit; margin:0 0 4px; font:750 31px/1.15 system-ui,sans-serif; }
    .bins-detail table { color:inherit; border-collapse:collapse; width:100%; font-size:24px; line-height:1.13; }
    .bins-detail :is(td,th) { padding:2px 7px; text-align:left; border-bottom:1px solid var(--rule); }
    .bins-detail th:first-child { padding-left:0; }
    .bins-detail td { font-family:ui-monospace,monospace; white-space:nowrap; }
    .bins-detail strong { color:var(--teal); }
    .bins-detail .bins-change { color:var(--amber); font-weight:800; }
    .bins-detail p { color:var(--muted); font-size:24px; line-height:1.17; margin-top:7px; }
    .bins-study .bins-ink { --cr-tween:opacity .42s ease, clip-path .42s ease; }
  `,
  build({ h, s, frame, chart, labels, linear, stepper, button, showMath, hbib, preview, ink, teal, amber, muted, rule }) {
    const fits = [
      ["Within-ON gap", "0.011119", "0.013792", "0.059716", "0.027664"],
      ["ON duration", "0.016093", "0.016516", "0.01695", "0.03225"],
      ["OFF duration", "0.081732", "0.090269", "0.11594", "0.66908"],
    ];
    // Matched by heading (gap, ON, OFF), not by the paper's column order.
    const samples = [
      ["PRV2-1", "LLL", "WEL"], ["PRV2-2", "LLL", "LLW"],
      ["PRV2-3", "LLL", "LEW"], ["PRV2-4", "LLL", "LWL"],
      ["EDU1", "WWL", "LWL"], ["EDU2", "WWL", "WWL"], ["EDU3", "WWL", "WWL"],
    ];
    const changed = samples.filter(([, a, b]) => a !== b).length;
    const text = labels(690, 29);
    const x = linear([0, 110], [8, 1656]).position;
    // Approximate activity locations read from Fig. 6; not digitized bin counts.
    const fine = [[0,1],[4,14],[20,22],[24,26],[28,30],[32,34],[35,37],[39,41],[43,46],[47,50],[51,54],[55,57],[59,62],[63,66],[67,74],[76,82],[83,85],[87,90],[91,94],[95,100],[101,104],[106,109]];
    const coarse = [[0,3],[4,14],[20,23],[24,27],[28,31],[32,34],[35,38],[39,42],[43,46],[47,50],[51,54],[55,58],[59,61],[63,66],[67,74],[76,81],[83,86],[87,90],[91,94],[95,99],[101,105],[106,110]];
    const trace = (spans, thick) => s("g", { class:"bins-ink cr-motion", "data-cr-chart-mark":"" },
      ...spans.map(([a, b], i) => {
        const count = Math.ceil((b - a) / (thick ? 1.65 : .55));
        return s("path", {
          d:Array.from({ length:count }, (_, j) => {
            const px = x(a + (b - a) * j / count);
            return `M${px} 143v-${thick ? 24 + (i * 19 + j * 13) % 32 : 39}`;
          }).join(" "),
          stroke:teal, "stroke-width":thick ? 9 : 3.5,
        });
      }));
    const narrow = trace(fine, false);
    const wide = trace(coarse, true);
    const bracket = (a, b, y, labelX, labelY, label, color = ink) => s("g", {},
      s("path", {
        d:`M${x(a)} ${y + 9}v-9H${x(b)}v9M${(x(a) + x(b)) / 2} ${y}L${labelX} ${labelY + 7}`,
        fill:"none", stroke:color, "stroke-width":2.5,
      }),
      text(labelX, labelY, label, 27, color, "middle"));
    const art = chart(1664, 208, { class:"bins-strip" },
      text(8, 29, "PRV2 edge switch  /  Fig. 6  /  approximate activity redraw", 29),
      text(1656, 29, "SYNTHETIC marks · no packet-count scale", 27, muted, "end"),
      s("path", { d:"M8 143H1656", stroke:rule, "stroke-width":2 }),
      narrow, wide,
      bracket(5, 13, 79, 124, 63, "ON spell*"),
      bracket(14.5, 20, 118, 301, 63, "OFF spell*", amber),
      bracket(25.5, 26.2, 94, 503, 63, "Within-ON gap*", teal),
      text(8, 179, "Trace start", 25, muted),
      text(1656, 179, "Time →", 25, muted, "end"),
      text(8, 205, "*Schematic labels, not measured packet gaps or durations.", 26, muted));
    const table = (label, headings, rows) => h("table", { "aria-label":label },
      h("thead", {}, h("tr", {}, ...headings.map(value => h("th", { scope:"col" }, value)))),
      h("tbody", {}, ...rows.map(([name, ...values]) => h("tr", {},
        h("th", { scope:"row" }, name), ...values.map(value => h("td", {}, value))))));
    const comparison = (a, b) => a === b ? a : h("span", { class:"bins-change" }, `${a} → ${b}`);
    const detail = h("div", { class:"bins-detail" },
      h("div", {},
        h("h3", {}, "Fig. 7 / Printed errors, lower is better"),
        table("Printed fit errors by panel", ["Panel", "Lognormal", "Weibull", "Exp.", "Pareto"],
          fits.map(([label, best, ...rest]) => [label, h("strong", {}, best), ...rest])),
        h("p", {}, "ON leaders nearly tie. Metric unspecified; compare within panels only. Printed timing units conflict.")),
      h("div", {},
        h("h3", {}, `Tables 4–5 / ${changed} of ${samples.length} switches change fit family`),
        table("Reported aggregate and dominant-application family by matched heading",
          ["Switch", "Within-ON gap", "ON duration", "OFF duration"],
          samples.map(([name, a, b]) => [name, ...Array.from(a, (family, i) => comparison(family, b[i]))])),
        h("p", {}, "Aggregate → dominant app (one letter if unchanged).",
          h("br"), "L lognormal · W Weibull · E exponential. Not a significance test.")));
    const math = showMath({
      title:"Count bins, then compare fitted families",
      steps:() => [
        { text:`Benson, Akella & Maltz (2010), §5.2, Fig. 6(a–b), PDF p. 7. One PRV2 trace, two packet-count bin widths. Current view: ${state.current() ? 100 : 15} ms. The redraw shows approximate activity locations, not original counts.` },
        { text:"N is the packet count for bin k. Each packet's timestamp t and the trace origin t₀ are in milliseconds. The left edge is inclusive and the right edge exclusive; this is a standard formalization of counting in fixed bins.", math:"N(k, Δ) = count of packets with t₀ + kΔ ≤ t < t₀ + (k + 1)Δ" },
        { text:"For the first bin (k = 0), the two choices count packets from the same origin over different windows. Bin width is not the length of a burst.", math:["15 ms bin: t₀ ≤ t < t₀ + 15 ms", "100 ms bin: t₀ ≤ t < t₀ + 100 ms"] },
        { text:"In a separate fit procedure (§5.2, PDF pp. 6–8), an ON period is the longest run of consecutive packet gaps below arrival95, the switch's 95th percentile gap. OFF is the interval between ON runs. The strip labels these ideas schematically; no trace gaps were measured here.", math:"gᵢ = tᵢ₊₁ − tᵢ;  ON continues while gᵢ < arrival95" },
        ...fits.map(([label, l, w, e, p], i) => ({
          text:`Fig. 7${"abc"[i]}, PDF p. 8: ${label}. Select the smallest printed error (lognormal, Weibull, exponential, Pareto). The paper does not define the error formula or establish a clear common panel cohort.`,
          math:`min(${l}, ${w}, ${e}, ${p}) = ${l}`,
        })),
        { text:"Match the three metric headings in Tables 4–5, PDF pp. 7–8. Count a switch once if any of its three printed family names differs. The matched cells disagree with the prose count.", math:`(${samples.map(([, a, b]) => Number(a !== b)).join(" + ")}) / ${samples.length} = ${changed}/${samples.length}` },
        { text:"These comparisons neither fit a new model nor recover usable timing parameters. Packet counts alone do not measure link saturation, queue overflow, discards, or the cause of slow requests." },
      ],
    });
    const toggle = button("Show 100 ms bins", () => state.current() ? state.onPrev() : state.onNext());
    const readout = h("span", { role:"status" });
    const opening = h("p", { class:"bins-opening" }, "Before switching: pick a quiet stretch. Does it disappear when the bins get wider?");
    const el = frame("Audit the template / Packet timing", "Widen the bins. Keep the busy spells.",
      "One PRV2 trace alternates between busy and quiet in both views. That does not prove overflow.",
      h("div", { class:"bins-study" }, h("div", { class:"bins-controls" }, toggle, readout, math),
        preview(art, "visual"), opening, detail),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · §5.2 · Figs. 6–7, Tables 4–5"));
    const state = stepper(1, { el, describe:["Switch the same PRV2 trace from 15 ms to 100 ms bins. Busy and quiet spells remain visible."], onStep(i) {
      narrow.style.opacity = i ? "0" : "1";
      wide.style.opacity = i ? "1" : "0";
      narrow.style.clipPath = i ? "inset(0 0 0 100%)" : "inset(0)";
      wide.style.clipPath = i ? "inset(0)" : "inset(0 100% 0 0)";
      opening.hidden = !!i;
      detail.hidden = !i;
      toggle.textContent = i ? "Show 15 ms bins" : "Show 100 ms bins";
      readout.textContent = i ? "Showing 100 ms (Fig. 6b) vs 15 ms (Fig. 6a) · bin widths, not burst lengths"
        : "Showing 15 ms (Fig. 6a) vs 100 ms (Fig. 6b) · bin widths, not burst lengths";
      art.setAttribute("aria-label", `${i ? "100" : "15"} millisecond bins. Approximate redraw of one PRV2 trace with alternating busy and quiet spells. No packet-count scale.`);
    } });
    return {
      el, group:"template", stepNav:true, ...state,
      notes:"What: Switch views of one PRV2 trace. Synthetic marks show approximate activity locations, not calibrated counts; the fit values are reported.\nWhy: Busy and quiet spells survive both resolutions, but the best-fit family depends on the metric, switch and packet grouping.\nWhen: Ask what survives the switch to coarse bins, then what would establish a queue overflow on the affected link.",
    };
  },
});
