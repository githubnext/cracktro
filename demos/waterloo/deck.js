(() => {
  "use strict";

  const css = `
    .slide.wl { --ink: #12121d; --plate: #181827; --line: #4b4c66; --text: #f6f1e4; --soft: #cfcbd8; --gold: #f2c230; --parchment: #f0deb0;
      --brown: #3b2413; --french: #8fa8ff; --allied: #ff8b78; --prussian: #f2c230;
      background: var(--ink); color: var(--text); font: 500 30px/1.3 var(--sans); overflow: hidden; }
    .slide.wl :where(h1,h2,h3,p,ul,ol) { margin: 0; padding: 0; color: inherit; text-transform: none; letter-spacing: 0; }
    .wl [hidden] { display: none !important; }
    .wl .wl-view { position: absolute; left: 0; top: 0; width: 480px; height: 270px; transform: scale(4); transform-origin: 0 0; }
    .wl .wl-view canvas { display: block; image-rendering: pixelated; }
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
    .wl .wl-marker { position: absolute; left: 0; right: 124px; bottom: 2px; transform: translateX(calc(var(--march, 0) * 100%)); transition: transform 1.1s steps(12); }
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
    .wl .wl-when { flex: none; font: 800 30px/1.2 var(--mono); color: var(--gold); }
    .wl .wl-source { font: 600 20px/1.3 var(--mono); color: var(--text); background: var(--ink); padding: 5px 14px; }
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
    .wl.cr-still .wl-marker, html.motion-off .wl .wl-marker { transition: none; }
    @media (prefers-reduced-motion: reduce) { .wl .wl-marker { transition: none; } }
  `;

  const theme = (base, pal) => ({ base, pal, grid: [144, 146, 184, .03, .1], ang: 0, cell: 64, accent: ["#f2c230", "#ff9a2e"], prog: [.03], pattern: "none", glow: .3, drift: 0 });
  const night = theme([18, 18, 29], ["#1c2b5c", "#14204a", "#301722", "#1a2450"]), ember = theme([28, 16, 26], ["#4a1a1c", "#4a2c14", "#1c2650", "#3a1620"]);
  window.CracktroDeck.create({
    width: 1920, height: 1080, scheme: "dark", animationLoops: 1, captions: window.CracktroCaptions, css, kit: window.WaterlooStage,
    last: "finale", autoStep: false,
    type: {
      sans: '"Mona Sans", system-ui, sans-serif', display: '"Mona Sans", system-ui, sans-serif', mono: '"Monaspace Neon", ui-monospace, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("../../skills/cracktro/engine/fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("../../skills/cracktro/engine/fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    themes: { intro: ember, hook: night, road: night, trap: night, battle: ember, after: night, finale: ember },
    solo: { intro: "Waterloo", hook: "The question", finale: "The mud" },
    bands: {
      road: { title: "The road", id: "the-road", kicker: "The road", question: "How did an emperor with 1,100 men get here, and why is he late?" },
      trap: { title: "The trap", id: "the-trap", kicker: "The trap", question: "Why is one low ridge worth an army?" },
      battle: { title: "The battle", id: "the-battle", kicker: "The battle", question: "Can you break Wellington before Blücher arrives?" },
      after: { title: "The aftermath", id: "the-aftermath", kicker: "The aftermath", question: "What does one day leave behind?" },
    },
    sound: false,
  });
})();
