window.CracktroDeck.slide({
  id: "read-the-drums",
  scope: true,
  css: `
    .drum-sheet { position: absolute; inset: 214px 64px auto; display: grid; gap: 14px; }
    .drum-score { display: grid; grid-template-columns: 376px 1fr; gap: 14px 24px; }
    .drum-player { grid-row: span 3; position: relative; overflow: hidden; }
    .drum-player [role=img] { position: absolute; inset: 0; }
    .drum-sheet .wl-controls { display: grid; grid-template-columns: 260px 130px 1fr; gap: 20px; padding: 18px 22px; border-left: 8px solid var(--line); }
    .drum-sheet .wl-controls:has([aria-pressed=true]) { border-color: var(--gold); }
    .drum-sheet strong { display: block; font-size: 40px; }
    .drum-sheet .wl-controls button { padding: 18px; font-size: 30px; border-color: var(--gold); }
    .drum-grid { display: grid; grid-template-columns: repeat(16, 1fr); text-align: center; font: 800 42px/1.8 var(--mono); }
    .drum-grid span { background: var(--parchment); color: var(--brown); border-right: 2px solid #b19d72; }
    .drum-grid span:nth-child(even) { border-right: 6px solid var(--plate); }
    .drum-grid span:nth-child(8) { border-right-width: 16px; }
    .drum-grid .rest { background: #38384e; color: var(--soft); }
    .drum-grid span.on { background: var(--gold); color: var(--ink); box-shadow: inset 0 -9px #a04020; }
    .drum-stories { display: grid; grid-template-columns: 1fr 1fr; gap: 52px; padding: 18px 34px; background: var(--plate); font-size: 28px; }
    .drum-stories b { color: var(--gold); }
    .drum-sheet summary { cursor: pointer; padding: 8px 34px; color: var(--gold); font-weight: 700; }
    .drum-key { display: flex; justify-content: space-between; padding: 0 34px; font: 700 26px/1.4 var(--mono); color: var(--soft); }
    .drum-sheet .wl-source { padding-left: 34px; }
    .drum-sheet [role=status] { color: var(--gold); min-height: 40px; padding-left: 34px; }
  `,
  build({ h, hbib, sound, scene, Brush }) {
    const { bpm, motifs } = window.WaterlooScore;
    const calls = [["assembly", "L’Assemblée", "Assemble"], ["march", "La Marche", "March"], ["charge", "La Charge", "Charge"]];
    const signs = ["–", "•", "●", "F", "r", "R", "="];
    const names = ["rest", "tap", "accent", "flam", "short roll", "held roll", "hold"];
    const status = h("p", { role: "status" });
    const host = h("div", { role: "img", "aria-label": "A French drummer plays the highlighted strokes." });
    const button = h("button", { type: "button", hidden: true, id: "drummer-portrait", "aria-label": "View the drummer’s uniform" });
    const graph = {
      operators: {
        drum: { op: "Host", params: { host: true }, context: { "--drum-slot": "expr:beat * 2" } },
      },
      ambient: { targets: { figures: "breathe" } },
      tracks: { version: 1, bpm, rowsPerBeat: 2, tracks: {} },
      stillMs: 0,
    };
    const spacing = 30 / bpm;
    const rest = -.2;
    let left = rest, right = rest;
    function pose(l, r) {
      if (left === l && right === r) return;
      left = l;
      right = r;
      view.redraw();
    }
    // Match the tambour's 25 ms grace note and 21 strokes per second on rolls.
    function sticking(strokes) {
      const hands = [[], []];
      let hand = 0;
      function hit(at) {
        hands[hand].push(at);
        hand = 1 - hand;
      }
      strokes.forEach((stroke, i) => {
        if (!stroke || stroke === 6) return;
        const at = i * spacing;
        if (stroke === 3) hit(at - .025);
        if (stroke < 4) return hit(at);
        let end = i + 1;
        while (strokes[end] === 6) end++;
        const duration = stroke === 4 ? .2 : (end - i) * spacing;
        for (let j = 0; j / 21 < duration; j++) hit(at + j / 21);
      });
      const period = strokes.length * spacing;
      return hands.map(hits => time => {
        let distance = .12;
        for (const at of hits) {
          const d = Math.abs(time - at);
          distance = Math.min(distance, d, Math.abs(period - d));
        }
        return .45 - (.45 - rest) * distance / .12;
      });
    }
    let active, player, elapsed, origin;
    function stop() {
      document.removeEventListener("visibilitychange", stop);
      player?.enter({ id: "silent" }, 0);
      player = null;
      pose(rest, rest);
      if (active) {
        active.button.textContent = "Play";
        active.button.setAttribute("aria-pressed", "false");
        active.button.setAttribute("aria-label", `Play ${active.title}`);
        active.cells.forEach(cell => cell.classList.remove("on"));
        active = null;
      }
      status.textContent = "";
    }
    function play(row) {
      const same = active === row;
      stop();
      if (same) return;
      if (sound.muted) {
        status.textContent = "Sound is muted. Press M to unmute, then play a call.";
        return;
      }
      if (!window.CracktroSoundtrack || !sound.drumKit || sound.drumKit.style.music === false || !sound.unlock?.() || !sound.drumKit.ac) {
        status.textContent = "Drum sound is unavailable. Read the strokes from left to right.";
        return;
      }
      const kit = sound.drumKit;
      const start = kit.ac.currentTime;
      const time = () => kit.ac.currentTime - start;
      /** @type {CracktroDeck.SoundtrackLayer} */
      const layer = { instrument: "tambour", motif: row.id, beats: .5, everyBars: 2, gain: .05 };
      player = window.CracktroSoundtrack({ bpm, motifs, slides: { solo: { drum: layer } } }, kit, () => ({ time: time() }));
      player.enter({ id: "solo" }, 0);
      document.addEventListener("visibilitychange", stop);
      active = row;
      elapsed = time;
      origin = undefined;
      row.button.textContent = "Stop";
      row.button.setAttribute("aria-pressed", "true");
      row.button.setAttribute("aria-label", `Stop ${row.title}`);
      status.textContent = `Looping ${row.title}`;
    }
    function follow(row, position) {
      if (sound.muted || document.hidden) return stop();
      // Anchor the graph at the scheduled attack, then re-sync after a stalled frame.
      const audio = elapsed() - .04;
      const clock = position * spacing;
      const still = window.CracktroDeck.reducedMotion() || el.classList.contains("cr-still");
      if (origin === undefined || still || Math.abs(clock - origin - audio) > .04) origin = clock - audio;
      const phase = Math.max(0, clock - origin) % (row.cells.length * spacing);
      const slot = Math.floor(phase / spacing);
      if (still) pose(rest, rest);
      else pose(row.left(phase), row.right(phase));
      row.cells.forEach((cell, i) => cell.classList.toggle("on", i === slot));
    }
    const rows = calls.map(([id, title, order]) => {
      const button = h("button", { type: "button", "aria-pressed": "false", "aria-label": `Play ${title}` }, "Play");
      let rolling = false;
      const strokes = motifs[id].degrees.map(stroke => {
        if (stroke !== null) rolling = stroke === 5;
        return stroke ?? (rolling ? 6 : 0);
      });
      const cells = strokes.map(stroke => h("span", { class: stroke ? "" : "rest" }, signs[stroke]));
      const [left, right] = sticking(strokes);
      const row = { id, title, button, cells, left, right };
      button.addEventListener("click", () => play(row));
      const description = h("span", { id: `drum-strokes-${id}`, hidden: true },
        strokes.map((n, i) => h("span", {}, i ? ", " : "", h("span", {}, names[n]))));
      const grid = h("div", { class: "drum-grid", role: "img", "aria-labelledby": description.id }, cells);
      const el = h("div", { class: "wl-controls" },
        h("div", {}, h("strong", {}, title), h("span", {}, order)), button, grid, description);
      return { row, el };
    });
    const el = h("section", { class: "slide wl wl-read-the-drums" },
      h("header", { class: "wl-head" }, h("p", { class: "wl-kicker" }, "Battlefield signals / Tambours"), h("h2", {}, "Three orders on one drum")),
      h("div", { class: "drum-sheet" },
        h("div", { class: "drum-key" }, h("span", {}, `Loop a call · ${bpm} bpm`), h("span", {}, "Two bars · two squares per beat")),
        h("div", { class: "drum-score" }, h("div", { class: "drum-player" }, host, button), rows.map(item => item.el)),
        h("div", { class: "drum-key" }, names.map((name, i) => h("span", {}, `${signs[i]} `, h("span", {}, name)))),
        h("details", {}, h("summary", {}, "The drummers behind the calls"), h("div", { class: "drum-stories" },
          h("p", {}, h("b", {}, "How young? "), "At least one British drummer at Waterloo was just 14. Most were adults: the ",
            hbib("age-of-revolution-drum", "304 British drummers"), " averaged 25."),
          h("p", {}, h("b", {}, "Behind the gate. "), "At ", hbib("nam-hougoumont-gate", "Hougoumont"),
            ", guardsmen shut the gate behind the French attackers. They spared a young French drummer."))),
        h("p", { class: "wl-source" }, h("span", { "data-i18n": "read-the-drums.source.article" }, "The "), hbib("bnf-tambours", "1754 Instruction des tambours"),
          " names these calls (BnF, cahiers 1–2). We wrote the rhythms. They are not transcriptions."),
        status));
    const view = scene(el, {
      host, brush: Brush, layers: { figure: { capacity: 64 } }, figures: true,
      subject: { button, centre: [0, .68, .15], size: [.7, 1.36, .7] },
      camera: () => ({ position: [.66, 1.52, 2.65], target: [0, .73, .13], fov: 33 }),
      light: () => "noon",
      paint({ figure }) {
        figure.begin();
        figure.drummer(left, right);
        figure.end();
      },
    });
    return { id: "read-the-drums", group: "trap", el, graph, ...view,
      tick(t, frame) {
        if (active) follow(active, frame.values["--drum-slot"]);
        view.tick(t, frame);
      },
      leave(dir) { stop(); view.leave(dir); },
      enter(dir) {
        if (!sound.muted && sound.drumKit?.ac?.state === "running") play(rows[1].row);
        return view.enter(dir);
      },
    };
  },
});
