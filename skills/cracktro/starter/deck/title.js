// Title: a crack intro for the deck itself (starfield, copper bars, bouncing chrome logo, checkerboard floor and a
// sine scroller), then the two commands that start a deck. CSS in .ct-hero-*; motion is transform/opacity only, so
// the runtime pauses it off screen, and the scroller canvas draws only from tick (one still frame without motion).
window.CracktroDeck.slide({
  id: "title",
  css: `
    .ct.ct-hero { display: block; padding: 0; overflow: hidden; text-align: center; isolation: isolate;
      background: radial-gradient(ellipse 70% 55% at 50% 36%, #0b3a2466, transparent 70%); }
    .ct-hero-sky, .ct-hero-copper, .ct-hero-floor, .ct-hero-scan, .ct-hero-scroll { position: absolute; pointer-events: none; }

    /* starfield: two tiled layers, twice the stage wide, sliding one stage width for a seamless loop */
    .ct-hero-sky { inset: 0; overflow: hidden; z-index: -2; }
    .ct-hero-sky i { position: absolute; top: 0; left: 0; width: 3840px; height: 760px; will-change: transform; }
    .ct-hero-sky i:nth-child(1) { opacity: .55; animation: ct-hero-stars 90s linear infinite;
      background: radial-gradient(1.5px 1.5px at 22px 31px, #f0f6fc, transparent), radial-gradient(1px 1px at 131px 207px, #bfffd1, transparent),
        radial-gradient(1.5px 1.5px at 260px 96px, #79c0ff, transparent), radial-gradient(1px 1px at 377px 302px, #f0f6fc, transparent),
        radial-gradient(1px 1px at 430px 164px, #d2a8ff, transparent) 0 0 / 480px 380px; }
    .ct-hero-sky i:nth-child(2) { opacity: .9; animation: ct-hero-stars 40s linear infinite;
      background: radial-gradient(2px 2px at 64px 120px, #ffffff, transparent), radial-gradient(2px 2px at 512px 41px, #8cf2a6, transparent),
        radial-gradient(2.5px 2.5px at 801px 288px, #ffffff, transparent), radial-gradient(2px 2px at 1222px 175px, #e3b341, transparent) 0 0 / 1280px 380px; }
    @keyframes ct-hero-stars { to { transform: translateX(-1920px); } }

    /* copper bars: one per band colour, sweeping behind the logo */
    .ct-hero-copper { left: 0; right: 0; top: 150px; height: 400px; z-index: -1; opacity: .5;
      mask-image: linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent); }
    .ct-hero-copper i { position: absolute; left: 0; right: 0; top: 0; height: 64px; will-change: transform;
      background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--c) 35%, transparent) 22%, var(--c) 44%, #ffffffd9 50%, var(--c) 56%, color-mix(in srgb, var(--c) 35%, transparent) 78%, transparent);
      animation: ct-hero-copper 5.2s cubic-bezier(.45,0,.55,1) calc(var(--k) * -1.3s) infinite alternate; }
    @keyframes ct-hero-copper { to { transform: translateY(336px); } }

    /* checkerboard floor rolling toward the room */
    .ct-hero-floor { left: 0; right: 0; bottom: 0; height: 330px; z-index: -1; overflow: hidden; perspective: 300px; perspective-origin: 50% 0;
      mask-image: linear-gradient(180deg, transparent, #000 34%); }
    .ct-hero-floor::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; z-index: 1;
      background: linear-gradient(90deg, transparent, #5fed83 30%, #bfffd1 50%, #5fed83 70%, transparent); box-shadow: 0 0 24px 4px #5fed8355; }
    .ct-hero-plane { position: absolute; left: -1920px; right: -1920px; top: 0; height: 1400px; transform-origin: 50% 0; transform: rotateX(79deg); overflow: hidden; }
    .ct-hero-plane i { position: absolute; left: 0; right: 0; top: -128px; bottom: 0; will-change: transform;
      background: repeating-conic-gradient(#2ea04359 0 25%, #020a06d9 0 50%) 0 0 / 128px 128px; animation: ct-hero-floor 1.2s linear infinite; }
    @keyframes ct-hero-floor { to { transform: translateY(128px); } }

    /* faint CRT scanlines over the whole intro */
    .ct-hero-scan { inset: 0; z-index: 3; opacity: .35; background: repeating-linear-gradient(180deg, transparent 0 3px, #0000002e 3px 4px); }

    .ct-hero-main { position: absolute; left: 0; right: 0; top: 0; height: 760px; display: grid; place-content: center; justify-items: center; gap: 22px; padding: 40px 120px 0; }
    .ct-hero .kicker { color: #8cf2a6; letter-spacing: .42em; }
    .ct-hero .kicker b { color: #f0f6fc; font-weight: 600; }

    /* the logo: chrome fill with a horizon line, extruded shadow, letters dropping in then riding a sine wave */
    .ct-hero h1 { margin: 0; max-width: 1700px; font: 800 var(--fs, 210px)/1 var(--display); --wdth: 125; letter-spacing: .01em; text-transform: uppercase; color: #f0f6fc; }
    .ct-hero h1 .ch { color: transparent; -webkit-background-clip: text; background-clip: text; padding: 0 .02em .1em; margin: 0 -.02em -.1em;
      background-image: repeating-linear-gradient(180deg, transparent 0 .055em, #04150b2e .06em .07em),
        linear-gradient(180deg, #ffffff 0%, #e6fff0 22%, #8cf2a6 44%, #0a5c2a 49.5%, #03220f 50.5%, #1f9d4b 58%, #5fed83 76%, #f0fff5 100%);
      filter: drop-shadow(0 .045em 0 #062b14) drop-shadow(0 .09em 0 #03160a) drop-shadow(0 .16em .1em #000000b0); }
    .active.ct-hero h1 .ch { animation: ct-hero-drop .9s cubic-bezier(.25,1.6,.5,1) both calc(.2s + var(--i) * 70ms),
      ct-hero-bob 1.8s ease-in-out calc(var(--i) * -.16s) infinite alternate; }
    @keyframes ct-hero-drop { from { opacity: 0; transform: translateY(-1.1em) scaleY(1.3); } 60% { opacity: 1; } to { opacity: 1; transform: none; } }
    @keyframes ct-hero-bob { from { translate: 0 -.04em; } to { translate: 0 .04em; } }

    .ct-hero-tag { margin: 6px 0 0; font: 600 44px/1.2 var(--display); font-variation-settings: "wght" 600, "wdth" 110; color: #f0f6fc; }
    .ct-hero-tag em { font-style: normal; color: transparent; -webkit-background-clip: text; background-clip: text;
      background-image: linear-gradient(90deg, #5fed83, #79c0ff 34%, #d2a8ff 67%, #e3b341); }
    .active.ct-hero .ct-hero-tag { animation: rise .9s cubic-bezier(.2,.9,.2,1) both .9s; }

    .ct-hero-cmds { display: grid; grid-template-columns: auto auto; gap: 20px; margin-top: 16px; text-align: left; }
    .ct-hero-cmd { display: grid; gap: 10px; padding: 18px 26px 20px; border: 1px solid #3fb95066; border-radius: 14px; background: #04110ae8;
      box-shadow: inset 0 1px 0 #8cf2a61f, 0 18px 40px -18px #000; }
    .ct-hero-cmd b { color: #8cf2a6; font: 500 18px/1.2 var(--mono); letter-spacing: .14em; }
    .ct-hero-cmd b span { color: #8b949e; }
    .ct-hero-cmd code { color: #e6edf3; font: 400 24px/1.4 var(--mono); white-space: nowrap; }
    .ct-hero-cmd code::before { content: "$ "; color: #5fed83; }
    .ct-hero-cmd:last-child code::before { content: "› "; }
    .ct-hero-cmd:last-child code::after { content: ""; display: inline-block; width: .55em; height: 1.05em; margin-left: .2em; vertical-align: -.18em;
      background: #5fed83; animation: ct-hero-blink 1.1s steps(1) infinite; }
    .active.ct-hero .ct-hero-cmd { animation: rise .8s cubic-bezier(.2,.9,.2,1) both calc(1.15s + var(--k) * .15s); }
    @keyframes ct-hero-blink { 50% { opacity: 0; } }

    .ct-hero-go { margin-top: 6px; font: 600 22px/1 var(--mono); letter-spacing: .3em; color: #e3b341; }
    .ct-hero-go kbd { font: inherit; letter-spacing: 0; }
    .active.ct-hero .ct-hero-go { animation: ct-hero-blink 1.4s steps(1) 2s infinite; }

    /* sine scroller: drawn on a canvas from tick */
    .ct-hero-scroll { left: 0; top: 780px; width: 1920px; height: 220px; z-index: 2; }

    @media (prefers-reduced-motion: reduce) {
      .ct-hero-sky i, .ct-hero-copper i, .ct-hero-plane i, .ct-hero-cmd:last-child code::after,
      .active.ct-hero :is(h1 .ch, .ct-hero-tag, .ct-hero-cmd, .ct-hero-go) { animation: none; }
      .ct-hero-copper i { transform: translateY(calc(var(--k) * 90px + 20px)); }
    }
  `,
  build: ({ h, letters, resetIndex, TITLE }) => {
    resetIndex();
    const deck = window.CracktroDeck;
    const BARS = ["#5fed83", "#79c0ff", "#d2a8ff", "#e3b341"];
    const SCROLL =
      "\u2726  CRACKTRO  \u2726  TALK DECKS THAT PLAY LIKE DEMOS  \u2726  YOUR AGENT WRITES THE SLIDES FROM YOUR REPO  \u2726  PRESS \u2192 TO START  \u2726  G OPENS THE MAP  \u2726  M FOR MUSIC  \u2726  T SWAPS THE SKIN  \u2726  K RUNS IT AS A KIOSK  \u2726  GREETINGS TO EVERY SPEAKER WHO EVER ASKED \u201CCAN EVERYONE SEE MY SCREEN?\u201D  ";
    const CW = 1920,
      CH = 220,
      SPEED = 0.2, // px per ms
      AMP = 46;
    // Shrink the logo for longer titles so a replaced TITLE still fits on one or two lines.
    const fs = Math.round(Math.max(96, Math.min(210, 1500 / (0.78 * Math.max(1, [...TITLE].length)))));
    const canvas = h("canvas", { class: "ct-hero-scroll", "aria-hidden": "true", width: CW, height: CH });
    let ctx = null,
      widths = null,
      total = 0,
      fontsOk = false,
      frozen = false,
      drewStill = false;
    const measure = () => {
      ctx.font = `800 72px ${deck.font("display")}`;
      if ("fontStretch" in ctx) ctx.fontStretch = "expanded";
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
      BARS.concat(BARS[0]).forEach((c, i) => fill.addColorStop(i / BARS.length, c));
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#03120a";
      let x = CW - ((t * SPEED) % (total + CW));
      for (let i = 0; i < widths.length && x < CW; x += widths[i++]) {
        if (x + widths[i] < 0 || SCROLL[i] === " ") continue;
        const y = CH / 2 + AMP * Math.sin(x * 0.0055 + t * 0.0032);
        ctx.strokeText(SCROLL[i], x, y);
        ctx.fillStyle = fill;
        ctx.fillText(SCROLL[i], x, y);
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
        h("div", { class: "kicker" }, h("b", {}, "GitHub Next"), " presents"),
        h("h1", { "--fs": `${fs}px` }, letters(TITLE)),
        h("p", { class: "ct-hero-tag" }, "Talk decks that ", h("em", {}, "play like demos"), "."),
        h(
          "div",
          { class: "ct-hero-cmds" },
          h("div", { class: "ct-hero-cmd", "--k": 0 }, h("b", {}, h("span", {}, "01 "), "INSTALL THE SKILL"), h("code", {}, "gh skills add githubnext/cracktro cracktro")),
          h("div", { class: "ct-hero-cmd", "--k": 1 }, h("b", {}, h("span", {}, "02 "), "TRY IT IN YOUR AGENT"), h("code", {}, "/cracktro build a deck for this repo"))
        ),
        h("div", { class: "ct-hero-go" }, "PRESS ", kbdKey("→"), " TO START")
      ),
      canvas,
      h("div", { class: "ct-hero-scan", "aria-hidden": "true" })
    );
    return {
      id: "title",
      group: "intro",
      notes:
        "What: A starter deck that explains itself, opening like a demoscene crack intro: copper bars, a bouncing chrome logo, a checkerboard floor and a sine scroller listing the first keys. Every slide after this teaches one part of the cracktro runtime or the skill that edits it.\nWhy: The fastest way to learn the keys is to use them while reading about them, and the intro shows the stage can move before a word is explained.\nWhen: Press → to step through, or G for the map; replace this deck with your own talk once you know your way around.",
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
