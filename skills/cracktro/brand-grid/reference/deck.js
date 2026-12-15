// Brand Grid reference deck: one slide per scale (8 to 5,000 brands) plus alternative entrance, rotation and exit
// choreographies, a local override, and an opt-in centre counter. The standard slides show logos only:
// space and turnover carry the scale. Every brand is fictional (BrandGrid.synthetic), labelled in the notes, the intro
// slide and the accessible name: none of this is a customer endorsement. Serve the skill folder and open
// brand-grid/reference/ (see ../../brand-grid.md, Reference slides); lab.html compares presets side by side.
(() => {
  const BG = window.CracktroBrandGrid;
  const POOL = BG.synthetic(5000, { seed: 42 });
  const OVERRIDE = {
    ...POOL[0],
    svg: undefined,
    src: "assets/synthetic-override.svg",
    aspect: 2.6,
    name: "Override mark (synthetic, local SVG override)",
  };
  // the local artwork has its own aspect, so its (synthetic) registry variant is re-declared to match
  OVERRIDE.meta = { ...POOL[0].meta, variants: [{ ...POOL[0].meta.variants[0], aspect: 2.6, colors: { status: "verified", fills: ["#0969da"] } }] };
  OVERRIDE.fill = "#0969da";

  const planned = [];
  const make = (n, extra = {}) => {
    const local = extra.local || POOL;
    const s = BG.slide({
      brands: local.slice(0, n).map(b => b.id),
      local,
      group: extra.group,
      notes: `Synthetic demonstration data: ${n} fictional brands (one customer each). ${extra.notes || ""}`.trim(),
      seed: 7,
      ...extra.options,
    });
    if (extra.label) s.label = extra.label;
    planned.push(s);
    return s;
  };
  const makeScale = n => {
    const s = make(n, {
      group: `scale-${n}`,
      label: `${n} brands`,
      notes: "Default choreography: universe entrance, mode rotation, cascade exit.",
    });
    s.notes += ` Auto: ${s.plan.recommendation.label.toLowerCase()}, ${s.plan.capacity.capacity} fit at once.`;
    return s;
  };
  const makeAlt = (group, title, options) => make(256, { group, label: title, options, notes: title });

  // Concept-slide template (The factory mindset): every Brand Grid slide is its own header-less solo row on a
  // light, gridless band; BG.theme() makes that band pure white, so the whole viewport is #FFFFFF.
  const solo = { intro: "Brand Grid" };
  const themes = {};
  const row = (id, label) => ((solo[id] = label), (themes[id] = BG.theme()));
  for (const n of [8, 16, 32, 64, 128, 256, 512, 1024, 2048, 5000]) row(`scale-${n}`, `${n} brands`);
  [
    ["alt-1", "Entrance: rows"],
    ["alt-2", "Entrance: scatter"],
    ["alt-3", "Rotation: columns"],
    ["alt-4", "Rotation: scatter"],
    ["alt-5", "Rotation: anchors + cohorts"],
    ["alt-6", "Exit: reverse expansion"],
    ["alt-7", "Exit: regional collapse"],
    ["alt-8", "Exit: sweep"],
    ["override", "Local override"],
    ["centre-counter", "Centre counter"],
  ].forEach(([id, label]) => row(id, label));

  window.CracktroDeck.create({
    width: 1920,
    height: 1080,
    css: `.bgr { display: grid; place-content: center; text-align: center; color: #f0f6fc; font: 400 34px/1.4 var(--sans); }
      .bgr h1 { margin: 0 0 24px; font: 700 96px/1 var(--display); } .bgr p { margin: 0; color: #9198a1; }`,
    kit: () => ({ POOL, OVERRIDE, make, makeScale, makeAlt }),
    solo,
    themes,
    type: {
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      width: 100,
      faces: [
        { family: "Mona Sans", src: 'url("../../engine/fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("../../engine/fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
  });
  // Validation reports for the author (and the visual tests): every slide must validate.
  // Lazy: validating a 5,000-brand plan costs about 1 s, so it runs only when read.
  Object.defineProperty(window, "BrandGridReports", { configurable: true, get: () => planned.map(s => ({ title: s.label, ok: s.report.ok, errors: s.report.errors.length, mode: s.plan.mode, capacity: s.plan.capacity.capacity, planMs: s.plan.planMs, validateMs: s.report.stats.ms, duration: s.plan.duration })) });
})();
