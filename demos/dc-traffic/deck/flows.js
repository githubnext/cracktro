window.CracktroDeck.slide({
  id:"flows", scope:true,
  css:`
    .flow-study { display:grid; grid-template-rows:70px 284px 1fr; gap:12px; height:100%; }
    .flow-toolbar { display:flex; align-items:center; gap:16px; }
    .flow-toolbar strong { font-size:30px; }
    .flow-art { display:block; width:100%; height:100%; border:2px solid var(--rule); border-radius:14px; }
    .flow-readouts { display:grid; grid-template-columns:1fr 1fr; align-content:start; gap:8px 32px; }
    .flow-readouts p { border-top:2px solid var(--rule); padding:6px 0; color:var(--muted); font-size:27px; }
    .flow-readouts strong { color:var(--ink); }
    .flow-answer { align-self:center; color:var(--teal); font-size:29px; font-weight:720; }
    .active .flow-focus { animation:flow-reveal .42s ease-out both paused; }
    @keyframes flow-reveal { from { opacity:.2; transform:translateX(-16px); } }
    html.motion-off .flow-focus, .cr-still .flow-focus { animation:none; }
    @media (prefers-reduced-motion:reduce) { .active .flow-focus { animation:none; } }
  `,
  build({ h, s, labels, chart, linear, preview, frame, button, hbib, showMath, stepper, ink, teal, amber, muted, rule }) {
    const text = labels(700, 32);
    const line = (x1, y1, x2, y2, stroke, width = 4) =>
      s("line", { x1, y1, x2, y2, stroke, "stroke-width":width, "stroke-linecap":"round" });
    const bracket = (left, right, y, label) => s("g", {},
      line(left, y, right, y, amber), line(left, y - 9, left, y + 9, amber),
      line(right, y - 9, right, y + 9, amber),
      text((left + right) / 2, y - 17, label, 29, amber, "middle"));
    const lanes = [[380, 625, 870, 1140], [620, 825, 1060], [790, 990, 1250]];
    const trace = (highlighted, withWindow = false) => s("g", {},
      text(40, 42, "SYNTHETIC · Packet trace, schematic", 24, muted),
      withWindow ? s("rect", { x:755, y:98, width:280, height:154, fill:teal, opacity:.12, rx:8 }) : null,
      ...lanes.map((points, i) => {
        const y = 124 + 55 * i;
        const color = withWindow || i === highlighted ? teal : muted;
        return s("g", {}, text(40, y + 10, `Flow ${"ABC"[i]}`, 30, color),
          line(points[0], y, points.at(-1), y, color, 4),
          ...points.map((x, j) => s("rect", { x:x - 10, y:y - 10, width:20, height:20, rx:j ? 4 : 0, fill:color })));
      }),
      line(260, 258, 1570, 258, rule),
      text(1570, 284, "Time →", 25, muted, "end"));
    const bx = linear([0, 1600], [260, 1530]).position;
    const packetRuler = () => s("g", {},
      text(40, 42, "REPORTED · PACKET SIZE", 24, muted),
      text(40, 100, "The cumulative share of packets rises steeply in two size regions.", 34, ink),
      line(bx(0), 190, bx(1600), 190, rule, 5),
      ...[[200, "Around 200 B"], [1400, "Around 1,400 B"]].map(([size, label]) =>
        s("g", {}, line(bx(size), 173, bx(size), 208, teal, 8),
          text(bx(size), 155, label, 34, teal, "middle"))),
      text(bx(0), 228, "0 B", 25, muted, "middle"),
      text(bx(1600), 228, "1,600 B", 25, muted, "middle"),
      text(40, 274, "Markers locate reported clusters; they do not encode their heights or packet types.", 25, muted));
    const art = chart(1664, 300, { class:"flow-art" });
    preview(art, "visual");

    const prompt = h("strong");
    const size = button("Bytes per flow", () => paint(current, "bytes"));
    const duration = button("Time per flow", () => paint(current, "time"));
    const answer = h("p", { class:"flow-answer", role:"status" });
    const findings = [
      ["Active flows", "Under 10,000 in every reported one-second bin per sampled switch (60 s inactivity rule)."],
      ["Gaps between starts", "2–13% under 10 µs in §5.1, at the capture resolution."],
      ["Packet size", "Clusters around 200 B and 1,400 B by packet count; size does not identify type."],
      ["Flow size", "About 80% under 10 KB by flow count, not by byte share."],
      ["Flow duration", "About 80% under 11 s at most traced sites, not request latency."],
    ].map(([label, finding]) => h("p", {}, h("strong", {}, label + " · "), finding));
    const math = showMath({
      title:"What gets counted on each ruler?",
      steps:[
        { text:"Benson, Akella & Maltz (2010), §5.1 and Figs. 3–5. The schematic packet marks show measurement definitions, not a reconstruction of the traces." },
        { text:"For a sampled switch, Fig. 3(a) counts flows active in a one-second bin. The authors use a 60-second inactivity timeout and report fewer than 10,000 active flows in each observed bin. This is not the count of starts." },
        { text:"For Fig. 3(b), g is the time gap between adjacent flow starts s. In §5.1 the share with g < 10 microseconds is 2–13%, at the timestamp floor. §7.2 gives 2–20%; use the analysis alongside Fig. 3(b), not a precise sub-floor estimate.", math:"g = s_{\\text{next}} - s_{\\text{previous}}" },
        { text:"For Fig. 4, x is a flow's bytes (sum of its packet sizes) or elapsed time (last minus first packet). The cumulative share F(t) counts flows below the chosen threshold t, then divides by all flows in the trace.", math:"F(t) = \\frac{\\#\\{\\text{flows with } x < t\\}}{\\#\\{\\text{all flows}\\}}" },
        { text:"At t = 10 KB in Fig. 4(a) the authors report about 80% by flow count. At t = 11 s in Fig. 4(b) they report about 80% at most traced sites, with different distributions by switch. The plots establish neither a byte share nor a typical duration below 100 ms.", math:"F_{\\text{size}}(10\\,\\text{KB}) \\simeq 0.8,\\quad F_{\\text{duration}}(11\\,\\text{s}) \\simeq 0.8\\ \\text{(most traced sites)}" },
        { text:"Fig. 5 changes the denominator to all captured packets. Its cumulative curves rise steeply in two regions, around 200 B and 1,400 B in the authors' description. These thresholds do not classify acknowledgments or keep-alives." },
        { text:"Scenario only, §7.2: let S be the switch count, g the stipulated gap per switch and R the combined arrival rate if all switches sustain it and all starts need reactive setup. This is not an observation, calibrated capacity, or upper bound.", math:"R = S/g = 100/(10\\times10^{-6}\\,\\text{s}) = 10^7\\,\\text{flows/s}" },
        { text:"The same section illustrates overhead: added delay d divided by baseline b. Using d = 10 ms and b = 100 ms gives 10%, but neither a typical 100 ms flow nor a request-level penalty follows from Fig. 4.", math:"d/b = 10\\,\\text{ms}/100\\,\\text{ms} = 10\\%" },
      ],
    });
    const el = frame("Audit the template / Flow traces", "Separate small flows from short flows",
      "The same trace answers different questions depending on what you count.",
      h("div", { class:"flow-study" }, h("div", { class:"flow-toolbar" }, prompt, size, duration, math),
        art, h("div", { class:"flow-readouts" }, ...findings, answer)),
      h("span", {}, hbib("benson2010", "Benson, Akella & Maltz (2010)"), " · §5.1, Figs. 3–5 · Sampled edge switches in EDU1–3 and PRV2; no cloud traces"));
    let current;
    function paint(step, choice) {
      current = step;
      const showDuration = step === 3 || choice === "time";
      size.hidden = duration.hidden = step < 2 || step === 3;
      size.setAttribute("aria-pressed", String(choice === "bytes"));
      duration.setAttribute("aria-pressed", String(choice === "time"));
      prompt.textContent = ["Count active flows or time the gap between starts?", "Switch the ruler from flows to packets.",
        "Which axis tests “flows stay around a long time”?", "Read bytes and elapsed time separately."][step];
      findings.forEach((row, i) => { row.hidden = i >= [2, 3, 4, 5][step] && !(i === 4 && showDuration); });
      answer.textContent = showDuration ? "A flow's lifetime is not a request timer."
        : choice === "bytes" ? "Bytes measure size. Choose time to test duration." : "";
      const descriptions = [
        "Synthetic packet timeline: count flows overlapping the shaded bin. The bracket measures the gap between adjacent starts, not lifetimes.",
        "Packet-size ruler with the two reported cluster locations, not their proportions.",
        "Synthetic trace focusing on flow A. Add the bytes of its packets to get the flow's size.",
        "Synthetic trace focusing on flow A. Measure from its first to its last packet to get the flow's duration.",
      ];
      const view = showDuration ? 3 : step;
      art.setAttribute("aria-label", descriptions[view]);
      art.replaceChildren(
        view === 1 ? null : trace(0, view === 0),
        s("g", { class:"flow-focus cr-motion", "data-cr-chart-mark":"" },
          view === 1 ? packetRuler() :
          view === 0 ? s("g", {}, bracket(380, 620, 96, "Start gap"), text(895, 85, "One-second bin", 28, teal, "middle")) :
          showDuration ? bracket(380, 1140, 96, "Last packet − first packet = duration") :
            s("g", {},
              ...lanes[0].map(x => text(x, 100, "bytes", 27, amber, "middle")),
              ...lanes[0].slice(1).map((x, i) => text((x + lanes[0][i]) / 2, 100, "+", 29, amber, "middle")),
              text(1200, 100, "= flow size", 29, amber))));
    }
    return {
      el, group:"template", stepNav:true,
      ...stepper(3, { el, onStep:step => paint(step), describe:[
        "Switch to packet count: the paper reports size clusters around 200 B and 1,400 B.",
        "Return to flow A and ask whether bytes or elapsed time can show how long a flow stays around.",
        "Reveal elapsed time from first to last packet; keep the size and duration findings together.",
      ] }),
      notes:"What: This synthetic ruler separates active counts, start gaps, flow size, duration and packet size.\nWhy: A flow-count distribution does not tell you byte share, and a lifetime is not request latency.\nWhen: Ask for the axis before advancing to duration; open Show the math only for the measurement details or the controller scenario.",
    };
  },
});
