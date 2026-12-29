(() => {
  const deck = window.CracktroDeck;
  const css = `
    .pb { box-sizing:border-box; padding:64px 132px 90px; background:#f8f7f2;
      color:#14243a; --ink:#14243a; --blue:#1d4f9c; --amber:#b0520f; --muted:#4c5d70;
      --paper:#f8f7f2; --rule:#c4ccd3; --wash:#e6edf7; --sand:#f5e3cf; font:400 32px/1.3 var(--sans); }
    .pb :is(h1,h2,h3,p,figure) { margin:0; }
    .pb .pb-heading { color:var(--ink); font:700 74px/1.04 Georgia,serif; letter-spacing:-.04em; margin:12px 0 14px; }
    .pb .pb-kicker { color:var(--blue); font:750 23px/1.2 var(--mono); letter-spacing:.1em; text-transform:uppercase; }
    .pb .pb-lead { color:var(--muted); max-width:1560px; min-height:46px; }
    .pb .pb-art { width:100%; height:566px; display:grid; align-items:center; margin-top:26px; }
    .pb-art > svg { display:block; width:100%; height:100%; }
    .pb .pb-foot { display:flex; align-items:center; flex-wrap:wrap; gap:14px 24px;
      margin-top:22px; padding-inline-end:250px; color:var(--muted); font-size:23px; }
    .pb .pb-foot :is(a,button) { max-width:100%; }
    .pb :is(button,select) { color:var(--blue); background:white; border:2px solid currentColor;
      border-radius:9px; padding:8px 18px; font:650 23px/1.15 var(--sans); cursor:pointer; }
    .pb button[aria-pressed="true"] { color:white; background:var(--blue); }
    .pb :is(button, a, select, input):focus-visible { outline:4px solid var(--amber); outline-offset:5px; }
    .pb input[type="range"] { accent-color:var(--blue); }
    .pb .pb-math { display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; }
    .pb .pb-math svg { width:21px; height:21px; flex:none; }
    .pb .pb-source { margin-left:auto; white-space:nowrap; }
    .pb .pb-tag { color:var(--amber); font:750 20px/1.2 var(--mono); letter-spacing:.06em; }
    .pb [data-cr-chart-mark] { --cr-tween:transform 620ms cubic-bezier(.2,.7,.2,1), opacity 420ms ease; }
  `;
  const theme = {
    base: [248, 247, 242],
    pal: ["#ebe8dc", "#dbe5f3", "#f3dfc8", "#ebe9e1"],
    grid: [40, 60, 90, .025, .045],
    accent: ["#1d4f9c", "#4a78b8", "#14243a", "#e6edf7"],
    cell: 52, ang: 0, prog: [0],
  };
  const soundtrack = {
    bpm: 96, key: "D", scale: "dorian", seed: 2014,
    motifs: {
      count: { degrees: [1, null, 3, null, 5, null, 3, 2] },
      noise: { degrees: [5, 6, null, 5, 3, null, 2, null] },
      root: { degrees: [1, null, 1, null, 4, null, 5, null] },
    },
    layers: {
      bell: { instrument: "bloom", motif: ["count", "noise"], beats: .5, gain: .055, cutoff: 1300 },
      floor: { instrument: "bass", motif: "root", beats: .5, transpose: -12, gain: .024 },
    },
    bands: { private: { tick: { instrument: "mechanical", everyBars: .5, sync: "deck", gain: .011 } } },
  };
  const sounds = {
    draw: { always: true, gap: .1, events: [{ voice: "osc", type: "sine", hz: 520, to: 700, dur: .09, vol: .05, dry: true }] },
  };

  deck.create({
    width: 1920, height: 1080, scheme: "light", skin: "academic",
    skins: { ...deck.skins, academic: { ...deck.skins.academic, sound: { ui: 0 } } },
    css, frameAnimations: true, autoStep: false,
    themes: { hook: theme, model: theme, private: theme, evidence: theme, finale: theme },
    tokens: { "--ui-accent": "#1d4f9c" },
    last: "finale",
    spatial: { panelsPerSpread: 4 },
    sound: deck.synth({ muted: true, soundtrack, sounds }),
    captions: window.CracktroCaptions,
    type: { sans: "system-ui,sans-serif", mono: "ui-monospace,monospace", display: "Georgia,serif" },
    kit: ({ h, preview }) => ({
      paperUrl: page => `https://www.cs.ox.ac.uk/people/graham.cormode/pubs/papers/PrivBayes.pdf#page=${page}`,
      frame: (kicker, title, lead, art, foot) => h("section", { class: "slide pb" },
        h("p", { class: "pb-kicker" }, kicker),
        preview(h("h2", { class: "pb-heading" }, title), "title"),
        h("p", { class: "pb-lead" }, lead),
        h("div", { class: "pb-art" },
          art.matches("[data-cr-preview]") || art.querySelector("[data-cr-preview]") ? art : preview(art, "visual")),
        h("footer", { class: "pb-foot" }, foot)),
      mathButton: (title, steps) => {
        const button = deck.explain({ title, steps });
        button.classList.add("pb-math");
        button.append(h("span", {}, "Show the math"));
        return button;
      },
      log10: value => Math.log(value) / Math.LN10,
      sci: (value, digits = 1) => {
        if (value === 0) return "0";
        const exp = Math.floor(Math.log10(Math.abs(value)));
        if (exp >= -2 && exp <= 4) return String(Number(value.toPrecision(digits + 1)));
        const mant = value / 10 ** exp;
        const sup = String(exp).replace(/[-0-9]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
        return `${mant.toFixed(digits)}×10${sup}`;
      },
    }),
  });
})();
