window.CracktroDeck.slide({
  id:"attention",
  experience:{ soundtrack:false },
  scope:true,
  css:`
    .attention-example { padding:70px 120px; }
    .slide.attention.attention-example .kicker { margin-bottom:22px; }
    .attention-example.active .kicker { animation:none; }
    .attention-example .att-controls { display:flex; align-items:center; gap:20px; margin:24px 0 18px; font-size:26px; }
    .attention-example input { width:330px; height:36px; accent-color:#ffd166; cursor:pointer; }
    .attention-example input:focus-visible { outline:4px solid #ffd166; outline-offset:4px; }
    .attention-example svg { display:block; width:100%; height:560px; }
    .attention-example svg text { paint-order:stroke; stroke:#102740; stroke-width:5px; stroke-linejoin:round; }
    .attention-example [data-beat]:not(.active) { visibility:hidden; }
    .attention-example [data-beat].active { animation:att-appear 560ms ease-out both; }
    @keyframes att-appear { from { opacity:0; transform:translateX(-22px); } to { opacity:1; transform:translateX(0); } }
    .attention-example.cr-still [data-beat], .still .attention-example [data-beat],
    .motion-off .attention-example [data-beat] { animation:none; }
    @media (prefers-reduced-motion:reduce) { .attention-example [data-beat].active { animation:none; } }
  `,
  build:({ h, s, stepper, uid, url }) => {
    const blue = "#61dafb", coral = "#ff9a8f", gold = "#ffd166", white = "#edf8ff", muted = "#b5d0e0";
    const navy = "#102740", slate = "#4e718a";
    const colors = [blue, coral, muted], values = [10, 4, 0];
    const text = (x, y, label, size = 25, fill = white, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":700, "text-anchor":anchor }, label);
    const beat = (n, ...children) => s("g", { "data-beat":n }, ...children);
    const angleReadout = h("output", { for:uid("angle") }, "0°");
    const dial = h("input", { id:uid("angle"), type:"range", min:0, max:90, step:1, value:0 });
    const query = s("line", { x1:115, y1:355, x2:279, y2:355, stroke:gold, "stroke-width":9, "marker-end":url("query") });
    const queryLabel = text(49, 442, "", 25, gold);
    const result = text(1445, 286, "", 56, gold, "middle");
    const scoreReadouts = [], weightReadouts = [], ribbons = [], terms = [];
    const rows = values.map((value, i) => {
      const y = 163 + 104 * i;
      const path = `M 746 ${y} H 1200`;
      const ribbon = s("path", { d:path, fill:"none", stroke:colors[i] });
      const score = text(440, y + 57, "", 21, muted);
      const weight = text(695, y + 7, "", 27, colors[i], "end");
      const term = text(1248, y + 8, "", 25, colors[i]);
      scoreReadouts.push(score);
      weightReadouts.push(weight);
      ribbons.push(ribbon);
      terms.push(term);
      return s("g", {},
        text(440, y + 7, `Value ${i + 1}  ·  ${value}`, 26, colors[i]),
        beat(1, score),
        beat(2, weight),
        beat(3, s("path", { d:path, fill:"none", stroke:slate, "stroke-width":2, "stroke-dasharray":"6 10" }), ribbon, term));
    });
    const stage = s("svg", { viewBox:"0 0 1680 560", role:"img" },
      s("defs", {}, ...[["key-one", blue], ["key-two", coral], ["query", gold]].map(([name, color]) =>
        s("marker", { id:uid(name), markerWidth:6, markerHeight:6, refX:5, refY:3, orient:"auto" },
          s("path", { d:"M0 0 L6 3 L0 6 Z", fill:color })))),
      text(30, 42, "SYNTHETIC EXAMPLE  /  ONE QUERY, THREE POSITIONS", 23, muted),
      s("rect", { x:29, y:75, width:365, height:401, rx:20, fill:navy }),
      text(49, 122, "Which key aligns?", 28),
      s("path", { d:"M115 184 A171 171 0 0 1 286 355", stroke:slate, "stroke-width":3, "stroke-dasharray":"6 9", fill:"none" }),
      s("line", { x1:115, y1:355, x2:326, y2:355, stroke:blue, "stroke-width":4, "marker-end":url("key-one") }),
      s("line", { x1:115, y1:355, x2:115, y2:151, stroke:coral, "stroke-width":4, "marker-end":url("key-two") }),
      query,
      s("circle", { cx:115, cy:355, r:7, fill:muted }),
      text(323, 394, "k₁", 25, blue), text(136, 168, "k₂", 25, coral), text(68, 394, "k₃", 25, muted),
      queryLabel,
      beat(2, text(695, 99, "Weight", 24, muted, "end")),
      beat(3, text(974, 99, "Thicker stream = larger contribution", 25, muted, "middle")),
      ...rows,
      beat(4,
        s("path", { d:"M1309 163 h16 v208 h-16 M1325 267 h17", fill:"none", stroke:muted, "stroke-width":3 }),
        s("rect", { x:1343, y:170, width:205, height:194, rx:20, fill:navy, stroke:gold, "stroke-width":3 }),
        text(1445, 211, "SUM", 25, white, "middle"), result,
        text(1445, 329, "mixed value", 24, muted, "middle")),
      text(30, 526, "Weights sum to 1 before rounding. Scalar values stand in for value vectors.", 24, muted));
    let angle = 0, step = 0, sweep = null;
    const paint = degrees => {
      angle = degrees;
      const radians = degrees * Math.PI / 180;
      const x = degrees === 90 ? 0 : Math.cos(radians), y = Math.sin(radians);
      const logits = [2 * x, 2 * y, 0].map(dot => dot / Math.sqrt(2));
      const exp = logits.map(Math.exp), total = exp.reduce((a, b) => a + b, 0);
      const weights = exp.map(value => value / total);
      const contributions = weights.map((weight, i) => weight * values[i]);
      const sum = contributions.reduce((a, b) => a + b, 0);
      query.setAttribute("transform", `rotate(${-degrees} 115 355)`);
      queryLabel.textContent = `q = [${x.toFixed(2)}, ${y.toFixed(2)}]`;
      logits.forEach((score, i) => {
        scoreReadouts[i].textContent = `Scaled score ${score.toFixed(2)}`;
        weightReadouts[i].textContent = `${(weights[i] * 100).toFixed(1)}%`;
        ribbons[i].setAttribute("stroke-width", String(contributions[i] * 9));
        terms[i].textContent = contributions[i].toFixed(2);
      });
      result.textContent = sum.toFixed(2);
      dial.value = String(Math.round(degrees));
      angleReadout.textContent = `${Math.round(degrees)}°`;
      dial.setAttribute("aria-valuetext", `${Math.round(degrees)} degrees${step >= 4 ? `, mixed value ${sum.toFixed(2)}` : ""}`);
      stage.setAttribute("aria-label", `Synthetic query ${x.toFixed(2)}, ${y.toFixed(2)}.${step >= 1 ? ` Scaled scores: ${logits.map(n => n.toFixed(2)).join(", ")}.` : ""}${step >= 2 ? ` Softmax weights: ${weights.map(n => (n * 100).toFixed(1) + " percent").join(", ")}.` : ""}${step >= 3 ? ` Contributions: ${contributions.map(n => n.toFixed(2)).join(", ")}.` : ""}${step >= 4 ? ` Mixed value: ${sum.toFixed(2)}.` : ""} Values are rounded.`);
    };
    dial.addEventListener("input", () => { sweep = null; paint(Number(dial.value)); });
    dial.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) event.stopPropagation();
    });
    const el = h("section", { class:"slide attention attention-example" },
      h("p", { class:"kicker" }, "The central operation"),
      h("h2", {}, "Turn the query and the mix follows"),
      h("div", { class:"att-controls" }, h("label", { for:uid("angle") }, "Rotate the query"), dial, angleReadout),
      stage);
    const motionOff = () => window.CracktroDeck.reducedMotion();
    return {
      group:"mechanism", stepNav:true, el,
      ...stepper(5, {
        el,
        describe:[
          "Divide each query-key dot product by the square root of the key dimension, two.",
          "Softmax turns the three scaled scores into weights that sum to one.",
          "Multiply each value by its weight. Zero has weight but makes no contribution.",
          "The output sums the three contributions.",
          "Rotate the query toward the second key. The same values now produce a different mix."
        ],
        onStep(next, count, { instant }) {
          const target = next === count ? 90 : step === count || next === 0 ? 0 : angle;
          step = next;
          stage.querySelectorAll("[data-beat]").forEach(node => node.classList.toggle("active", Number(node.getAttribute("data-beat")) <= step));
          if (!instant && next > 0 && target !== angle && !motionOff()) {
            sweep = { from:angle, to:target, start:window.CracktroDeck.now() };
          } else {
            sweep = null;
            paint(target);
          }
        }
      }),
      tick(t) {
        if (!sweep) return;
        const progress = motionOff() ? 1 : Math.max(0, Math.min(1, (t - sweep.start) / 850));
        paint(sweep.from + (sweep.to - sweep.from) * progress);
        if (progress === 1) sweep = null;
      },
      notes:"What: Follow a rotating query through a synthetic scaled dot-product example.\nWhy: Scores say which keys match; weights decide how much of each value goes into the output.\nWhen: Reveal the mix, then turn the dial. A value of zero still gets a weight but contributes nothing.",
    };
  },
});
