window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.pd.pd-title { display: block; padding: 0; overflow: hidden; }
    .pd-title .tt-art { position: absolute; inset: 0; width: 100%; height: 100%; }
    .pd-title .tt-copy { position: absolute; left: 990px; top: 96px; width: 840px; display: grid; gap: 26px; }
    .slide.pd.pd-title h1 { font-size: 112px; line-height: 1.08; letter-spacing: -.055em; display: grid; gap: 8px; }
    .pd-title h1 span { display: block; }
    .pd-title h1 .tt-path { color: var(--pd-path); }
    .pd-title .tt-sub { font: 550 36px/1.22 var(--sans); color: var(--pd-ink); max-width: 760px; }
    .pd-title .tt-src { font: 600 22px/1.5 var(--mono); color: var(--pd-muted); letter-spacing: .03em; }
    .pd-title .tt-trail { stroke-dasharray: 1; stroke-dashoffset: 0; }
    .pd-title.active .tt-trail { animation: tt-draw 2.4s cubic-bezier(.5,0,.3,1) .3s both; }
    @keyframes tt-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    .pd-title.active .tt-flow { animation: tt-flow 2.2s linear 2.4s infinite; }
    @keyframes tt-flow { to { stroke-dashoffset: -64; } }
    .pd-title .tt-star { transform-box: fill-box; transform-origin: center; }
    .pd-title.active .tt-star { animation: tt-tw 3.2s ease-in-out infinite; animation-delay: var(--d); }
    .pd-title.active .tt-star.tt-gone { animation: tt-out .9s ease var(--f) both; }
    @keyframes tt-out { from { opacity: var(--o); } }
    @keyframes tt-tw { 50% { transform: scale(.55) rotate(30deg); opacity: .45; } }
    .pd-title.cr-still *, html.motion-off .pd-title * { animation: none !important; }
    @media (prefers-reduced-motion: reduce) { .pd-title * { animation: none !important; } }
  `,
  build({ h, s, stepper, TITLE }) {
    let seed = 1995;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const ease = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
    const x0 = 480, x1 = 1270;
    const center = x => 560 + 300 * ease((x - x0) / (x1 - x0));
    const half = x => {
      const k = ease((x - x0) / (x1 - x0));
      return (500 - 450 * k) * (1 + 0.16 * Math.sin(x / 46) * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)))));
    };
    const xs = [];
    for (let x = -10; x <= 1930; x += 15) xs.push(x);
    const band = "M" + xs.map(x => `${x} ${(center(x) - half(x)).toFixed(1)}`).join(" L") + " L" +
      xs.slice().reverse().map(x => `${x} ${(center(x) + half(x)).toFixed(1)}`).join(" L") + " Z";
    const pathXs = xs.filter(x => x >= 40);
    const pathY = x => center(x) + (x < x1 ? 0.5 * half(x) * Math.sin((x - 40) / 70) * (1 - ease((x - 40) / (x1 - 40))) : 0);
    const trail = "M" + pathXs.map(x => `${x} ${pathY(x).toFixed(1)}`).join(" L");
    const star = (x, y, r, color, w, cls = "", extra = {}) => s("path", {
      class: cls,
      d: [0, 60, 120].map(a => {
        const dx = r * Math.cos(a * Math.PI / 180), dy = r * Math.sin(a * Math.PI / 180);
        return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
      }).join(" "),
      stroke: color, "stroke-width": w, "stroke-linecap": "round", fill: "none", ...extra,
    });
    const stars = [];
    for (let i = 0; i < 420 && stars.length < 170; i++) {
      const x = 40 + rnd() * 1240, keep = x < x0 ? 1 : 1 - 0.85 * ease((x - x0) / (x1 - x0));
      if (rnd() > keep) continue;
      const inside = rnd() < 0.86, hw = half(x);
      const y = inside ? center(x) + (rnd() * 2 - 1) * hw * 0.92 : center(x) + (rnd() < .5 ? -1 : 1) * (hw + 20 + rnd() * 90);
      if (y < 30 || y > 1060 || (x > 900 && y < 760)) continue;
      const near = Math.abs(y - pathY(x)) < 34;
      stars.push(star(x, y, 9 + rnd() * 7, "var(--pd-option)", 3.4, near ? "tt-star" : "tt-star tt-gone", {
        opacity: near ? 1 : inside ? .2 : .1,
        style: `--d:${Math.round(rnd() * 3000)}ms;--f:${(0.3 + 2.4 * (x - 40) / 1880).toFixed(2)}s;--o:${inside ? .95 : .35}`,
      }));
    }
    const lock = [];
    for (let x = 1320; x < 1920; x += 58) lock.push(star(x, 860, 11, "var(--pd-path)", 3.6));
    const art = s("svg", {
      class: "tt-art", viewBox: "0 0 1920 1080", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true",
    },
      s("path", { d: band, fill: "var(--pd-panel)" }),
      s("path", { d: band, fill: "none", stroke: "var(--pd-panel-2)", "stroke-width": 3 }),
      ...stars,
      s("rect", { x: 1290, y: 820, width: 640, height: 80, fill: "var(--pd-lock)", opacity: .2 }),
      s("path", { d: "M1290 820 H1930 M1290 900 H1930", stroke: "var(--pd-lock)", "stroke-width": 5 }),
      s("path", { class: "tt-trail", d: trail, pathLength: 1, fill: "none", stroke: "var(--pd-path)", "stroke-width": 7, "stroke-linecap": "round" }),
      s("path", { class: "tt-flow", d: "M1290 860 H1930", fill: "none", stroke: "var(--pd-ink)", "stroke-width": 3, "stroke-dasharray": "6 58", opacity: .7 }),
      ...lock,
      s("text", { x: 560, y: 1060, "font-size": 21, fill: "var(--pd-muted)", class: "pd-mono", "text-anchor": "middle" }, "OPTIONS"),
      s("text", { x: 1880, y: 948, "font-size": 21, fill: "var(--pd-lock)", class: "pd-mono", "text-anchor": "end" }, "LOCK-IN CORRIDOR →"));
    const el = h("section", { class: "slide pd pd-title" },
      art,
      h("div", { class: "tt-copy" },
        h("p", { class: "pd-kicker" }, "Paper walkthrough · Academy of Management Review · 2009"),
        h("h1", { "aria-label": TITLE }, h("span", {}, "Organizational"), h("span", { class: "tt-path" }, "Path Dependence")),
        h("p", { class: "tt-sub" }, "Small early choices can narrow an organization into a corridor it never chose. Can you prove it did?"),
        h("p", { class: "tt-src" }, "Jörg Sydow · Georg Schreyögg · Jochen Koch", h("br"), "“Opening the Black Box” · redrawn from Figure 1")));
    return {
      el, group: "intro", ...stepper(0, { el }),
      notes: "What: Teal options on the left funnel through a narrowing band into one amber path inside a coral corridor, the silhouette of the paper's Figure 1.\nWhy: Sets the deck's motif: stars are options, amber is the path, coral is lock-in.\nWhen: Open the talk here; name the paper and ask who has watched a team get stuck.",
    };
  },
});
