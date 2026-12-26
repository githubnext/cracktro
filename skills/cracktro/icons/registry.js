// The same path model drives standalone diagrams, the deck DOM and canvas textures.
(function (create) {
  if (typeof module === "object" && module.exports) module.exports = create(require("./catalog.json"));
  else window.CracktroIconRegistry = (legacy, grids) => create(/* selected catalog */ null, legacy, grids);
})(function create({ icons, assets, sources }, legacy = {}, grids = {}) {
  const index = new Map();
  const entries = [...icons];
  for (const [id, paths] of Object.entries(legacy)) {
    assets[id] = { size: grids[id] || 24, layers: paths.map(d => ({ d, fill: "currentColor" })) };
    entries.push({ id, asset: id, description: id, aliases: [], keywords: ["legacy"] });
  }
  for (const item of entries) {
    if (!assets[item.asset]?.layers?.length) throw new Error(`Missing icon asset ${item.asset} for ${item.id}`);
    Object.freeze(item.aliases);
    Object.freeze(item.keywords);
    Object.freeze(item);
    for (const name of [item.id, ...item.aliases]) {
      if (index.has(name)) throw new Error(`Duplicate icon: ${name}`);
      index.set(name, item);
    }
  }
  const list = namespace => entries.filter(item => !namespace || item.id.startsWith(namespace + "."));
  const search = query => entries.filter(item =>
    [item.id, item.description, ...item.aliases, ...item.keywords].join(" ").toLowerCase().includes(query.toLowerCase()));
  const resolve = name => index.get(name) || null;
  function describe(name) {
    const item = resolve(name);
    if (item) return item;
    const matches = list(String(name).split(".")[0]);
    const options = matches.length ? matches : entries;
    throw new Error(`Unknown icon "${name}". Try ${options.slice(0, 8).map(i => i.id).join(", ")} or include its pack.`);
  }
  const badges = {
    running: ["#0969da", "M17 15L22 18L17 21Z"],
    pending: ["#645600", "M18 15V18L20 19"],
    success: ["#116329", "M15 18L17 20L21 16"],
    failure: ["#b4232a", "M16 16L20 20M16 20L20 16"],
    blocked: ["#953800", "M15 18H21"],
    skipped: ["#59636e", "M15 16L18 18L15 20M20 16V20"],
  };
  function model(name, { size = 24, mode = "branded", color = "currentColor", state, label } = {}) {
    const item = describe(name);
    if (!["symbolic", "branded", "spatial"].includes(mode))
      throw new Error(`Unsupported icon mode "${mode}": use symbolic, branded or spatial`);
    if (state != null && (typeof state !== "string" || !Object.hasOwn(badges, state)))
      throw new Error(`Unsupported icon state "${state}": use ${Object.keys(badges).join(", ")}`);
    if (!Number.isFinite(size) || size <= 0) throw new Error("Expected a positive icon size");
    if (typeof color !== "string" || !/^(?:#[\da-f]{3,8}|[a-z]+|var\(--[\w-]+\)|rgba?\([\d., %]+\))$/i.test(color))
      throw new Error("Expected a literal icon color or CSS variable");
    const key = mode === "symbolic" && item.fallback ? describe(item.fallback).asset : item.asset;
    const asset = assets[key], scale = (state ? 19 : 24) / asset.size;
    const paint = value => value === "currentColor" ? color : value;
    const paths = asset.layers.map(layer => {
      const [s, x, y] = layer.transform || [1, 0, 0];
      return { d: layer.d, fill: paint(layer.fill) || "none",
        transform: [s * scale, 0, 0, s * scale, x * scale, y * scale],
        ...(layer.rule && { "fill-rule": layer.rule }),
        ...(layer.stroke && { stroke: paint(layer.stroke), "stroke-width": layer.width,
          "stroke-linecap": "round", "stroke-linejoin": "round" }) };
    });
    if (state) {
      const [fill, d] = badges[state];
      paths.push({ d: "M23.5 18a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0", fill, stroke: "#fff", "stroke-width": 1 },
        { d, stroke: "#fff", "stroke-width": 1.6, "stroke-linecap": "round", fill: "none" });
    }
    return { size, paths, source: key.split(":")[0], label: label === "" ? "" : (label ?? item.description) + (state ? `: ${state}` : "") };
  }
  function tree(name, options) {
    const { size, paths, label, source } = model(name, options);
    return ["svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: size, height: size,
      ...(Object.hasOwn(sources, source) && { "data-icon-source": source }),
      ...(label === "" ? { "aria-hidden": "true" } : { role: "img", "aria-label": label }) },
      ...paths.map(({ transform, ...attrs }) => ["path", { ...attrs, ...(transform && { transform: `matrix(${transform.join(" ")})` }) }])];
  }
  function element([tag, attrs, ...children]) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    for (const child of children) el.appendChild(element(child));
    return el;
  }
  function svg(name, options) {
    const el = element(tree(name, options));
    if (options?.state === "running" && !window.CracktroDeck?.reducedMotion() &&
        !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
      el.lastChild.animate?.([{ opacity: 1 }, { opacity: .45 }, { opacity: 1 }], { duration: 1100, iterations: 2 });
    return el;
  }
  const cache = new Map();
  function draw(ctx, name, x, y, size, options = {}) {
    const { paths } = model(name, { ...options, color: options.color ?? ctx.fillStyle, size });
    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.scale(size / 24, size / 24);
      for (const attrs of paths) {
        if (!cache.has(attrs.d)) cache.set(attrs.d, new Path2D(attrs.d));
        const path = cache.get(attrs.d);
        ctx.save();
        if (attrs.transform) ctx.transform(...attrs.transform);
        if (attrs.fill !== "none") {
          ctx.fillStyle = attrs.fill;
          ctx.fill(path, attrs["fill-rule"] || "nonzero");
        }
        if (attrs.stroke) {
          ctx.strokeStyle = attrs.stroke;
          ctx.lineWidth = attrs["stroke-width"];
          ctx.lineCap = ctx.lineJoin = "round";
          ctx.stroke(path);
        }
        ctx.restore();
      }
    } finally { ctx.restore(); }
  }
  function notices(collections) {
    return [...new Set(collections)].filter(key => Object.hasOwn(sources, key)).map(key => {
      const { author, url, license, notice } = sources[key];
      return `${key}: ${author} (${license})\n${url}\n${notice || ""}`;
    }).join("\n\n");
  }
  return Object.freeze({ resolve, describe, list, search, tree, svg, draw, notices,
    paths: name => assets[describe(name).asset].layers.map(layer => layer.d) });
});
