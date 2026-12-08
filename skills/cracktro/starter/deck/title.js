// Title: a crack intro for the deck itself (starfield, green copper bars, checkerboard floor and a straight scroller)
// in the deck's own type and single green accent, then the two commands that start a deck. CSS in .ct-hero-*; motion is
// transform/opacity only, so the runtime pauses it off screen, and the scroller canvas draws only from tick (one still
// frame without motion).
window.CracktroDeck.slide({
  id: "title",
  css: `
    .ct.ct-hero { display: block; padding: 0; overflow: hidden; text-align: center; isolation: isolate;
      background: radial-gradient(ellipse 70% 55% at 50% 36%, #0b3a2455, transparent 70%); }
    .ct-hero-sky, .ct-hero-copper, .ct-hero-floor, .ct-hero-scroll { position: absolute; pointer-events: none; }

    /* starfield: two tiled layers, twice the stage wide, sliding one stage width for a seamless loop */
    .ct-hero-sky { inset: 0; overflow: hidden; z-index: -2; }
    .ct-hero-sky i { position: absolute; top: 0; left: 0; width: 3840px; height: 760px; will-change: transform; }
    .ct-hero-sky i:nth-child(1) { opacity: .45; animation: ct-hero-stars 90s linear infinite;
      background: radial-gradient(1.5px 1.5px at 22px 31px, #f0f6fc, transparent), radial-gradient(1px 1px at 131px 207px, #bfffd1, transparent),
        radial-gradient(1.5px 1.5px at 260px 96px, #f0f6fc, transparent), radial-gradient(1px 1px at 377px 302px, #8cf2a6, transparent),
        radial-gradient(1px 1px at 430px 164px, #f0f6fc, transparent) 0 0 / 480px 380px; }
    .ct-hero-sky i:nth-child(2) { opacity: .75; animation: ct-hero-stars 40s linear infinite;
      background: radial-gradient(2px 2px at 64px 120px, #f0f6fc, transparent), radial-gradient(2px 2px at 512px 41px, #8cf2a6, transparent),
        radial-gradient(2.5px 2.5px at 801px 288px, #f0f6fc, transparent), radial-gradient(2px 2px at 1222px 175px, #bfffd1, transparent) 0 0 / 1280px 380px; }
    @keyframes ct-hero-stars { to { transform: translateX(-1920px); } }

    /* copper bars in shades of the brand green, sweeping behind the title */
    .ct-hero-copper { left: 0; right: 0; top: 150px; height: 400px; z-index: -1; opacity: .4;
      mask-image: linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent); }
    .ct-hero-copper i { position: absolute; left: 0; right: 0; top: 0; height: 56px; will-change: transform;
      background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--c) 30%, transparent) 22%, var(--c) 44%, #bfffd1 50%, var(--c) 56%, color-mix(in srgb, var(--c) 30%, transparent) 78%, transparent);
      animation: ct-hero-copper 5.2s cubic-bezier(.45,0,.55,1) calc(var(--k) * -1.3s) infinite alternate; }
    @keyframes ct-hero-copper { to { transform: translateY(344px); } }

    /* checkerboard floor rolling toward the room */
    .ct-hero-floor { left: 0; right: 0; bottom: 0; height: 330px; z-index: -1; overflow: hidden; perspective: 300px; perspective-origin: 50% 0;
      mask-image: linear-gradient(180deg, transparent, #000 34%); }
    .ct-hero-floor::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; z-index: 1;
      background: linear-gradient(90deg, transparent, #5fed83 30%, #bfffd1 50%, #5fed83 70%, transparent); box-shadow: 0 0 24px 4px #5fed8340; }
    .ct-hero-plane { position: absolute; left: -1920px; right: -1920px; top: 0; height: 1400px; transform-origin: 50% 0; transform: rotateX(79deg); overflow: hidden; }
    .ct-hero-plane i { position: absolute; left: 0; right: 0; top: -128px; bottom: 0; will-change: transform;
      background: repeating-conic-gradient(#2ea04347 0 25%, #020a06d9 0 50%) 0 0 / 128px 128px; animation: ct-hero-floor 1.2s linear infinite; }
    @keyframes ct-hero-floor { to { transform: translateY(128px); } }

    .ct-hero-main { position: absolute; left: 0; right: 0; top: 0; height: 780px; display: grid; place-content: center; justify-items: center; gap: 26px; padding: 40px 120px 0; }
    .ct-hero .kicker { color: #8cf2a6; }

    /* the title: the deck's single-hue green ramp (brand.md), letters settling in like a band header, then still */
    .ct-hero h1 { margin: 0; max-width: 1700px; font: 800 var(--fs, 240px)/1.02 var(--display); color: #f0f6fc; --lg: #5fed83;
      filter: drop-shadow(0 0 48px #5fed8333); }
    .active.ct-hero h1 .ch { animation: settle .7s cubic-bezier(.2,.9,.2,1) both calc(var(--i) * 40ms + .15s); }

    .ct-hero-tag { margin: 0; font: 400 38px/1.3 var(--sans); color: #c9d1d9; }
    .ct-hero-tag em { font-style: normal; font-weight: 600; color: #5fed83; }
    .active.ct-hero .ct-hero-tag { animation: rise .9s cubic-bezier(.2,.9,.2,1) both .6s; }

    .ct-hero-cmds { display: grid; grid-template-columns: auto auto; gap: 20px; margin-top: 8px; text-align: left; }
    .ct-hero-cmd { display: grid; gap: 12px; padding: 18px 26px 20px; border: 1px solid #30363d; border-radius: 14px; background: #0d1117e8; }
    .ct-hero-cmd b { color: #8cf2a6; font: 500 18px/1.2 var(--mono); letter-spacing: .1em; }
    .ct-hero-cmd b span { color: #8b949e; }
    .ct-hero-cmd code { color: #e6edf3; font: 400 24px/1.4 var(--mono); white-space: nowrap; }
    .ct-hero-cmd code::before { content: "$ "; color: #5fed83; }
    .ct-hero-cmd:last-child code::before { content: "› "; }
    .ct-hero-cmd:last-child code::after { content: ""; display: inline-block; width: .55em; height: 1.05em; margin-left: .2em; vertical-align: -.18em;
      background: #5fed83; animation: ct-hero-blink 1.1s steps(1) infinite; }
    .active.ct-hero .ct-hero-cmd { animation: rise .8s cubic-bezier(.2,.9,.2,1) both calc(.8s + var(--k) * .15s); }
    @keyframes ct-hero-blink { 50% { opacity: 0; } }

    .ct-hero-go { font: 500 20px/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: #9198a1; }
    .ct-hero-go kbd { font: inherit; letter-spacing: 0; color: #e6edf3; }
    .active.ct-hero .ct-hero-go { animation: rise .8s cubic-bezier(.2,.9,.2,1) both 1.2s; }

    /* scroller: one straight line drawn on a canvas from tick */
    .ct-hero-scroll { left: 0; top: 810px; width: 1920px; height: 140px; z-index: 2; }

    @media (prefers-reduced-motion: reduce) {
      .ct-hero-sky i, .ct-hero-copper i, .ct-hero-plane i, .ct-hero-cmd:last-child code::after,
      .active.ct-hero :is(h1 .ch, .ct-hero-tag, .ct-hero-cmd, .ct-hero-go) { animation: none; }
      .ct-hero-copper i { transform: translateY(calc(var(--k) * 90px + 20px)); }
    }
  `,
  build: ({ h, letters, resetIndex, TITLE }) => {
    resetIndex();
    const deck = window.CracktroDeck;
    const BARS = ["#0fbf3e", "#5fed83", "#2ea043", "#8cf2a6"];
    const SCROLL =
      "Cracktro  \u2726  Talk decks that play like demos  \u2726  Your agent writes the slides from your repo  \u2726  Press \u2192 to start  \u2726  G opens the map  \u2726  M for music  \u2726  T swaps the skin  \u2726  K runs it as a kiosk  \u2726  Greetings to every speaker who ever asked \u201Ccan everyone see my screen?\u201D  \u2726  ";
    const CW = 1920,
      CH = 140,
      SPEED = 0.2; // px per ms
    // Shrink the logo for longer titles so a replaced TITLE still fits on one or two lines.
    const fs = Math.round(Math.max(110, Math.min(240, 1500 / (0.56 * Math.max(1, [...TITLE].length)))));
    const canvas = h("canvas", { class: "ct-hero-scroll", "aria-hidden": "true", width: CW, height: CH });
    let ctx = null,
      widths = null,
      total = 0,
      fontsOk = false,
      frozen = false,
      drewStill = false;
    const measure = () => {
      ctx.font = `700 60px ${deck.font("display")}`;
      widths = [...SCROLL].map(c => ctx.measureText(c).width);
      total = widths.reduce((a, b) => a + b, 0);
    };
    const draw = t => {
      ctx ||= canvas.getContext?.("2d");
      if (!ctx) return;
      if (!widths || (!fontsOk && document.fonts?.status === "loaded")) ((fontsOk = document.fonts?.status === "loaded"), measure());
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, CW, CH);
      const fill = ctx.createLinearGradient(0, 0, CW, 0);
      ["#0fbf3e", "#5fed83", "#bfffd1", "#5fed83", "#0fbf3e"].forEach((c, i) => fill.addColorStop(i / 4, c));
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#03120a";
      let x = CW - ((t * SPEED) % (total + CW));
      for (let i = 0; i < widths.length && x < CW; x += widths[i++]) {
        if (x + widths[i] < 0 || SCROLL[i] === " ") continue;
        ctx.strokeText(SCROLL[i], x, CH / 2);
        ctx.fillStyle = fill;
        ctx.fillText(SCROLL[i], x, CH / 2);
      }
    };
    // A still (reduced motion, PDF) parks the scroller with its first letters in view.
    const STILL_T = (CW - 120) / SPEED;
    const kbdKey = k => h("kbd", {}, k);
    const el = h(
      "section",
      { class: "slide ct ct-hero home" },
      h("div", { class: "ct-hero-sky", "aria-hidden": "true" }, h("i"), h("i")),
      h("div", { class: "ct-hero-copper", "aria-hidden": "true" }, BARS.map((c, k) => h("i", { "--c": c, "--k": k }))),
      h("div", { class: "ct-hero-floor", "aria-hidden": "true" }, h("div", { class: "ct-hero-plane" }, h("i"))),
      h(
        "div",
        { class: "ct-hero-main" },
        h("div", { class: "kicker" }, "GitHub Next presents"),
        h("h1", { "--fs": `${fs}px` }, letters(TITLE, "l-grad")),
        h("p", { class: "ct-hero-tag" }, "Talk decks that ", h("em", {}, "play like demos"), "."),
        h(
          "div",
          { class: "ct-hero-cmds" },
          h("div", { class: "ct-hero-cmd", "--k": 0 }, h("b", {}, h("span", {}, "01 "), "INSTALL THE SKILL"), h("code", {}, "gh skills add githubnext/cracktro cracktro")),
          h("div", { class: "ct-hero-cmd", "--k": 1 }, h("b", {}, h("span", {}, "02 "), "TRY IT IN YOUR AGENT"), h("code", {}, "/cracktro build a deck for this repo"))
        ),
        h("div", { class: "ct-hero-go" }, "PRESS ", kbdKey("→"), " TO START")
      ),
      canvas
    );
    return {
      id: "title",
      group: "intro",
      notes:
        "What: A starter deck that explains itself, opening like a demoscene crack intro: green copper bars, a starfield, a checkerboard floor and a scroller listing the first keys, in the same type and single green accent as the rest of the deck. Every slide after this teaches one part of the cracktro runtime or the skill that edits it.\nWhy: The fastest way to learn the keys is to use them while reading about them, and the intro shows the stage can move before a word is explained.\nWhen: Press → to step through, or G for the map; replace this deck with your own talk once you know your way around.",
      el,
      enter() {
        frozen = false;
        drewStill = false;
      },
      tick(t) {
        if (frozen || deck.reducedMotion()) {
          if (!drewStill || (!fontsOk && document.fonts?.status === "loaded")) ((drewStill = true), draw(STILL_T));
          return;
        }
        draw(t);
      },
      still() {
        frozen = true;
        drewStill = true;
        draw(STILL_T);
      },
    };
  },
});
