// A booth screen runs this talk without you: one monitor walks K, C, V and P while the bar below shows how long each slide stays
window.CracktroDeck.slide({
  id: "kiosk-captions-and-voice",
  css: `
    /* A booth screen runs this talk without you (#kiosk-captions-and-voice): one monitor walks K, C, V, P; the bar below shows each slide's stay */
    .ct-kc { gap: 36px; }
    .ct-kc-body { display: grid; gap: 22px; align-content: start; min-height: 0; }
    .ct-kc-top { display: grid; grid-template-columns: 680px minmax(0, 1fr) 470px; align-items: center; }
    .ct-kc-mon { position: relative; width: 680px; height: 383px; overflow: hidden; border: 1px solid #3d444d; border-radius: 16px; background: #010409; transition: border-color .5s; }
    .ct-kc:not([data-step="0"]) .ct-kc-mon { border-color: color-mix(in srgb, var(--ac) 55%, #3d444d); }
    .ct-kc-chrome { position: absolute; inset: 0 0 auto; z-index: 1; display: flex; gap: 7px; align-items: center; height: 34px; padding: 0 14px; border-bottom: 1px solid #30363d; background: #151b23; font: 500 14px/1 var(--mono); color: #8b949e; transition: transform .5s; }
    .ct-kc-chrome i { width: 10px; height: 10px; border-radius: 50%; background: #3d444d; }
    .ct-kc-chrome span { margin-left: 12px; padding: 4px 14px; border-radius: 999px; background: #0d1117; }
    .ct-kc-scr { position: absolute; inset: 34px 0 0; overflow: hidden; background: linear-gradient(160deg, color-mix(in srgb, var(--ac) 10%, #0d1117), #0d1117 70%); transition: inset .5s; }
    .ct-kc:not([data-step="0"]) .ct-kc-chrome { transform: translateY(-100%); }
    .ct-kc:not([data-step="0"]) .ct-kc-scr { inset: 0; }
    .ct-kc-reel { position: absolute; top: 58px; left: 40px; right: 40px; height: 110px; overflow: hidden; }
    .ct-kc-reel ol { margin: 0; padding: 0; list-style: none; }
    .ct-kc-reel li { display: grid; gap: 10px; align-content: start; height: 110px; }
    .ct-kc-reel small { font: 500 15px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #9198a1; }
    .ct-kc-reel b { display: -webkit-box; overflow: hidden; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font: 700 34px/1.12 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-kc-reel b em { font-style: normal; color: var(--ac); }
    .ct-kc-ph { position: absolute; top: 186px; left: 40px; display: grid; gap: 12px; width: 52%; }
    .ct-kc-ph i { height: 10px; border-radius: 5px; background: #30363d; }
    .ct-kc-ph i:last-child { width: 70%; }
    .slide.active.ct-kc[data-step="1"] .ct-kc-reel ol { animation: ct-kc-reel 10s steps(1, end) infinite; }
    @keyframes ct-kc-reel { 25% { transform: translateY(-110px); } 50% { transform: translateY(-220px); } 75% { transform: translateY(-330px); } }
    .ct-kc-prog { position: absolute; left: 0; bottom: 0; width: 100%; height: 6px; background: var(--ac); transform: scaleX(0); transform-origin: left; }
    .slide.active.ct-kc[data-step="1"] .ct-kc-prog { animation: ct-kc-fill 2.5s linear infinite; }
    @keyframes ct-kc-fill { to { transform: scaleX(1); } }
    .ct-kc:is([data-step="2"], [data-step="3"]) .ct-kc-prog { transform: scaleX(1); }
    .slide.active.ct-kc[data-step="3"] .ct-kc-prog { animation: ct-kc-pulse 1s ease-in-out infinite alternate; }
    @keyframes ct-kc-pulse { to { opacity: .35; } }
    .ct-kc-tag { position: absolute; top: 14px; left: 16px; padding: 5px 12px; border-radius: 999px; font: 600 15px/1.2 var(--mono); letter-spacing: .06em; text-transform: uppercase; opacity: 0; transition: opacity .4s; }
    .ct-kc-tag.wait { top: auto; bottom: 16px; left: auto; right: 16px; border: 1px solid #3d444d; color: #c9d1d9; }
    .ct-kc-tag.fast { border: 1px solid #3d444d; background: #151b23e6; color: #c9d1d9; }
    .ct-kc-tag.held { background: var(--ac); color: #0d1117; }
    .ct-kc[data-step="0"] .ct-kc-tag.wait, .ct-kc[data-step="1"] .ct-kc-tag.fast, .ct-kc[data-step="4"] .ct-kc-tag.held { opacity: 1; }
    .ct-kc-dock { position: absolute; top: 12px; right: 12px; display: flex; gap: 6px; padding: 6px; border: 1px solid #3d444d; border-radius: 12px; background: #151b23e6; opacity: 0; transition: opacity .4s; }
    .ct-kc:not([data-step="0"]) .ct-kc-dock { opacity: 1; }
    .ct-kc-dock i { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 8px; color: #8b949e; transition: background .35s, color .35s; }
    .ct-kc-dock svg { width: 22px; height: 22px; }
    .ct-kc:not([data-step="0"]) .ct-kc-dock .k1, .ct-kc:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-kc-dock .k2,
    .ct-kc:is([data-step="3"], [data-step="4"]) .ct-kc-dock .k3, .ct-kc[data-step="4"] .ct-kc-dock .k4 { background: var(--ac); color: #0d1117; }
    .ct-kc-cc { position: absolute; left: 50%; bottom: 30px; display: grid; gap: 3px; justify-items: start; transform: translateX(-50%); opacity: 0; transition: opacity .4s; }
    .ct-kc-cc span { padding: 1px 10px; background: #000; color: #fff; font: 600 19px/1.35 var(--mono); white-space: pre; }
    .ct-kc:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-kc-cc { opacity: 1; }
    .slide.active.ct-kc:is([data-step="2"], [data-step="3"]) .ct-kc-cc span:last-child { animation: ct-kc-type 3s steps(30, end) infinite; }
    @keyframes ct-kc-type { from { clip-path: inset(0 100% 0 0); } 70%, to { clip-path: inset(0 0 0 0); } }
    .ct-kc-wave { position: absolute; left: 28px; bottom: 36px; display: flex; gap: 5px; align-items: center; height: 54px; opacity: 0; transition: opacity .4s; }
    .ct-kc-wave i { width: 7px; height: 100%; border-radius: 4px; background: var(--ac); transform: scaleY(.3); }
    .ct-kc:is([data-step="3"], [data-step="4"]) .ct-kc-wave { opacity: 1; }
    .slide.active.ct-kc[data-step="3"] .ct-kc-wave i { animation: ct-kc-wave .9s ease-in-out var(--d, 0s) infinite alternate; }
    @keyframes ct-kc-wave { to { transform: scaleY(1); } }
    .ct-kc-link { display: grid; gap: 10px; justify-items: center; padding: 0 20px; font: 500 18px/1.3 var(--mono); color: #9198a1; text-align: center; }
    .ct-kc-link i { justify-self: stretch; border-top: 3px dashed var(--ac); }
    .ct-kc-link b { font: 700 24px/1.2 var(--sans); color: var(--ac); }
    .ct-kc-pw { overflow: hidden; height: 290px; border: 1px solid #3d444d; border-radius: 14px; background: #0d1117; }
    .ct-kc-pw.on { border-color: var(--ac); }
    .ct-kc-pw > header { display: flex; justify-content: space-between; align-items: center; height: 36px; padding: 0 14px; border-bottom: 1px solid #30363d; background: #151b23; font: 600 15px/1 var(--mono); color: #c9d1d9; }
    .ct-kc-pw > header span { color: #8b949e; }
    .ct-kc-pw > div { display: grid; grid-template-columns: minmax(0, 1fr) 170px; gap: 16px; padding: 14px 16px; }
    .ct-kc-pw small { display: block; margin-bottom: 8px; font: 500 13px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-kc-pw p { display: -webkit-box; overflow: hidden; margin: 0; -webkit-line-clamp: 8; -webkit-box-orient: vertical; font-size: 16px; line-height: 1.4; color: #c9d1d9; }
    .ct-kc-pw .nx { display: grid; align-content: start; height: 96px; padding: 10px; border: 1px solid #3d444d; border-radius: 8px; background: #151b23; font: 700 16px/1.2 var(--display); color: #f0f6fc; }
    .ct-kc-pw .tm { margin-top: 14px; font: 700 30px/1 var(--mono); color: var(--ac); }
    .ct-kc-tl { display: grid; gap: 10px; }
    .ct-kc-tlh { font: 500 18px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #8b949e; }
    .ct-kc-track { position: relative; display: grid; grid-template-columns: 28fr 22fr 28fr 22fr; gap: 0 6px; }
    .ct-kc-seg { display: grid; gap: 10px; align-content: start; }
    .ct-kc-seg > i { display: flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 6px; background: #30363d; font: 600 17px/1 var(--mono); font-style: normal; color: #0d1117; white-space: nowrap; transition: background .4s; }
    .ct-kc-seg.on > i { background: color-mix(in srgb, var(--ac) 50%, #30363d); }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="2"], [data-step="3"] [data-at="3"], [data-step="4"] [data-at="4"]).ct-kc-seg > i { background: var(--ac); }
    .ct-kc-seg.p > i { background: repeating-linear-gradient(90deg, var(--ac) 0 18px, transparent 18px 28px); }
    .ct-kc-seg > div { display: flex; gap: 10px; align-items: baseline; font-size: 21px; line-height: 1.3; color: #c9d1d9; }
    .ct-kc-seg kbd { flex: none; font-size: 19px; padding: 1px 9px; }
    .ct-kc-idle { position: absolute; inset: 0 0 auto; display: grid; place-items: center; height: 32px; border: 2px dashed #3d444d; border-radius: 6px; background: #0d1117; font: 500 18px/1 var(--mono); color: #c9d1d9; transition: opacity .4s; }
    .ct-kc:not([data-step="0"]) .ct-kc-idle { opacity: 0; }
    .ct-kc-peak { position: absolute; left: 50%; bottom: calc(100% + 12px); padding: 4px 14px; border-radius: 999px; background: var(--ac); color: #0d1117; font: 700 18px/1.2 var(--mono); letter-spacing: .04em; text-transform: uppercase; opacity: 0; transition: opacity .4s; }
    .ct-kc:is([data-step="3"], [data-step="4"]) .ct-kc-peak { opacity: 1; }
    .ct-kc-live { margin: 0; font: 500 16px/1.3 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #8b949e; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active.ct-kc .ct-kc-reel ol, .slide.active.ct-kc .ct-kc-prog, .slide.active.ct-kc .ct-kc-cc span, .slide.active.ct-kc .ct-kc-wave i { animation: none; }
      .ct-kc-mon, .ct-kc-chrome, .ct-kc-scr, .ct-kc-tag, .ct-kc-dock, .ct-kc-dock i, .ct-kc-cc, .ct-kc-wave, .ct-kc-seg > i, .ct-kc-idle, .ct-kc-peak { transition: none; }
    }
  `,
  build: ({ h, keys, head, em, at, steps }) => {
    const ID = "kiosk-captions-and-voice";
    // this slide's Captions in slides.md; the generated reading data wins when the deck has it
    const CAPS = [
      "Picture a conference lobby screen: nobody is standing next to it to press the arrow.",
      "One key and the talk plays itself, captioned like a muted TV over a busy hall.",
      "The part people miss: it never cuts a sentence off. The screen waits for the last caption, and for the last spoken word.",
      "And when you walk up, a presenter window takes the wheel without stopping the show.",
    ];
    const NOTES =
      "What: K turns this deck into an unattended screen: fullscreen, and every 15 seconds (config.kioskInterval) the next main-line slide; column examples and in-slide steps are skipped. Kiosk starts captioned: C toggles roll-up closed captions (C on its own also starts kiosk), and while they are on a slide stays until its captions finish. V reads the same lines aloud with the recorded voice track, or a local browser voice when no track matches, and holds the slide until the last word, at most 60 seconds more. P opens a presenter window with notes, the next slide and a timer; while it is linked the screen holds the slide you choose. K, Esc or the dock's stop button ends it. The monitor and presenter window are mock-ups, the reel shows this deck's real next main-line slides, and the bar's lengths past 15 seconds are illustrative.\nWhy: A booth or lobby has nobody to press the arrow and a hall too loud to hear; pacing each slide by its words means nobody sees a sentence cut off, and a presenter can step in without stopping the show.\nWhen: Press K at a booth or before a talk starts; share a link with ?kiosk=1&cc=1&voice=1 (it opens a lobby that waits for one click), and set kioskInterval in deck.js to change the 15 seconds.";
    const title = () => ["A booth screen runs this talk ", em("without you")];
    const icon = (cls, svg) => `<i class="${cls}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></i>`;
    // the engine's own kiosk dock icons: stop, captions, voice, presenter; each lights once its key is pressed
    const dock = h("div", { class: "ct-kc-dock" });
    dock.innerHTML = [
      icon("k1", '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>'),
      icon("k2", '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10.5 10a2.5 2.5 0 1 0 0 4M17.5 10a2.5 2.5 0 1 0 0 4"/>'),
      icon("k3", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 6.5a4 4 0 0 1 0 5M19.5 4a7.5 7.5 0 0 1 0 10"/>'),
      icon("k4", '<rect x="2" y="4" width="13" height="10" rx="1.5"/><path d="M6 18h5M8.5 14v4"/><rect x="17" y="4" width="5" height="14" rx="1"/><path d="M18.5 8h2M18.5 11h2"/>'),
    ].join("");
    const item = (k, t) => h("li", {}, h("small", {}, k), h("b", {}, ...[].concat(t)));
    const reel = h("ol", {}, item("This slide", title()));
    const cc = h("div", { class: "ct-kc-cc" });
    const note = h("p", {}, NOTES.split("\n")[0]);
    const next = h("div", { class: "nx" }, "");
    const live = h("p", { class: "ct-kc-live" }, "Lengths past 15 s are illustrative");
    // roll-up captions: the latest three rows of a line, uppercase, ">>" marking the speaker turn
    const rows = text => {
      const out = [];
      for (const w of `>> ${text}`.toUpperCase().split(/\s+/)) {
        if (out.length && (out.at(-1) + " " + w).length <= 30) out[out.length - 1] += " " + w;
        else out.push(w);
      }
      return out.slice(-3);
    };
    let painted = false;
    const paint = () => {
      const deck = window.CracktroDeck.deck?.();
      const authored = window.CracktroReading?.[ID]?.captions;
      cc.replaceChildren(...rows((Array.isArray(authored) && authored.length ? authored : CAPS)[0]).map(r => h("span", {}, r)));
      if (!deck) return;
      painted = true;
      // live: the reel is this slide and the next three main-line slides kiosk mode would show
      const list = deck.list();
      const me = list.findIndex(s => s.id === ID);
      const main = [];
      for (let k = 1; me >= 0 && k < list.length && main.length < 3; k++) {
        const s = list[(me + k) % list.length];
        if (s.parent == null) main.push(s);
      }
      reel.replaceChildren(item(`Slide ${me + 1} · this one`, title()), ...main.map(s => item(`Slide ${s.index + 1}`, s.heading)));
      next.replaceChildren(h("small", {}, "Next"), main[0]?.heading ?? "");
      const report = deck.voiceSync?.();
      const total = report ? report.synced.length + report.stale.length + report.missing.length + report.unverified.length : 0;
      const voice =
        report && window.CracktroVoice
          ? `${report.synced.length} of ${total} slides with recorded voice in sync`
          : "speechSynthesis" in window
            ? "V speaks with a local browser voice"
            : "no voice in this browser, so V stays off";
      live.replaceChildren(`Lengths past 15 s are illustrative · this copy: ${report?.captions ? "authored captions" : "fallback captions (heading, then summary)"} · ${voice}`);
    };
    const seg = (n, cls, len, ks, text) => at(n, h("div", { class: `ct-kc-seg ${cls}` }, h("i", {}, len), h("div", {}, keys(...ks), h("span", {}, text))));
    const el = h(
      "section",
      { class: "slide ct show ct-kc" },
      head("Present · kiosk", title(), "K hands the deck to the screen. Captions and voice set its pace; P takes it back."),
      h(
        "div",
        { class: "ct-kc-body" },
        h(
          "div",
          { class: "ct-kc-top" },
          h(
            "div",
            {
              class: "ct-kc-mon",
              role: "img",
              "aria-label":
                "A mock booth monitor. First the deck sits in a browser window waiting for the arrow key. K makes it fullscreen and rotates this deck's next main-line slides. C adds roll-up captions in black boxes and the slide stays put while they roll. V adds a voice, and the slide holds until the last word. P links a presenter window and the screen shows Held.",
            },
            h("div", { class: "ct-kc-chrome" }, h("i", {}), h("i", {}), h("i", {}), h("span", {}, `talk/#${ID}`)),
            h(
              "div",
              { class: "ct-kc-scr" },
              h("div", { class: "ct-kc-reel" }, reel),
              h("div", { class: "ct-kc-ph" }, h("i", {}), h("i", {}), h("i", {})),
              h("div", { class: "ct-kc-wave" }, ...[0, 0.3, 0.15, 0.45, 0.1].map(d => h("i", { style: `--d: ${d}s` }))),
              cc,
              h("div", { class: "ct-kc-prog" }),
              h("div", { class: "ct-kc-tag wait" }, "Waiting for →"),
              h("div", { class: "ct-kc-tag fast" }, "15 s each · sped up here"),
              h("div", { class: "ct-kc-tag held" }, "Held · presenter linked"),
              dock
            )
          ),
          at(4, h("div", { class: "ct-kc-link", "aria-hidden": "true" }, h("b", {}, "P"), h("i", {}), "linked: the screen holds; you drive")),
          at(
            4,
            h(
              "div",
              { class: "ct-kc-pw", role: "img", "aria-label": "A mock presenter window with this slide's speaker notes, the next slide and a timer." },
              h("header", {}, "Presenter", h("span", {}, "notes · next · timer")),
              h("div", {}, h("div", {}, h("small", {}, "Notes"), note), h("div", {}, next, h("div", { class: "tm" }, "00:00")))
            )
          )
        ),
        h(
          "div",
          { class: "ct-kc-tl" },
          h("div", { class: "ct-kc-tlh" }, "How long the screen stays on one slide"),
          h(
            "div",
            { class: "ct-kc-track" },
            seg(1, "k", "0 – 15 s", ["K"], "Then the next main-line slide"),
            seg(2, "c", "+ captions", ["C"], "Stays till its captions finish rolling"),
            seg(3, "v", "+ last word, ≤ 60 s", ["V"], "Waits for the last spoken word"),
            seg(4, "p", "held", ["P"], "Holds while a presenter window drives"),
            h("div", { class: "ct-kc-idle" }, "Without K: waits on every slide for →"),
            h("div", { class: "ct-kc-peak", style: "left: 52%" }, "Never cuts a line off")
          )
        ),
        live
      )
    );
    const st = steps(el, 4);
    return {
      id: "kiosk-captions-and-voice",
      group: "show",
      notes: NOTES,
      el,
      enter(dir) {
        painted = false;
        paint();
        st.enter(dir);
      },
      // the controller may not exist yet when the deck opens on this slide
      tick() {
        if (!painted) paint();
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
