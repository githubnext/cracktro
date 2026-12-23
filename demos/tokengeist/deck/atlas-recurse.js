window.CracktroDeck.slide({
  id: "atlas-recurse", scope: true,
  css: `
    .ar-ribbon { display:block; width:100%; height:560px; margin:10px 0 0; overflow:visible; }
    .ar-ribbon text { fill:#102d48; font:500 21px system-ui,sans-serif; }
    .ar-ribbon .ar-role { font:700 17px ui-monospace,monospace; letter-spacing:.06em; fill:#435b70; }
    .ar-ribbon .ar-turn { font:700 34px Georgia,serif; }
    .ar-ribbon .ar-code { font:500 19px ui-monospace,monospace; }
    .ar-card rect { fill:#f4f7fa; stroke:#9baebb; stroke-width:2; transition:fill 400ms, stroke 400ms; }
    .ar-card.ar-on rect { fill:#e1f1f7; stroke:#155276; stroke-width:4; }
    .ar-card.ar-query rect { stroke:#9d4418; stroke-width:6; }
    .ar-card.ar-source rect { fill:#fff0dc; stroke:#9d4418; stroke-width:6; }
    .ar-window { fill:#155276; fill-opacity:.08; stroke:#155276; stroke-width:4; stroke-dasharray:14 9;
      transition:width 820ms cubic-bezier(.3,.7,.2,1), opacity 400ms; }
    .ar-stair { fill:#155276; opacity:.85; transform-box:fill-box; transform-origin:0 50%; }
    .ar-stair.ar-grow { animation:ar-grow 760ms cubic-bezier(.3,.7,.2,1) both; }
    @keyframes ar-grow { from { transform:scaleX(var(--from)); opacity:.35; } to { transform:scaleX(1); opacity:.85; } }
    .ar-ribbon .ar-stair-label { font:700 22px system-ui,sans-serif; fill:#155276; }
    .ar-ribbon .ar-flat-label { font:700 24px system-ui,sans-serif; fill:#9d4418; }
    .ar-bar { fill:#155276; transform-box:fill-box; transform-origin:50% 100%;
      transition:transform 700ms cubic-bezier(.2,.8,.25,1); }
    .ar-bar.ar-pick { fill:#9d4418; }
    .ar-score { font:700 24px ui-monospace,monospace !important; transition:opacity 300ms; }
    .ar-arc { fill:none; stroke:#155276; stroke-width:6; }
    .ar-arc.ar-struct { stroke:#9d4418; stroke-dasharray:14 10; }
    .ar-arc.ar-draw { stroke-dasharray:1; animation:ar-draw 760ms ease-out both; }
    .ar-arc.ar-struct.ar-draw { animation:ar-draw-dash 760ms ease-out both; }
    .ar-arc-label { font:700 22px ui-monospace,monospace !important; }
    .ar-flat { fill:none; stroke:#7b8fa1; stroke-width:4; stroke-dasharray:6 8; }
    @keyframes ar-draw { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes ar-draw-dash { from { opacity:0; } to { opacity:1; } }
    .cr-still .ar-draw,.motion-off .ar-draw,.cr-still .ar-grow,.motion-off .ar-grow { animation:none; }
    .cr-still .ar-window,.cr-still .ar-bar,.motion-off .ar-window,.motion-off .ar-bar { transition:none; }
    @media (prefers-reduced-motion:reduce) { .ar-draw,.ar-grow { animation:none; } .ar-window,.ar-bar { transition:none; } }
    .ar-status:empty { visibility:hidden; }
    .ar-status { min-height:40px; margin:16px 0 0; color:#102d48; font-size:29px; font-weight:690; max-width:1500px; }
    .ar-note { max-width:1380px; margin:4px 0 0; color:#435b70; font-size:21px; }
    .ar-note a { color:#155276; }
  `,
  build: ({ h, frame, stepper }) => {
    const turns = [
      { role: "USER", lines: ["Refund order #A-4421", "to the original card."] },
      { role: "ASSISTANT CALL", code: true, lines: ["get_order(", "order_id=\"A-4421\")"] },
      { role: "TOOL RESULT", code: true, lines: ["{\"order_id\":\"A-4421\",", "\"total\":$129.50,", "\"card\":\"VISA-7788\"}"] },
      { role: "ASSISTANT", lines: ["I will refund $129.50", "to the VISA card", "ending 7788."] },
      { role: "ASSISTANT · ANSWER", lines: ["Done. Refunded $129.50", "to VISA-7788 for", "order A-4421."] },
    ];
    const depths = [
      { query: 5, scores: [0.02, 0.03, 0.32, 0.71], pick: 4 },
      { query: 4, scores: [0.03, 0.07, 0.83], pick: 3 },
      { query: 2, scores: [0.69], pick: 1 },
    ];
    const arcs = [
      { from: 5, to: 4, label: "0.71", step: 0 },
      { from: 4, to: 3, label: "0.83", step: 1 },
      { from: 3, to: 2, label: "recorded call", step: 2, structural: true },
      { from: 2, to: 1, label: "0.69", step: 2 },
    ];
    const cardW = 300, gap = 42, cardY = 116, cardH = 168, barBase = 424, barMax = 104;
    const left = n => (n - 1) * (cardW + gap), mid = n => left(n) + cardW / 2;
    const svg = (tag, attrs, text) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const ribbon = svg("svg", { class: "ar-ribbon", viewBox: "0 0 1668 560", role: "img", "data-cr-chart": "" });
    const windowRect = svg("rect", { class: "ar-window", x: -14, y: cardY - 16, height: barBase - cardY + 30, rx: 18,
      style: `width:${4 * cardW + 3 * gap + 28}px`, "data-cr-chart-mark": "" });
    const defs = svg("defs", {});
    for (const [id, fill] of [["ar-head", "#155276"], ["ar-head-struct", "#9d4418"]]) {
      const marker = svg("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto" });
      marker.append(svg("path", { d: "M0 0 L10 5 L0 10 Z", fill }));
      defs.append(marker);
    }
    const stairs = svg("g", {});
    const arcLayer = svg("g", {});
    ribbon.append(defs, windowRect, arcLayer, stairs);
    const cards = turns.map((turn, i) => {
      const n = i + 1, x = left(n);
      const g = svg("g", { class: "ar-card", "data-turn": n });
      g.append(svg("rect", { x, y: cardY, width: cardW, height: cardH, rx: 14 }),
        svg("text", { x: x + 18, y: cardY + 40, class: "ar-turn" }, `T${n}`),
        svg("text", { x: x + 72, y: cardY + 36, class: "ar-role" }, turn.role),
        ...turn.lines.map((line, j) => svg("text", { x: x + 18, y: cardY + 82 + j * 27, class: turn.code ? "ar-code" : "" }, line)));
      ribbon.append(g);
      return g;
    });
    const bars = turns.slice(0, 4).map((_, i) => {
      const x = mid(i + 1) - 34;
      const bar = svg("rect", { x, y: barBase - barMax, width: 68, height: barMax, class: "ar-bar", "data-cr-chart-mark": "",
        style: "transform:scaleY(0)" });
      const score = svg("text", { x: mid(i + 1), y: barBase - 10, class: "ar-score", "text-anchor": "middle", opacity: 0 });
      ribbon.append(bar, score);
      return { bar, score };
    });
    ribbon.append(svg("path", { d: `M-14 ${barBase}H${left(5) + cardW}`, stroke: "#9baebb", "stroke-width": 2 }));
    const status = h("p", { class: "ar-status", role: "status" });
    const prompts = ["Watch the dashed window: it shrinks each time the trace asks again.", "", "", ""];
    const lines = [
      "Depth 0 · query T5. The scorer reads T1–T4 and picks T4, a restatement (0.71).",
      "Depth 1 · query T4. Only T1–T3 remain; the tool result T3 wins (0.83).",
      "A tool result jumps to its recorded call without scoring. Depth 2 · query T2 sees only T1 (0.69).",
      "T1 is a user turn, so the trace stops at the source. A single flat pass would have stopped at T4.",
    ];
    const arcPath = (from, to) => {
      const a = mid(from) - 40, b = mid(to) + 40, lift = 104;
      return `M${a} ${cardY - 4} C${a} ${cardY - lift}, ${b} ${cardY - lift}, ${b} ${cardY - 6}`;
    };
    let shown = -1;
    const paint = (step, instant) => {
      const before = instant ? step : shown;
      const depth = depths[Math.min(step, 2)];
      const active = step < 3;
      const span = depth.scores.length;
      windowRect.style.width = `${span * cardW + (span - 1) * gap + 28}px`;
      windowRect.style.opacity = active ? "1" : "0";
      stairs.replaceChildren(...depths.slice(0, step + 1).flatMap((d, k) => {
        const n = d.scores.length, y = barBase + 18 + k * 40, w = n * cardW + (n - 1) * gap + 28;
        const prior = k ? depths[k - 1].scores.length : 0, from = k ? (prior * cardW + (prior - 1) * gap + 28) / w : 0;
        const fresh = k === step && before < step && !instant;
        return [svg("rect", { x: -14, y, width: w, height: 30, rx: 8, class: `ar-stair${fresh ? " ar-grow" : ""}`, style: `--from:${from.toFixed(3)}`, "data-cr-chart-mark": "" }),
          svg("text", { x: w + 2, y: y + 23, class: "ar-stair-label" },
            `T${d.query} · ${n === 1 ? "1 turn" : `${n} turns`} → T${d.pick} (${d.scores[d.pick - 1].toFixed(2)})`)];
      }));
      bars.forEach(({ bar, score }, i) => {
        const value = active ? depth.scores[i] : undefined;
        bar.style.transform = `scaleY(${value === undefined ? 0 : value / 0.9})`;
        bar.classList.toggle("ar-pick", active && i + 1 === depth.pick);
        score.textContent = value === undefined ? "" : value.toFixed(2);
        score.setAttribute("y", String(barBase - (value ?? 0) / 0.9 * barMax - 10));
        score.setAttribute("opacity", value === undefined ? "0" : "1");
      });
      const reached = new Set([5]);
      arcLayer.replaceChildren(...arcs.filter(arc => arc.step <= step).flatMap(arc => {
        reached.add(arc.to);
        const fresh = arc.step === step && before < step || (step === 0 && before !== 0 && !instant);
        const path = svg("path", { d: arcPath(arc.from, arc.to), pathLength: 1, "data-cr-chart-mark": "",
          class: `ar-arc${arc.structural ? " ar-struct" : ""}${fresh ? " ar-draw" : ""}`,
          "marker-end": `url(#${arc.structural ? "ar-head-struct" : "ar-head"})` });
        const x = (mid(arc.from) + mid(arc.to)) / 2;
        return [path, svg("text", { x, y: cardY - 86, class: "ar-arc-label", "text-anchor": "middle",
          fill: arc.structural ? "#9d4418" : "#155276" }, arc.label)];
      }), ...(step === 3 ? [svg("path", { d: `M${mid(4)} ${cardY + cardH + 2}V${cardY + cardH + 20}`, stroke: "#9d4418", "stroke-width": 3 }),
        svg("text", { x: mid(4), y: cardY + cardH + 46, "text-anchor": "middle", class: "ar-flat-label" }, "One flat pass stops at T4")] : []));
      cards.forEach((card, i) => {
        const n = i + 1;
        card.classList.toggle("ar-on", reached.has(n));
        card.classList.toggle("ar-query", active && n === depth.query);
        card.classList.toggle("ar-source", step === 3 && n === 1);
      });
      ribbon.setAttribute("aria-label", `Refund transcript T1 to T5. ${lines[step]}`);
      status.textContent = prompts[step];
      shown = step;
    };
    const el = frame(h, "Evidence atlas / redrawn from paper figure 14", "One pass stops at T4. Recursion reaches T1.",
      "Each hop re-asks from the chosen turn with a shorter prefix, ending at the user's request.",
      ribbon, status,
      h("p", { class: "ar-note" }, "Worked refund example with illustrative per-turn scores from the paper, not measured attention. ",
        h("a", { href: "https://arxiv.org/pdf/2607.22610v2#page=31", target: "_blank", rel: "noopener noreferrer" }, "Show evidence: v2 PDF, Fig. 14"),
        " · Tang, Barke & Agarwal · ",
        h("a", { href: "https://creativecommons.org/licenses/by/4.0/", target: "_blank", rel: "noopener noreferrer" }, "CC BY 4.0")));
    return { group: "atlas-method", el,
      notes: "What: Replay the paper's worked refund example as three scorer calls on shrinking prefixes.\nWhy: Each recursive call asks about the turn it just selected, so it reads only the turns before that one.\nWhen: Point at the window width before each click; the shrinking box is the method.",
      ...stepper(3, { el, describe: lines.slice(1), onStep(i, n, { instant }) { paint(i, instant); } }),
    };
  },
});
