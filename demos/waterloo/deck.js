/// <reference path="./deck/waterloo.d.ts" />
(() => {
  "use strict";

  const css = `
    .slide.bh { background: #12121d; color: #f6f1e4; }
    .slide.bh::before { content: ""; position: absolute; inset: 0 0 auto; height: 820px; pointer-events: none;
      background: linear-gradient(90deg, #12121df5, #12121dc9 46%, transparent 66%),
        url("chapters.svg") 0 var(--scene, 0%) / 100% 400% no-repeat; }
    /* Select the landscape from the highlighted row of the engine's section map. */
    .bh:has(.bh-mrow.on:nth-child(4)) { --scene: 33.333333%; }
    .bh:has(.bh-mrow.on:nth-child(5)) { --scene: 66.666667%; }
    .bh:has(.bh-mrow.on:nth-child(6)) { --scene: 100%; }
    .bh .bh-head { left: 96px; top: 66px; width: 1040px; }
    .bh .bh-head .kicker { color: #f2c230; font: 800 32px/1 var(--mono); }
    .bh .bh-kt, .bh .bh-mrow:not(:has(.hd)), .bh .bh-mrow i:not(.hd) { display: none; }
    .bh .bh-map { inset: 66px 96px auto auto; flex-direction: row; gap: 56px; }
    .bh .bh-mrow { flex-direction: row-reverse; gap: 16px; }
    .bh .bh-ml { color: #cfcbd8; width: auto; margin: 0; font: 600 26px/32px var(--mono); }
    .bh .bh-mrow i.hd { width: 20px; height: 20px; border-radius: 0; border: 4px solid #cfcbd8; opacity: 1; box-shadow: none; }
    .bh .bh-mrow.on .bh-ml { color: #f2c230; font-weight: 800; }
    .bh .bh-mrow.on i.hd { background: #f2c230; border-color: #f2c230; transform: rotate(45deg); }
    .bh .bh-head h2 { margin-top: 76px; font-size: 148px; line-height: 1.06; letter-spacing: .005em; word-spacing: .06em; white-space: nowrap; }
    .bh .bh-head .l-grad .ch { background: none; color: #fff4d6; font-variation-settings: "wght" 900, "wdth" 100; text-shadow: 0 8px #8a482b, 0 16px #100e1c; }
    .bh .bh-q { margin-top: 48px; padding: 0; border: 0; color: #f6f1e4; font-size: 52px; line-height: 1.2; text-wrap: balance; }
    /* Keep the jump targets, but don't give away the answers before the march. */
    .slide.bh .bh-row { display: flex; left: 96px; right: 96px; bottom: 128px; gap: 0; justify-content: space-between;
      background: repeating-linear-gradient(90deg, #81745c 0 12px, transparent 12px 22px) center / 100% 5px no-repeat; }
    .slide.bh .bh-row li { position: relative; flex: none; height: 80px; padding: 0 26px; border: 0; border-radius: 0;
      background: #12121d; color: #f2c230; justify-content: center; }
    .bh .bh-n { color: inherit; font: 800 34px/1 var(--mono); }
    .bh .bh-k { color: #f6f1e4; background: #25253b; }
    .slide.bh .bh-row .bh-t { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
      width: 420px; padding: 18px; background: #25253b; color: #fff4d6; font-size: 32px; line-height: 1.18; display: block; }
    .bh .bh-row li:first-child .bh-t { left: 0; transform: none; }
    .bh .bh-row li:last-child .bh-t { left: auto; right: 0; transform: none; }
    .bh .bh-row li:not(:hover,:focus-visible) .bh-t { clip-path: inset(50%); }
    .slide.bh .bh-row li:is(:hover,:focus-visible) { background: #f2c230; color: #12121d; z-index: 1; }
    .slide.bh[data-cr-reframe]::before { inset: 36% 4% 4%; height: auto;
      background: var(--chapter-preview, url("chapters.svg#svgView(viewBox(0,0,320,110))")) 78% center / cover no-repeat; }
    .bh:has(.bh-mrow.on:nth-child(4)) { --chapter-preview: url("chapters.svg#svgView(viewBox(0,110,320,110))"); }
    .bh:has(.bh-mrow.on:nth-child(5)) { --chapter-preview: url("chapters.svg#svgView(viewBox(0,220,320,110))"); }
    .bh:has(.bh-mrow.on:nth-child(6)) { --chapter-preview: url("chapters.svg#svgView(viewBox(0,330,320,110))"); }
    .slide.bh[data-cr-reframe] .bh-head h2 { white-space: normal; position: relative; z-index: 1; }
    .slide.bh[data-cr-reframe] :is(.bh-map,.bh-ic) { opacity: 0 !important; }

    .slide.wl { --ink: #12121d; --plate: #181827; --line: #4b4c66; --text: #f6f1e4; --soft: #cfcbd8; --gold: #f2c230; --parchment: #f0deb0;
      --brown: #3b2413; --french: #8fa8ff; --allied: #ff8b78; --prussian: #f2c230;
      background: var(--ink); color: var(--text); font: 500 30px/1.3 var(--sans); overflow: hidden; }
    .slide.wl :where(h1,h2,h3,p,ul,ol) { margin: 0; padding: 0; color: inherit; text-transform: none; letter-spacing: 0; }
    .wl [hidden] { display: none !important; }
    .slide .cr-historical { color: #f2c230; }
    .slide :is(.cr-historical,.cr-historical button,.cr-historical svg) { background: #181827; }
    .slide.bh .cr-historical { bottom: 37%; right: 5%; width: 300px; }
    .wl-title .cr-historical { bottom: 22%; }
    :is(.wl-reach-and-rate,.wl-read-the-drums,.wl-theories) .cr-historical { top: 36px; bottom: auto; }
    .wl-reach-and-rate .cr-historical { right: 550px; }
    :is(.wl-the-hill-is-a-trap,.wl-one-cube-ten-men) .cr-historical { top: 16px; bottom: auto; }
    .wl-before-elba .cr-historical { left: 600px; top: 202px; bottom: auto; }
    .wl-grognards .cr-historical { right: 646px; bottom: 454px; }
    .wl .bust { z-index: 1; }
    .wl .bust-image { position: absolute; inset: 0; }
    .wl .wl-view { position: absolute; inset: 0; }
    .wl .wl-description { position: absolute; left: 6%; top: 34%; width: 60%; font-size: 42px; }
    .wl .wl-world[data-rendered] + .wl-description { display: none; }
    .wl [data-wl-scene-preview]:has(> .wl-cold-world[data-rendered]) > .wl-description,
    .wl[data-cr-reframe] .wl-view > :not(.wl-world,.wl-cold-world,.wl-description) { opacity: 0; }
    .wl .wl-cold-world { position: absolute; inset: 0; image-rendering: pixelated; pointer-events: none; }
    .wl:not([data-cr-reframe]) .wl-cold-world { visibility: hidden; }
    .wl[data-cr-reframe] .wl-head { clip-path: none; z-index: 2; }
    .wl-title[data-cr-reframe] .wl-head { width: max-content; height: auto; overflow: visible; }
    .wl-mud-and-march[data-cr-reframe] .wl-head { opacity: 1; }
    .wl :is(.wl-head,.wl-clock,.wl-say,.wl-note,.wl-badges,.wl-panel) {
      clip-path: polygon(0 8px, 8px 8px, 8px 0, calc(100% - 8px) 0, calc(100% - 8px) 8px, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) calc(100% - 8px),
        calc(100% - 8px) 100%, 8px 100%, 8px calc(100% - 8px), 0 calc(100% - 8px)); }
    .wl .wl-head { position: absolute; left: 64px; top: 48px; max-width: 1240px; padding: 20px 34px 24px; background: var(--plate); }
    .wl .wl-head h2 { font-size: 62px; line-height: 1.02; font-weight: 800; text-wrap: balance; }
    .wl:has(> .wl-clock) .wl-head { max-width: 1170px; }
    .wl .wl-kicker { font: 700 22px/1.3 var(--mono); color: var(--gold); margin-bottom: 6px; }
    .wl .wl-clock { position: absolute; right: 64px; top: 48px; width: 560px; display: grid; grid-template-columns: auto 1fr; gap: 26px; align-items: center;
      padding: 16px 26px 14px; background: var(--plate); }
    .wl .wl-time { font: 800 54px/1 var(--mono); color: var(--gold); font-variant-numeric: tabular-nums; }
    .wl .wl-road { position: relative; height: 50px; border-bottom: 6px dotted var(--line); }
    .wl .wl-road svg { display: block; }
    .wl .wl-hat { position: absolute; right: 0; bottom: 2px; width: 72px; }
    .wl .wl-marker { position: absolute; left: 0; right: 124px; bottom: 2px; transform: translateX(calc(var(--march, 0) * 100%)); }
    .wl .wl-column { width: 78px; margin-left: -8px; }
    .wl .wl-clock-words { display: block; margin-top: 6px; font: 600 20px/1.2 var(--mono); color: var(--soft); }
    .wl .wl-right { position: absolute; right: 64px; top: 190px; width: 460px; display: grid; gap: 14px; }
    .wl .wl-notes { display: grid; gap: 12px; }
    .wl .wl-note { background: var(--parchment); color: var(--brown); padding: 6px; }
    .wl .wl-note button { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 12px 20px; border: 0; cursor: pointer;
      background: transparent; color: inherit; font: 800 26px/1.2 var(--sans); text-align: left; }
    .wl .wl-note button:focus-visible { outline: 4px solid #8a2b12; outline-offset: -4px; }
    .wl .wl-note i { flex: none; width: 16px; height: 16px; border: solid #8a2b12; border-width: 0 5px 5px 0; transform: translateY(-4px) rotate(45deg); }
    .wl .wl-note button[aria-expanded="true"] i { transform: translateY(4px) rotate(225deg); }
    .wl .wl-note p { padding: 0 20px 18px; font-size: 25px; line-height: 1.34; }
    .wl .wl-foot { position: absolute; left: 64px; bottom: 100px; width: 1240px; display: grid; gap: 14px; justify-items: start; }
    .wl .wl-say { background: var(--plate); padding: 20px 34px 22px; max-width: 1240px; display: flex; gap: 28px; align-items: baseline; }
    .wl .wl-line { font-size: 38px; line-height: 1.24; font-weight: 600; text-wrap: pretty; }
    .wl .wl-drums { margin-top: 6px; font: 700 24px/1.2 var(--mono); color: var(--gold); }
    .wl .wl-when { flex: none; font: 800 30px/1.2 var(--mono); color: var(--gold); }
    .wl .wl-source { font: 600 20px/1.3 var(--mono); color: var(--text); background: var(--ink); padding: 5px 14px; }
    .wl .wl-foot .wl-source:has([data-bibliography-refs]) { justify-self: end; }
    .wl .wl-badges { display: flex; align-items: center; gap: 20px; background: var(--plate); padding: 12px 26px; font: 700 26px/1.2 var(--mono); }
    .wl .wl-badges ul { list-style: none; display: flex; gap: 12px; }
    .wl .wl-badges li { padding: 5px 16px; color: #a3a2b8; border: 3px solid var(--line); }
    .wl .wl-badges li[data-lit] { background: var(--gold); border-color: var(--gold); color: #1b1405; }
    .wl .wl-badges li[data-lit]::before { content: "▲ "; }
    .wl .wl-tags { position: absolute; inset: 0; pointer-events: none; }
    .wl .wl-tag { position: absolute; left: 0; top: 0; background: var(--ink); color: var(--text); padding: 5px 14px 6px; white-space: nowrap;
      font: 700 24px/1.2 var(--sans); border-bottom: 5px solid var(--tag, var(--soft)); }
    .wl .wl-tag.fr { --tag: #6f8cff; } .wl .wl-tag.al { --tag: #ff5a45; } .wl .wl-tag.pr { --tag: #f2c230; } .wl .wl-tag.plain { --tag: transparent; }
    .wl .wl-panel { background: var(--plate); padding: 20px 28px; }
    .wl :is(.wl-controls) { display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; background: var(--plate); padding: 14px 26px; font-size: 26px; font-weight: 600; }
    .wl .wl-controls button { padding: 10px 22px; border: 4px solid var(--line); background: var(--ink); color: var(--text); font: 700 26px/1.2 var(--sans); cursor: pointer; }
    .wl .wl-controls button[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: #1b1405; }
    .wl .wl-controls :is(button,input):focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
    .wl .wl-controls input[type="range"] { width: 380px; height: 32px; accent-color: var(--gold); }
  `;

  /** @returns {Partial<CracktroDeck.Theme>} */
  const theme = (base, pal) => ({ base, pal, grid: [144, 146, 184, .03, .1], ang: 0, cell: 64, accent: ["#f2c230", "#ff9a2e"], prog: [.03], pattern: "none", glow: .3, drift: 0 });
  const night = theme([18, 18, 29], ["#1c2b5c", "#14204a", "#301722", "#1a2450"]), ember = theme([28, 16, 26], ["#4a1a1c", "#4a2c14", "#1c2650", "#3a1620"]);
  window.CracktroDeck.create({
    width: 1920, height: 1080, scheme: "dark", animationLoops: 1, captions: window.CracktroCaptions, css, kit: window.WaterlooStage, localization: true,
    last: "finale", autoStep: false,
    presentation: { layouts: ["grid", "spatial"], defaultLayout: "grid" },
    spatial: {
      bands: { road: { panelsPerSpread: 5 }, trap: { panelsPerSpread: 5 }, battle: { panelsPerSpread: 4 } },
      panels: {
        "night-of-rain": { breakBefore: true },
        "rally-to-the-flag": { breakBefore: true },
        "horses-and-squares": { breakBefore: true },
      },
    },
    type: {
      sans: '"Mona Sans", system-ui, sans-serif', display: '"Mona Sans", system-ui, sans-serif', mono: '"Monaspace Neon", ui-monospace, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    themes: { intro: ember, hook: night, road: night, trap: night, battle: ember, after: night, finale: ember },
    solo: { intro: "Waterloo", hook: "The question", finale: "The mud" },
    bands: {
      road: { title: "The road", id: "the-road", kicker: "The road", question: "How did you win back a throne and end up waiting in the mud?" },
      trap: { title: "The trap", id: "the-trap", kicker: "The trap", question: "Why is one low ridge worth an army?" },
      battle: { title: "The battle", id: "the-battle", kicker: "The battle", question: "Can you break Wellington before Blücher arrives?" },
      after: { title: "The aftermath", id: "the-aftermath", kicker: "The aftermath", question: "What does one day leave behind?" },
    },
    sound: window.CracktroDeck.synth({ muted: false, soundtrack: window.WaterlooScore, extend: kit => ({ drumKit: kit }) }),
  });
})();
