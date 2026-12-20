// Matched synthetic examples from corpus.md cases 1 and 2.
(() => {
  const condition = new URLSearchParams(location.search).get("condition") ?? "D";
  if (!["A", "B", "C", "D"].includes(condition)) throw new Error("Expected journey condition A, B, C or D");
  const bands = [
    {
      group: "01 / Attention", source: "Vaswani et al. · 1706.03762v7 · §3.2.1 · Eq. 1",
      scenes: [
        ["Can smaller scores raise an output?", "Softmax converts scores to weights. Multiply each weight by its value and add.",
          "A · value 2", "B · value 10", "Equal scores 2 : 2", "Raw scores 6 : 2", "Raise A’s score", "A has the smaller value. Giving it more weight pulls the output down."],
        ["Which key gains influence?", "Predict the direction. With key dimension 16, divide scores 6 and 2 by √16, not 16.",
          "A · value 2", "B · value 10", "Scores 6 : 2", "Scores 1.5 : 0.5", "Scale scores", "The gap falls from 4 to 1. B gains weight: the output rises from 2.144 to 4.152."],
        ["The values decide the direction", "Exchange the values. B now carries 2 instead of 10. Does a narrower gap still raise the output?",
          "A · value 10", "B · value 2", "Raw weights", "Scaled weights", "Test swapped values", "Now the output falls. We changed the score gap. What if only the labels move?"],
      ],
      compute(changed, scene) {
        const raw = scene === 0 && !changed ? [2, 2] : [6, 2];
        const scores = raw.map(x => Math.exp(x / (changed && scene !== 0 ? Math.sqrt(16) : 1)));
        return scores.map(x => x / (scores[0] + scores[1]));
      },
    },
    {
      group: "02 / Alignment", source: "2103.00020v1 · §2.3 Fig. 3 · Row top-1, not training loss",
      scenes: [
        ["A match needs a target", "Two images, two caption columns. Choose the largest score per row. Initially the correct columns are 1 and 2.",
          "Image 1", "Image 2", "Original · target 1, 2", "Halved · target 1, 2", "Halve scores", "Halving preserves the winning columns. What happens when we exchange them?"],
        ["Can the scoring key go stale?", "Predict the match count after exchanging columns but keeping the diagonal targets.",
          "Image 1", "Image 2", "Original · target 1, 2", "Swapped · target 1, 2", "Exchange columns", "The stale key marks both answers wrong. Neither image representation changed."],
        ["Check the transformation before the model", "Keep the swapped scores. Move the targets with the captions.",
          "Image 1", "Image 2", "Swapped · target 1, 2", "Swapped · target 2, 1", "Realign targets", "Both recover. Check scale for weights and pairing for matches before inferring model quality."],
      ],
      compute(changed, scene) {
        const rows = [[2, 1], [0, 3]];
        const targets = scene === 2 && changed ? [1, 0] : [0, 1];
        return rows.map((row, i) => {
          if (scene === 0 && changed) row = row.map(x => x / 2);
          else if (changed || scene === 2) row.reverse();
          return { row, hit: row.indexOf(Math.max(...row)) === targets[i] };
        });
      },
    },
  ];
  for (const [b, band] of bands.entries()) {
    band.scenes.forEach(([title, cue, a, z, before, after, action, takeaway], i) => {
      const interactive = condition === "C" || (condition === "D" && i === 1);
      window.CracktroDeck.slide({
        id: `journey-${b}-${i}`, scope: true,
        css: `
          .lab { box-sizing:border-box; height:100%; padding:76px 132px; background:#101b30; color:#f1f6ff; font:38px/1.35 system-ui; }
          .lab small { color:#aad1ff; font:28px monospace; }
          .lab h1 { margin:36px 0 18px; font-size:70px; line-height:1.1; }
          .lab p { margin:22px 0; }
          .pair { display:flex; gap:44px; margin:36px 0 26px; }
          .pair section { flex:1; border-top:3px solid #6282a8; padding-top:16px; }
          .pair strong { font-size:34px; color:#6ceacc; }
          .pair div { font:32px monospace; margin:24px 0; }
          .pair em { float:right; font-style:normal; color:#c3daf6; }
          .pair span { display:block; height:12px; background:#6ceacc; margin-top:10px; transform-origin:left; }
          @media (prefers-reduced-motion:no-preference) {
            .slide.active .pair span { animation:grow 700ms ease-out; }
            @keyframes grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
          }
          .lab button { padding:16px 30px; background:#6ceacc; color:#101b30; font:bold 34px system-ui; border:none; border-radius:10px; }
          .lab button:focus-visible { outline:6px solid white; outline-offset:6px; }
        `,
        build({ h }) {
          const panel = changed => {
            const values = band.compute(changed, i);
            const result = b ? `${values.filter(v => v.hit).length}/2 matches`
              : `Output ${(values[0] * (i === 2 ? 10 : 2) + values[1] * (i === 2 ? 2 : 10)).toFixed(3)}`;
            return h("section", {}, h("strong", {}, changed ? after : before),
              ...values.map((v, j) => h("div", {}, j ? z : a,
                h("em", {}, b ? `[${v.row.join(", ")}] · ${v.hit ? "match" : "miss"}` : `weight ${v.toFixed(4)}`),
                condition === "A" ? null : h("span", { style: `width:${100 * (b ? Number(v.hit) : v)}%` }))),
              h("b", {}, result));
          };
          const pair = h("div", { class: "pair", "aria-live": "polite" });
          const button = h("button", { type: "button" });
          const end = h("p", {});
          function show(reveal) {
            pair.replaceChildren(panel(false), ...(reveal ? [panel(true)] : []));
            end.textContent = reveal ? takeaway : "";
            button.textContent = reveal ? "Reset comparison" : action;
          }
          button.addEventListener("click", () => show(pair.childElementCount === 1));
          show(!interactive);
          return { group: band.group, el: h("section", { class: "slide" },
            h("div", { class: "lab" }, h("small", {}, `${band.group}   /   SYNTHETIC   /   ${band.source}`),
              h("h1", {}, title), h("p", {}, cue), pair, interactive ? button : null, end)) };
        },
      });
    });
  }
  window.CracktroDeck.create({ scheme: "dark" });
})();
