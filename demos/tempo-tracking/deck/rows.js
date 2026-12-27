window.CracktroDeck.slide({
  id:"rows", scope:true,
  css:`
    .row-study { display:grid; grid-template-rows:76px 350px 72px 76px; gap:20px; }
    .row-study .beats, .row-study .probe { display:flex; align-items:center; gap:22px; }
    .row-study .beats strong { margin-right:15px; }
    .row-study .beats button { min-width:105px; }
    .row-study .beats span { margin-left:auto; color:var(--muted); }
    .row-study .probe input { width:510px; }
    .row-study .probe label { display:flex; align-items:center; gap:25px; font-weight:720; }
    .row-study .probe span { min-width:200px; }
    .row-study .verdict { border-left:9px solid var(--amber); padding:12px 22px; font-size:36px; font-weight:690; }
    .row-study .row-art { display:block; width:100%; }
    .slide .s-rows-math { display:inline-flex; gap:10px; align-items:center; width:auto; height:auto; opacity:1; margin-left:auto; }
    .active .row-art .slot { animation:slot-in .36s ease-out both paused; animation-delay:var(--delay); }
    @keyframes slot-in { from { transform:translateY(18px); opacity:.15; } }
    .cr-still .row-art .slot, html.motion-off .row-art .slot { animation:none; }
    @media (prefers-reduced-motion:reduce) { .active .row-art .slot { animation:none; } }
  `,
  build({ h, s, frame, stepper, hbib }) {
    const tempos = [120, 100], ms = 20;
    const slots = bpm => 60000 / (bpm * ms);
    const ink = "var(--ink)", teal = "var(--teal)", amber = "var(--amber)";
    const x = p => 282 + 38 * (p - 1);
    const text = (x, y, value, size = 27, fill = ink, anchor = "start") =>
      s("text", { x, y, fill, "font-size":size, "font-weight":680, "text-anchor":anchor }, value);
    const cursor = s("g", { class:"tempo-move", "data-cr-chart-mark":"" },
      s("rect", { x:-21, y:81, width:42, height:257, rx:21, stroke:amber, "stroke-width":4, fill:"none" }),
      s("path", { d:"M-12 57 H12 L0 73 Z", fill:amber }));
    const click = s("g", {},
      s("path", { d:`M${x(24)} 9 l15 15 -15 15 -15 -15 Z`, fill:"none", stroke:amber, "stroke-width":4 }),
      text(x(24) - 29, 33, "Click at 24", 26, amber, "end"));
    const ranges = tempos.map((_, row) => text(1450, 199 + 139 * row, "", 24, amber));
    const art = s("svg", { class:"row-art", viewBox:"0 0 1664 350", "data-cr-chart":"", role:"img",
      "aria-label":"One circle per 20 millisecond frame. A beat at 120 BPM has 25 positions, a beat at 100 BPM has 30. A four-beat bar has 100 and 120 respectively." },
      text(0, 36, "Tempo", 26), text(267, 36, "One beat  /  20 ms per circle", 26),
      click, text(1450, 36, "Full bar", 26),
      ...tempos.map((bpm, row) => {
        const n = slots(bpm), y = 120 + row * 139;
        return s("g", {},
          text(0, y + 10, `${bpm} BPM`, 39), text(0, y + 54, `${ms * n} ms / beat`, 26, teal),
          ...Array.from({ length:n }, (_, i) => s("g", { class:"slot", "data-cr-chart-mark":"",
            style:`--delay:${i * 19}ms` },
            s("circle", { cx:x(i + 1), cy:y, r:15, fill:teal }),
            ...(i === 0 || (i + 1) % 5 === 0 ? [text(x(i + 1), y + 57, String(i + 1), 26, ink, "middle")] : []))),
          text(1450, y + 10, String(n * 4), 45), text(1450, y + 54, "positions", 26, teal));
      }), ...ranges, cursor);
    const verdict = h("p", { class:"verdict", role:"status" });
    const positionLabel = h("span", {});
    const slider = h("input", { type:"range", min:1, max:30, step:1, value:24 });
    const beats = [1, 2, 3, 4].map(b => h("button", { type:"button" }, b === 1 ? "1 · Downbeat" : String(b)));
    const try26 = h("button", { type:"button" }, "Try 26");
    const reset = h("button", { type:"button" }, "Reset");
    let beat = 1, position = 24;
    function paint(b, p) {
      beat = b;
      position = p;
      beats.forEach((button, i) => button.setAttribute("aria-pressed", String(i + 1 === b)));
      slider.value = String(p);
      positionLabel.textContent = `Position ${p}`;
      ranges.forEach((range, i) => {
        const n = slots(tempos[i]);
        range.replaceChildren(s("tspan", { class:"tempo-enter", "data-cr-chart-mark":"" }, `Beat ${b}: ${(b - 1) * n + 1}–${b * n}`));
      });
      cursor.style.transform = `translateX(${x(p)}px)`;
      click.style.visibility = b === 1 ? "visible" : "hidden";
      verdict.textContent = p <= slots(120)
        ? `Beat ${b}: both clocks have position ${p}. Which one has position 26?`
        : `Beat ${b}: position ${p} exists at 100 BPM only. The 120 BPM row ends at 25.`;
    }
    beats.forEach((button, i) => button.addEventListener("click", () => paint(i + 1, position)));
    slider.addEventListener("input", () => paint(beat, slider.valueAsNumber));
    slider.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) event.stopPropagation();
    });
    try26.addEventListener("click", () => paint(beat, 26));
    reset.addEventListener("click", () => paint(1, 24));
    const math = window.CracktroDeck.explain({
      title:"How many positions fit?",
      steps:() => [
        { text:`On beat ${beat}, position ${position} exists ${position > slots(120) ? "only on the 100 BPM row" : "on both rows"}. Each circle is one observation step. Krebs, Böck & Widmer (2015), p. 74, Fig. 1b and Eq. 7.` },
        { text:"M counts positions in a four-beat bar. T is beats per minute, d is seconds per frame. Each beat lasts 60/T seconds.", math:"M = round((4 * 60)/(T * d))" },
        { text:"Our synthetic examples use 20 milliseconds per frame. The divisions are exact, so we can count positions per beat L first.", math:"L = 60/(T * 0.020)" },
        ...tempos.flatMap(bpm => {
          const n = slots(bpm);
          return [
            { text:`At ${bpm} BPM each beat lasts ${n * ms} milliseconds. Four beats give ${4 * n} positions.`, math:`60/(${bpm} * 0.020) = ${n}` },
            { text:position <= n ? `Counting from 1, this position exists. Its index in the bar is:` : "This beat has no such position. Do not wrap the probe to the next beat.",
              math:position <= n ? `(${beat} - 1) * ${n} + ${position} = ${(beat - 1) * n + position}` : `${position} > ${n}` },
          ];
        }),
        { text:"These counts do not establish which state can come next. We are comparing positions, not decoding an actual recording." },
      ],
    });
    math.classList.add("s-rows-math");
    math.append(h("span", {}, "Show the math"));
    const el = frame("Synthetic trace  /  Meter: four beats per bar", "Two clocks hear the same click",
      "A hidden state is a guess about both tempo and position. The first beat of a bar is the downbeat.",
      h("div", { class:"row-study" },
        h("div", { class:"beats", role:"group", "aria-label":"Beat in the bar" },
          h("strong", {}, "One bar"), ...beats, h("span", {}, "Count positions from 1 within each beat.")),
        art, h("div", { class:"probe" }, h("label", {}, positionLabel, " ", slider), try26, reset, math),
        verdict),
      h("span", {}, hbib("krebs2015", "Krebs, Böck & Widmer (2015)"), " · Fig. 1b and Eq. 7 · Bar pointer: Whiteley, Cemgil & Godsill (2006)"));
    paint(1, 24);
    return {
      el, group:"trace", stepNav:true,
      ...stepper(4, { el, describe:[
        "Inspect beat 2. Each row repeats its own count.",
        "Inspect beat 3. Position 24 still fits both rows.",
        "Beat 4 completes a bar of 100 or 120 positions.",
        "Return to the downbeat and probe position 26. Only the slower row contains it.",
      ], onStep:i => paint(i === 4 ? 1 : i + 1, i === 4 ? 26 : 24) }),
      notes:"What: Two synthetic clocks use different numbers of frames per beat.\nWhy: One position per frame makes a slower beat longer, not more finely sampled.\nWhen: Count the four beats, then ask which row can contain position 26. Does existence imply a legal next move?",
    };
  },
});