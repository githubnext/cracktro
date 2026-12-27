window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .slide.pd.pd-title { display: block; padding: 0; overflow: hidden; }
    .pd-title .tt-art { position: absolute; inset: 0; width: 100%; height: 100%; }
    .pd-title .tt-copy { position: absolute; left: 990px; top: 56px; width: 860px; display: grid; gap: 34px; }
    .slide.pd.pd-title h1 { font-size: 96px; line-height: 1.04; letter-spacing: -.05em; }
    .pd-title h1 .tt-path { color: var(--pd-path); }
    .pd-title .tt-src { font: 600 22px/1.5 var(--mono); color: var(--pd-muted); letter-spacing: .03em; }
    .pd-title .tt-trail { stroke-dasharray: 1; stroke-dashoffset: 0; }
    .pd-title.active .tt-trail { animation: tt-draw 2.4s cubic-bezier(.5,0,.3,1) .3s both paused; }
    @keyframes tt-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    .pd-title.active .tt-flow { animation: tt-flow 2.2s linear 2.4s infinite paused; }
    @keyframes tt-flow { to { stroke-dashoffset: -64; } }
    .pd-title .tt-star { transform-box: fill-box; transform-origin: center; }
    .pd-title.active .tt-star { animation: tt-tw 3.2s ease-in-out infinite paused; animation-delay: var(--d); }
    .pd-title.active .tt-star.tt-gone { animation: tt-out 1.3s ease var(--f) both paused; }
    @keyframes tt-out { 0%, 30% { opacity: 1; stroke: var(--pd-option); } 100% { stroke: var(--pd-muted); } }
    .pd-title .tt-gone { stroke: var(--pd-muted); }
    @keyframes tt-tw { 50% { transform: scale(.55) rotate(30deg); opacity: .45; } }
    .pd-title.cr-still *, html.motion-off .pd-title * { animation: none !important; }
    @media (prefers-reduced-motion: reduce) { .pd-title * { animation: none !important; } }
  `,
  build({ preview, hbib, h, s, stepper, TITLE }) {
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
        const pathY = x => center(x) + 0.5 * half(x) * Math.sin((x - 40) / 70) * (x < 480 ? 1 : 1 - ease((x - 480) / 360));
    const Ls = x0 + 20, Le = 960, loops = 4, yS = pathY(Ls), yE = pathY(Le);
    const trailPts = [];
    for (let u = 40; u <= 1930; u += 3) {
      if (u <= Ls || u >= Le) { trailPts.push(`${u} ${pathY(u).toFixed(1)}`); continue; }
      const f = (u - Ls) / (Le - Ls), r = 58 - 34 * f, a = 2 * Math.PI * loops * f, base = yS + (yE - yS) * ease(f);
      trailPts.push(`${(u - r * Math.sin(a)).toFixed(1)} ${(base - r * (1 - Math.cos(a))).toFixed(1)}`);
    }
    const trail = "M" + trailPts.join(" L");
    const star = (x, y, r, color, w, cls = "", extra = {}) => s("path", {
      class: cls,
      d: [0, 60, 120].map(a => {
        const dx = r * Math.cos(a * Math.PI / 180), dy = r * Math.sin(a * Math.PI / 180);
        return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
      }).join(" "),
      stroke: color, "stroke-width": w, "stroke-linecap": "round", fill: "none", ...extra,
    });
    const stars = [];
    for (let i = 0; i < 420 && stars.length < 48; i++) {
      const x = 40 + rnd() * 1240, keep = x < x0 ? 1 : 1 - 0.85 * ease((x - x0) / (x1 - x0));
      if (rnd() > keep) continue;
      const inside = rnd() < 0.86, hw = half(x);
      const y = inside ? center(x) + (rnd() * 2 - 1) * hw * 0.92 : center(x) + (rnd() < .5 ? -1 : 1) * (hw + 20 + rnd() * 90);
      if (y < 30 || y > 1060 || (x > 900 && y < 760)) continue;
      const near = Math.abs(y - pathY(x)) < 34;
      const gone = x >= x0;
      stars.push(star(x, y, 9 + rnd() * 7, "var(--pd-option)", 3.4, gone ? "tt-star tt-gone" : "tt-star", {
        opacity: gone ? (near ? .55 : inside ? .42 : .25) : (inside ? .82 : .44),
        style: `--d:${Math.round(rnd() * 3000)}ms;--f:${(0.3 + 2.4 * (x - 40) / 1880).toFixed(2)}s;--o:${near || inside ? .95 : .35}`,
      }));
    }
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
      s("circle", { cx: 480, cy: pathY(480).toFixed(1), r: 15, fill: "var(--pd-bg)", stroke: "var(--pd-path)", "stroke-width": 5 }),
      s("path", { d: `M480 318 V${(pathY(480) - 22).toFixed(1)}`, stroke: "var(--pd-path)", "stroke-width": 2, "stroke-dasharray": "4 6" }),
      s("text", { x: 470, y: 306, "font-size": 20, fill: "var(--pd-path)", class: "pd-mono" }, "CRITICAL JUNCTURE"),
      s("text", { x: 1880, y: 800, "font-size": 21, fill: "var(--pd-lock)", class: "pd-mono", "text-anchor": "end" }, "LOCK-IN →"));
    preview(art, "visual", [0, .4, 1, .6], [0, .2, 1, .6]);
    const el = h("section", { class: "slide pd pd-title" },
      art,
      h("div", { class: "tt-copy" },
        preview(h("h1", { "aria-label": TITLE }, "Small early choices can lock you into a ", h("span", { class: "tt-path" }, "corridor you never chose.")), "title", [.05, .05, .9, .34]),
        h("p", { class: "tt-src" }, ["Organizational Path Dependence · ", hbib("sydow-2009", "Sydow, Schreyögg & Koch"), " · AMR 2009"])));
    return {
      el, group: "intro", ...stepper(0, { el }),
      graph: {
        soundtrack: {
          choices: { instrument: "glass", motif: "choices", beats: .75, everyBars: 3, gain: .028, cutoff: 920 },
          path: { instrument: "bloom", motif: ["branching", "narrowing", "branching", "reopen"], everyBars: 3, gain: .078, cutoff: 1050 },
          draw: { instrument: "bass", motif: "draw", transpose: -12, everyBars: 3, gain: .015 },
        },
      },
      notes: "What: The amber path draws left to right, curling into shrinking self-reinforcing loops after the critical juncture, and every teal option it passes after the critical juncture greys out while the options before it stay teal, until it runs alone in a coral lock-in corridor: the silhouette of the paper's Figure 1.\nWhy: Sets the deck's motif: stars are options, amber is the path, coral is lock-in.\nWhen: Open the talk here; name the paper and ask who has watched a team get stuck.",
    };
  },
});
