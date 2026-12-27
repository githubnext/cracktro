// Design a theme: the real Projector entry from SKINS, applied to a miniature of this slide one key per step, then to every band
window.CracktroDeck.slide({
  id: "design-a-theme",
  graph: window.location?.protocol === "file:" ? undefined : {
    operators: {
      glow: { op: "Host", params: { host: true }, context: { "--drift": "expr:(1 - cos(t * 3.141592653589793 / 7)) / 2" } },
    },
    root: "glow",
    cycleMs: 14000,
    stillMs: 0,
  },
  css: `
    /* Show evidence: claim → panel → Esc trace around a real evidence button */
    /* Design a theme: the Projector entry applied to a miniature of this slide key by key, then to every band */
    .ct-th { display: grid; grid-template-columns: minmax(0, 1fr) 700px; gap: 48px; align-items: start; min-height: 0; }
    .ct-th-left, .ct-th-right { display: grid; gap: 18px; align-content: start; }
    .ct-th-file { border: 1px solid #30363d; border-radius: 18px; background: #0d1117e8; overflow: hidden; }
    .ct-th-tab { display: flex; justify-content: space-between; align-items: baseline; padding: 12px 22px; border-bottom: 1px solid #30363d; font: 500 20px/1.2 var(--mono); }
    .ct-th-tab b { color: #f0f6fc; font-weight: 600; }
    .ct-th-tab span { color: var(--ac); letter-spacing: .08em; text-transform: uppercase; font-size: 17px; }
    .ct-th-code { margin: 0; padding: 12px 0 14px; font: 400 21px/1.5 var(--mono); color: #6e7681; }
    .ct-th-ln { display: block; padding: 0 18px 0 calc(18px + 4ch); text-indent: -4ch; white-space: pre-wrap; border-left: 4px solid transparent; --cr-tween: color .4s, background .4s, border-color .4s; }
    .ct-th-ln b { font-weight: 500; color: inherit; }
    .ct-th-ln.done { color: #c9d1d9; }
    .ct-th-ln.hl { color: #f0f6fc; background: color-mix(in srgb, var(--ac) 16%, transparent); border-left-color: var(--ac); }
    .ct-th-ln.hl b { color: var(--ac); font-weight: 600; }
    .ct-th-try { display: grid; grid-template-columns: auto 1fr; gap: 6px 20px; align-items: center; padding: 14px 24px; border: 2px dashed var(--ac); border-radius: 16px; font-size: 26px; line-height: 1.3; color: #c9d1d9; }
    .ct-th-try kbd { grid-row: span 2; font-size: 34px; padding: 6px 18px 4px; border-color: var(--ac); color: var(--ac); }
    .ct-th-try b { color: #f0f6fc; font-weight: 600; }
    .ct-th-try small { font-size: 21px; color: #9198a1; }
    .ct-th-mini, .ct-th-tile { position: relative; aspect-ratio: 16 / 9; overflow: hidden; border: 1px solid #3d444d; background: var(--th-base); --th-ui: var(--th-ui-n); }
    .ct-th-mini { border-radius: 14px; }
    :is(.ct-th-mini, .ct-th-tile).ui { --th-ui: var(--th-ui-p); }
    .ct-th-glow, .ct-th-pat { position: absolute; --cr-tween: opacity .7s; }
    .ct-th-pat { inset: 0; background: var(--th-pat); }
    .ct-th-pat.p, .bg > .ct-th-pat.n { opacity: 0; }
    .bg > .ct-th-pat.p { opacity: 1; }
    .ct-th-glow { inset: -18%; background: var(--th-glow); }
    .slide.active .ct-th-glow { transform: translate(calc(9% * var(--drift, 0)), calc(-7% * var(--drift, 0))); }
    .bg > .ct-th-glow { opacity: var(--th-glow-p); }
    .ct-th-in { position: absolute; inset: 0; display: grid; align-content: start; gap: 12px; padding: 30px 36px; }
    .ct-th-k { font: 500 13px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #9198a1; }
    .ct-th-t { max-width: 520px; font: 700 34px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-th-t em { font-style: normal; color: var(--th-ac); }
    .ct-th-b { margin: 0; font: 400 19px/1.4 var(--sans); color: #e6edf3; --cr-tween: font-weight .5s; }
    .ui .ct-th-b { font-weight: var(--th-wt-p); }
    .ct-th-mini .tp, .ct-th-cap .tp, .ui .ct-th-b .tn, .snd .ct-th-snd .tn, .all .ct-th-cap .tn { display: none; }
    .ui .ct-th-b .tp, .snd .ct-th-snd .tp, .all .ct-th-cap .tp { display: inline; }
    .ct-th-nav { position: absolute; right: 22px; bottom: 18px; display: flex; gap: 8px; align-items: center; }
    .ct-th-nav i { width: 9px; height: 9px; border-radius: 50%; background: #ffffff40; }
    .ct-th-nav i.on { background: var(--th-ui); --cr-tween: background .5s; }
    .ct-th-nav b { display: grid; place-items: center; width: 36px; height: 36px; margin-left: 8px; border-radius: 50%; border: 2px solid var(--th-ui); background: #151b23cc; color: var(--th-ui); font: 700 18px/1 var(--mono); --cr-tween: border-color .5s, color .5s; }
    .ct-th-snd { position: absolute; left: 22px; bottom: 18px; display: flex; gap: 10px; align-items: center; padding: 5px 14px; border-radius: 999px; background: #010409b3; border: 1px solid #3d444d; font: 400 16px/1.2 var(--mono); color: #9198a1; }
    .snd .ct-th-snd { color: #f0f6fc; border-color: var(--th-ui); }
    .ct-th-tag { position: absolute; padding: 3px 10px; border-radius: 8px; background: var(--ac); color: #0d1117; font: 600 16px/1.3 var(--mono); opacity: 0; transform: translateY(6px); --cr-tween: opacity .4s, transform .4s; }
    .ct-th-tag.hl { opacity: 1; transform: none; }
    .ct-th-cap { display: flex; justify-content: space-between; font: 500 18px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #8b949e; }
    .all .ct-th-cap { color: var(--ac); }
    .ct-th-cap b { font-weight: 600; color: #f0f6fc; opacity: 0; --cr-tween: opacity .4s; }
    .all .ct-th-cap b { opacity: 1; }
    .ct-th-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
    .ct-th-tile { border-radius: 10px; --cr-tween: box-shadow .5s; }
    .ct-th-tile span { position: absolute; left: 10px; bottom: 8px; font: 600 15px/1.1 var(--sans); color: #e6edf3; }
    .ct-th-tile i { position: absolute; right: 10px; bottom: 10px; width: 9px; height: 9px; border-radius: 50%; background: var(--th-ui); --cr-tween: background .5s; }
    .ct-th-tile.bg { box-shadow: 0 0 0 2px var(--ac); }
    .ct-th-tile:nth-child(2) > *, .ct-th-tile:nth-child(2) i { transition-delay: .15s; }
    .ct-th-tile:nth-child(3) > *, .ct-th-tile:nth-child(3) i { transition-delay: .3s; }
    .ct-th-tile:nth-child(4) > *, .ct-th-tile:nth-child(4) i { transition-delay: .45s; }
    .ct-th-preview { position: absolute; left: 500px; top: 200px; width: 640px; height: 300px; opacity: 0; pointer-events: none; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active .ct-th-glow { transform: none; }
    }
  `,
  build: ({ h, s, THEME, BANDS, SKINS, kbd, head, em, at, steps }) => {
    const P = SKINS.projector;
    // Runtime defaults a band theme here leaves unset (runtime.js DEFAULT_THEME and the :root --ui-accent)
    const BASE = { pattern: "grid", glow: 1, drift: 1 };
    const UI = "#3fb950";
    const rgb = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
    const look = over => g => ({ ...BASE, ...THEME[g], ...over });
    const night = look({}),
      proj = look({ ...P.band, ...P.dark });
    // Drawn at scale k; pattern alpha is boosted so it reads at miniature size (an illustration, not a measurement)
    const pat = (t, k) => {
      const cell = Math.max(12, t.cell) * k,
        c = rgb(t.grid, 0.2);
      if (t.pattern === "dots") return `radial-gradient(circle, ${rgb(t.grid, 0.5)} 0 ${Math.max(1.4, 2.4 * k)}px, transparent ${Math.max(1.9, 3 * k)}px) 0 0 / ${cell}px ${cell}px`;
      const deg = (t.ang * 180) / Math.PI;
      return [deg, deg + 90].map(d => `repeating-linear-gradient(${d}deg, ${c} 0 1px, transparent 1px ${cell}px)`).join(", ");
    };
    const glow = t => `radial-gradient(45% 55% at 25% 30%, ${t.pal[0]}, transparent 70%), radial-gradient(45% 55% at 78% 72%, ${t.pal[1]}, transparent 70%)`;
    const vars = (g, k) => ({
      "--th-base": rgb(THEME[g].base),
      "--th-glow": glow(night(g)),
      "--th-glow-p": String(proj(g).glow),
      "--th-ui-n": UI,
      "--th-ui-p": P.tokens?.["--ui-accent"] || UI,
      "--th-ac": THEME[g].accent[0],
      "--th-wt-p": String(P.type?.weight || 400),
    });
    const layers = (g, k) => [h("div", { class: "ct-th-glow" }), h("div", { class: "ct-th-pat n", "--th-pat": pat(night(g), k) }), h("div", { class: "ct-th-pat p", "--th-pat": pat(proj(g), k) })];
    const parts = [];
    const mark = (s, node) => (parts.push([s, node]), node);
    const tag = (s, text, pos) => mark(s, h("span", { class: "ct-th-tag", style: pos }, text));

    // The entry as code, from the same data the deck runs; each line names the step that applies it
    const id = k => (/^[a-z_$][\w$]*$/i.test(k) ? k : JSON.stringify(k));
    const fmt = v => (Array.isArray(v) ? `[${v.map(fmt).join(", ")}]` : v && typeof v === "object" ? `{ ${Object.entries(v).map(([k, x]) => `${id(k)}: ${fmt(x)}`).join(", ")} }` : JSON.stringify(v));
    const STEP = { title: 5, summary: 5, band: 1, dark: 1, light: 1, bands: 1, tokens: 2, type: 2, sound: 3 };
    const ln = (s, ...kids) => mark(s, h("span", { class: "ct-th-ln" }, ...kids));
    const lines = [
      ln(0, h("b", {}, "night"), `: { title: ${JSON.stringify(SKINS.night.title)}, summary: "…" },`),
      ln(4, h("b", {}, "projector"), ": {"),
      ...Object.entries(P).map(([k, v]) => ln(STEP[k] ?? 4, "  ", h("b", {}, id(k)), `: ${fmt(v)},`)),
      ln(4, "},"),
      ln(-1, `// ${Object.keys(SKINS).length - 2} more skins (T to cycle)`),
    ];

    const mini = h(
      "div",
      { class: "ct-th-mini", role: "img", ...vars("build", 700 / 1920) },
      ...layers("build", 700 / 1920),
      h(
        "div",
        { class: "ct-th-in" },
        h("div", { class: "ct-th-k" }, "Build · themes"),
        h("div", { class: "ct-th-t" }, "One data entry ", em("restyles"), " the whole deck"),
        h("p", { class: "ct-th-b" }, "Body text at weight ", h("span", { class: "tn" }, "400"), h("span", { class: "tp" }, String(P.type?.weight)))
      ),
      h(
        "div",
        { class: "ct-th-snd" },
        "♪ ",
        h("span", { class: "tn" }, "waves as declared · echo ×1"),
        h("span", { class: "tp" }, `∿ ${P.sound.wave} · echo ×${P.sound.echo}`)
      ),
      h("div", { class: "ct-th-nav" }, h("i", {}), h("i", {}), h("i", { class: "on" }), h("i", {}), h("i", {}), h("b", {}, "→")),
      tag(1, "dark", "top: 14px; right: 16px"),
      tag(2, "type", "top: 150px; left: 300px"),
      tag(2, "tokens", "right: 22px; bottom: 62px"),
      tag(3, "sound", "left: 22px; bottom: 66px")
    );
    const BAND_IDS = ["features", "build", "move", "show"].filter(g => THEME[g] && BANDS[g]);
    const tiles = BAND_IDS.map(g => h("div", { class: "ct-th-tile", ...vars(g, 0.25) }, ...layers(g, 0.25), h("span", {}, BANDS[g][0]), h("i", {})));
    const preview = s("svg", { class: "ct-th-preview", viewBox: "0 0 640 300", "aria-hidden": "true", "data-cr-preview": "visual" },
      s("rect", { x: 16, y: 70, width: 170, height: 160, rx: 20, fill: "#0d1117", stroke: "var(--ac)", "stroke-width": 4 }),
      s("text", { x: 101, y: 116, fill: "#f0f6fc", "font-family": "var(--mono)", "font-size": 24, "text-anchor": "middle" }, "SKIN"),
      ["#f0f6fc", P.tokens["--ui-accent"], THEME.build.accent[0]].map((fill, i) =>
        s("circle", { cx: 61 + i * 40, cy: 167, r: 14, fill })),
      s("path", { d: "M186 150 H256 M256 62 V238 M256 62 H300 M256 121 H300 M256 180 H300 M256 238 H300", fill: "none", stroke: "var(--ac)", "stroke-width": 4 }),
      BAND_IDS.map((g, i) => s("g", {},
        s("rect", { x: 302, y: 40 + i * 59, width: 306, height: 44, rx: 10, fill: rgb(THEME[g].base), stroke: THEME[g].accent[0], "stroke-width": 3 }),
        s("circle", { cx: 328, cy: 62 + i * 59, r: 8, fill: THEME[g].accent[0] }),
        s("text", { x: 350, y: 70 + i * 59, fill: "#f0f6fc", "font-family": "var(--sans)", "font-size": 23 }, g[0].toUpperCase() + g.slice(1)))));
    const now = h("b", {});
    const right = h(
      "div",
      { class: "ct-th-right" },
      mini,
      h("div", { class: "ct-th-cap" }, h("span", {}, h("span", { class: "tn" }, `Other bands: still ${SKINS.night.title}`), h("span", { class: "tp" }, "Every band, same entry")), h("b", {}, "slide code changed: 0 lines")),
      h("div", { class: "ct-th-strip" }, tiles)
    );
    const el = h(
      "section",
      { class: "slide ct build" },
      head("Build · themes", ["One data entry ", em("restyles"), " the whole deck"], `Press → to apply the ${P.title} entry to this slide, one key at a time.`),
      preview,
      h(
        "div",
        { class: "ct-th" },
        h(
          "div",
          { class: "ct-th-left" },
          h("div", { class: "ct-th-file" }, h("div", { class: "ct-th-tab" }, h("b", {}, "deck.js"), h("span", {}, "const SKINS")), h("pre", { class: "ct-th-code" }, lines)),
          at(
            5,
            h(
              "div",
              { class: "ct-th-try" },
              kbd("T"),
              h("span", {}, "Cycle this real deck: ", h("b", {}, Object.values(SKINS).map(s => s.title).join(" → "))),
              h("small", {}, "Showing now: ", now, ". Its toast shows the title and summary.")
            )
          )
        ),
        right
      )
    );
    const aria = [
      `A miniature of this slide in the ${SKINS.night.title} skin, which overrides nothing: build band grid, drifting glows, the default green chrome, body text at weight 400. Below it, the ${BAND_IDS.length} bands in ${SKINS.night.title}.`,
      `The dark key applies: the grid becomes ${P.dark.pattern}, the glows drop to ${P.dark.glow} and hold still.`,
      `The tokens and type keys apply: the navigation chrome turns ${P.tokens["--ui-accent"]} and body text moves to weight ${P.type.weight}.`,
      `The sound key applies: the synth plays ${P.sound.wave} waves with echo ×${P.sound.echo}.`,
      `Peak: the same entry restyles every band at once: ${BAND_IDS.map(g => BANDS[g][0]).join(", ")}. No slide code changed.`,
      `Press T to cycle the real deck through ${Object.values(SKINS).map(s => s.title).join(", ")}; its toast shows each skin's title and summary.`,
    ];
    let shown = "";
    const live = () => {
      const skin = window.CracktroDeck.deck?.()?.skin?.();
      if (skin == null || skin === shown) return;
      shown = skin;
      now.textContent = SKINS[skin]?.title || skin || "default";
    };
    const background = (node, band, applied) => {
      if (node.classList.contains("bg") === applied) return;
      // Pin the inherited graph value when Projector pauses this preview.
      if (!proj(band).drift) node.style.setProperty?.("--drift", applied ? el.style.getPropertyValue("--drift") || "0" : "");
      node.classList.toggle("bg", applied);
    };
    const paint = () => {
      const s = Number(el.dataset.step);
      parts.forEach(([n, p]) => {
        const key = n >= 1 && n <= 4;
        p.classList.toggle("hl", n === s || (s === 4 && key));
        p.classList.toggle("done", n === s || (key && s >= n));
      });
      background(mini, "build", s >= 1);
      mini.classList.toggle("ui", s >= 2);
      mini.classList.toggle("snd", s >= 3);
      tiles.forEach((t, i) => {
        background(t, BAND_IDS[i], s >= 4);
        t.classList.toggle("ui", s >= 4);
      });
      right.classList.toggle("all", s >= 4);
      mini.setAttribute("aria-label", aria[s]);
    };
    const st = steps(el, 5, { onStep: paint });
    return {
      id: "design-a-theme",
      group: "build",
      reading: {
        blocks: [
          {
            type: "text",
            text: `A skin is one data entry in SKINS. Applied to this slide one key at a time, the ${P.title} entry's dark key turns the grid into ${P.dark.pattern} and halves and stills the glows; tokens recolour the chrome (--ui-accent ${P.tokens["--ui-accent"]}); type sets body weight ${P.type.weight}; sound switches the synth to ${P.sound.wave} waves with echo ×${P.sound.echo}. The same entry restyles every band at once without changing any slide code. T cycles ${Object.values(SKINS).map(s => s.title).join(", ")}; its toast shows the skin's title and summary.`,
          },
          { type: "code", text: `projector: {\n${Object.entries(P).map(([k, v]) => `  ${id(k)}: ${fmt(v)},`).join("\n")}\n},` },
        ],
      },
      notes:
        "What: The real Projector entry from SKINS, applied to a miniature of this slide one key at a time: dark changes the background, tokens and type the chrome and text, sound the synth. At the peak the same entry flips every band while no slide code changes; the last step invites T, which cycles the real deck.\nWhy: Rooms differ, from bright projectors to calm kiosks, and data-only skins restyle the whole deck without touching slide code or the runtime.\nWhen: Ask the /cracktro skill (its theme guide) for a new skin with a one-line brief; it checks text contrast of 7:1, muted 4:1, on every band.",
      el,
      enter(dir) {
        st.enter(dir);
        shown = "";
        live();
      },
      tick: live,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
