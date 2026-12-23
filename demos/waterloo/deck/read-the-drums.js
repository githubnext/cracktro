window.CracktroDeck.slide({
  id: "read-the-drums",
  scope: true,
  css: `
    .drum-sheet { position: absolute; inset: 220px 64px auto; display: grid; gap: 16px; }
    .drum-sheet .wl-controls { display: grid; grid-template-columns: 340px 160px 1fr; gap: 28px; padding: 24px 34px; }
    .drum-sheet strong { display: block; font-size: 40px; }
    .drum-sheet .wl-controls button { padding: 18px; font-size: 30px; border-color: var(--gold); }
    .drum-grid { display: grid; grid-template-columns: repeat(16, 1fr); text-align: center; font: 800 42px/1.9 var(--mono); }
    .drum-grid span { background: var(--parchment); color: var(--brown); border-right: 2px solid #b19d72; }
    .drum-grid span:nth-child(even) { border-right: 5px solid var(--plate); }
    .drum-grid span:nth-child(8) { margin-right: 12px; }
    .drum-grid span.on { background: var(--gold); box-shadow: inset 0 -9px var(--brown); }
    .drum-key { display: flex; justify-content: space-between; padding: 0 34px; font: 700 26px/1.4 var(--mono); color: var(--soft); }
    .drum-sheet .wl-source { padding-left: 34px; }
    .drum-sheet [role=status] { color: var(--gold); min-height: 40px; padding-left: 34px; }
  `,
  build({ h, hbib, sound }) {
    const { bpm, motifs } = window.WaterlooScore;
    const calls = [["assembly", "L’Assemblée", "Assemble"], ["march", "La Marche", "March"], ["charge", "La Charge", "Charge"]];
    const signs = ["–", "t", "T", "F", "r", "R", "="];
    const names = ["rest", "tap", "accent", "flam", "short roll", "held roll", "hold"];
    const status = h("p", { role: "status" });
    let active, player, frame;
    function stop() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", stop);
      player?.enter({ id: "silent" }, 0);
      player = null;
      if (active) {
        active.button.textContent = "Play";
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
      const layer = { instrument: "tambour", motif: row.id, beats: .5, everyBars: 4, gain: .05 };
      player = window.CracktroSoundtrack({ bpm, motifs, slides: { solo: { drum: layer } } }, kit, () => ({ time: time() }));
      player.enter({ id: "solo" }, 0);
      document.addEventListener("visibilitychange", stop);
      active = row;
      row.button.textContent = "Stop";
      row.button.setAttribute("aria-label", `Stop ${row.title}`);
      status.textContent = `Playing ${row.title}`;
      function tick() {
        const slot = Math.floor(time() * bpm / 30);
        if (sound.muted || document.hidden || slot >= row.cells.length) return stop();
        row.cells.forEach((cell, i) => cell.classList.toggle("on", i === slot));
        frame = requestAnimationFrame(tick);
      }
      tick();
    }
    const rows = calls.map(([id, title, order]) => {
      const button = h("button", { type: "button", "aria-label": `Play ${title}` }, "Play");
      let rolling = false;
      const strokes = motifs[id].degrees.map(stroke => {
        if (stroke !== null) rolling = stroke === 5;
        return stroke ?? (rolling ? 6 : 0);
      });
      const cells = strokes.map(stroke => h("span", {}, signs[stroke]));
      const row = { id, title, button, cells };
      button.addEventListener("click", () => play(row));
      const grid = h("div", { class: "drum-grid", role: "img", "aria-label": strokes.map(n => names[n]).join(", ") }, cells);
      window.addEventListener("cracktro:language", async () => {
        const i18n = await window.CracktroDeck.deck().localization;
        grid.setAttribute("aria-label", strokes.map(n => i18n.translateSource(names[n])).join(", "));
      });
      return h("div", { class: "wl-controls" }, h("div", {}, h("strong", {}, title), h("span", {}, order)), button, grid);
    });
    const el = h("section", { class: "slide wl wl-read-the-drums" },
      h("header", { class: "wl-head" }, h("p", { class: "wl-kicker" }, "Battlefield signals / Tambours"), h("h2", {}, "Three orders on one drum")),
      h("div", { class: "drum-sheet" },
        h("div", { class: "drum-key" }, h("span", {}, `Our score · ${bpm} bpm`), h("span", {}, "Two bars · two squares per beat")),
        rows,
        h("div", { class: "drum-key" }, names.map((name, i) => h("span", {}, `${signs[i]} `, h("span", {}, name)))),
        h("p", { class: "wl-source" }, h("span", { "data-i18n": "read-the-drums.source.article" }, "The "), hbib("bnf-tambours", "1754 Instruction des tambours"),
          " names these calls (BnF, cahiers 1–2). We wrote the rhythms. They are not transcriptions."),
        status));
    return { id: "read-the-drums", group: "trap", el, leave: stop };
  },
});
