(() => {
  const deck = window.CracktroDeck;
  const css = `
    .sarsop { box-sizing:border-box; padding:68px 142px 96px; background:#f9f7f1;
      color:#14283e; --ink:#14283e; --blue:#174998; --amber:#a95116; --muted:#465b70;
      --paper:#f9f7f1; --rule:#bfcbd1; font:400 33px/1.3 var(--sans); }
    .sarsop :is(h1,h2,h3,p,figure) { margin:0; }
    .sarsop .sarsop-heading { color:var(--ink); font:700 78px/1.04 Georgia,serif;
      letter-spacing:-.045em; margin:12px 0 16px; }
    .sarsop .sarsop-kicker { color:var(--blue); font:750 24px/1.2 var(--mono); letter-spacing:.1em; text-transform:uppercase; }
    .sarsop .sarsop-lead { color:var(--muted); max-width:1510px; min-height:49px; }
    .sarsop .sarsop-art { width:100%; height:544px; display:grid; align-items:center; margin-top:30px; }
    .sarsop-art > svg { display:block; width:100%; height:100%; }
    .sarsop .sarsop-foot { display:flex; align-items:center; flex-wrap:wrap; gap:14px 24px;
      margin-top:24px; color:var(--muted); font-size:24px; }
    .sarsop .sarsop-foot :is(a,button) { max-width:100%; }
    .sarsop :is(button,select) { color:var(--blue); background:white; border:2px solid currentColor;
      border-radius:9px; padding:8px 18px; font:650 24px/1.15 var(--sans); cursor:pointer; }
    .sarsop :is(button, a, select, input):focus-visible { outline:4px solid var(--amber); outline-offset:5px; }
    .sarsop input[type="range"] { accent-color:var(--blue); }
    .sarsop .sarsop-math { display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; }
    .sarsop .sarsop-math svg { width:21px; height:21px; flex:none; }
    .sarsop .sarsop-source { margin-left:auto; white-space:nowrap; }
  `;
  const theme = {
    base: [249, 247, 241],
    pal: ["#ece7d9", "#d8e6f4", "#f4dec5", "#ebe8df"],
    grid: [57, 76, 92, .025, .045],
    accent: ["#174998", "#3f74b3", "#14283e", "#e5ecfb"],
    cell: 52, ang: 0, prog: [0],
  };
  const soundtrack = {
    bpm: 102, key: "G", scale: "dorian", seed: 308,
    motifs: {
      sonar: { degrees: [1, null, 5, null, 6, 5, 3, null] },
      return: { degrees: [8, null, 5, 4, 2, null, 3, null] },
      current: { degrees: [1, null, 1, null, 5, null, 4, null] },
    },
    layers: {
      ping: { instrument: "bloom", motif: ["sonar", "return"], beats: .5, gain: .059, cutoff: 1200 },
      drift: { instrument: "bass", motif: "current", beats: .5, transpose: -12, gain: .025 },
    },
    bands: { search: { tick: { instrument: "mechanical", everyBars: .5, sync: "deck", gain: .012 } } },
  };
  const sounds = {
    branch: { always: true, gap: .12, events: [{ voice: "osc", type: "sine", hz: 480, to: 680, dur: .11, vol: .06, dry: true }] },
  };

  deck.create({
    width: 1920, height: 1080, scheme: "light", skin: "academic",
    skins: { ...deck.skins, academic: { ...deck.skins.academic, sound: { ui: 0 } } },
    css, frameAnimations: true, autoStep: false,
    themes: { title: theme, hook: theme, belief: theme, search: theme, bench: theme, finale: theme },
    tokens: { "--ui-accent": "#174998" },
    last: "finale",
    spatial: { panelsPerSpread: 4 },
    sound: deck.synth({ muted: true, soundtrack, sounds }),
    captions: window.CracktroCaptions,
    type: { sans: "system-ui,sans-serif", mono: "ui-monospace,monospace", display: "Georgia,serif" },
    kit: ({ h, preview }) => ({
      frame: (kicker, title, lead, art, foot) => h("section", { class: "slide sarsop" },
        h("p", { class: "sarsop-kicker" }, kicker),
        preview(h("h2", { class: "sarsop-heading" }, title), "title"),
        h("p", { class: "sarsop-lead" }, lead),
        h("div", { class: "sarsop-art" },
          art.matches("[data-cr-preview]") || art.querySelector("[data-cr-preview]") ? art : preview(art, "visual")),
        h("footer", { class: "sarsop-foot" }, foot)),
      mathButton: (title, steps) => {
        const button = deck.explain({ title, steps });
        button.classList.add("sarsop-math");
        button.append(h("span", {}, "Show the math"));
        return button;
      },
    }),
  });
})();
