window.CracktroDeck.slide({
  id: "trace-lab", scope: true,
  css: `
    .tl-rig { display:block; width:100%; height:400px; margin:12px 0 0; overflow:visible; font-family:system-ui,sans-serif; }
    .tl-rig text { fill:#15283c; }
    .tl-small { font:700 15px ui-monospace,monospace; letter-spacing:.05em; fill:#435b70; }
    .tl-lane-name { font:700 21px system-ui,sans-serif; paint-order:stroke; stroke:#fff; stroke-width:7px; stroke-linejoin:round; }
    .tl-verdict { font:800 21px ui-monospace,monospace; }
    .tl-tick { stroke:#7e93a4; stroke-width:2; }
    .tl-tick-label { font:600 17px ui-monospace,monospace; fill:#435b70; }
    .tl-axis { stroke:#28465d; stroke-width:4; fill:none; }
    .tl-track { stroke:#d6e1e9; stroke-width:2; }
    .tl-bar { fill:#155276; transform-box:view-box; }
    .tl-score { font:800 24px ui-monospace,monospace; }
    .tl-pruned .tl-bar { fill:#c7d3dc; }
    .tl-pruned .tl-score, .tl-pruned .tl-lane-name { fill:#6b7f90; }
    .tl-dormant .tl-bar { fill:none; stroke:#7e93a4; stroke-width:2; stroke-dasharray:8 6; }
    .tl-dormant .tl-score, .tl-dormant .tl-lane-name, .tl-dormant .tl-verdict { fill:#6b7f90; }
    .tl-zone { fill:#9d4418; opacity:.06; --cr-tween:width 760ms cubic-bezier(.3,.75,.2,1); }
    .tl-blade-line { stroke:#9d4418; stroke-width:6; }
    .tl-blade-cap { fill:#9d4418; }
    .tl-blade-text { font:800 21px ui-monospace,monospace; fill:#9d4418 !important; }
    .tl-zone-text { font:700 16px ui-monospace,monospace; fill:#9d4418 !important; }
    .tl-off .tl-blade-line { stroke:#9baebb; stroke-dasharray:10 8; }
    .tl-off .tl-blade-cap { fill:#9baebb; }
    .tl-off .tl-zone { opacity:.03; }
    .tl-off .tl-blade-text, .tl-off .tl-zone-text { fill:#6b7f90 !important; }
    .tl-blade { --cr-tween:transform 760ms cubic-bezier(.3,.75,.2,1); }
    .tl-handle { fill:transparent; cursor:ew-resize; touch-action:none; }
    .tl-dragging .tl-blade,.tl-dragging .tl-zone { --cr-tween:none; }
    .tl-contact { fill:#fff; stroke:#28465d; stroke-width:4; }
    .tl-lever { stroke:#155276; stroke-width:8; stroke-linecap:round; transform-box:view-box;
      --cr-tween:transform 460ms cubic-bezier(.5,1.6,.4,1) 320ms, stroke 300ms ease 320ms; }
    .tl-open .tl-lever { stroke:#9d4418; }
    .tl-idle .tl-lever { stroke:#9baebb; }
    .tl-wire { fill:none; stroke:#155276; stroke-width:5; --cr-tween:opacity 420ms ease 520ms; }
    .tl-link { stroke:#9d4418; stroke-dasharray:9 7; }
    .tl-chip rect { fill:#f4f7fa; stroke:#9baebb; stroke-width:2; }
    .tl-chip text { --cr-tween:opacity 420ms ease 520ms; }
    .tl-chip, .tl-wire { opacity:.22; }
    .tl-on { opacity:1; }
    .tl-chip.tl-on rect { fill:#e1f1f7; stroke:#155276; stroke-width:4; }
    .tl-chip.tl-user.tl-on rect { fill:#fff0dc; stroke:#9d4418; }
    .tl-chip, .tl-in { --cr-tween:opacity 420ms ease 520ms; }
    .tl-chip-role { font:700 13px ui-monospace,monospace; letter-spacing:.06em; }
    .tl-chip-label { font:700 20px system-ui,sans-serif; }
    .tl-count { font:700 64px Georgia,serif; fill:#102d48; }
    .tl-note { font:700 22px system-ui,sans-serif; fill:#435b70 !important; }
    .tl-grow { animation: tl-grow 640ms cubic-bezier(.3,.75,.2,1) both paused; }
    .tl-flow { stroke-dasharray:1; animation: tl-flow 560ms ease-out 520ms both paused; }
    .tl-draw { stroke-dasharray:1; animation: tl-flow 620ms ease-out both paused; }
    @keyframes tl-grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    @keyframes tl-flow { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    .tl-instant *, .tl-instant { --cr-tween:none !important; animation:none !important; }
    @media (prefers-reduced-motion:reduce) {
      .tl-blade, .tl-zone, .tl-lever, .tl-wire, .tl-chip, .tl-chip text, .tl-in { --cr-tween:none; }
      .tl-grow, .tl-flow, .tl-draw { animation:none; stroke-dasharray:none; }
      .tl-link { stroke-dasharray:9 7; }
    }
    .motion-off .tl-blade, .motion-off .tl-zone, .motion-off .tl-lever, .motion-off .tl-wire, .motion-off .tl-chip,
    .motion-off .tl-chip text, .motion-off .tl-in { --cr-tween:none; }
    .motion-off .tl-grow, .motion-off .tl-flow, .motion-off .tl-draw { animation:none; stroke-dasharray:none; }
    .motion-off .tl-link { stroke-dasharray:9 7; }
  `,
  build: ({ h, uid, url, frame, stepper, preview }) => {
    const NS = "http://www.w3.org/2000/svg";
    const svg = (tag, attrs = {}, ...kids) => {
      const node = document.createElementNS(NS, tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      for (const kid of kids) node.append(kid);
      return node;
    };
    // Same fixed candidates as trace-model.js (T5 → T3 0.90, T5 → T4 0.81), shown before T5 is expanded.
    const BEST = 90;
    const lanes = [
      { to: 3, score: 90, y: 128, name: "T5 → T3 tool result", tag: "0.90 max" },
      { to: 4, score: 81, y: 238, name: "T5 → T4 user cap", tag: "0.81" },
    ];
    const X0 = 250, X1 = 1090;
    const x = (hundredths) => X0 + (hundredths - 70) * 28;
    const fmt = (hundredths) => (hundredths / 100).toFixed(Number.isInteger(hundredths) ? 2 : 3);

    const rig = svg("svg", { class: "tl-rig", viewBox: "0 0 1668 400", "data-cr-chart": "",
      role: "img", "aria-label": "Ruler: T5 candidate scores 0.90 and 0.81 against the moving cutoff" });
    const defs = svg("defs", {},
      svg("clipPath", { id: uid("ruler") }, svg("rect", { x: X0, y: 0, width: X1 - X0, height: 400 })),
      ...[["blue", "#155276"], ["orange", "#9d4418"]].map(([name, fill]) =>
        svg("marker", { id: uid(name), viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: "auto" },
          svg("path", { d: "M0 0 L10 5 L0 10 Z", fill }))));
    rig.append(defs);

    // Input: T5 has been reached by hop 1 from T6.
    const input = svg("g", { class: "tl-in" },
      svg("text", { x: 0, y: 92, class: "tl-small" }, "HOP 1 · T6 → T5"),
      svg("g", { class: "tl-chip tl-on" },
        svg("rect", { x: 0, y: 116, width: 186, height: 140, rx: 12 }),
        svg("text", { x: 18, y: 148, class: "tl-chip-role" }, "T5 / ASSISTANT"),
        svg("text", { x: 18, y: 180, class: "tl-chip-label" }, "Restatement")));
    const inputState = svg("text", { x: 18, y: 234, class: "tl-small" });
    input.append(inputState);
    rig.append(input);

    // Ruler axis and ticks: candidate score s(T5 → Tj).
    const axis = svg("path", { d: `M ${X0} 318 H ${X1}`, class: "tl-axis tl-draw", pathLength: 1, "data-cr-chart-mark": "" });
    const ticks = svg("g", {});
    for (let v = 70; v <= 100; v += 1) {
      const major = v % 5 === 0;
      ticks.append(svg("line", { x1: x(v), x2: x(v), y1: 318, y2: major ? 334 : 326, class: "tl-tick" }));
      if (major) ticks.append(svg("text", { x: x(v), y: 358, "text-anchor": "middle", class: "tl-tick-label" }, fmt(v)));
    }
    rig.append(axis, ticks,
      svg("text", { x: (X0 + X1) / 2, y: 392, "text-anchor": "middle", class: "tl-small" }, "FIXED CANDIDATE SCORE s(T5 → Tj)"));

    // Cutoff blade: prune zone to its left, clipped to the ruler.
    const zone = svg("rect", { x: X0, y: 72, height: 246, class: "tl-zone" });
    const bladeLabel = svg("text", { x: 0, y: 62, "text-anchor": "middle", class: "tl-blade-text" });
    const blade = svg("g", { class: "tl-blade", "data-cr-chart-mark": "" },
      svg("text", { x: -12, y: 306, "text-anchor": "end", class: "tl-zone-text" }, "pruned below"),
      svg("line", { x1: 0, x2: 0, y1: 72, y2: 318, class: "tl-blade-line" }),
      svg("path", { d: "M -11 70 L 11 70 L 0 84 Z", class: "tl-blade-cap" }),
      bladeLabel);
    const bladeWrap = svg("g", {}, svg("g", { "clip-path": url("ruler") }, zone, blade));
    rig.append(bladeWrap);

    // Two candidate lanes, each ending in a breaker that routes or cuts its output.
    const pivot = 1128, contact = 1192;
    const parts = lanes.map((lane) => {
      const bar = svg("rect", { x: X0, y: lane.y - 13, width: x(lane.score) - X0, height: 26, rx: 4, class: "tl-bar",
        style: `transform-origin:${X0}px ${lane.y}px`, "data-cr-chart-mark": "" });
      const score = svg("text", { x: x(lane.score) + 12, y: lane.y + 9, class: "tl-score" }, lane.tag);
      const verdict = svg("text", { x: X1, y: lane.y - 26, "text-anchor": "end", class: "tl-verdict" });
      const lever = svg("line", { x1: pivot, y1: lane.y, x2: contact - 4, y2: lane.y, class: "tl-lever",
        style: `transform-origin:${pivot}px ${lane.y}px`, "data-cr-chart-mark": "" });
      const bus = svg("path", { d: `M 186 186 C 218 186, 218 ${lane.y}, ${X0 - 6} ${lane.y}`, class: "tl-wire", pathLength: 1 });
      const feed = svg("path", { d: `M ${X1} ${lane.y} H ${pivot}`, class: "tl-wire", pathLength: 1 });
      const group = svg("g", { class: "tl-lane" },
        svg("line", { x1: X0, x2: X1, y1: lane.y, y2: lane.y, class: "tl-track" }),
        svg("text", { x: X0, y: lane.y - 26, class: "tl-lane-name" }, lane.name),
        bar, score, verdict, feed,
        svg("circle", { cx: pivot, cy: lane.y, r: 8, class: "tl-contact" }), lever,
        svg("circle", { cx: contact, cy: lane.y, r: 8, class: "tl-contact" }));
      rig.append(bus, group);
      return { ...lane, group, bar, verdict, lever, bus, feed };
    });

    // Downstream path: only enough depth reaches T1 through the recorded tool link.
    const chip = (id, cx, cy, role, label, user) => {
      const g = svg("g", { class: `tl-chip${user ? " tl-user" : ""}` },
        svg("rect", { x: cx, y: cy - 34, width: id === 4 ? 150 : 128, height: 68, rx: 10 }),
        svg("text", { x: cx + 12, y: cy - 10, class: "tl-chip-role" }, role),
        svg("text", { x: cx + 12, y: cy + 21, class: "tl-chip-label" }, label));
      rig.append(g);
      return [id, g];
    };
    const wire = (d, link, marker) => {
      const node = svg("path", { d, class: `tl-wire${link ? " tl-link" : ""}`, "marker-end": url(marker),
        "data-cr-chart-mark": "", ...(link ? {} : { pathLength: 1 }) });
      rig.append(node);
      return node;
    };
    const outs = {
      3: wire(`M ${contact + 8} 128 H 1226`, false, "blue"),
      4: wire(`M ${contact + 8} 238 H 1226`, false, "blue"),
      2: wire("M 1360 128 H 1384", true, "orange"),
      1: wire("M 1512 128 H 1536", false, "blue"),
    };
    const chips = new Map([
      chip(3, 1230, 128, "T3 · TOOL", "12 min", false),
      chip(2, 1388, 128, "T2 · CALL", "Lookup", false),
      chip(1, 1540, 128, "T1 · USER", "Build ID", true),
      chip(4, 1230, 238, "T4 · USER", "15 min cap", true),
    ]);
    for (const [cx, hop] of [[1294, 2], [1452, 3], [1604, 4]])
      rig.append(svg("text", { x: cx, y: 84, "text-anchor": "middle", class: "tl-small" }, `HOP ${hop}`));
    rig.append(svg("text", { x: 1372, y: 172, "text-anchor": "middle", class: "tl-small" }, "LINK"));
    const count = svg("text", { x: 1400, y: 262, class: "tl-count" });
    const countNote = svg("text", { x: 1400, y: 300, class: "tl-small" });
    const dormantNote = svg("text", { x: (X0 + X1) / 2, y: 190, "text-anchor": "middle", class: "tl-note" });
    rig.append(count, countNote, dormantNote);

    const output = h("p", { class: "tg-status", role: "status" });
    const choices = (values) => values.map(([value, text]) => h("option", { value }, text));
    const depth = h("select", {}, ...choices([[1, "1 / flat"], [2, "2 hops"], [3, "3 hops"], [4, "4 hops"]]));
    const alphas = [85, 90, 95, 100];
    const threshold = h("select", {}, ...choices(alphas.map(value => [value, fmt(value)])));
    const reset = h("button", { type: "button" }, "Reset trace");
    const handle = svg("rect", { x: -18, y: 68, width: 36, height: 252, class: "tl-handle" });
    const dragOverlay = svg("g", { class: "tl-blade" }, handle);
    rig.append(dragOverlay);
    const el = frame(h, "02 / synthetic trace lab", "Raise the cutoff. Lose a source.",
      "At four hops, how far can you raise the cutoff before the budget cap drops out?",
      preview(rig, "visual"), h("div", { class: "tg-controls" },
        h("label", {}, "Depth limit", depth), h("label", {}, "Relative cutoff α", threshold), reset),
      output, h("p", { class: "tg-hint" }, "Fixed illustrative scores. Drag the orange cutoff or use the select above."));

    const restart = (node, cls) => {
      node.classList.remove(cls);
      void node.getBoundingClientRect();
      node.classList.add(cls);
    };
    let wasActive = null;
    let sourceMix;
    const paint = (animate) => {
      const d = Number(depth.value), alpha = Number(threshold.value);
      const { edges, reached, sources } = window.TokengeistTrace.trace(d, alpha);
      sourceMix = { "--build-id": Number(sources.includes(1)), "--budget-cap": Number(sources.includes(4)) };
      const found = sources.map(id => id === 1 ? "T1 build ID" : "T4 budget cap");
      output.textContent = `User sources: ${found.join(" + ") || "none"}. ${edges.length} ${edges.length === 1 ? "edge" : "edges"} retained.`;

      const motion = animate && !window.CracktroDeck.reducedMotion();
      rig.classList.toggle("tl-instant", !motion);
      const cut = alpha * BEST / 100;
      const active = edges.some(edge => edge.from === 5);
      zone.style.width = `${x(cut) - X0}px`;
      blade.style.transform = `translateX(${x(cut)}px)`;
      dragOverlay.style.transform = blade.style.transform;
      bladeWrap.classList.toggle("tl-off", !active);
      bladeLabel.textContent = active ? `cut = ${fmt(alpha)}×0.90 = ${fmt(cut)}` : `cut would be ${fmt(cut)}`;
      inputState.textContent = active ? "SCORED AT HOP 2" : "NO SECOND HOP";
      dormantNote.textContent = active ? "" : "Depth 1 stops at T5: neither T5 edge is scored yet.";
      for (const lane of parts) {
        const kept = edges.find(edge => edge.from === 5 && edge.to === lane.to);
        if (kept && kept.score !== lane.score) throw new Error("trace-lab lane score differs from the trace model");
        const tie = lane.score === cut;
        lane.group.classList.toggle("tl-dormant", !active);
        lane.group.classList.toggle("tl-pruned", active && !kept);
        lane.group.classList.toggle("tl-open", active && !kept);
        lane.group.classList.toggle("tl-idle", !active);
        lane.lever.style.transform = active && !kept ? "rotate(-34deg)" : "rotate(0deg)";
        lane.verdict.textContent = !active ? "" :
          kept ? `${fmt(lane.score)} ${tie ? "=" : ">"} ${fmt(cut)} · ${tie ? "tie keeps (≥)" : "keep"}` :
          `${fmt(lane.score)} < ${fmt(cut)} · prune`;
        lane.verdict.style.fill = active && !kept ? "#9d4418" : "";
        for (const wireNode of [lane.bus, lane.feed]) wireNode.classList.toggle("tl-on", active);
        outs[lane.to].classList.toggle("tl-on", Boolean(kept));
        if (motion && active && wasActive === false) {
          restart(lane.bar, "tl-grow");
          for (const node of [lane.bus, lane.feed]) restart(node, "tl-flow");
        }
        if (motion && kept && !outs[lane.to].dataset.on) restart(outs[lane.to], "tl-flow");
        outs[lane.to].dataset.on = kept ? "1" : "";
      }
      const reachedSet = new Set(reached);
      for (const [id, g] of chips) g.classList.toggle("tl-on", reachedSet.has(id));
      for (const id of [2, 1]) {
        const on = reachedSet.has(id);
        outs[id].classList.toggle("tl-on", on);
        if (motion && on && !outs[id].dataset.on && id === 1) restart(outs[id], "tl-flow");
        outs[id].dataset.on = on ? "1" : "";
      }
      count.textContent = `${sources.length}/2`;
      countNote.textContent = `USER SOURCES · DEPTH ${d}`;
      if (!motion) {
        void rig.getBoundingClientRect();
        rig.classList.remove("tl-instant");
      }
      wasActive = active;
    };
    const drag = event => {
      const matrix = rig.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const value = alphas.reduce((closest, candidate) =>
        Math.abs(point.x - x(candidate * BEST / 100)) < Math.abs(point.x - x(closest * BEST / 100)) ? candidate : closest);
      if (threshold.value !== String(value)) {
        threshold.value = String(value);
        paint(true);
      }
    };
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      handle.setPointerCapture(event.pointerId);
      rig.classList.add("tl-dragging");
      drag(event);
    });
    handle.addEventListener("pointermove", event => {
      if (handle.hasPointerCapture(event.pointerId)) drag(event);
    });
    handle.addEventListener("lostpointercapture", () => rig.classList.remove("tl-dragging"));
    const set = (d, a, animate) => { depth.value = String(d); threshold.value = String(a); paint(animate); };
    for (const select of [depth, threshold]) {
      select.addEventListener("keydown", event => {
        if (event.key === "Tab") return;
        event.stopPropagation();
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        const last = select.options.length - 1;
        const index = select.selectedIndex;
        const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: last }[event.key];
        if (!Number.isInteger(next)) return;
        event.preventDefault();
        select.selectedIndex = Math.max(0, Math.min(last, next));
        paint(true);
      });
    }
    depth.addEventListener("change", () => paint(true));
    threshold.addEventListener("change", () => paint(true));
    reset.addEventListener("click", () => set(1, 85, true));
    paint(false);
    return { group: "story", el,
      graph: {
        inputs: () => sourceMix,
        soundtrack: {
          restatement: { instrument: "drone", notes: [64], gain: .026 },
          afterimage: { instrument: "bloom", motif: ["trace", "imprint", "trace", "fade"], everyBars: 3, gain: .07, cutoff: 1250 },
          shadow: { instrument: "bass", motif: "shadow", everyBars: 3, transpose: -12, gain: .016 },
          build: { instrument: "pad", notes: [57], pan: -.28, cutoff: 650,
            bind: { gain: { source: "--build-id", range: [0, .032], smooth: .2 } } },
          cap: { instrument: "pad", notes: [71], pan: .28, cutoff: 850,
            bind: { gain: { source: "--budget-cap", range: [0, .028], smooth: .2 } } },
        },
      },
      notes: "What: The cutoff ruler shows T5’s two synthetic candidate scores, 0.90 and 0.81, against α × 0.90; these are supplied numbers, not model outputs.\nWhy: Depth decides whether T5 is expanded at all, while the local cutoff decides which of its edges survives; only enough depth reaches T1 through the tool link.\nWhen: After the 0.95 step, try 0.90: 0.81 equals 0.90 × 0.90 and the inclusive rule keeps the cap.",
      ...stepper(2, { el, describe: ["At four hops and 0.85, both user sources are reached.", "At 0.95, the budget source drops out; the tool chain still reaches the build ID."],
        onStep(i, total, { instant }) { set(i === 0 ? 1 : 4, i === 2 ? 95 : 85, !instant); } }),
    };
  },
});
