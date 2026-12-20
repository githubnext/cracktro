/* Cracktro Brand Grid: a scale-adaptive, constraint-aware logo showcase for Cracktro decks.
 *
 * Prominent logos appear first, then the remaining slots fill in waves. Once the grid is full, more brands arrive
 * by carousel turnover before the slide settles on a representative composition. Logos never move or resize
 * while visible. An optional centre counter shows an independently supplied total.
 *
 * Everything is a pure function of the configuration and the slide clock: plan() builds a timeline, sample() reads any
 * instant of it, validate() checks sampled frames (intermediate animation states, not only endpoints) and slide() draws
 * the very same frames, so what the validator accepted is what the audience sees. No timers, no dependencies.
 *
 * Browser: window.CracktroBrandGrid (classic script, load after runtime.js). Node: require()/import for tests and tools.
 * Types: CracktroDeck.BrandGrid in runtime.d.ts. Authoring guide: .github/skills/cracktro/brand-grid.md.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroBrandGrid = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  // ---------- modes ----------
  // Brand-count thresholds are preferences (experimental starting points, refined by visual evaluation), never capacity
  // promises: the layout engine computes how many logos fit and that always wins. `visible` caps how many logos a mode
  // shows at once (recognition drops as a wall gets denser); `rotation` is the throughput choreography once saturated.
  const MODES = [
    { id: "spotlight", max: 8, label: "Large, prominent logos", recognition: 3, growth: 3, visible: 8, rotation: "regions" },
    { id: "grid", max: 16, label: "Spacious traditional grid", recognition: 4, growth: 4, visible: 16, rotation: "regions" },
    { id: "reveal", max: 32, label: "Progressive reveal", recognition: 4, growth: 2, visible: 32, rotation: "regions" },
    { id: "zoom", max: 64, label: "Progressive grid reveal", recognition: 4, growth: 2, visible: 64, rotation: "regions" },
    { id: "mosaic", max: 128, label: "Expanding mosaic", recognition: 6, growth: 2, visible: 128, rotation: "regions" },
    { id: "wall", max: 512, label: "Rotating logo wall", recognition: 6, growth: 2.2, visible: 96, rotation: "rows" },
    { id: "cohorts", max: Infinity, label: "Large-scale rotating cohorts", recognition: 6, growth: 2.5, visible: 120, rotation: "cohorts" },
  ];
  const MODE = Object.fromEntries(MODES.map(m => [m.id, m]));
  const ENTRANCES = ["universe", "rows", "scatter"];
  const ROTATIONS = ["rows", "regions", "cohorts", "columns", "scatter"];
  const EXITS = ["cascade", "reverse", "collapse", "sweep"];

  const DEFAULTS = {
    stage: { width: 1920, height: 1080 },
    margin: 72, // outer margin, stage px
    titleBand: 150, // reserved above the grid when there is a title
    labelBand: 40, // reserved for the optional on-stage synthetic-data label or the draft label
    spacing: 8, // extra grid spacing per cell side, on top of each brand's clear space
    density: 1, // fraction (0..1] of the computed capacity a composition may use
    minLogoHeight: 40, // recognition floor (legibility), applied on top of each brand's own minimum
    maxLogoHeight: 220,
    maxLogoWidth: 520,
    optical: 0.75, // 0 = each logo fills its cell, 1 = equal visual area (optical balance)
    compliance: "strict", // strict: verified brands only; draft/internal: unknown metadata gets preview fallbacks
    fallback: { minHeight: 48, clear: 0.5 }, // preview assumptions for unknown minimum size / clear space
    mode: "auto",
    maxVisible: Infinity,
    reserve: null, // { w, h } stage px kept clear at the centre of the content rect
    counter: null,
    anchors: [], // brand ids kept on screen from recognition to the end (never rotated)
    waves: null, // explicit reveal group sizes, e.g. [3, 8, 24]
    entrance: "universe",
    rotation: "auto",
    exit: "cascade",
    final: "current", // current: settle where throughput ended; prominent: return to the lead brands
    easing: "inOutCubic", // name or [x1, y1, x2, y2] cubic-bezier
    seed: 1,
    samples: 30, // validation samples per second of animation (the planner and the validator share them)
    timing: {
      fade: 0.55, // logo fade in
      stagger: 0.07, // per-logo stagger inside a wave
      waveSpread: 0.9, // max stagger span of one wave
      hold: 1.5, // first hold; later waves accelerate
      holdMin: 0.5,
      accelerate: 0.8, // hold multiplier per wave (accelerating adoption)
      saturate: 0.9, // beat when the grid is full
      swapOut: 0.3,
      swapIn: 0.45,
      exposure: 2.4, // full-opacity time per logo when throughput starts
      exposureMin: 1.2, // floor as turnover accelerates (each wave multiplies exposure and swaps by rotateAccelerate); validated per logo
      rotateEvery: null, // throughput interval; null derives it from exposure and the group count
      overlap: false, // start the next rotation group while earlier swaps are still fading
      rotateAccelerate: 0.93,
      throughput: "auto", // throughput seconds, or "auto": until every brand has been shown, capped by throughputMax
      throughputMax: 180, // brands beyond the budget are reported in notes, never shrunk to fit or skipped silently
      final: 2.6, // hold of the representative composition before the departure
      exitFade: 0.45,
      exitSpread: 1.2,
      conclude: 0.9, // empty white canvas after the last logo left, before the next slide
    },
  };

  // ---------- helpers ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const brandPriority = ({ id, priority = 0 }) => {
    if (!Number.isFinite(priority) || priority < 0) throw new Error(`BrandGrid: priority for "${id}" must be a finite non-negative number`);
    return priority;
  };
  const EPS = 1e-6;
  // Keep rotation groups renderably spaced even after acceleration on long queues.
  const OVERLAP_EVERY_MIN = 0.05;
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  const merge = (a, b) => {
    const out = { ...a };
    for (const k of Object.keys(b || {})) out[k] = isObj(a?.[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k];
    return out;
  };
  const rng = seed => {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const hash = str => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const shuffle = (arr, rand) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const bezier = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t;
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const d = (3 * ax * t + 2 * bx) * t + cx;
        if (Math.abs(d) < 1e-6) break;
        t -= (sx(t) - x) / d;
      }
      t = clamp(t, 0, 1);
      return ((ay * t + by) * t + cy) * t;
    };
  };
  const EASINGS = {
    linear: t => t,
    inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outCubic: t => 1 - Math.pow(1 - t, 3),
    outExpo: t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inCubic: t => t * t * t,
  };
  const easing = e => {
    if (!Array.isArray(e)) return EASINGS[e] || EASINGS.inOutCubic;
    const curve = bezier(...e);
    return t => clamp(curve(t), 0, 1);
  };
  /** WCAG contrast ratio of a #RRGGBB colour against white. */
  const contrast = (hex, bg = "#FFFFFF") => {
    const lum = h => {
      const n = parseInt(String(h).replace("#", ""), 16);
      const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const a = lum(hex), b = lum(bg);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };

  // ---------- catalog ----------
  // Unified ids: the simple-icons slug for upstream brands, any kebab-case id for local assets. A local entry with the
  // same id takes precedence; `si:<slug>` forces the upstream glyph and `local:<id>` the local asset.
  const norm = s =>
    String(s)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");

  /**
   * @param {{ upstream?: any, local?: any[], registry?: Record<string, any> }} [src]
   */
  function catalog(src = {}) {
    const up = src.upstream;
    const rows = new Map();
    if (up?.rows) for (const line of up.rows.split("\n")) rows.set(line.slice(0, line.indexOf("|")), line);
    const local = new Map((src.local || []).map(e => [e.id, e]));
    const registry = src.registry || {};
    const upstreamEntry = slug => {
      const line = rows.get(slug);
      if (!line) return null;
      const [id, name, code, hex, x0, y0, x1, y1, g, lic, aka] = line.split("|");
      const box = [+x0, +y0, +x1, +y1];
      return {
        id,
        name,
        source: "simple-icons",
        aspect: (box[2] - box[0]) / (box[3] - box[1]),
        fill: "#" + hex,
        render: { kind: "glyph", char: String.fromCodePoint(parseInt(code, 16)), box, upm: up.upm, family: up.family },
        guidelines: g === "1",
        license: lic || "",
        aka: aka ? aka.split(";") : [],
      };
    };
    const localEntry = e => ({
      id: e.id,
      name: e.name || e.id,
      source: e.synthetic ? "synthetic" : "local",
      aspect: e.aspect,
      fill: e.fill || null,
      render: e.svg ? { kind: "svg", markup: e.svg } : { kind: "img", src: e.src },
      synthetic: !!e.synthetic,
      meta: e.meta || null,
      aka: e.aka || [],
    });
    const withRecord = (entry, upstream) => {
      if (!entry) return null;
      const record = entry.meta || registry[entry.id] || null;
      return { ...entry, record, upstream: upstream || null, status: record ? record.status : "unresearched" };
    };
    const get = id => {
      id = String(id);
      if (id.startsWith("si:")) return withRecord(upstreamEntry(id.slice(3)));
      if (id.startsWith("local:")) {
        const e = local.get(id.slice(6));
        return e ? withRecord(localEntry(e), upstreamEntry(e.id)) : null;
      }
      const e = local.get(id);
      return e ? withRecord(localEntry(e), upstreamEntry(id)) : withRecord(upstreamEntry(id));
    };
    const search = (q, limit = 20) => {
      const n = norm(q);
      const out = [];
      const score = (id, name, aka, isLocal) => {
        const ni = norm(id), nn = norm(name);
        let s = 0;
        if (!n) s = 1;
        else if (ni === n || nn === n) s = 100;
        else if (ni.startsWith(n) || nn.startsWith(n)) s = 50;
        else if (ni.includes(n) || nn.includes(n)) s = 20;
        else if (aka.some(a => norm(a).includes(n))) s = 10;
        return s && s + (isLocal ? 5 : 0) + (registry[id] ? 2 : 0);
      };
      for (const e of local.values()) {
        const s = score(e.id, e.name || e.id, e.aka || [], true);
        if (s) out.push([s, e.id]);
      }
      for (const [id, line] of rows) {
        if (local.has(id)) continue;
        const parts = line.split("|");
        const s = score(id, parts[1], parts[10] ? parts[10].split(";") : [], false);
        if (s) out.push([s, id]);
      }
      out.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1));
      return out.slice(0, limit).map(([, id]) => get(id));
    };
    return { get, search, size: rows.size + [...local.keys()].filter(k => !rows.has(k)).length, upstream: up || null, registry };
  }

  // ---------- compliance resolution ----------
  // Turns brand ids into renderable brands with mechanically enforceable constraints. Strict mode (public decks)
  // includes a brand only when its registry record is verified for an approved white-background variant; unknown and
  // restricted brands are excluded and surfaced to the author with the reasons. Draft and internal modes admit
  // unknown brands with fallbacks; internal additionally permits unknown opacity for non-public use.
  const RULES = ["scale", "move", "opacity", "clip", "rotate", "recolor", "effects"];

  const CONSTRAINTS = ["minSize", "clearSpace", "colors"];
  const vStatus = (v, k) => (v ? v[k]?.status ?? v[k] : "unknown");
  // A variant must describe the artwork the id selects: `si:` takes only upstream glyph variants, `local:` only local assets.
  const usableFor = (entry, id) => {
    const force = id.startsWith("si:") ? "simple-icons" : id.startsWith("local:") ? "local" : null;
    return v =>
      v.asset?.kind === "simple-icons"
        ? force !== "local" && (entry.source === "simple-icons" || !!entry.upstream)
        : force !== "simple-icons" && entry.source !== "simple-icons";
  };

  function pickVariant(record, entry, id, want) {
    const vs = record?.variants || [];
    const usable = usableFor(entry, id);
    if (want) {
      const v = vs.find(x => x.id === want);
      return v && usable(v) ? v : null;
    }
    const complete = v => v.approved === "verified" && v.background === "verified" && CONSTRAINTS.every(k => vStatus(v, k) === "verified");
    const open = v => v.approved !== "restricted" && v.background !== "restricted";
    return vs.find(v => usable(v) && complete(v)) || vs.find(v => usable(v) && open(v)) || vs.find(usable) || null;
  }

  /** Canonical #RRGGBB key of a colour (hex, black or white), else null. */
  const hexKey = c => {
    const s = String(c ?? "").trim().toUpperCase();
    const m = /^#([0-9A-F]{3}|[0-9A-F]{6})$/.exec(s);
    if (!m) return s === "BLACK" ? "#000000" : s === "WHITE" ? "#FFFFFF" : null;
    return "#" + (m[1].length === 3 ? [...m[1]].map(x => x + x).join("") : m[1]);
  };
  /** Paint colours an SVG markup string uses (fill, stroke and gradient stops; attributes and CSS). */
  const svgColors = markup => {
    const out = new Set();
    for (const m of String(markup).matchAll(/(?<![\w-])(fill|stroke|stop-color)\s*(?:=\s*(["'])(.*?)\2|:\s*([^;"'}>]+))/gi)) {
      const c = (m[3] ?? m[4]).trim();
      if (!/^(none|transparent|inherit|url\(.*\))$/i.test(c)) out.add(c);
    }
    return [...out];
  };

  function resolve(list, cat, options = {}) {
    const o = merge(DEFAULTS, options);
    if (o.fallback.minWidth !== undefined && (!Number.isFinite(o.fallback.minWidth) || o.fallback.minWidth <= 0))
      throw new Error("BrandGrid: fallback.minWidth must be a positive finite number");
    const internal = o.compliance === "internal";
    const draft = o.compliance === "draft" || internal;
    const brands = [], excluded = [], warnings = [], review = [];
    const seen = new Set();
    for (const item of list || []) {
      const spec = typeof item === "string" ? { id: item } : item;
      const priority = brandPriority(spec);
      const reasons = [];
      let entry = cat.get(spec.id);
      // one appearance per brand, whatever the spelling (`acme`, `local:acme` and `si:acme` are the same brand)
      const key = entry ? entry.id : String(spec.id);
      if (seen.has(key)) {
        if (internal) review.push({ id: spec.id, detail: "duplicate brand: human review is still required" });
        excluded.push({ id: spec.id, reasons: ["duplicate: a brand appears once (never duplicate logos to suggest scale)"] });
        continue;
      }
      seen.add(key);
      if (!entry) {
        if (internal) review.push({ id: spec.id, detail: "brand not in catalog: human review is required" });
        excluded.push({ id: spec.id, reasons: ["not in the upstream or local catalog"] });
        continue;
      }
      const rec = entry.record;
      const v = rec ? pickVariant(rec, entry, String(spec.id), spec.variant) : null;
      // a variant backed by the upstream glyph renders the glyph even when a local entry shares the id
      if (v?.asset?.kind === "simple-icons" && entry.source !== "simple-icons" && entry.upstream) entry = { ...entry.upstream, record: rec, status: entry.status };
      // a local variant with its own asset renders that asset (the approval applies to it, not to the catalog markup)
      if (v?.asset?.kind === "local" && v.asset.path && entry.render.kind !== "glyph") entry = { ...entry, render: { kind: "img", src: v.asset.path } };
      const issues = (rec?.issues || []).map(i => `${i.field}: ${i.kind}: ${i.detail}`);
      const unresolved = [];
      if (!rec) unresolved.push("no brand-guidelines record (research it with the brand-guidelines-research skill)");
      else {
        if (rec.status === "restricted") reasons.push("record status is restricted");
        if (rec.status === "unknown") unresolved.push("record status is unknown");
        if (!v && spec.variant && (rec.variants || []).some(x => x.id === spec.variant))
          reasons.push(`variant "${spec.variant}" describes different artwork than ${spec.id} selects`);
        else if (!v) unresolved.push(spec.variant ? `variant "${spec.variant}" is not in the record` : "no approved white-background variant for this asset");
      }
      const st = k => vStatus(v, k);
      if (v) {
        if (v.approved === "restricted") reasons.push(`variant ${v.id} is not approved`);
        else if (v.approved !== "verified") unresolved.push(`variant ${v.id}: approval unknown (a font glyph is not assumed to be an approved logo)`);
        if (v.background === "restricted") reasons.push(`variant ${v.id} is not approved on white`);
        else if (v.background !== "verified") unresolved.push(`variant ${v.id}: white-background approval unknown`);
        for (const k of CONSTRAINTS) if (st(k) !== "verified") unresolved.push(`variant ${v.id}: ${k} ${st(k)}`);
      }
      const allow = {};
      for (const r of RULES) allow[r] = v?.transforms?.[r] === "allowed";
      if (internal && (v?.transforms?.opacity == null || v.transforms.opacity === "unknown")) allow.opacity = true;
      // minimum size and clear space: verified values, else draft fallbacks
      const ms = v?.minSize || {};
      const cs = v?.clearSpace || {};
      const msOk = ms.status === "verified" && (ms.heightPx || ms.widthPx);
      const csOk = cs.status === "verified" && (cs.ratio != null || cs.minPx > 0);
      let minH = msOk ? Math.max(ms.heightPx || 0, (ms.widthPx || 0) / entry.aspect)
        : o.fallback.minWidth === undefined ? o.fallback.minHeight : Math.min(o.fallback.minHeight, o.fallback.minWidth / entry.aspect);
      minH = Math.max(minH, o.minLogoHeight);
      const clear = csOk ? { ratio: cs.ratio ?? 0, basis: cs.basis || "height", minPx: cs.minPx || 0 } : { ratio: o.fallback.clear, basis: "height", minPx: 0 };
      // colour on white
      let fill = entry.fill;
      const fills = v?.colors?.fills || [];
      const okFill = c => !!hexKey(c) && fills.some(f => hexKey(f) === hexKey(c));
      if (entry.render.kind === "glyph" && fills.length && !okFill(fill)) fill = fills[0];
      // local artwork is never recoloured: its declared fill and, for SVG markup, every paint it uses must be an approved
      // colour whatever the contrast (white areas are knockouts that show the white background)
      if (v?.colors?.status === "verified" && entry.render.kind !== "glyph") {
        const used = new Map(fill ? [[hexKey(fill) ?? fill, fill]] : []);
        if (entry.render.kind === "svg") for (const c of svgColors(entry.render.markup)) if (!used.has(hexKey(c) ?? c)) used.set(hexKey(c) ?? c, c);
        const off = [...used.values()].filter(c => !okFill(c) && hexKey(c) !== "#FFFFFF");
        if (off.length) (draft ? warnings : reasons).push(`${spec.id}: colour ${off.join(", ")} is not an approved colour of variant ${v.id}`);
      }
      if (fill && entry.render.kind !== "img") {
        const c = contrast(fill);
        const approved = v?.colors?.status === "verified" && okFill(fill);
        if (draft && entry.render.kind === "glyph" && c < 1.1) reasons.push(`${spec.id}: colour ${fill} has ${c.toFixed(2)}:1 contrast on white, below the 1.1:1 preview visibility threshold`);
        else if (c < 3 && !approved) (draft ? warnings : reasons).push(`${spec.id}: colour ${fill} has ${c.toFixed(2)}:1 contrast on white and is not an approved white-background colour`);
        else if (c < 3) warnings.push(`${spec.id}: approved colour ${fill} has only ${c.toFixed(2)}:1 contrast on white`);
      }
      if (v?.aspect && Math.abs(entry.aspect - v.aspect) / v.aspect > 0.03)
        reasons.push(`artwork aspect ${entry.aspect.toFixed(3)} differs from the approved variant ${v.aspect} (wrong artwork)`);
      if (!entry.aspect || !(entry.aspect > 0)) reasons.push("artwork aspect ratio unknown");
      if (entry.synthetic) review.push({ id: spec.id, detail: "synthetic demonstration brand: label the slide, never present as a real customer" });
      else {
        const u = rec?.usage || {};
        review.push({
          id: spec.id,
          detail: `human review: legal permission and trademark authorization (customer showcase ${u.customerShowcase || "unknown"}, endorsement ${u.endorsement || "unknown"}, usage ${u.status || "unknown"}) are outside automated validation`,
        });
      }
      if (reasons.length || (unresolved.length && !draft)) {
        excluded.push({ id: spec.id, name: entry.name, status: rec?.status || "unresearched", reasons: reasons.concat(unresolved), issues });
        continue;
      }
      if (unresolved.length) warnings.push(`${spec.id}: ${internal ? "internal" : "draft"} fallback for ${unresolved.join("; ")}`);
      brands.push({
        id: spec.id,
        priority,
        name: entry.name,
        source: entry.source,
        status: rec?.status || "unresearched",
        variant: v?.id || null,
        aspect: entry.aspect,
        render: entry.render,
        fill,
        minH,
        clear,
        allow,
        synthetic: !!entry.synthetic,
        draft: unresolved.length > 0,
        issues,
      });
    }
    return { brands, excluded, warnings, review };
  }

  // ---------- geometry ----------
  const basisK = (b, a) => b.clear.ratio * (b.clear.basis === "width" ? a : b.clear.basis === "min-side" ? Math.min(a, 1) : b.clear.basis === "max-side" ? Math.max(a, 1) : 1);
  /** Clear space (each side) of brand b drawn h tall. */
  const clearOf = (b, h) => Math.max(basisK(b, b.aspect) * h, b.clear.minPx);
  /** Smallest cell (w, h) that holds brand b at its minimum size with its clear space. */
  const minBox = (b, spacing) => {
    const h = b.minH, w = b.aspect * h, c = clearOf(b, h);
    return { w: w + 2 * c + 2 * spacing, h: h + 2 * c + 2 * spacing };
  };
  /** Largest height of brand b inside a cw x ch cell with its clear space (clear space is linear in h above minPx). */
  const fitHeight = (b, cw, ch, spacing) => {
    const a = b.aspect, k = basisK(b, a), m = b.clear.minPx;
    cw -= 2 * spacing;
    ch -= 2 * spacing;
    return Math.max(0, Math.min(cw / (a + 2 * k), (cw - 2 * m) / a, ch / (1 + 2 * k), ch - 2 * m));
  };

  function frame(o) {
    const W = o.stage.width, H = o.stage.height;
    const top = o.margin + (o.title ? o.titleBand : 0);
    const bottom = o.margin + ((o.synthetic && o.syntheticLabel) || o.compliance === "draft" ? o.labelBand : 0);
    const content = { x: o.margin, y: top, w: W - 2 * o.margin, h: H - top - bottom };
    const obstacles = [];
    if (o.title) obstacles.push({ kind: "title", x: o.margin, y: o.margin * 0.5, w: W - 2 * o.margin, h: o.titleBand });
    const R = reserveRect(o, content);
    if (R) obstacles.push({ kind: "reserve", ...R });
    return { W, H, content, obstacles };
  }

  const isSize = v => Number.isFinite(v) && v > 0;
  const reserveRect = (o, content) => {
    const r = o.reserve;
    if (r == null) return null;
    if (!isObj(r) || !isSize(r.w) || !isSize(r.h)) throw new Error("BrandGrid: reserve must be null or { w, h } with positive finite numbers");
    return { x: content.x + (content.w - r.w) / 2, y: content.y + (content.h - r.h) / 2, w: r.w, h: r.h };
  };
  const hitsRect = (R, x0, y0, x1, y1) => !!R && x0 <= R.x + R.w && x1 >= R.x && y0 <= R.y + R.h && y1 >= R.y;
  const centredGrid = (content, cols, rows, cw, ch) => ({
    cols,
    rows,
    cw,
    ch,
    x0: content.x + (content.w - cw * cols) / 2,
    y0: content.y + (content.h - ch * rows) / 2,
  });
  const cellHits = (R, { x0, y0, cw, ch }, c, r) => hitsRect(R, x0 + c * cw, y0 + r * ch, x0 + (c + 1) * cw, y0 + (r + 1) * ch);
  const freeCells = ({ cols, rows, cw, ch, x0, y0 }, R) => {
    if (!R) return cols * rows;
    let blockedCols = 0,
      blockedRows = 0;
    for (let c = 0; c < cols; c++) if (x0 + c * cw <= R.x + R.w && x0 + (c + 1) * cw >= R.x) blockedCols++;
    for (let r = 0; r < rows; r++) if (y0 + r * ch <= R.y + R.h && y0 + (r + 1) * ch >= R.y) blockedRows++;
    return cols * rows - blockedCols * blockedRows;
  };

  /** Requirement cell and simultaneous capacity for a brand pool inside the content rect. */
  function capacity(brands, options = {}) {
    const o = layoutOptions(options);
    const f = frame(o);
    let rw = 0, rh = 0;
    for (const b of brands) {
      const m = minBox(b, o.spacing);
      rw = Math.max(rw, m.w);
      rh = Math.max(rh, m.h);
    }
    if (!brands.length) return { cols: 0, rows: 0, capacity: 0, cell: { w: 0, h: 0 }, content: f.content };
    const cols = Math.floor(f.content.w / rw + EPS), rows = Math.floor(f.content.h / rh + EPS);
    const free = freeCells(centredGrid(f.content, cols, rows, rw, rh), reserveRect(o, f.content));
    return { cols, rows, capacity: Math.max(0, Math.floor(free * clamp(o.density, 0.05, 1) + EPS)), cell: { w: rw, h: rh }, content: f.content };
  }

  /** Grid (cols x rows, cell size) that maximises logo size for k logos while every cell holds the requirement box. */
  function gridFor(k, req, rep, o, content) {
    const R = reserveRect(o, content);
    const cap = (w, h) => Math.min(fitHeight(rep, w, h, o.spacing), o.maxLogoHeight, o.maxLogoWidth / rep.aspect);
    const compact = (c, r, hFit) => {
      // Cap each cell at the fitted logo plus its clear space and padding.
      const c0 = clearOf(rep, hFit);
      const cw = Math.max(req.w, Math.min(content.w / c, rep.aspect * hFit + 2 * c0 + 2 * o.spacing + 0.35 * hFit));
      const ch = Math.max(req.h, Math.min(content.h / r, hFit + 2 * c0 + 2 * o.spacing + 0.35 * hFit));
      return centredGrid(content, c, r, cw, ch);
    };
    const find = tight => {
      let best = null;
      const cmax = R ? Math.floor(content.w / req.w + EPS) : k;
      for (let c = 1; c <= cmax && c * req.w <= content.w + EPS; c++) {
        for (let r = Math.ceil(k / c); r * req.h <= content.h + EPS; r++) {
          const hFit = tight ? cap(req.w, req.h) : cap(content.w / c, content.h / r);
          const g = R && (tight ? centredGrid(content, c, r, req.w, req.h) : compact(c, r, hFit));
          const free = g ? freeCells(g, R) : c * r;
          if (free < k) continue;
          const score = hFit * 1000 - (free - k);
          if (!best || score > best.score + EPS) best = { c, r, score, hFit, g };
          break;
        }
      }
      return best;
    };
    const best = find(false) ?? (R && find(true));
    if (!best) return null;
    const g = best.g || compact(best.c, best.r, best.hFit);
    const { cols, rows, cw, ch, x0, y0 } = g;
    const cx = content.x + content.w / 2,
      cy = content.y + content.h / 2;
    const cells = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (R && cellHits(R, g, c, r)) continue;
        const x = x0 + c * cw + cw / 2, y = y0 + r * ch + ch / 2;
        cells.push({ col: c, row: r, cx: x, cy: y, d: Math.hypot((x - cx) / content.w, (y - cy) / content.h), ang: Math.atan2(y - cy, x - cx) });
      }
    // centre-out: the first brands (the most prominent) take the cells closest to the centre
    cells.sort((a, b) => a.d - b.d || a.ang - b.ang);
    let occupied = cells.slice(0, k);
    if (k >= 4 && rows > 1 && cols > 1 && cells.length > k) {
      // Fill the available corners before dropping any peripheral cells, without changing prominence order.
      const corners = new Set(cells.filter(c => (c.row === 0 || c.row === rows - 1) && (c.col === 0 || c.col === cols - 1)));
      const inner = cells.filter(c => !corners.has(c)).slice(0, k - corners.size);
      const selected = new Set([...corners, ...inner]);
      occupied = cells.filter(c => selected.has(c));
    }
    return { cols, rows, cw, ch, cells: occupied };
  }

  /** Optical sizing: equal visual area where the cell allows it, never below the brand minimum. */
  function sizeIn(b, g, area, o) {
    const hCell = fitHeight(b, g.cw, g.ch, o.spacing);
    const hFit = Math.min(hCell, o.maxLogoHeight, o.maxLogoWidth / b.aspect);
    const hOpt = Math.min(hFit, Math.sqrt(area / b.aspect));
    const h = Math.max(b.minH, Math.pow(hFit, 1 - o.optical) * Math.pow(hOpt, o.optical));
    // the brand minimum outranks the optional caps; only the cell (sized from the requirement box) bounds it
    return Math.max(Math.min(b.minH, hCell), Math.min(h, hFit));
  }
  const opticalArea = (bs, g, o) => {
    const areas = bs.map(b => {
      const h = Math.min(fitHeight(b, g.cw, g.ch, o.spacing), o.maxLogoHeight, o.maxLogoWidth / b.aspect);
      return b.aspect * h * h;
    });
    areas.sort((x, y) => x - y);
    return areas[Math.floor(areas.length * 0.3)] || 0;
  };
  const rectAt = (b, cell, h) => ({ x: cell.cx - (b.aspect * h) / 2, y: cell.cy - h / 2, w: b.aspect * h, h, cell });

  // ---------- mode selection ----------
  function recommend(count, cap, options = {}) {
    const preferred = MODES.find(m => count <= m.max);
    let mode = preferred;
    let reason = `${count} brands: ${preferred.label.toLowerCase()}`;
    if (options.mode && options.mode !== "auto") {
      if (!MODE[options.mode]) throw new Error(`BrandGrid: unknown mode "${options.mode}" (${MODES.map(m => m.id).join(", ")})`);
      mode = MODE[options.mode];
      reason = `explicit override: ${mode.label.toLowerCase()}`;
    } else if (count > cap && MODES.indexOf(preferred) < MODES.indexOf(MODE.mosaic)) {
      mode = MODE.mosaic;
      reason = `${count} brands exceed the ${cap} that fit at their minimum sizes and clear space: expand, then rotate`;
    }
    return { mode: mode.id, preferred: preferred.id, label: mode.label, reason };
  }

  // ---------- frame checks ----------
  // One frame: present logos (opacity > 0) as rects. Checks minimum size, exact aspect ratio, stage clipping, clear
  // space against other logos and reserved elements (title), and opacity where fading is prohibited.
  function checkFrame(logos, byId, f, out, ctx) {
    const W = f.W, H = f.H;
    let cellSize = 1;
    const ex = logos.map(l => {
      const b = byId.get(l.id);
      const c = clearOf(b, l.h);
      cellSize = Math.max(cellSize, l.w + 2 * c, l.h + 2 * c);
      return { l, b, c, x0: l.x - c, y0: l.y - c, x1: l.x + l.w + c, y1: l.y + l.h + c };
    });
    for (const e of ex) {
      const { l, b } = e;
      if (l.h < b.minH - 0.01 || l.w < b.aspect * b.minH - 0.01) out(ctx, "min-size", l.id, `${l.w.toFixed(1)}x${l.h.toFixed(1)} below minimum height ${b.minH}`);
      if (Math.abs(l.w / l.h - b.aspect) > 1e-6 * b.aspect + 1e-9) out(ctx, "aspect", l.id, "distorted aspect ratio");
      if (l.x < -0.01 || l.y < -0.01 || l.x + l.w > W + 0.01 || l.y + l.h > H + 0.01) out(ctx, "clipped", l.id, "logo extends beyond the slide");
      if (l.opacity > 0 && l.opacity < 1 && !b.allow.opacity) out(ctx, "opacity", l.id, "partial opacity on a brand that does not permit fading");
      for (const ob of f.obstacles)
        if (e.x0 < ob.x + ob.w && e.x1 > ob.x && e.y0 < ob.y + ob.h && e.y1 > ob.y) out(ctx, "clear-space", l.id, `clear space overlaps the ${ob.kind}`);
    }
    // spatial hash for pairwise clear space
    const grid = new Map();
    const key = (i, j) => i * 73856093 + j;
    ex.forEach((e, idx) => {
      const i0 = Math.floor(e.x0 / cellSize), i1 = Math.floor(e.x1 / cellSize), j0 = Math.floor(e.y0 / cellSize), j1 = Math.floor(e.y1 / cellSize);
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const k = key(i, j);
          let bucket = grid.get(k);
          if (!bucket) grid.set(k, (bucket = []));
          for (const o of bucket) {
            const p = ex[o];
            if (p.seen === idx) continue;
            p.seen = idx;
            const hit = (A, B) => A.x0 < B.l.x + B.l.w - 0.01 && A.x1 > B.l.x + 0.01 && A.y0 < B.l.y + B.l.h - 0.01 && A.y1 > B.l.y + 0.01;
            if (hit(e, p) || hit(p, e)) out(ctx, "clear-space", e.l.id, `clear space overlaps ${p.l.id}`, p.l.id);
          }
          bucket.push(idx);
        }
      for (const p of ex) if (p.seen === idx) p.seen = -1;
    });
  }

  // ---------- timeline ----------
  // A step holds an item per brand present during it; brands without an item are absent. Item kinds:
  //   stay  {to}                         full opacity at a fixed rect
  //   enter {to, delay, dur}            appears (fade where permitted, else instantly)
  //   exit  {from, delay, dur}          departs likewise
  function sampleItem(it, b, u, ease) {
    const op = b.allow.opacity;
    switch (it.kind) {
      case "stay":
        return { r: it.to, opacity: 1 };
      case "enter": {
        const s = u - it.delay;
        if (s < 0) return null;
        const p = it.dur ? Math.min(s / it.dur, 1) : 1;
        return { r: it.to, opacity: op ? ease(p) : 1 };
      }
      case "exit": {
        const s = u - it.delay;
        if (s >= it.dur) return null;
        if (s < 0) return { r: it.from, opacity: 1 };
        const p = s / it.dur;
        if (!op) return { r: it.from, opacity: 1 };
        return { r: it.from, opacity: 1 - ease(p) };
      }
    }
    return null;
  }
  const exitKey = (kind, nx, ny, rank) => {
    const dc = Math.hypot(nx - 0.5, ny - 0.5);
    const q = (nx < 0.5 ? 0 : 1) + (ny < 0.5 ? 0 : 2);
    return kind === "cascade" ? nx + ny : kind === "reverse" ? -rank - dc : kind === "collapse" ? q + Math.hypot(nx - (q & 1 ? 0.75 : 0.25), ny - (q & 2 ? 0.75 : 0.25)) : nx;
  };
  const itemEnd = it => (it.kind === "stay" ? 0 : it.delay + it.dur);

  function sampleStep(step, u, byId, ease) {
    const logos = [];
    for (const [id, it] of step.items) {
      const b = byId.get(id);
      const s = sampleItem(it, b, u, ease);
      if (s && s.opacity > 0) logos.push({ id, x: s.r.x, y: s.r.y, w: s.r.w, h: s.r.h, opacity: s.opacity });
    }
    return logos;
  }

  // Sample instants of a step: at least `fps` per second over its active span (the hold after it is a still frame),
  // plus every item boundary. The planner and the validator use the same instants.
  const stepTimes = (step, fps) => {
    const d = step.t1 - step.t0;
    let active = 0;
    for (const it of step.items.values()) active = Math.max(active, itemEnd(it));
    active = Math.min(active, d);
    const n = Math.max(1, Math.ceil(active * fps));
    const ts = new Set([d]);
    for (let i = 0; i <= n; i++) ts.add((active * i) / n);
    // Item boundaries are where states change.
    for (const it of step.items.values()) {
      if (it.kind === "stay") continue;
      for (const t of [it.delay, it.delay + 1e-3, it.delay + it.dur - 1e-3, it.delay + it.dur])
        if (t >= 0 && t <= d) ts.add(t);
    }
    return [...ts].sort((a, b) => a - b);
  };

  const orderDelays = (keys, spread, stagger) => {
    // keys: Map id -> sortable number; delays proportional to rank, at most `spread` seconds overall
    const ids = [...keys.keys()].sort((a, b) => keys.get(a) - keys.get(b) || (a < b ? -1 : 1));
    const step = ids.length > 1 ? Math.min(stagger, spread / (ids.length - 1)) : 0;
    return new Map(ids.map((id, i) => [id, i * step]));
  };

  const layoutOptions = options => {
    const o = merge(DEFAULTS, options);
    if (o.counter != null) {
      const { total, label, duration = 12, approximate = false } = o.counter;
      if (!isObj(o.counter) || !Number.isSafeInteger(total) || total < 0 || typeof label !== "string" || !label.trim() || !isSize(duration) || typeof approximate !== "boolean")
        throw new Error("BrandGrid: counter requires a non-negative integer total, a label, and optional positive duration and boolean approximate");
      o.counter = { total, label, duration, approximate };
      if (o.reserve == null) o.reserve = { w: 480, h: 240 };
    }
    return o;
  };

  /**
   * Build the full A-F timeline. Returns marks (phase start times, seconds) and steps.
   * @param {any[]} brands resolved brands (prominence order)
   */
  function plan(brands, options = {}) {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const o = layoutOptions(options);
    o.synthetic = brands.some(b => b.synthetic);
    const T = o.timing;
    const f = frame(o);
    const notes = [];
    if (!ENTRANCES.includes(o.entrance)) throw new Error(`BrandGrid: unknown entrance "${o.entrance}"`);
    if (!EXITS.includes(o.exit)) throw new Error(`BrandGrid: unknown exit "${o.exit}"`);
    const anchorSet = new Set((o.anchors || []).filter(id => brands.some(b => b.id === id)));
    const priorities = new Map(brands.map(b => [b.id, brandPriority(b)]));
    const hasPriority = [...priorities.values()].some(p => p > 0);
    const ordered = brands.slice().sort((a, b) => Number(anchorSet.has(b.id)) - Number(anchorSet.has(a.id)) || priorities.get(b.id) - priorities.get(a.id));
    const byId = new Map(ordered.map(b => [b.id, b]));
    const N = ordered.length;
    const cap = capacity(ordered, o);
    const rec = recommend(N, cap.capacity, o);
    const mode = MODE[rec.mode];
    const target = Math.min(N, cap.capacity, mode.visible, o.maxVisible);
    const result = { options: o, mode: rec.mode, recommendation: rec, capacity: cap, count: N, visible: target, steps: [], marks: {}, notes, frame: f, byId };
    if (!N || !target) {
      if (N) notes.push("no brand fits the content area at its minimum size and clear space");
      result.marks = { A: 0, B: 0, C: null, D: null, E: 0, F: 0, conclude: 0, end: 0 };
      result.duration = 0;
      return result;
    }
    // A rotating grid needs a spare slot; a one-logo layout has no perimeter separate from its centre.
    const pinnedCount = hasPriority
      ? Math.min(ordered.filter(b => anchorSet.has(b.id) || priorities.get(b.id) > 0).length, N > target ? Math.max(1, target - 1, anchorSet.size) : target)
      : 0;
    const pinned = new Set(ordered.slice(0, pinnedCount).map(b => b.id));
    // reveal waves
    let sizes = [];
    if (o.waves?.length) sizes = o.waves.map(n => Math.min(target, Math.max(1, Math.round(n))));
    else {
      let s = Math.min(target, Math.max(anchorSet.size, mode.recognition));
      sizes.push(s);
      while (s < target) {
        s = Math.min(target, Math.max(s + 1, Math.round(s * (o.growth || mode.growth))));
        sizes.push(s);
      }
    }
    sizes = [...new Set(sizes)].sort((a, b) => a - b);
    if (sizes[sizes.length - 1] !== target) sizes.push(target);
    const rep = { ...ordered[0], aspect: median(ordered.map(b => b.aspect)) };
    const curGrid = gridFor(target, cap.cell, rep, o, f.content);
    const lastArea = opticalArea(ordered.slice(0, target), curGrid, o);
    const steps = result.steps;
    let t = 0;
    let cur = new Map(); // id -> rect
    const push = (phase, items, extra) => {
      let end = 0;
      for (const it of items.values()) end = Math.max(end, itemEnd(it));
      const step = { phase, t0: t, t1: t + end + (extra || 0), items };
      steps.push(step);
      t = step.t1;
      return step;
    };
    const centre = { x: f.content.x + f.content.w / 2, y: f.content.y + f.content.h / 2 };
    const entranceDelays = (ids, rects, rand) => {
      const keys = new Map();
      for (const id of ids) {
        const r = rects.get(id);
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        keys.set(id, o.entrance === "rows" ? r.cell.row * 1000 + r.cell.col : o.entrance === "scatter" ? rand() : Math.hypot(cx - centre.x, (cy - centre.y) * 1.6));
      }
      return orderDelays(keys, T.waveSpread, T.stagger);
    };
    const rand = rng(o.seed);
    const stay = m => new Map([...m].map(([id, r]) => [id, { kind: "stay", to: r }]));
    // Reveal waves fill one fixed grid; existing logos never move or resize.
    let shown = 0;
    sizes.forEach((k, w) => {
      const fresh = ordered.slice(shown, k);
      const rects = new Map(fresh.map((b, i) => [b.id, rectAt(b, curGrid.cells[shown + i], sizeIn(b, curGrid, lastArea, o))]));
      const delays = entranceDelays([...rects.keys()], rects, rand);
      const items = stay(cur);
      for (const [id, to] of rects) {
        items.set(id, { kind: "enter", to, delay: delays.get(id), dur: T.fade });
        cur.set(id, to);
      }
      shown = k;
      if (w === 0) result.marks.A = t;
      if (w === 1) result.marks.B = t;
      const hold = Math.max(T.holdMin, T.hold * Math.pow(T.accelerate, w));
      push(w === 0 ? "A" : "B", items, hold);
    });
    if (result.marks.B == null) result.marks.B = result.marks.A;
    // Phase C: saturation (more brands than fit).
    const queue = ordered.slice(target);
    result.marks.C = null;
    result.marks.D = null;

    if (queue.length) {
      result.marks.C = t;
      push("C", stay(cur), T.saturate);
      result.marks.D = t;

      // Phase D: throughput — rotate groups of cells, never increasing density
      const slotOf = new Map(); // cell index -> id
      for (const [id, r] of cur) slotOf.set(curGrid.cells.indexOf(r.cell), id);
      const edge = hasPriority ? perimeter(curGrid.cells) : null;
      const free = [...slotOf].filter(([i, id]) => !anchorSet.has(id) && !pinned.has(id) && (!edge || edge.has(curGrid.cells[i]))).map(([i]) => i);
      const groups = rotationGroups(free, curGrid, o.rotation === "auto" ? mode.rotation : o.rotation, rng(o.seed + 7));
      const G = groups.length;
      // turnover accelerates: exposure and swap times shrink per wave down to exposureMin (recognition floor)
      let exp = T.exposure;
      const expMin = Math.min(T.exposure, T.exposureMin ?? T.exposure);
      const swapK = () => Math.max(0.5, exp / T.exposure);
      const swapTimeOf = () => (T.swapOut + T.swapIn + T.waveSpread * 0.5) * swapK();
      const minEveryOf = () => Math.max(0.35, (exp + swapTimeOf()) / Math.max(1, G));
      const explicitOverlap = T.overlap && T.rotateEvery > 0;
      let every = explicitOverlap ? Math.max(OVERLAP_EVERY_MIN, T.rotateEvery) : Math.max(minEveryOf(), T.rotateEvery ?? 1.6);
      let gi = 0;
      // when each visible logo became fully visible (expansion entrants included), so no rotation cuts its exposure
      const fullAt = new Map();
      for (const st of steps) for (const [id, it] of st.items) if (it.kind === "enter") fullAt.set(id, st.t0 + (it.delay || 0) + (it.dur || 0));
      const budget = T.throughput === "auto" || T.throughput == null ? (T.throughputMax ?? 180) : T.throughput;
      const tEnd = t + budget;
      let running = [];
      // Rebase unfinished swaps to each step's clock, including enters whose stagger has not started yet.
      const carry = items => {
        running = running.filter(r => r.end > t);
        for (const r of running) items.set(r.id, { ...r.it, delay: r.start - t });
        return items;
      };
      const holdUntil = until => {
        steps.push({ phase: "D", t0: t, t1: until, items: carry(stay(cur)) });
        t = until;
      };
      // If no rotatable slot remains, the queue stays unshown.
      while (G && queue.length && t < tEnd) {
        const group = groups[gi % G];
        gi++;
        const ready = Math.max(0, ...group.map(i => (fullAt.get(slotOf.get(i)) ?? 0) + exp));
        // A group that is not ready before the budget ends never starts.
        if (ready >= tEnd) break;
        if (ready > t + EPS) {
          if (T.overlap) holdUntil(ready);
          else push("D", stay(cur), ready - t);
        }
        const items = new Map();
        for (const [i, id] of slotOf) {
          if (!group.includes(i)) items.set(id, { kind: "stay", to: cur.get(id) });
        }
        if (T.overlap) carry(items);
        const started = [];
        const keys = new Map(group.map(i => [i, groupKey(curGrid.cells[i], o.rotation === "auto" ? mode.rotation : o.rotation)]));
        const order = [...keys.keys()].sort((a, b) => keys.get(a) - keys.get(b) || a - b);
        const k = swapK();
        const stag = order.length > 1 ? Math.min(T.stagger * 0.6, (T.waveSpread * 0.5) / (order.length - 1)) * k : 0;
        order.forEach((i, n) => {
          if (!queue.length) {
            items.set(slotOf.get(i), { kind: "stay", to: cur.get(slotOf.get(i)) });
            return;
          }
          const oldId = slotOf.get(i);
          const nb = queue.shift();
          const oldR = cur.get(oldId);
          const nr = rectAt(nb, curGrid.cells[i], sizeIn(nb, curGrid, lastArea, o));
          const d = n * stag;
          items.set(oldId, { kind: "exit", from: oldR, delay: d, dur: T.swapOut * k });
          items.set(nb.id, { kind: "enter", to: nr, delay: d + T.swapOut * k + 0.05, dur: T.swapIn * k });
          if (T.overlap) started.push(oldId, nb.id);
          cur.delete(oldId);
          cur.set(nb.id, nr);
          slotOf.set(i, nb.id);
        });
        const step = push("D", items, 0);
        for (const [id, it] of items) if (it.kind === "enter") fullAt.set(id, Math.max(fullAt.get(id) ?? 0, step.t0 + it.delay + it.dur));
        if (T.overlap) {
          for (const id of started) {
            const it = items.get(id),
              start = step.t0 + it.delay;
            running.push({ id, it, start, end: start + it.dur });
          }
          step.t1 = step.t0 + every;
        } else step.t1 = Math.max(step.t1, step.t0 + every);
        t = step.t1;
        exp = Math.max(expMin, exp * T.rotateAccelerate);
        every = Math.max(explicitOverlap ? OVERLAP_EVERY_MIN : minEveryOf(), every * T.rotateAccelerate);
      }
      // let every visible throughput entrant (not only the last wave) reach its exposure before anything else changes
      const needed = Math.max(0, ...[...cur.keys()].filter(id => fullAt.has(id)).map(id => fullAt.get(id) + exp)) - t;
      if (T.overlap) {
        const tail = Math.max(t + needed, ...running.map(r => r.end));
        if (tail > t) holdUntil(tail);
      } else if (needed > 0) push("D", stay(cur), needed);
      if (queue.length)
        notes.push(G ? `${queue.length} brand(s) not shown within the ${budget}s throughput budget` : `${queue.length} brand(s) not shown: ${hasPriority ? "no unpinned perimeter slot, so nothing rotates" : "anchors occupy every visible slot, so nothing rotates"}`);
      // Phase E prep: optionally return to the lead brands. Visible lead brands (anchors included) keep their cells;
      // missing ones replace the non-lead occupants, centre-out
      if (o.final === "prominent") {
        const lead = ordered.slice(0, target);
        const leadIds = new Set(lead.map(b => b.id));
        const missing = lead.filter(b => !cur.has(b.id));
        const want = new Map();
        const items = new Map();
        let n = 0;
        for (const [i, id] of [...slotOf].sort((a, b) => curGrid.cells[a[0]].d - curGrid.cells[b[0]].d || a[0] - b[0])) {
          if (leadIds.has(id) || !missing.length) {
            items.set(id, { kind: "stay", to: cur.get(id) });
            want.set(id, cur.get(id));
            continue;
          }
          const nb = missing.shift();
          const nr = rectAt(nb, curGrid.cells[i], sizeIn(nb, curGrid, lastArea, o));
          const d = n++ * Math.min(T.stagger * 0.5, 0.02);
          items.set(id, { kind: "exit", from: cur.get(id), delay: d, dur: T.swapOut });
          items.set(nb.id, { kind: "enter", to: nr, delay: d + T.swapOut + 0.05, dur: T.swapIn });
          want.set(nb.id, nr);
        }
        push("D", items, 0.2);
        cur = want;
      }
    }
    // Phase E: final reveal (stable representative composition).
    result.marks.E = t;
    push("E", stay(cur), T.final);
    // Phase F: departure, then a short empty white beat
    result.marks.F = t;
    const exitItems = new Map();
    const keys = new Map();
    const order = new Map(ordered.map((b, i) => [b.id, i]));
    for (const [id, r] of cur) {
      const nx = (r.x + r.w / 2 - f.content.x) / f.content.w, ny = (r.y + r.h / 2 - f.content.y) / f.content.h;
      keys.set(id, exitKey(o.exit, nx, ny, order.get(id)));
    }
    const ed = orderDelays(keys, T.exitSpread, 0.08);
    for (const [id, from] of cur) exitItems.set(id, { kind: "exit", from, delay: ed.get(id), dur: T.exitFade });
    push("F", exitItems, 0);
    result.marks.conclude = t;
    push("F", new Map(), T.conclude);
    result.marks.end = t;
    result.duration = t;
    result.maxPresent = Math.max(...steps.map(s => s.items.size), 0);
    result.planMs = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
    return result;
  }

  const median = xs => {
    const s = xs.slice().sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)] : 1;
  };
  const groupKey = (cell, kind) => (kind === "rows" ? cell.col : kind === "columns" ? cell.row : cell.d);

  function perimeter(cells) {
    const rows = new Map(), cols = new Map();
    for (const { row, col } of cells) {
      const [left, right] = rows.get(row) || [col, col];
      const [top, bottom] = cols.get(col) || [row, row];
      rows.set(row, [Math.min(left, col), Math.max(right, col)]);
      cols.set(col, [Math.min(top, row), Math.max(bottom, row)]);
    }
    return new Set(cells.filter(({ row, col }) => rows.get(row).includes(col) || cols.get(col).includes(row)));
  }

  function rotationGroups(slots, g, kind, rand) {
    if (!ROTATIONS.includes(kind)) throw new Error(`BrandGrid: unknown rotation "${kind}" (${ROTATIONS.join(", ")})`);
    const by = fn => {
      const m = new Map();
      for (const i of slots) {
        const k = fn(g.cells[i]);
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(i);
      }
      return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(e => e[1]);
    };
    let groups;
    if (kind === "rows") groups = by(c => c.row);
    else if (kind === "columns") groups = by(c => c.col);
    else if (kind === "regions") {
      const rx = g.cols >= 4 ? 2 : 1, ry = g.rows >= 3 ? 2 : 1;
      groups = by(c => Math.floor((c.row * ry) / g.rows) * rx + Math.floor((c.col * rx) / g.cols));
      // alternate diagonally opposite regions so turnover sweeps the whole slide
      if (groups.length === 4) groups = [groups[0], groups[3], groups[1], groups[2]];
    } else {
      const size = kind === "scatter" ? Math.max(3, Math.ceil(slots.length / 10)) : Math.max(4, Math.ceil(slots.length / 4));
      const sh = shuffle(slots, rand);
      groups = [];
      for (let i = 0; i < sh.length; i += size) groups.push(sh.slice(i, i + size));
    }
    return groups.filter(x => x.length);
  }

  /** The frame at time t (seconds): present logos. Pure: the renderer and the validator share it. */
  function sample(p, t) {
    const steps = p.steps;
    const ease = easing(p.options.easing);
    let lo = 0, hi = steps.length - 1, idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (steps[mid].t0 <= t) (idx = mid), (lo = mid + 1);
      else hi = mid - 1;
    }
    const step = steps[Math.max(0, idx)];
    const logos = step && t >= 0 ? sampleStep(step, Math.min(t, step.t1) - step.t0, p.byId, ease) : [];
    const frame = { t, phase: phaseAt(p, t), logos };
    const c = p.options.counter, m = p.marks;
    if (c && t >= m.A && t < m.conclude) {
      const approximate = c.approximate && c.total >= 10;
      const magnitude = approximate ? 10 ** Math.floor(Math.log10(c.total)) : 1;
      const peak = Math.floor(c.total / magnitude) * magnitude;
      const end = Math.min(m.A + c.duration, m.E);
      const first = Math.min(1, peak);
      const value = t >= end ? peak : first + Math.floor((peak - first) * ((t - m.A) / (end - m.A)) ** 2);
      frame.counter = {
        text: `${value}${t >= end && approximate ? "+" : ""}`,
        label: c.label,
        opacity: t < m.F ? 1 : 1 - (t - m.F) / (m.conclude - m.F),
      };
    }
    return frame;
  }
  const phaseAt = (p, t) => {
    const m = p.marks;
    if (t >= m.F) return "F";
    if (t >= m.E) return "E";
    if (m.D != null && t >= m.D) return "D";
    if (m.C != null && t >= m.C) return "C";
    if (t >= m.B && m.B > m.A) return "B";
    return "A";
  };

  /**
   * Validate a plan: every sampled frame of every phase, plus exposure.
   * Mechanical checks only; legal permission and trademark authorization are listed under `review`.
   */
  function validate(p, resolved, options = {}) {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const o = p.options;
    const errors = [], warnings = [...(resolved?.warnings || [])];
    const seen = new Set();
    let frames = 0;
    const out = (ctx, code, id, detail) => {
      const k = `${code}|${id}|${ctx.phase}`;
      if (seen.has(k)) return;
      seen.add(k);
      errors.push({ code, id, phase: ctx.phase, t: +ctx.t.toFixed(3), detail });
    };
    const ease = easing(o.easing);
    // minima are stage pixels (o.stage, 1920x1080 by default); the runtime scales the stage to the viewport, so the
    // smallest compliant display scale is the largest minH / h over every sampled logo
    let minScale = 0, minScaleAt = null;
    for (const step of p.steps) {
      for (const u of stepTimes(step, options.samples || o.samples)) {
        frames++;
        const logos = sampleStep(step, u, p.byId, ease);
        const ids = new Set();
        for (const l of logos) {
          if (ids.has(l.id)) out({ phase: step.phase, t: step.t0 + u }, "duplicate", l.id, "logo shown twice at once");
          ids.add(l.id);
          const need = p.byId.get(l.id).minH / l.h;
          if (need > minScale) (minScale = need), (minScaleAt = l);
        }
        checkFrame(logos, p.byId, p.frame, out, { phase: step.phase, t: step.t0 + u });
      }
    }
    // exposure during throughput: each logo that leaves before the final reveal stays fully visible long enough
    if (p.marks.D != null) {
      const floorExp = Math.min(o.timing.exposure, o.timing.exposureMin ?? o.timing.exposure);
      const full = new Map(); // id -> [start, end]
      const dt = 0.05;
      for (let t = p.marks.A; t <= p.marks.E + EPS; t += dt) {
        const fr = sample(p, t);
        const now = new Set();
        for (const l of fr.logos)
          if (l.opacity >= 1) {
            now.add(l.id);
            const r = full.get(l.id);
            if (!r || r.closed) full.set(l.id, { start: t, end: t, closed: false, prev: r });
            else r.end = t;
          }
        for (const [id, r] of full) if (!r.closed && !now.has(id)) r.closed = true;
      }
      for (const [id, r] of full)
        if (r.closed && r.end - r.start + dt < floorExp - 0.1 && r.end < p.marks.E)
          warnings.push(`${id}: visible ${(r.end - r.start + dt).toFixed(2)}s during throughput, below the ${floorExp}s exposure floor`);
    }
    if (p.options.synthetic && !options.labelled && options.labelled !== undefined)
      errors.push({ code: "synthetic-label", id: "", phase: "", t: 0, detail: "synthetic brands need a visible synthetic-data label" });
    const ds = options.displayScale;
    if (ds != null && minScaleAt && ds < minScale - 1e-9) {
      const b = p.byId.get(minScaleAt.id), W = p.frame.W, H = p.frame.H;
      warnings.push(
        `display scale ${ds}: ${b.id} renders ${(minScaleAt.h * ds).toFixed(1)} CSS px tall, below its ${b.minH}px minimum; ` +
          `show the slide at a stage scale of at least ${minScale.toFixed(3)} (${Math.ceil(W * minScale)}x${Math.ceil(H * minScale)} px)`
      );
    }
    return {
      ok: errors.length === 0,
      compliance: o.compliance,
      notForPublicUse: o.compliance !== "strict",
      errors,
      warnings,
      minDisplayScale: minScale,
      excluded: resolved?.excluded || [],
      review: resolved?.review || [],
      notes: p.notes,
      stats: { frames, ms: Math.round(((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0) * 10) / 10 },
      scope: "mechanical brand constraints only; legal permission and trademark authorization need human review",
    };
  }

  // ---------- synthetic brands ----------
  // Fictional, clearly labelled demonstration brands (never real customers) with varied aspect ratios and constraints,
  // including some that forbid fading or movement so the fallbacks show up in the reference decks.
  const SYL = ["nor", "vex", "kal", "mo", "ra", "lu", "zen", "tri", "qua", "bel", "dor", "fin", "sa", "tel", "ix", "an", "ova", "pel", "ri", "gon", "cor", "vi", "mar", "ten", "ul", "sy", "lo", "ka", "bri", "ost"];
  const PALETTE = ["#0969DA", "#8250DF", "#BF3989", "#1A7F37", "#9A6700", "#CF222E", "#1F2328", "#0550AE", "#6639BA", "#953800", "#116329", "#57606A"];
  function synthetic(n, options = {}) {
    const rand = rng(options.seed ?? 42);
    const names = new Set();
    const out = [];
    for (let i = 0; i < n; i++) {
      let name;
      do {
        const k = 2 + Math.floor(rand() * 2);
        name = Array.from({ length: k }, () => SYL[Math.floor(rand() * SYL.length)]).join("");
        name = name[0].toUpperCase() + name.slice(1);
      } while (names.has(name) || name.length > 8);
      names.add(name);
      const color = PALETTE[Math.floor(rand() * PALETTE.length)];
      const shape = Math.floor(rand() * 6);
      const kind = rand() < 0.55 ? "mark" : rand() < 0.6 ? "duo" : "trio";
      const second = Math.floor(rand() * 6);
      const mark = (x, y, s, k = shape) => {
        const c = s / 2;
        switch (k) {
          case 0: return `<circle cx="${x + c}" cy="${y + c}" r="${c}"/>`;
          case 1: return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.22}"/>`;
          case 2: return `<path d="M${x + c} ${y}L${x + s} ${y + s}H${x}Z"/>`;
          case 3: return `<path d="M${x + c} ${y}L${x + s} ${y + c}L${x + c} ${y + s}L${x} ${y + c}Z"/>`;
          case 4: return `<circle cx="${x + c}" cy="${y + c}" r="${c}"/><circle cx="${x + c}" cy="${y + c}" r="${c * 0.45}" fill="#fff"/>`;
          default: return `<path d="M${x + s * 0.25} ${y}H${x + s * 0.75}L${x + s} ${y + c}L${x + s * 0.75} ${y + s}H${x + s * 0.25}L${x} ${y + c}Z"/>`;
        }
      };
      // Mark-only art (no text): a single shape, an overlapping duo or a row of three, so aspects still vary.
      let vw, vh, body;
      if (kind === "mark") (vw = 100), (vh = 100), (body = mark(0, 0, 100));
      else if (kind === "duo") (vw = 160), (vh = 100), (body = mark(0, 0, 100) + `<g fill-opacity="0.55">${mark(60, 0, 100, second)}</g>`);
      else (vw = 248), (vh = 80), (body = mark(0, 0, 80) + mark(84, 0, 80, second) + mark(168, 0, 80));
      const id = `synthetic-${String(i + 1).padStart(4, "0")}-${name.toLowerCase()}`;
      const r = rand();
      const transforms = { status: "verified", scale: "allowed", move: "allowed", opacity: "allowed", clip: "prohibited", rotate: "prohibited", recolor: "prohibited", effects: "prohibited" };
      if (r < 0.08) transforms.opacity = "prohibited";
      else if (r < 0.16) transforms.move = "prohibited";
      const minH = kind === "mark" ? 40 : kind === "duo" ? 36 : 32;
      const ratio = [0.25, 0.33, 0.5][Math.floor(rand() * 3)];
      out.push({
        id,
        name: `${name} (synthetic)`,
        aspect: vw / vh,
        fill: color,
        synthetic: true,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="100%" height="100%" fill="${color}" aria-hidden="true">${body}</svg>`,
        meta: {
          id,
          name,
          status: "verified",
          variants: [
            {
              id: "primary",
              asset: { kind: "local" },
              approved: "verified",
              background: "verified",
              colors: { status: "verified", fills: [color] },
              aspect: vw / vh,
              minSize: { status: "verified", heightPx: minH },
              clearSpace: { status: "verified", ratio, basis: "height" },
              transforms,
            },
          ],
          usage: { status: "verified", commercialUse: "allowed", customerShowcase: "allowed", endorsement: "allowed" },
          issues: [],
        },
      });
    }
    return out;
  }

  // ---------- font ----------
  const fontLoads = new Map();
  /** Lazy-load the upstream glyph font once per URL (FontFace); resolves true when usable. */
  function loadFont(url, family = "CracktroSimpleIcons") {
    if (!url || typeof FontFace === "undefined" || typeof document === "undefined") return Promise.resolve(false);
    if (!fontLoads.has(url))
      fontLoads.set(
        url,
        new FontFace(family, `url(${JSON.stringify(url)}) format("woff2")`, { display: "block" })
          .load()
          .then(face => (document.fonts.add(face), true))
          .catch(err => (console.warn("BrandGrid: font %s failed to load", url, err), false))
      );
    return fontLoads.get(url);
  }

  // ---------- slide ----------
  const CSS = `
  .slide.bgd { background: #fff !important; color: #1f2328; color-scheme: light; overflow: hidden; }
  .slide.bgd.active, .slide.bgd.leaving { filter: none; }
  .slide.bgd:is(.up-in, .down-in, .leaving) { animation: none; }
  .slide.bgd.fadeout { opacity: 1; }
  .slide.bgd:is(.fadeout, .leaving) { z-index: 3; background: transparent !important; }
  .slide.bgd:is(.fadeout, .leaving) :is(.bgd-l, .bgd-counter) { opacity: 0 !important; transition: opacity .45s ease-in; }
  .slide.bgd:is(.fadeout, .leaving) :is(.bgd-l.nf, .bgd-tag) { visibility: hidden !important; transition: none; }
  @media (prefers-reduced-motion: reduce) { .slide.bgd:is(.fadeout, .leaving) .bgd-field { animation: none; visibility: hidden; } }
  .bgd-title { position: absolute; left: var(--bgd-m); right: var(--bgd-m); top: calc(var(--bgd-m) * .5); height: var(--bgd-tb); display: flex;
    flex-direction: column; justify-content: center; align-items: center; text-align: center; margin: 0; }
  .bgd-title h2 { margin: 0; font: 700 64px/1.1 var(--display, var(--sans, sans-serif)); letter-spacing: -.01em; color: #1f2328; }
  .bgd-title p { margin: 10px 0 0; font: 400 30px/1.3 var(--sans, sans-serif); color: #59636e; }
  .bgd-field { position: absolute; inset: 0; contain: strict; }
  .bgd-l { position: absolute; left: 0; top: 0; transform-origin: 0 0; opacity: 0; visibility: hidden; }
  .bgd-l > * { display: block; width: 100%; height: 100%; }
  .bgd-counter { position: absolute; display: grid; place-content: center; container-type: size;
    overflow: hidden; text-align: center; pointer-events: none; }
  .bgd-counter[hidden] { display: none; }
  .bgd-counter-value { font: 800 min(63cqh, var(--bgd-value-width))/1 var(--display, sans-serif); font-variant-numeric: tabular-nums; }
  .bgd-counter-label { margin-top: 3cqh; font: 600 min(10cqh, 5cqw)/1.2 var(--mono, monospace); text-transform: uppercase; color: #59636e; overflow-wrap: anywhere; }
  .bgd-l img { object-fit: fill; }
  .bgd-wait .bgd-l.g { visibility: hidden !important; }
  .bgd-tag { position: absolute; right: 28px; bottom: 18px; font: 500 20px/1 var(--mono, monospace); color: #59636e; background: #f6f8fa;
    border: 1px solid #d1d9e0; border-radius: 6px; padding: 6px 10px; }
  .bgd-tag.draft { right: auto; left: 28px; color: #9a6700; border-color: #d4a72c; background: #fff8c5; }
  .bgd-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }`;

  function ensureCss() {
    if (typeof document === "undefined" || document.getElementById("bgd-css")) return;
    const s = document.createElement("style");
    s.id = "bgd-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /**
   * A Cracktro slide object. config: { brands, catalog | upstream/local/registry, title, subtitle, fontUrl,
   * syntheticLabel, onRender(t, plan), ...layout and choreography options }. onRender runs once per rendered timeline
   * time in seconds, e.g. to drive an overlay in the `reserve` rect. Returns the slide plus `plan` and a lazy `report`.
   */
  function slide(config) {
    const cat = config.catalog || catalog({ upstream: config.upstream, local: config.local, registry: config.registry });
    const opts = { ...config, title: !!(config.title || config.subtitle) };
    const resolved = resolve(config.brands, cat, opts);
    const p = plan(resolved.brands, opts);
    // validated on first read (authoring tools, tests): a long plan validates in about a second, so deck load does not wait for it
    let report = null;
    const o = p.options;
    const deck = root.CracktroDeck;
    const now = () => (deck?.now ? deck.now() : performance.now());
    const reduced = () => !!(deck?.reducedMotion ? deck.reducedMotion() : root.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const el = document.createElement("section");
    el.className = "slide bgd";
    el.style.setProperty("--bgd-m", o.margin + "px");
    el.style.setProperty("--bgd-tb", o.titleBand + "px");
    if (config.title || config.subtitle) {
      const t = document.createElement("header");
      t.className = "bgd-title";
      if (config.title) t.appendChild(Object.assign(document.createElement("h2"), { textContent: config.title }));
      if (config.subtitle) t.appendChild(Object.assign(document.createElement("p"), { textContent: config.subtitle }));
      el.appendChild(t);
    }
    const field = document.createElement("div");
    field.className = "bgd-field";
    field.setAttribute("role", "img");
    const names = resolved.brands.map(b => b.name);
    // every brand, not just those on stage at one instant: the logos themselves are aria-hidden while they rotate
    field.setAttribute("aria-label", `${names.length} logos${o.synthetic ? " (synthetic demonstration data)" : ""}: ${names.join(", ")}`);
    el.appendChild(field);
    let counter, counterValue;
    if (o.counter) {
      const { x, y, w, h } = p.frame.obstacles.find(ob => ob.kind === "reserve");
      counter = document.createElement("div");
      counter.className = "bgd-counter";
      counter.hidden = true;
      Object.assign(counter.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      const digits = String(o.counter.total).length + Number(o.counter.approximate && o.counter.total >= 10);
      counter.style.setProperty("--bgd-value-width", `${145 / digits}cqw`);
      counterValue = Object.assign(document.createElement("div"), { className: "bgd-counter-value" });
      counter.appendChild(counterValue);
      counter.appendChild(Object.assign(document.createElement("div"), { className: "bgd-counter-label", textContent: o.counter.label }));
      el.appendChild(counter);
    }
    // logos only by default: the synthetic-data label lives in the accessible name and notes unless asked on stage
    if (o.synthetic && config.syntheticLabel) el.appendChild(Object.assign(document.createElement("div"), { className: "bgd-tag", textContent: config.syntheticLabel }));
    if (o.compliance !== "internal" && (resolved.brands.some(b => b.draft) || o.compliance === "draft"))
      el.appendChild(Object.assign(document.createElement("div"), { className: "bgd-tag draft", textContent: "Draft: brand compliance not validated" }));
    const needsFont = resolved.brands.some(b => b.render.kind === "glyph");

    // slot pool: created on first entry, reused forever (no DOM growth across visits)
    const pool = [];
    const slotOf = new Map(); // id -> slot
    let built = false;
    const build = () => {
      if (built) return;
      built = true;
      ensureCss();
      for (let i = 0; i < (p.maxPresent || 0); i++) {
        const d = document.createElement("div");
        d.className = "bgd-l";
        field.appendChild(d);
        pool.push({ el: d, id: null, tf: "", op: "" });
      }
      if (needsFont) {
        field.classList.add("bgd-wait");
        loadFont(config.fontUrl, resolved.brands.find(b => b.render.kind === "glyph").render.family).then(ok => ok && field.classList.remove("bgd-wait"));
      }
    };
    // one data URL per SVG render (no blob URLs to revoke); a missing xmlns would stop the markup loading as an image
    const svgUrls = new WeakMap();
    const svgUrl = r => {
      let u = svgUrls.get(r);
      if (!u) {
        const m = String(r.markup).replace(/<svg\b(?![^>]*\sxmlns\s*=)/i, '<svg xmlns="http://www.w3.org/2000/svg"');
        svgUrls.set(r, (u = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(m)));
      }
      return u;
    };
    const assign = (s, b) => {
      s.id = b.id;
      const e = s.el;
      e.style.width = b.aspect * 100 + "px";
      e.style.height = "100px";
      e.classList.toggle("g", b.render.kind === "glyph");
      e.classList.toggle("nf", !b.allow.opacity);
      e.setAttribute("aria-hidden", "true");
      const r = b.render;
      if (r.kind === "svg" || r.kind === "img") {
        // third-party SVG renders through <img>, where scripts and event handlers never run (never as inline markup)
        e.innerHTML = "";
        const img = document.createElement("img");
        img.alt = "";
        img.decoding = "async";
        img.draggable = false;
        img.src = r.kind === "svg" ? svgUrl(r) : r.src;
        if (r.kind === "img")
          img.onload = () => {
            const a = img.naturalWidth / img.naturalHeight;
            if (img.naturalHeight && Math.abs(a - b.aspect) / b.aspect > 0.02) console.warn(`BrandGrid: ${b.id} artwork aspect ${a.toFixed(3)} differs from its declared ${b.aspect.toFixed(3)}`);
          };
        e.appendChild(img);
      } else {
        const [x0, y0, x1, y1] = r.box;
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", `${x0} ${-y1} ${x1 - x0} ${y1 - y0}`);
        svg.setAttribute("fill", b.fill);
        const text = document.createElementNS(ns, "text");
        text.setAttribute("x", "0");
        text.setAttribute("y", "0");
        text.setAttribute("font-size", r.upm);
        text.style.fontFamily = JSON.stringify(r.family);
        text.textContent = r.char;
        svg.appendChild(text);
        e.replaceChildren(svg);
      }
    };
    let lastT = NaN;
    const render = t => {
      if (t === lastT) return;
      lastT = t;
      config.onRender?.(t, p);
      const fr = sample(p, t);
      if (counter) {
        counter.hidden = !fr.counter;
        if (fr.counter) {
          if (counterValue.textContent !== fr.counter.text) counterValue.textContent = fr.counter.text;
          counter.style.opacity = String(fr.counter.opacity);
        }
      }
      const live = new Set();
      for (const l of fr.logos) live.add(l.id);
      for (const s of pool)
        if (s.id && !live.has(s.id)) {
          slotOf.delete(s.id);
          s.id = null;
          if (s.op !== "0") (s.el.style.opacity = "0"), (s.el.style.visibility = "hidden"), (s.op = "0");
        }
      for (const l of fr.logos) {
        let s = slotOf.get(l.id);
        if (!s) {
          s = pool.find(x => !x.id);
          if (!s) continue;
          assign(s, p.byId.get(l.id));
          slotOf.set(l.id, s);
          s.el.setAttribute("aria-label", p.byId.get(l.id).name);
        }
        const tf = `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) scale(${(l.h / 100).toFixed(4)})`;
        if (tf !== s.tf) (s.el.style.transform = tf), (s.tf = tf);
        const op = l.opacity >= 1 ? "1" : l.opacity.toFixed(3);
        if (op !== s.op) {
          if (s.op === "0" || s.op === "") s.el.style.visibility = "visible";
          s.el.style.opacity = op;
          s.op = op;
        }
      }
    };
    // state: origin is the slide-clock time (ms) of timeline 0; limit stops autoplay at the final reveal until Next
    let origin = 0, limit = p.marks.F, departing = false;
    const at = (local, t = now()) => {
      origin = t - local * 1000;
    };
    const local = t => Math.min(limit, Math.max(0, (t - origin) / 1000));
    const showFinal = () => {
      departing = false;
      limit = p.marks.F;
      at(p.marks.E + (p.marks.F - p.marks.E) * 0.999);
      render(p.marks.F - 1e-6);
    };
    const s = {
      el,
      plan: p,
      get report() {
        return (report ??= validate(p, resolved, { labelled: true }));
      },
      resolved,
      notes: config.notes,
      group: config.group,
      steps() {
        return [departing ? 2 : local(now()) >= p.marks.E ? 1 : 0, 2];
      },
      enter(dir) {
        build();
        lastT = NaN;
        departing = false;
        limit = p.marks.F;
        if (dir < 0 || reduced()) showFinal();
        else at(0);
      },
      tick(t) {
        if (reduced()) {
          if (!departing && lastT !== p.marks.F - 1e-6) showFinal();
          return;
        }
        render(local(t));
      },
      onNext() {
        const l = local(now());
        if (departing) return false;
        if (l < p.marks.E) {
          at(p.marks.E);
          return true;
        }
        departing = true;
        limit = p.marks.end;
        if (reduced()) render(p.marks.end);
        else at(p.marks.F);
        return true;
      },
      onPrev() {
        const l = local(now());
        if (departing) {
          showFinal();
          return true;
        }
        // replay from the start; with reduced motion or an empty plan there is nothing to replay, so Prev changes slide
        if (!reduced() && p.marks.E > 0 && (l >= p.marks.E || l > 0.6)) {
          lastT = NaN;
          at(0);
          return true;
        }
        return false;
      },
      /** ms until autoplay rests (at the final reveal, or the end of the departure): recordings wait for it before Next */
      remaining() {
        return reduced() ? 0 : Math.max(0, (limit - local(now())) * 1000);
      },
      still() {
        build();
        showFinal();
      },
      /** jump to a timeline time (seconds): previews, recordings and tests */
      seek(t) {
        build();
        departing = t >= p.marks.F;
        limit = departing ? p.marks.end : p.marks.F;
        at(Math.min(t, limit));
        render(Math.min(t, limit));
      },
    };
    return s;
  }

  /**
   * Band theme for Brand Grid rows, after the concept slides' conceptTheme (The factory mindset): a light, gridless,
   * glow-free band, but pure white so the whole viewport (letterbox included) is #FFFFFF. Give each Brand Grid slide
   * its own `group`, list it in `solo` (a header-less row) and set `themes[group] = CracktroBrandGrid.theme()`.
   * `fixed` keeps skins from recolouring the background or restoring its grid and glow; the background also snaps to
   * white instead of easing.
   */
  function theme(o = {}) {
    return {
      light: true,
      base: [255, 255, 255],
      pal: ["#000000", "#000000", "#000000", "#000000"],
      grid: [255, 255, 255, 0, 0],
      pattern: "none",
      glow: 0,
      drift: 0,
      ang: 0,
      cell: 32,
      accent: ["#0969da", "#0550ae", "#ddf4ff", "#0969da"],
      prog: [0],
      fixed: ["base", "pal", "grid", "pattern", "glow", "drift", "ang", "cell"],
      ...o,
    };
  }

  return {
    MODES,
    DEFAULTS,
    theme,
    ENTRANCES,
    ROTATIONS,
    EXITS,
    catalog,
    resolve,
    capacity,
    recommend,
    plan,
    sample,
    validate,
    synthetic,
    loadFont,
    slide,
    contrast,
    easing,
    _internal: { fitHeight, minBox, clearOf, gridFor, checkFrame },
  };
});
