// Sound is data: the three named sounds drawn on a log-pitch score beside their real SOUNDS entries, then the runtime's share in grey
window.CracktroDeck.slide({
  id: "sound-is-data",
  css: `
    /* Sound is data: named sounds on a log-pitch score beside their SOUNDS entries; the runtime's share in dashed grey */
    .ct-sd { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; align-self: start; }
    .ct-sd-tab { display: flex; justify-content: space-between; align-items: baseline; padding: 10px 22px; border-bottom: 1px solid #30363d; font: 500 20px/1.2 var(--mono); color: #9198a1; }
    .ct-sd-tab b { color: #f0f6fc; font-weight: 600; }
    .ct-sd-mute { color: var(--ac); }
    .ct-sd-svg { display: block; width: 100%; height: auto; }
    .ct-sd-svg text { font: 400 20px var(--sans); fill: #c9d1d9; }
    .ct-sd-svg .tk { fill: #8b949e; font-family: var(--mono); font-size: 18px; }
    .ct-sd-svg .ax { fill: none; stroke: #3d444d; stroke-width: 2; }
    .ct-sd-svg .grid { stroke: #30363d; stroke-width: 1; stroke-dasharray: 2 6; }
    .ct-sd-svg .code { font: 400 21px var(--mono); fill: #8b949e; white-space: pre; --cr-tween: fill .4s; }
    .ct-sd-svg .code .k { font-weight: 600; fill: #c9d1d9; }
    .ct-sd-svg .mk { fill: #8b949e; --cr-tween: fill .4s; }
    .ct-sd-svg .ln { fill: none; stroke: #8b949e; stroke-width: 5; stroke-linecap: round; --cr-tween: stroke .4s; }
    .ct-sd-svg .lead { fill: none; stroke: #6e7681; stroke-width: 1.5; stroke-dasharray: 3 5; }
    .ct-sd-svg .lbl.sm { font-size: 17px; }
    .ct-sd-svg .hl { fill: color-mix(in srgb, var(--ac) 14%, transparent); opacity: 0; --cr-tween: opacity .4s; }
    .ct-sd-svg .hint { fill: var(--ac); font-size: 24px; opacity: 0; --cr-tween: opacity .4s; }
    .ct-sd-svg.c0 .hint { opacity: 1; }
    :is(.ct-sd-svg.c1 .s1, .ct-sd-svg.c2 .s2, .ct-sd-svg.c3 .s3, .ct-sd-svg.c4 .you) .mk { fill: var(--ac); }
    :is(.ct-sd-svg.c1 .s1, .ct-sd-svg.c2 .s2, .ct-sd-svg.c3 .s3, .ct-sd-svg.c4 .you) .ln { stroke: var(--ac); }
    :is(.ct-sd-svg.c1 .s1, .ct-sd-svg.c2 .s2, .ct-sd-svg.c3 .s3, .ct-sd-svg.c4 .you) .code { fill: #f0f6fc; }
    :is(.ct-sd-svg.c1 .s1, .ct-sd-svg.c2 .s2, .ct-sd-svg.c3 .s3, .ct-sd-svg.c4 .you) .code .k { fill: var(--ac); }
    :is(.ct-sd-svg.c1 .s1, .ct-sd-svg.c2 .s2, .ct-sd-svg.c3 .s3) .hl { opacity: 1; }
    .ct-sd-svg .rt { fill: none; stroke: #9198a1; stroke-width: 3; stroke-dasharray: 9 7; }
    .ct-sd-svg .rt-a { fill: none; stroke: #9198a1; stroke-width: 3; }
    .ct-sd-svg .rt.e1 { opacity: .6; } .ct-sd-svg .rt.e2 { opacity: .35; }
    .ct-sd-svg .rt-t { fill: #c9d1d9; font-style: italic; }
    .ct-sd-svg .sw-you { fill: var(--ac); }
    .ct-sd-svg .rt-lg { fill: #f0f6fc; }
    .ct-sd-svg .cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    [data-cr-reframe] .ct-sd-svg .you { opacity: 1; }
    [data-cr-reframe] .ct-sd-svg .mk { fill: var(--ac); }
    [data-cr-reframe] .ct-sd-svg .ln { stroke: var(--ac); stroke-width: 10; }
    [data-cr-reframe] .ct-sd-svg .hint { opacity: 0; }
    @media (prefers-reduced-motion: reduce) { .ct-sd-svg * { --cr-tween: none; } }
  `,
  build: ({ h, s, SOUNDS, sound, head, em, steps, preview }) => {
    const state = h("b", {});
    const X = t => 120 + t * 433.33;
    const Y = f => 440 - 100 * Math.log2(f / 160);
    const HZ = m => 440 * 2 ** ((m - 69) / 12);
    const NOTE = m => ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"][m % 12] + (Math.floor(m / 12) - 1);
    const r = n => Math.round(n * 10) / 10;
    const fmt = v => (Array.isArray(v) ? `[${v.map(fmt).join(", ")}]` : typeof v === "string" ? `"${v}"` : String(v));
    const lines = name => {
      const toks = Object.entries(SOUNDS[name][0]).map(([k, v]) => `${k}: ${fmt(v)}`);
      const out = [];
      let line = `${name}: [{ `;
      let n = 0;
      toks.forEach((t, i) => {
        const piece = t + (i < toks.length - 1 ? "," : " }],");
        if (n && (line + piece).length > 48) (out.push(line.trimEnd()), (line = "    "), (n = 0));
        line += piece + " ";
        n++;
      });
      return [...out, line.trimEnd()];
    };
    const code = (name, y0) =>
      lines(name)
        .map((l, i) => s("text", { class: "code", x: 975, y: y0 + i * 30 }, i ? l : [s("tspan", { class: "k" }, name), l.slice(name.length)]));
    const hl = (y0, n) => s("rect", { class: "hl", x: 963, y: y0 - 24, width: 672, height: n * 30 + 6, rx: 6 });
    const chime = SOUNDS.chime[0];
    const chord = SOUNDS.chord[0];
    const sweep = SOUNDS.sweep[0];
    const cY = Y(HZ(chime.note));
    const cEnd = X(chime.dur ?? 1.6);
    const pd = chord.dur ?? 2;
    const sw = (dt, cls) => s("path", { class: cls, d: `M${X(dt)} ${Y(sweep.hz)} L${X(dt + sweep.dur)} ${Y(sweep.to)}` });
    const filter = Array.from({ length: 33 }, (_, i) => {
      const t = (pd * i) / 32;
      const f = t < pd / 2 ? 300 + (1500 * t) / (pd / 2) : 1800 - (1400 * (t - pd / 2)) / (pd / 2);
      return `${i ? "L" : "M"}${r(X(t))} ${r(Y(f))}`;
    }).join(" ");
    const ECHO = [0.27, 0.54, 0.81];
    const svg = s("svg", { viewBox: "0 0 1640 500", role: "img" },
      [250, 500, 1000, 2000].map(f => [
        s("path", { class: "grid", d: `M120 ${r(Y(f))} H900` }),
        s("text", { class: "tk", x: 108, y: r(Y(f)) + 7, "text-anchor": "end" }, f < 1000 ? f : f / 1000 + "k")
      ]),
      s("text", { class: "tk", x: 108, y: 26, "text-anchor": "end" }, "Hz"),
      s("path", { class: "ax", d: "M120 40 V440 H900" }),
      [0, 0.5, 1, 1.5].map(t => s("text", { class: "tk", x: X(t), y: 468, "text-anchor": "middle" }, t ? t.toFixed(1) : 0)),
      s("text", { class: "tk", x: 900, y: 496, "text-anchor": "end" }, "seconds after the call"),
      s("text", { class: "hint", x: 510, y: 250, "text-anchor": "middle" }, "→ adds one entry and plays it"),
      s("text", { class: "code", x: 950, y: 128 }, "sounds: {"),
      s("text", { class: "code", x: 950, y: 404 }, "},"),
      s("g", { class: "you s1", "data-step": 1 },
        s("path", { class: "mk", d: `M120 ${cY - 9} Q${X(0.3)} ${cY - 3} ${cEnd} ${cY} Q${X(0.3)} ${cY + 3} 120 ${cY + 9} Z` }),
        s("text", { class: "lbl", x: 150, y: cY - 18 }, `${NOTE(chime.note)} · ${Math.round(HZ(chime.note))} Hz`),
        s("path", { class: "lead", d: `M${cEnd + 8} ${cY} L962 ${cY}` }),
        hl(cY + 7, 1),
        code("chime", cY + 7)
      ),
      s("g", { class: "you s3", "data-step": 3 },
        sw(0, "ln"),
        s("text", { class: "lbl", x: X(0.02), y: 424 }, `${sweep.hz} Hz · pan ${sweep.pan} →`),
        s("text", { class: "lbl", x: X(sweep.dur) + 12, y: Y(sweep.to) + 6 }, `${sweep.to} Hz`),
        s("path", { class: "lead", d: `M${X(sweep.dur) + 84} ${Y(sweep.to) + 2} L962 222` }),
        hl(226, 3),
        code("sweep", 226)
      ),
      s("g", { class: "you s2", "data-step": 2 },
        [].concat(chord.note).map(m => [
          s("path", { class: "mk", d: `M120 ${r(Y(HZ(m)))} L${X(pd * 0.4)} ${r(Y(HZ(m))) - 6} L${X(pd)} ${r(Y(HZ(m)))} L${X(pd * 0.4)} ${r(Y(HZ(m))) + 6} Z` }),
          s("text", { class: "lbl sm", x: X(pd) + 8, y: r(Y(HZ(m))) + 7 }, NOTE(m))
        ]),
        s("path", { class: "lead", d: `M${X(pd) + 58} 350 L962 334` }),
        hl(340, 2),
        code("chord", 340)
      ),
      s("g", { class: "rt-g", "data-step": 4 },
        s("path", { class: "rt", d: `M132 ${cY - 14} V52` }),
        s("path", { class: "rt-a", d: "M123 64 L132 48 L141 64" }),
        s("text", { class: "rt-t", x: 150, y: 66 }, `+3 overtones, up to ${r((HZ(chime.note) * 8.93) / 1000)} kHz`),
        s("path", { class: "rt", d: filter }),
        s("text", { class: "rt-t", x: X(pd / 2) + 30, y: 74 }, "pad filter 300 → 1.8k → 400 Hz"),
        ECHO.map((dt, i) => sw(dt, `rt e${i}`)),
        s("text", { class: "rt-t", x: X(ECHO[2]) + 6, y: 422 }, "echo every 0.27 s")
      ),
      s("g", { "data-step": 1 },
        s("rect", { class: "sw-you", x: 950, y: 436, width: 30, height: 8, rx: 4 }),
        s("text", { class: "lg", x: 994, y: 448 }, "the entries you wrote")
      ),
      s("g", { "data-step": 4 },
        s("path", { class: "rt", d: "M950 476 H980" }),
        s("text", { class: "lg rt-lg", x: 994, y: 484 }, "the runtime adds the rest, and mute (M)")
      )
    );
    const aria = [
      "An empty score: pitch on a log scale from 160 Hz to 2.5 kHz against seconds after a sound is called. The declaration's sounds object is empty.",
      `chime: one bell event, note ${chime.note} (${NOTE(chime.note)}, ${Math.round(HZ(chime.note))} Hz), ringing out over ${chime.dur ?? 1.6} seconds.`,
      `chord: one pad event, notes ${[].concat(chord.note).join(", ")} (${[].concat(chord.note).map(NOTE).join(", ")}), swelling to its peak at ${Math.round(pd * 40) / 100} seconds and fading by ${pd}.`,
      `sweep: one osc event sliding from ${sweep.hz} to ${sweep.to} Hz in ${sweep.dur} seconds, panned ${sweep.pan} to the right.`,
      `Peak: in grey, what the runtime adds to those three entries: three bell overtones up to ${r((HZ(chime.note) * 8.93) / 1000)} kHz, the pad's filter sweep from 300 to 1800 to 400 Hz, and an echo every 0.27 seconds. Mute (M) and the 15-second cue window are the runtime's too.`,
    ];
    const el = h(
      "section",
      { class: "slide ct build" },
      head("Build · sound", ["Sounds are ", em("notes"), ", not audio code"], "Each → plays an effect over the running tune. Press M to toggle sound."),
      h(
        "div",
        { class: "ct-sd" },
        h("div", { class: "ct-sd-tab" }, h("span", {}, h("b", {}, "deck.js"), " · CracktroDeck.synth({ sounds })"), h("span", { class: "ct-sd-mute" }, "♪ ", state)),
        preview(svg, "visual", undefined, [0, 0, .56, 1])
      )
    );
    const PLAY = [[], ["chime"], ["chord"], ["sweep"], ["chime", "chord", "sweep"]];
    const paint = () => {
      const s = Number(el.dataset.step);
      svg.setAttribute("class", `ct-sd-svg c${s}`);
      svg.setAttribute("aria-label", s ? aria.slice(1, Math.min(s, 3) + 1).join(" ") + (s === 4 ? ` ${aria[4]}` : "") : aria[0]);
    };
    const mute = () => {
      const s = sound.muted ? "muted, press M" : "on";
      if (state.textContent !== s) state.textContent = s;
    };
    const st = steps(el, 4, { onStep: paint });
    return {
      id: "sound-is-data",
      group: "build",
      reading: {
        blocks: [
          {
            type: "text",
            text: `A named sound is a list of voice events in the synth's sounds object, not audio code. chime is one bell at note ${chime.note} (${NOTE(chime.note)}, ${Math.round(HZ(chime.note))} Hz); chord is one pad on notes ${[].concat(chord.note).join(", ")} that swells and fades over ${pd} seconds; sweep is one oscillator sliding from ${sweep.hz} to ${sweep.to} Hz in ${sweep.dur} seconds, panned right. A slide plays one with sound.chime(). The runtime supplies the rest: the bell's overtones (up to ${r((HZ(chime.note) * 8.93) / 1000)} kHz), the pad's filter sweep (300 to 1800 to 400 Hz), an echo every 0.27 seconds, mute on M, and a 15-second window after each slide change or step in which named sounds may play.`,
          },
          { type: "code", text: `CracktroDeck.synth({\n  sounds: {\n${["chime", "chord", "sweep"].map(n => lines(n).map(l => `    ${l}`).join("\n")).join("\n")}\n  },\n});` },
        ],
      },
      notes:
        "What: The deck's tune keeps playing. Each step adds one named effect (chime, chord, sweep), draws its voice events on a pitch-over-time score and plays it; the peak greys in what the runtime adds: bell overtones, the pad's filter sweep, echo.\nWhy: Actions have a sound of their own without restarting the music. The runtime owns the audio graph, mute, skin styling and the in-slide sound window.\nWhen: Put the repeating tune in soundtrack.layers. Call a named sound once when a player acts.",
      el,
      enter(dir) {
        st.enter(dir);
        mute();
      },
      tick: mute,
      steps: st.steps,
      onNext() {
        if (!st.onNext()) return false;
        sound.touch();
        PLAY[Number(el.dataset.step)].forEach(n => sound[n]?.());
        return true;
      },
      onPrev: st.onPrev,
    };
  },
});
