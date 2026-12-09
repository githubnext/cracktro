// Built-in UAS explorer modules: composable timeline tracks and the views that consume the shared replay state.
// Every module is registered through CracktroUASExplorer.register(); none is known to the explorer core or the
// replay engine, so a new module is one more register() call (see ../uas-explorer.md, "Writing a module").
// Load order: sim.js, uas.js, uas-explorer.js, then this file. Node: require("./uas-modules.js").
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroUASModules = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  /** @type {any} */
  const X = typeof module === "object" && module.exports ? require("./uas-explorer.js") : root.CracktroUASExplorer;
  if (!X) throw new Error("engine/uas-modules.js needs engine/uas-explorer.js (window.CracktroUASExplorer) loaded first");
  const { esc, fmt, clamp, scale, shape, detailed, playhead, prov, ref, itemRef, treemap, packRows, PALETTE } = X;

  // ---------- shared drawing helpers ----------
  const GUTTER = 150; // lane label column in timeline-like views
  const cap = (/** @type {any} */ S, /** @type {string} */ id) => (S?.capabilities || []).find((/** @type {any} */ c) => c.id === id);
  const supported = (/** @type {any} */ S, /** @type {string[]} */ ids) => ids.some(id => cap(S, id)?.supported);
  /** available(): true when any listed capability is supported by the recording, else the reason shown to the audience. */
  const needs = (/** @type {string[]} */ ...ids) => (/** @type {any} */ S) => supported(S, ids) || `Not in this recording: ${ids.map(id => cap(S, id)?.label || id).join(" or ")}.`;
  const n = (/** @type {any} */ v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const sum = (/** @type {any[]} */ xs, /** @type {(x: any) => any} */ f) => xs.reduce((a, x) => a + (n(f(x)) || 0), 0);
  const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
  /** An inspectable mark: roving-focus item in a lane (Enter inspects; arrows move). */
  const item = (/** @type {string} */ r, /** @type {string} */ label, /** @type {string} */ inner, extra = "") =>
    r ? `<g data-ref="${esc(r)}" tabindex="-1" role="button" aria-label="${esc(label)}"${extra}>${inner}<title>${esc(label)}</title></g>` : `<g${extra}>${inner}<title>${esc(label)}</title></g>`;
  const glyphAt = (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ fill, cls = "") =>
    `<path class="${cls}" d="${shape(kind, r)}" transform="translate(${r1(x)} ${r1(y)})" fill="${kind === "cross" ? "none" : fill}" stroke="${kind === "cross" ? fill : "rgba(0,0,0,.55)"}" stroke-width="${kind === "cross" ? 2.5 : 1}"/>`;
  /** Hollow, dotted mark: the observation exists but the measured value is unavailable. */
  const missingAt = (/** @type {number} */ x, /** @type {number} */ y, r = 4) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="none" stroke="currentColor" stroke-dasharray="2 2" opacity=".7"/>`;
  const svgOpen = (/** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ label) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="group" aria-label="${esc(label)}">`;
  const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200].map(s => s * 1000);
  /** Time ticks for [a, b] across [x0, x1]; labels are recording clock time. */
  function axis(/** @type {any} */ ctx, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y, /** @type {number} */ h) {
    const [a, b] = ctx.range, x = scale([a, b], [x0, x1]);
    const want = Math.max(2, Math.floor((x1 - x0) / 110));
    const step = STEPS.find(s => (b - a) / s <= want) || STEPS[STEPS.length - 1];
    let out = "";
    for (let t = Math.ceil(a / step) * step; t <= b; t += step) {
      const px = r1(x(t));
      out += `<line x1="${px}" x2="${px}" y1="${y}" y2="${y + h}" stroke="currentColor" opacity=".12"/><text class="dim mono" x="${px + 3}" y="${y + 12}">${b - a < 20e3 ? `${(t / 1000).toFixed(1)}s` : fmt.clock(t)}</text>`;
    }
    return out;
  }
  /** Aggregated bins: hatched bars (never confused with individual observations); click zooms into the bin. */
  function binBars(/** @type {any[]} */ bins, /** @type {(t: number) => number} */ x, /** @type {number} */ y, /** @type {number} */ h, /** @type {(b: any) => number} */ val, /** @type {string} */ unit) {
    const max = Math.max(1e-9, ...bins.map(val));
    return bins.filter(b => val(b) > 0).map(b => {
      const v = val(b), bh = Math.max(2, (v / max) * (h - 4)), x0 = x(b.t0), w = Math.max(1.5, x(b.t1) - x0 - 1);
      return `<rect class="agg" x="${r1(x0)}" y="${r1(y + h - bh)}" width="${r1(w)}" height="${r1(bh)}" data-zoom="${Math.floor(b.t0)},${Math.ceil(b.t1)}"><title>${esc(`Aggregated ${fmt.clock(b.t0)}–${fmt.clock(b.t1)}: ${b.count} item(s), ${unit === "count" ? `${b.count}` : unit(v)}. Click to zoom in.`)}</title></rect>`;
    }).join("");
  }
  /** Common query pair for a lane: individual items (significance-limited) and density bins over the visible range. */
  function laneQueries(/** @type {any} */ ctx, /** @type {string} */ from, /** @type {any} */ where = {}, /** @type {any} */ measures = undefined, cumulative = false) {
    const w = ctx.where(from, where);
    return {
      items: { from, where: w, range: ctx.range, items: { limit: ctx.budget } },
      bins: { from, where: w, range: ctx.range, bins: { n: ctx.binsN, cumulative }, measures, items: false },
    };
  }
  const topSig = (/** @type {any[]} */ xs, /** @type {number} */ k) => [...xs].sort((a, b) => (b.sig || 0) - (a.sig || 0)).slice(0, k);
  /** Text for a track whose data could not be queried. */
  const errText = (/** @type {any} */ data) => Object.values(data || {}).find((/** @type {any} */ r) => r?.error)?.error;

  /**
   * Track factory. Most tracks are "which items of one collection matter, and how is one drawn":
   * spec = { id, label, glyph, from, where(ctx), categories, fields, value?(x) (bars), unit?(v), measure?, mark(x, ctx) ->
   * { kind, fill, r?, label }, interval? (draw t..t1), describe(res, ctx), zoom, missing, available, ... }.
   * Individual marks when the visible items fit the budget; otherwise hatched density/measure bins plus the most
   * significant individual observations, so aggregation never hides the outliers the story is about.
   */
  function track(/** @type {any} */ spec) {
    const m = {
      kind: "track",
      representations: spec.representations || [spec.value ? "bars" : spec.interval ? "intervals" : "marks", "density bins"],
      interactions: spec.interactions || ["inspect", "zoom to bin", "keyboard lane navigation"],
      lifecycle: "stateless: renders SVG strings; no timers, listeners or workers",
      zoom: spec.zoom || { run: "density bins + top outliers", phase: "density bins + top outliers", turn: "individual marks when they fit", event: "individual marks" },
      missing: spec.missing || "Hidden with a reason when the recording lacks the category; hollow dotted marks where a value is unavailable.",
      ...spec,
      query: spec.query || ((/** @type {any} */ ctx) => laneQueries(ctx, spec.from, spec.where ? spec.where(ctx) : {}, spec.measure ? { v: spec.measure } : undefined)),
      lane(/** @type {any} */ data, /** @type {any} */ ctx, /** @type {any} */ box) {
        const res = data.items || { total: 0, items: [] }, bins = data.bins?.bins || [];
        const x = scale(ctx.range, [box.x0, box.x1]), y = box.y + 18, h = box.h - 22;
        const indiv = detailed(res, ctx);
        let body = "";
        if (!indiv) body += binBars(bins, x, y, h, spec.measure ? (b => b.measures.v?.value || 0) : (b => b.count), spec.measure ? spec.unit || String : "count");
        const items = indiv ? res.items : topSig(res.items || [], Math.min(12, Math.round(ctx.budget / 8)));
        const vmax = spec.value ? Math.max(1e-9, ...items.map((/** @type {any} */ i) => n(spec.value(i)) || 0)) : 1;
        const span = (/** @type {any} */ i) => { const a = i.t0 ?? i.t ?? i.start ?? 0; return [a, Math.max(a, i.t1 ?? (i.t0 != null ? i.t : null) ?? i.end ?? a)]; };
        const rows = spec.interval && (box.expanded || spec.from === "sessions") ? packRows(items.map((/** @type {any} */ i) => { const [a, b] = span(i); return { a, b }; }), box.expanded ? 8 : 4) : null;
        items.forEach((/** @type {any} */ it, /** @type {number} */ k) => {
          const mk = spec.mark(it, ctx), r = itemRef(spec.from, it), [ta, tb] = span(it), px = x(spec.interval ? ta : it.t ?? ta);
          let inner;
          if (spec.interval) {
            const rh = rows ? Math.max(4, h / rows.count - 2) : Math.min(14, h);
            const ry = rows ? y + rows.rows[k] * (rh + 2) : y + (h - rh) / 2;
            const w = Math.max(3, x(tb) - px);
            inner = `<rect x="${r1(px)}" y="${r1(ry)}" width="${r1(w)}" height="${r1(rh)}" rx="2" fill="${mk.fill}" ${mk.dash ? 'stroke-dasharray="3 2" stroke="currentColor" fill-opacity=".35"' : 'stroke="rgba(0,0,0,.4)"'}/>${mk.kind && mk.kind !== "bar" ? glyphAt(mk.kind, px, ry + rh / 2, 4, "currentColor") : ""}`;
          } else if (spec.value) {
            const v = n(spec.value(it));
            inner = v == null ? missingAt(px, y + h - 5) : `<rect x="${r1(px - 2)}" y="${r1(y + h - Math.max(2, (v / vmax) * h))}" width="4" height="${r1(Math.max(2, (v / vmax) * h))}" fill="${mk.fill}" stroke="rgba(0,0,0,.4)" stroke-width=".5"/>${mk.kind ? glyphAt(mk.kind, px, y + h - Math.max(2, (v / vmax) * h) - 6, 4, mk.fill) : ""}`;
          } else inner = glyphAt(mk.kind || "circle", px, y + h / 2, mk.r || 6, mk.fill);
          body += item(r, mk.label, inner, it.flag ? ' data-flag="1"' : "");
        });
        const desc = m.describe(data, ctx);
        return `<g data-lane="${esc(spec.id)}" tabindex="0" role="group" aria-label="${esc(`${spec.label}: ${desc}`)}"><rect class="lane-bg" data-brush x="0" y="${box.y}" width="${box.x1}" height="${box.h}" fill="transparent"/>`
          + `<line x1="0" x2="${box.x1}" y1="${box.y + box.h}" y2="${box.y + box.h}" stroke="currentColor" opacity=".1"/>`
          + `<text x="4" y="${box.y + 15}">${esc(spec.glyph || "")} ${esc(spec.label)}</text><text class="dim mono" x="4" y="${box.y + 30}">${indiv ? `${res.total} shown` : `${res.total} · binned`}</text>${body}</g>`;
      },
      render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
        const w = ctx.width, h = 120;
        el.innerHTML = `${svgOpen(w, h, spec.label)}${axis(ctx, GUTTER, w - 8, 0, h)}${m.lane(data, ctx, { x0: GUTTER, x1: w - 8, y: 0, h, expanded: true })}${playhead(ctx, GUTTER, w - 8, 0, h)}</svg>`;
      },
      describe(/** @type {any} */ data, /** @type {any} */ ctx) {
        const e = errText(data);
        if (e) return `could not query: ${e}`;
        const res = data.items || { total: 0, items: [] };
        return spec.describe(res, ctx, data);
      },
    };
    return m;
  }

  // ---------- timeline tracks ----------
  const BAD = "var(--uas-bad)", OK = "var(--uas-ok)", WARN = "var(--uas-warn)", HI = "var(--uas-hi)", FAINT = "var(--uas-faint)";
  const tok = (/** @type {any} */ v) => (v == null ? "unavailable" : fmt.tok(v));
  const callLabel = (/** @type {any} */ c, /** @type {any} */ ctx) => `${c.model || "unknown model"} call #${c.index} in ${ctx.sessionLabel(c.session)} · in ${tok(c.tokens?.input)}, out ${tok(c.tokens?.output)}, cached ${tok(c.tokens?.cacheRead)}${c.tokens?.reasoning != null ? `, reasoning ${tok(c.tokens.reasoning)}` : ""} · ${c.latencyMs != null ? fmt.ms(c.latencyMs) : "latency unavailable"} · ${c.cost?.value != null ? `${fmt.aic(c.cost.value)} (${c.cost.kind})` : "cost unavailable"}`;
  const toolLabel = (/** @type {any} */ x, /** @type {any} */ ctx) => `${x.name}${x.server ? ` on ${x.server}` : ""} in ${ctx.sessionLabel(x.session)} · ${x.ok === false ? "failed" : x.ok ? "ok" : "outcome unknown"} · args ${x.args?.chars != null ? fmt.chars(x.args.chars) : "unavailable"}, result ${x.result?.chars != null ? fmt.chars(x.result.chars) : "unavailable"} · ${x.durationMs != null ? fmt.ms(x.durationMs) : "duration unavailable"}`;
  const biggest = (/** @type {any[]} */ xs, /** @type {(x: any) => any} */ f) => xs.reduce((a, x) => ((n(f(x)) || -1) > (n(f(a)) || -1) ? x : a), xs[0]);

  const TRACKS = [
    track({
      id: "sessions", label: "Agents & subagents", glyph: "⑂", from: "sessions", interval: true, defaultOn: true, weight: 1.4,
      categories: ["session", "delegation"], fields: ["sessions.start", "sessions.end", "sessions.parent", "sessions.model"],
      where: () => ({ kind: ["agent", "subagent"] }),
      zoom: { run: "lifetimes packed into concurrency rows", phase: "lifetimes", turn: "lifetimes", event: "lifetimes" },
      missing: "Sessions without a recorded end are drawn dashed (still open or truncated).",
      mark: (/** @type {any} */ s, /** @type {any} */ ctx) => ({ fill: s.model ? ctx.modelColor(s.model) : FAINT, dash: s.open, kind: s.kind === "subagent" ? "diamond" : "circle", label: `${s.kind} ${s.label} · ${fmt.clock(s.start)}–${s.open ? "open" : fmt.clock(s.end)} · ${s.model || "model unknown"} · ${s.metrics?.calls || 0} calls` }),
      describe: (/** @type {any} */ r) => `${r.total} agent session(s); ${r.items.filter((/** @type {any} */ s) => s.kind === "subagent").length} subagent(s) visible.`,
    }),
    track({
      id: "turns", label: "Turns & messages", glyph: "❝", from: "events", defaultOn: false,
      categories: ["turn"], fields: ["events.type", "events.t"], where: () => ({ cat: "turn" }), available: (/** @type {any} */ S) => (S?.categories || []).some((/** @type {any} */ c) => c.id === "turn" && c.count) || "No turn or message events in this recording.",
      mark: (/** @type {any} */ e, /** @type {any} */ ctx) => ({ kind: e.type.startsWith("user") ? "square" : "circle", fill: e.type.startsWith("user") ? HI : FAINT, r: 4, label: `${e.type} in ${ctx.sessionLabel(e.session)} at ${fmt.clock(e.t)}` }),
      describe: (/** @type {any} */ r) => `${r.total} turn and message event(s).`,
    }),
    track({
      id: "inference", label: "Inference calls", glyph: "◆", from: "calls", interval: true, defaultOn: true, weight: 1.2,
      categories: ["inference"], fields: ["calls.t0", "calls.t", "calls.model", "calls.cost"], available: needs("inference"),
      representations: ["latency intervals coloured and shaped by model", "density bins"],
      query: (/** @type {any} */ ctx) => laneQueries(ctx, "calls"),
      mark: (/** @type {any} */ c, /** @type {any} */ ctx) => ({ fill: ctx.modelColor(c.model), kind: c.flag ? "star" : ctx.modelShape(c.model), label: callLabel(c, ctx) }),
      describe: (/** @type {any} */ r, /** @type {any} */ ctx) => { const b = biggest(r.items, c => c.cost?.value); return `${r.total} inference call(s)${b?.cost?.value != null ? `; the most expensive visible is ${b.model} at ${fmt.clock(b.t)} (${fmt.aic(b.cost.value)})` : ""}.`; },
    }),
    track({
      id: "routing", label: "Model routing", glyph: "⇄", from: "routing", defaultOn: false,
      categories: ["routing"], fields: ["routing.from", "routing.to", "routing.fallback"], available: needs("routing", "transitions"),
      mark: (/** @type {any} */ x, /** @type {any} */ ctx) => ({ kind: x.fallback ? "triangle" : x.kind === "policy" ? "square" : "diamond", fill: x.fallback ? WARN : x.to ? ctx.modelColor(x.to) : FAINT, label: `${x.kind || "route"} ${x.from || "—"} → ${x.to || "—"}${x.fallback ? " (fallback)" : ""} · ${x.source || ""} in ${ctx.sessionLabel(x.session)}` }),
      describe: (/** @type {any} */ r) => `${r.total} routing decision(s)${r.items.some((/** @type {any} */ x) => x.fallback) ? ", including fallbacks" : ""}.`,
    }),
    track({
      id: "context", label: "Context window", glyph: "▤", from: "context", defaultOn: true,
      categories: ["context", "inference"], fields: ["context.tokens", "context.window"], available: needs("context"),
      value: (/** @type {any} */ p) => (p.window ? p.tokens / p.window : null),
      unit: fmt.pct, measure: ["max", "tokens"],
      representations: ["utilization bars (prompt tokens ÷ window)", "peak-token bins"],
      missing: "Calls without a known window are hollow dotted marks: tokens were measured, capacity was not.",
      mark: (/** @type {any} */ p, /** @type {any} */ ctx) => ({ fill: (p.tokens / (p.window || Infinity)) > 0.75 ? BAD : HI, label: `Context ${fmt.tok(p.tokens)}${p.window ? ` of ${fmt.tok(p.window)} (${fmt.pct(p.tokens / p.window)}, window from ${p.windowSource})` : " · window unavailable"} in ${ctx.sessionLabel(p.session)} at ${fmt.clock(p.t)}` }),
      describe: (/** @type {any} */ r) => { const b = biggest(r.items, p => (p.window ? p.tokens / p.window : null)); return b?.window ? `Peak visible context ${fmt.pct(b.tokens / b.window)} of window (${fmt.tok(b.tokens)}).` : `${r.total} context measurement(s).`; },
    }),
    track({
      id: "tokens", label: "Tokens", glyph: "Σ", from: "calls", defaultOn: false,
      categories: ["inference"], fields: ["calls.tokens.input", "calls.tokens.output", "calls.tokens.cacheRead"], available: needs("inference"),
      value: (/** @type {any} */ c) => c.tokens?.input, unit: fmt.tok, measure: ["sum", "tokens.input"],
      mark: (/** @type {any} */ c, /** @type {any} */ ctx) => ({ fill: ctx.modelColor(c.model), label: callLabel(c, ctx) }),
      describe: (/** @type {any} */ r) => `${fmt.tok(sum(r.items, c => c.tokens?.input))} input across ${r.items.length} visible call(s), ${fmt.tok(sum(r.items, c => c.tokens?.cacheRead))} served from cache.`,
    }),
    track({
      id: "cost", label: "Inference cost", glyph: "¤", from: "calls", defaultOn: true,
      categories: ["inference"], fields: ["calls.cost.value", "calls.cost.kind"], available: needs("cost"),
      value: (/** @type {any} */ c) => c.cost?.value, unit: fmt.aic, measure: ["sum", "cost.value"],
      missing: "Calls without recorded per-call AIC are hollow dotted marks; nothing is estimated from list prices.",
      mark: (/** @type {any} */ c, /** @type {any} */ ctx) => ({ fill: c.flag ? BAD : ctx.modelColor(c.model), kind: c.flag ? "star" : "", label: callLabel(c, ctx) }),
      describe: (/** @type {any} */ r) => { const m = r.items.filter((/** @type {any} */ c) => c.cost?.value == null).length; return `${fmt.aic(sum(r.items, c => c.cost?.value))} across ${r.items.length} visible call(s)${m ? `; ${m} without recorded cost` : ""}.`; },
    }),
    track({
      id: "mcp", label: "MCP & tool calls", glyph: "⧉", from: "tools", interval: true, defaultOn: true,
      categories: ["tool", "mcp"], fields: ["tools.name", "tools.server", "tools.t", "tools.t1", "tools.ok"], available: needs("tools", "mcp"),
      mark: (/** @type {any} */ x, /** @type {any} */ ctx) => ({ fill: x.ok === false ? BAD : x.server ? PALETTE[5] : FAINT, kind: x.ok === false ? "cross" : x.delegate ? "diamond" : "bar", dash: x.open, label: toolLabel(x, ctx) }),
      describe: (/** @type {any} */ r) => `${r.total} tool call(s); ${r.items.filter((/** @type {any} */ x) => x.ok === false).length} visible failure(s).`,
    }),
    track({
      id: "payloads", label: "MCP payload size", glyph: "⇲", from: "tools", defaultOn: false,
      categories: ["tool", "mcp"], fields: ["tools.result.chars", "tools.args.chars"], available: needs("tools", "largePayload"),
      value: (/** @type {any} */ x) => x.result?.chars, unit: fmt.chars, measure: ["sum", "result.chars"],
      representations: ["result-size bars (characters, measured before redaction)", "size bins"],
      missing: "Payload sizes are characters as measured before redaction; tools with no measurement are hollow dotted marks.",
      mark: (/** @type {any} */ x, /** @type {any} */ ctx) => ({ fill: x.flag ? BAD : PALETTE[5], kind: x.flag ? "star" : "", label: toolLabel(x, ctx) }),
      describe: (/** @type {any} */ r) => { const b = biggest(r.items, x => x.result?.chars); return b?.result?.chars != null ? `Largest visible response: ${b.name} returned ${fmt.chars(b.result.chars)}.` : `${r.total} tool call(s) without measured payloads.`; },
    }),
    track({
      id: "network", label: "Firewall & network", glyph: "⌁", from: "network", defaultOn: false,
      categories: ["network"], fields: ["network.host", "network.verdict"], available: needs("network", "blocked"),
      mark: (/** @type {any} */ x, /** @type {any} */ ctx) => ({ kind: x.verdict === "blocked" ? "cross" : "circle", fill: x.verdict === "blocked" ? BAD : OK, r: 5, label: `${x.method || ""} ${x.host} · ${x.verdict}${x.status ? ` (${x.status})` : ""} in ${ctx.sessionLabel(x.session)}` }),
      describe: (/** @type {any} */ r) => `${r.total} network request(s); ${r.items.filter((/** @type {any} */ x) => x.verdict === "blocked").length} blocked.`,
    }),
    track({
      id: "security", label: "Security interventions", glyph: "⛨", from: "security", defaultOn: true,
      categories: ["security", "network"], fields: ["security.kind", "security.severity", "security.label"], available: needs("security", "blocked"),
      mark: (/** @type {any} */ x, /** @type {any} */ ctx) => ({ kind: x.severity === "blocked" ? "cross" : "triangle", fill: x.severity === "blocked" ? BAD : WARN, r: 7, label: `${x.label} · ${x.kind} (${x.severity}) in ${ctx.sessionLabel(x.session)}${x.cause ? ` · cause: ${x.cause}` : ""}` }),
      describe: (/** @type {any} */ r) => r.total ? `${r.total} intervention(s): ${r.items.slice(0, 3).map((/** @type {any} */ x) => x.label).join("; ")}.` : "No security interventions in range.",
    }),
    track({
      id: "safeOutputs", label: "Safe outputs", glyph: "✉", from: "safeOutputs", defaultOn: false,
      categories: ["safe-output"], fields: ["safeOutputs.type", "safeOutputs.status"], available: needs("safeOutputs"),
      mark: (/** @type {any} */ x) => ({ kind: x.status === "failed" ? "cross" : x.status === "success" ? "square" : "circle", fill: x.status === "failed" ? BAD : x.status === "success" ? OK : FAINT, label: `Safe output ${x.type} · ${x.status || "pending"}` }),
      describe: (/** @type {any} */ r) => `${r.total} safe output request(s): ${r.items.map((/** @type {any} */ x) => `${x.type} ${x.status || "pending"}`).join(", ") || "none"}.`,
    }),
    track({
      id: "errors", label: "Errors & retries", glyph: "↻", from: "retries", defaultOn: false,
      categories: ["reliability", "tool", "mcp"], fields: ["retries.kind", "retries.label"], available: needs("retries"),
      mark: (/** @type {any} */ x, /** @type {any} */ ctx) => ({ kind: x.kind === "retry" ? "triangle" : "cross", fill: x.kind === "retry" ? WARN : BAD, label: `${x.label} (${x.kind}) in ${ctx.sessionLabel(x.session)}` }),
      describe: (/** @type {any} */ r) => `${r.total} error or retry event(s).`,
    }),
    track({
      id: "provenance", label: "Provenance & audit", glyph: "§", from: "events", defaultOn: false,
      categories: ["audit"], fields: ["events.type"], where: () => ({ cat: "audit" }),
      mark: (/** @type {any} */ e, /** @type {any} */ ctx) => ({ kind: "square", fill: FAINT, r: 4, label: `${e.type} in ${ctx.sessionLabel(e.session)}` }),
      describe: (/** @type {any} */ r) => `${r.total} provenance or audit checkpoint(s).`,
    }),
  ];

  // ---------- views ----------
  /** View factory defaults (views render whole panes; tracks render lanes inside the timeline view). */
  const view = (/** @type {any} */ spec) => ({
    kind: "view",
    lifecycle: "stateless: re-rendered from query results; playhead moved by the explorer without re-render",
    missing: "Shows the reason when the recording lacks the telemetry; never fills gaps with estimates.",
    ...spec,
  });
  const on = (/** @type {any} */ ctx) => ctx.state.tracks.filter((/** @type {any} */ t) => t.on).map((/** @type {any} */ t) => ({ t, m: X.getModule(t.id, "track") })).filter((/** @type {any} */ x) => x.m && (!x.m.available || x.m.available(ctx.struct) === true));
  const laneHeight = (/** @type {any} */ t) => Math.round(46 * clamp(t.weight || 1, 0.5, 4) * (t.expanded ? 2.2 : 1));

  const timeline = view({
    id: "timeline", label: "Timeline", glyph: "☰",
    categories: ["*"], fields: ["per track"],
    representations: ["composable lanes on one time axis", "individual marks or hatched density bins per lane"],
    interactions: ["brush to zoom", "click to seek", "ctrl/alt+wheel zoom", "inspect marks", "tracks panel: toggle, reorder, prominence, expand", "arrow keys between lanes and marks"],
    zoom: { run: "lanes aggregate into bins with the top outliers kept", phase: "bins + outliers", turn: "individual turns, calls and tools", event: "individual events" },
    query(/** @type {any} */ ctx) {
      const out = /** @type {any} */ ({});
      for (const { m } of on(ctx)) for (const [k, q] of Object.entries(m.query ? m.query(ctx) || {} : {})) out[`${m.id}|${k}`] = q;
      return out;
    },
    split(/** @type {any} */ data, /** @type {string} */ id) {
      const out = /** @type {any} */ ({});
      for (const [k, v] of Object.entries(data || {})) if (k.startsWith(`${id}|`)) out[k.slice(id.length + 1)] = v;
      return out;
    },
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const lanes = on(ctx);
      if (!lanes.length) { el.innerHTML = `<p class="uasx-note">No tracks are on. Open <b>Tracks</b> to choose what the timeline shows.</p>`; return; }
      const w = ctx.width, x0 = GUTTER, x1 = w - 8, top = 22;
      const natural = lanes.reduce((a, { t }) => a + laneHeight(t), 0), grow = clamp(((ctx.height || 0) - top - 40) / Math.max(1, natural), 1, 2);
      let y = top, body = "";
      for (const { t, m } of lanes) {
        const h = Math.round(laneHeight(t) * grow);
        body += m.lane(this.split(data, m.id), ctx, { x0, x1, y, h, expanded: t.expanded });
        y += h;
      }
      el.innerHTML = `${svgOpen(w, y + 4, `Timeline, ${lanes.length} tracks, ${ctx.zoom.label} zoom`)}<rect data-brush x="${x0}" y="0" width="${x1 - x0}" height="${top}" fill="transparent"/>${axis(ctx, x0, x1, 0, y)}${body}${playhead(ctx, x0, x1, 0, y)}</svg>`
        + `<p class="uasx-note"><svg width="14" height="10" aria-hidden="true"><rect width="14" height="10" class="agg"/></svg> hatched = aggregated bins (click to zoom in) · solid marks = individual observations · ★ = flagged outlier · ○ dotted = value not recorded · drag across lanes to zoom</p>`;
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      return `${ctx.zoom.label} zoom over ${fmt.ms(ctx.span)}. ` + on(ctx).map(({ m }) => `${m.label}: ${m.describe(this.split(data, m.id), ctx)}`).join(" ");
    },
  });

  /** Sessions in display order (depth-first), honouring isolation (state.session) and collapsed branches. */
  function visibleSessions(/** @type {any} */ ctx, kinds = ["phase", "agent", "subagent"]) {
    const S = ctx.struct, all = new Map(S.sessions.map((/** @type {any} */ s) => [s.id, s]));
    const collapsed = new Set(ctx.state.collapsed), out = /** @type {any[]} */ ([]);
    const visit = (/** @type {string} */ id, /** @type {number} */ d) => {
      const s = all.get(id);
      if (!s) return;
      const show = kinds.includes(s.kind);
      if (show) out.push({ s, d, hidden: collapsed.has(s.id) ? countDesc(s) : 0 });
      if (collapsed.has(s.id)) return;
      for (const c of [...(s.children || [])].sort((a, b) => (all.get(a)?.start ?? 0) - (all.get(b)?.start ?? 0))) visit(c, show ? d + 1 : d);
    };
    const countDesc = (/** @type {any} */ s) => (s.children || []).reduce((a, /** @type {string} */ c) => a + 1 + countDesc(all.get(c) || {}), 0);
    const roots = ctx.state.session ? [ctx.state.session] : S.sessions.filter((/** @type {any} */ s) => !s.parent || !all.has(s.parent)).map((/** @type {any} */ s) => s.id);
    for (const r of roots) visit(r, 0);
    return out;
  }
  const costText = (/** @type {any} */ c) => (c?.value != null ? `${fmt.aic(c.value)} ${c.kind}` : "cost unavailable");
  const sessionTitle = (/** @type {any} */ s) => `${s.kind} ${s.label}${s.model ? ` · ${s.models?.length > 1 ? s.models.join(", ") : s.model}` : ""} · ${fmt.clock(s.start)}–${s.open ? "open" : fmt.clock(s.end)} (${fmt.ms((s.end ?? s.start) - s.start)}) · ${s.metrics?.calls || 0} calls, ${fmt.tok(s.metrics?.input || 0)} in · own cost ${costText(s.cost?.exclusive)} · incl. children ${costText(s.cost?.inclusive)}`;
  const sessionBtns = (/** @type {any} */ s, /** @type {any} */ ctx) => `${s.children?.length ? `<button type="button" data-act="collapse" data-id="${esc(s.id)}" aria-expanded="${!ctx.state.collapsed.includes(s.id)}" title="Expand or collapse">${ctx.state.collapsed.includes(s.id) ? "▸" : "▾"}</button>` : ""}<button type="button" data-session="${esc(s.id)}" title="Isolate this branch">⊙</button><button type="button" data-act="compare" data-id="${esc(s.id)}" aria-pressed="${ctx.state.compare.includes(s.id)}" title="Compare">⇆</button>`;

  /** Busy intervals in screen space, merging spans closer than `gap` px so mark count is bounded by width, not trace size. */
  function spans(/** @type {number[][]} */ busy, /** @type {(t: number) => number} */ px, gap = 2) {
    /** @type {number[][]} */ const out = [];
    for (const [p, q] of busy || []) {
      const a = px(p), b = px(q), last = out[out.length - 1];
      if (last && a - last[1] <= gap) last[1] = Math.max(last[1], b);
      else out.push([a, b]);
    }
    return out;
  }
  /** Branch row height: rows grow to fill the pane, so a few sessions still use the whole view. */
  const rowHeight = (/** @type {any} */ ctx, /** @type {number} */ n) => clamp(Math.floor(((ctx.height || 0) - 70) / Math.max(1, n)), 34, 96);
  const branches = view({
    id: "branches", label: "Branches", glyph: "⑂",
    categories: ["session", "delegation", "inference"], fields: ["sessions.parent", "sessions.evidence", "sessions.busy", "sessions.cost", "calls.t", "calls.model"],
    representations: ["git-style branch graph", "swimlanes", "hierarchical call tree", "space-time diagram", "flame (icicle) chart"],
    interactions: ["switch layout", "expand/collapse branches", "isolate a branch (⊙)", "compare (⇆)", "inspect sessions and calls", "brush to zoom"],
    zoom: { run: "branch lifetimes + busy periods", phase: "branches + inference dots", turn: "every inference call", event: "every inference call" },
    missing: "Fork edges are drawn only where the recording links a subagent to its spawning tool call; joins only where completion is recorded. Otherwise the child floats without an edge.",
    query: (/** @type {any} */ ctx) => ({ calls: { from: "calls", where: ctx.where("calls"), range: ctx.range, items: { limit: ctx.budget * 2 } } }),
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const layout = ctx.state.layout || "git";
      const pick = X.LAYOUTS.map((/** @type {string} */ l) => `<button type="button" data-act="layout" data-layout="${l}" aria-pressed="${l === layout}">${{ git: "Git graph", swimlane: "Swimlanes", tree: "Call tree", spacetime: "Space-time", flame: "Flame" }[l] || l}</button>`).join("");
      const rows = visibleSessions(ctx);
      const calls = data.calls?.items || [];
      const inner = layout === "tree" ? treeLayout(rows, ctx) : layout === "spacetime" ? spaceTime(rows, calls, ctx) : layout === "flame" ? flame(rows, calls, ctx) : graph(rows, calls, ctx, layout === "swimlane");
      el.innerHTML = `<div class="uasx-kpis" role="toolbar" aria-label="Branch layout">${pick}${ctx.state.session ? `<button type="button" data-act="parent">↑ Parent</button><button type="button" data-session="">Show all</button>` : ""}</div>${inner}`;
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      const rows = visibleSessions(ctx, ["agent", "subagent"]);
      const subs = rows.filter(r => r.s.kind === "subagent");
      const conc = ctx.struct.concurrency?.agents;
      const top = [...subs].sort((a, b) => (b.s.cost?.inclusive?.value || 0) - (a.s.cost?.inclusive?.value || 0))[0];
      return `${rows.length} agent session(s), ${subs.length} subagent(s), max ${conc ?? "unknown"} concurrent agents, ${ctx.struct.capabilities?.find((/** @type {any} */ c) => c.id === "nested")?.supported ? "nested delegation recorded" : "no nested delegation"}.${top ? ` Costliest subagent: ${top.s.label} (${costText(top.s.cost?.inclusive)} incl. children).` : ""}`;
    },
  });

  /** Git graph and swimlanes: one row per session; HTML labels (buttons) beside one SVG. */
  function graph(/** @type {any[]} */ rows, /** @type {any[]} */ calls, /** @type {any} */ ctx, /** @type {boolean} */ swim) {
    const ROW = rowHeight(ctx, rows.length);
    const LW = Math.round(clamp(ctx.width * 0.26, 230, 360)), w = Math.max(200, ctx.width - LW), x0 = 10, x1 = w - 10, h = rows.length * ROW + 24;
    const x = scale(ctx.range, [x0, x1]), cx = (/** @type {number} */ t) => clamp(x(t), x0 - 6, x1 + 6);
    const rowOf = new Map(rows.map((r, i) => [r.s.id, i])), yOf = (/** @type {number} */ i) => 24 + i * ROW + ROW / 2;
    let edges = "", lines = "", dots = "";
    rows.forEach(({ s, hidden }, i) => {
      const y = yOf(i), col = s.model ? ctx.modelColor(s.model) : "currentColor", a = cx(s.start), b = cx(s.end ?? ctx.range[1]);
      const label = sessionTitle(s);
      if (swim) lines += `<rect x="${x0}" y="${y - ROW / 2 + 2}" width="${x1 - x0}" height="${ROW - 4}" fill="currentColor" opacity="${i % 2 ? 0.03 : 0.06}"/>`;
      const bar = `<line x1="${r1(a)}" x2="${r1(Math.max(a + 2, b))}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="${swim ? 4 : 3}" ${s.open ? 'stroke-dasharray="6 4"' : ""} opacity="${s.kind === "phase" ? 0.45 : 0.9}"/>`
        + spans(s.busy, cx).map(([p, q]) => `<rect x="${r1(p)}" y="${y - (swim ? 9 : 5)}" width="${r1(Math.max(1.5, q - p))}" height="${swim ? 18 : 10}" rx="2" fill="${col}" opacity=".55"/>`).join("")
        + `<circle cx="${r1(a)}" cy="${y}" r="5" fill="${col}" stroke="rgba(0,0,0,.5)"/>${s.open ? "" : `<rect x="${r1(b - 4)}" y="${y - 4}" width="8" height="8" fill="${col}" stroke="rgba(0,0,0,.5)"/>`}`
        + (hidden ? `<text class="dim" x="${r1(b + 8)}" y="${y + 4}">+${hidden} hidden</text>` : "");
      lines += item(ref("session", s.id), label, bar, "");
      const ev = s.evidence || {}, pi = rowOf.get(s.parent);
      if (pi != null && ev.forkT != null) {
        const fx = cx(ev.forkT), py = yOf(pi);
        edges += `<path d="M${r1(fx)},${py} C${r1(fx)},${r1((py + y) / 2)} ${r1(a)},${r1((py + y) / 2)} ${r1(a)},${y}" fill="none" stroke="${col}" stroke-width="2" opacity=".8"><title>${esc(`Fork: ${ctx.sessionLabel(s.parent)} delegated to ${s.label} at ${fmt.clock(ev.forkT)} (recorded via ${ev.via || "tool call"})`)}</title></path>`;
        if (ev.joinT != null) { const jx = cx(ev.joinT); edges += `<path d="M${r1(b)},${y} C${r1(b)},${r1((py + y) / 2)} ${r1(jx)},${r1((py + y) / 2)} ${r1(jx)},${py}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="4 3" opacity=".8"><title>${esc(`Join: ${ctx.sessionLabel(s.parent)} received ${s.label}'s result at ${fmt.clock(ev.joinT)} (recorded)`)}</title></path>`; }
      }
    });
    for (const c of calls) {
      const i = rowOf.get(c.session);
      if (i == null) continue;
      dots += item(ref("call", c.index), callLabel(c, ctx), glyphAt(c.flag ? "star" : ctx.modelShape(c.model), x(c.t), yOf(i), c.flag ? 7 : 4, ctx.modelColor(c.model)));
    }
    const labels = rows.map(({ s, d }) => `<li role="treeitem" tabindex="-1" data-ref="${esc(ref("session", s.id))}" aria-level="${d + 1}" title="${esc(sessionTitle(s))}" style="height:${ROW}px;padding-left:${d * 12}px;overflow:hidden;text-overflow:ellipsis">${sessionBtns(s, ctx)} <span>${s.kind === "subagent" ? "⑂" : s.kind === "agent" ? "●" : "◦"} ${esc(s.label)}</span> <span class="dim mono">${s.model ? esc(s.model) : ""}</span></li>`).join("");
    return `<div class="uasx-branch" style="display:grid;grid-template-columns:${LW}px 1fr;align-items:start"><ol role="tree" aria-label="Sessions" style="list-style:none;margin:24px 0 0;padding:0;white-space:nowrap;overflow:hidden">${labels}</ol>`
      + `${svgOpen(w, h, swim ? "Swimlanes" : "Git-style branch graph")}<rect data-brush x="${x0}" y="0" width="${x1 - x0}" height="${h}" fill="transparent"/>${axis(ctx, x0, x1, 0, h)}<g data-lane="branches" tabindex="0" aria-label="Branches and inference calls">${lines}${edges}${dots}</g>${playhead(ctx, x0, x1, 0, h)}</svg></div>`
      + `<p class="uasx-note">● start · ■ recorded end · dashed line = still open · solid curve = recorded fork · dashed curve = recorded result join · dots = inference calls (shape and colour by model, ★ flagged)</p>`;
  }

  /** Hierarchical call tree: inclusive and exclusive metrics side by side (no double counting). */
  function treeLayout(/** @type {any[]} */ rows, /** @type {any} */ ctx) {
    const tr = rows.map(({ s, d, hidden }) => {
      const m = s.metrics || {}, inc = s.inclusive || m;
      return `<tr role="treeitem" tabindex="-1" aria-level="${d + 1}" data-ref="${esc(ref("session", s.id))}"><th scope="row" style="padding-left:${d * 16 + 4}px">${sessionBtns(s, ctx)} ${s.kind === "subagent" ? "⑂" : s.kind === "agent" ? "●" : "◦"} ${esc(s.label)}${hidden ? ` <span class="dim">+${hidden}</span>` : ""}</th>`
        + `<td class="mono">${esc((s.models || [s.model]).filter(Boolean).join(", ") || "—")}</td><td class="n">${fmt.ms((s.end ?? s.start) - s.start)}</td><td class="n">${m.calls || 0} / ${inc.calls || 0}</td><td class="n">${fmt.tok(m.input || 0)} / ${fmt.tok(inc.input || 0)}</td>`
        + `<td class="n">${s.cost?.exclusive?.value != null ? fmt.aic(s.cost.exclusive.value) : "—"} / ${s.cost?.inclusive?.value != null ? fmt.aic(s.cost.inclusive.value) : "—"} ${prov(s.cost?.inclusive?.kind || "unavailable", s.cost?.inclusive?.source)}</td><td class="n">${m.tools || 0}</td><td class="n">${m.peakContext ? fmt.tok(m.peakContext) : "—"}</td></tr>`;
    }).join("");
    return `<table class="uasx-table" role="treegrid" aria-label="Session call tree"><thead><tr><th>Session</th><th>Models</th><th>Duration</th><th>Calls own / incl.</th><th>Input own / incl.</th><th>Cost own / incl.</th><th>Tools</th><th>Peak context</th></tr></thead><tbody>${tr}</tbody></table>`
      + `<p class="uasx-note">"own" is the session's exclusive figure; "incl." adds its descendants once. Totals are never summed across rows.</p>`;
  }

  /** Space-time diagram: time flows down, one column per session, diagonal messages at recorded forks and joins. */
  function spaceTime(/** @type {any[]} */ rows, /** @type {any[]} */ calls, /** @type {any} */ ctx) {
    const cols = rows.filter(r => r.s.kind !== "phase"), CW = clamp(Math.floor((ctx.width - 60) / Math.max(1, cols.length)), 60, 180);
    const w = 60 + cols.length * CW, h = clamp(ctx.height - 60, 320, 900), y0 = 40, y1 = h - 10;
    const y = scale(ctx.range, [y0, y1]), cy = (/** @type {number} */ t) => clamp(y(t), y0 - 4, y1 + 4), colOf = new Map(cols.map((r, i) => [r.s.id, 60 + i * CW + CW / 2]));
    let out = "";
    for (const { s } of cols) {
      const cx = colOf.get(s.id), col = s.model ? ctx.modelColor(s.model) : "currentColor";
      out += `<text x="${cx}" y="16" text-anchor="middle">${esc(s.label.slice(0, 16))}</text><text class="dim mono" x="${cx}" y="30" text-anchor="middle">${esc((s.model || "").slice(0, 18))}</text>`;
      out += item(ref("session", s.id), sessionTitle(s), `<line x1="${cx}" x2="${cx}" y1="${r1(cy(s.start))}" y2="${r1(cy(s.end ?? ctx.range[1]))}" stroke="${col}" stroke-width="3" ${s.open ? 'stroke-dasharray="6 4"' : ""}/>` + spans(s.busy, cy).map(([p, q]) => `<rect x="${cx - 6}" y="${r1(p)}" width="12" height="${r1(Math.max(1.5, q - p))}" fill="${col}" opacity=".5"/>`).join(""));
      const pc = colOf.get(s.parent), ev = s.evidence || {};
      if (pc != null && ev.forkT != null) out += `<line x1="${pc}" y1="${r1(cy(ev.forkT))}" x2="${cx}" y2="${r1(cy(s.start))}" stroke="${col}" stroke-width="1.5" marker-end="url(#uasx-arrow)"><title>${esc(`Fork to ${s.label} at ${fmt.clock(ev.forkT)} (recorded)`)}</title></line>`;
      if (pc != null && ev.joinT != null) out += `<line x1="${cx}" y1="${r1(cy(s.end ?? ev.joinT))}" x2="${pc}" y2="${r1(cy(ev.joinT))}" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#uasx-arrow)"><title>${esc(`Result of ${s.label} integrated at ${fmt.clock(ev.joinT)} (recorded)`)}</title></line>`;
    }
    for (const c of calls) { const cx = colOf.get(c.session); if (cx != null) out += item(ref("call", c.index), callLabel(c, ctx), glyphAt(c.flag ? "star" : ctx.modelShape(c.model), cx, y(c.t), c.flag ? 7 : 4, ctx.modelColor(c.model))); }
    return `${svgOpen(w, h, "Space-time diagram: time flows downward")}<defs><marker id="uasx-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8Z" fill="currentColor"/></marker></defs><g data-lane="spacetime" tabindex="0" aria-label="Sessions over time">${out}</g>${playhead(ctx, 50, w, y0, y1, "y")}</svg>`;
  }

  /** Flame (icicle) chart: x = time, y = delegation depth; inference calls nested under their session. */
  function flame(/** @type {any[]} */ rows, /** @type {any[]} */ calls, /** @type {any} */ ctx) {
    const maxD = Math.max(0, ...rows.map(r => r.d)), RH = clamp(Math.floor(((ctx.height || 0) - 70) / (maxD + 2)) - 2, 26, 64);
    const w = ctx.width, x0 = 8, x1 = w - 8, x = scale(ctx.range, [x0, x1]), cx = (/** @type {number} */ t) => clamp(x(t), x0, x1);
    const depthOf = new Map(rows.map(r => [r.s.id, r.d]));
    const h = (maxD + 2) * (RH + 2) + 24;
    let out = "";
    for (const { s, d } of rows) {
      const a = cx(s.start), b = cx(s.end ?? ctx.range[1]), wd = Math.max(2, b - a), y = 24 + d * (RH + 2);
      out += item(ref("session", s.id), sessionTitle(s), `<rect x="${r1(a)}" y="${y}" width="${r1(wd)}" height="${RH}" fill="${s.model ? ctx.modelColor(s.model) : "currentColor"}" fill-opacity="${s.kind === "phase" ? 0.18 : 0.55}" stroke="rgba(0,0,0,.4)"/>${wd > 60 ? `<text x="${r1(a + 4)}" y="${y + 17}">${esc(s.label.slice(0, Math.floor(wd / 9)))}</text>` : ""}`);
    }
    for (const c of calls) {
      const d = depthOf.get(c.session);
      if (d == null) continue;
      const a = cx(c.t0 ?? c.t), b = cx(c.t), y = 24 + (d + 1) * (RH + 2);
      out += item(ref("call", c.index), callLabel(c, ctx), `<rect x="${r1(a)}" y="${y + 6}" width="${r1(Math.max(2, b - a))}" height="${RH - 12}" fill="${ctx.modelColor(c.model)}" stroke="${c.flag ? "var(--uas-bad)" : "rgba(0,0,0,.4)"}" stroke-width="${c.flag ? 2 : 0.5}"/>`);
    }
    return `${svgOpen(w, h, "Flame chart of sessions and inference calls")}<rect data-brush x="${x0}" y="0" width="${x1 - x0}" height="${h}" fill="transparent"/>${axis(ctx, x0, x1, 0, h)}<g data-lane="flame" tabindex="0" aria-label="Flame chart">${out}</g>${playhead(ctx, x0, x1, 0, h)}</svg><p class="uasx-note">Each row is one delegation level; thin bars under a session are its inference calls (latency = width).</p>`;
  }

  /** Horizontal proportional bar list: [{ key, value, label, fill, ref?, act? }]; values share one unit. */
  function barList(/** @type {any[]} */ rows, /** @type {number} */ w, /** @type {(v: number) => string} */ unit, /** @type {string} */ label) {
    const max = Math.max(1e-9, ...rows.map(r => r.value || 0)), LW = Math.min(240, w * 0.38), BH = 20;
    const h = rows.length * (BH + 4) + 4;
    const body = rows.map((r, i) => {
      const y = 2 + i * (BH + 4), bw = r.value == null ? 0 : Math.max(2, ((r.value || 0) / max) * (w - LW - 90));
      const inner = `<rect x="${LW}" y="${y}" width="${r1(bw)}" height="${BH}" rx="2" fill="${r.fill || "var(--uas-sel)"}" stroke="rgba(0,0,0,.4)"/>${r.value == null ? missingAt(LW + 6, y + BH / 2, 5) : ""}<text x="${LW - 6}" y="${y + 14}" text-anchor="end">${esc(String(r.key).slice(0, 34))}</text><text class="mono" x="${r1(LW + bw + 6)}" y="${y + 14}">${r.value == null ? "not recorded" : esc(unit(r.value))}${r.extra ? ` ${esc(r.extra)}` : ""}</text>`;
      return r.ref ? item(r.ref, r.label || `${r.key}: ${r.value == null ? "not recorded" : unit(r.value)}`, inner) : `<g${r.act || ""}>${inner}<title>${esc(r.label || r.key)}</title></g>`;
    }).join("");
    return `${svgOpen(w, h, label)}<g data-lane="${esc(label)}" tabindex="0" aria-label="${esc(label)}">${body}</g></svg>`;
  }
  /** Stacked proportional bar (one unit): parts [{ label, value, fill, cls? }]. Missing parts are listed, not drawn. */
  function stack(/** @type {any[]} */ parts, /** @type {number} */ w, /** @type {(v: number) => string} */ unit, h = 26) {
    const known = parts.filter(p => n(p.value) != null && p.value > 0), total = sum(known, p => p.value) || 1;
    let x = 0;
    const segs = known.map(p => { const pw = (p.value / total) * w, s = `<rect x="${r1(x)}" y="0" width="${r1(pw)}" height="${h}" fill="${p.fill}" class="${p.cls || ""}" stroke="rgba(0,0,0,.45)"><title>${esc(`${p.label}: ${unit(p.value)} (${fmt.pct(p.value / total)})`)}</title></rect>${pw > 70 ? `<text x="${r1(x + 4)}" y="${h / 2 + 5}">${esc(p.label)}</text>` : ""}`; x += pw; return s; }).join("");
    const absent = parts.filter(p => n(p.value) == null).map(p => p.label);
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(known.map(p => `${p.label} ${unit(p.value)}`).join(", "))}">${segs}</svg>${absent.length ? `<p class="uasx-note">Not recorded: ${esc(absent.join(", "))}.</p>` : ""}`;
  }
  const kpi = (/** @type {string} */ label, /** @type {string} */ value, /** @type {string} */ p = "", title = "") => `<div title="${esc(title)}"><b>${value}</b>${esc(label)}${p ? prov(p, title) : ""}</div>`;
  const legend = (/** @type {any} */ ctx) => `<div class="uasx-kpis" aria-label="Model legend">${(ctx.struct.models || []).map((/** @type {any} */ m) => `<div><svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true">${glyphAt(ctx.modelShape(m.id), 0, 0, 5, ctx.modelColor(m.id))}</svg> <span class="mono">${esc(m.id)}</span></div>`).join("")}</div>`;
  const tokenParts = (/** @type {any} */ t, /** @type {any} */ ctx) => [
    { label: "uncached input", value: t.input != null && t.cacheRead != null ? t.input - t.cacheRead : t.input, fill: PALETTE[0] },
    { label: "cached input", value: t.cacheRead, fill: PALETTE[0], cls: "agg" },
    { label: "output", value: t.output, fill: PALETTE[1] },
    { label: "reasoning", value: t.reasoning, fill: PALETTE[3] },
  ];

  const models = view({
    id: "models", label: "Models", glyph: "◆",
    categories: ["inference", "routing"], fields: ["calls.model", "calls.tokens", "calls.latencyMs", "calls.cost", "routing.*", "transitions.*"],
    representations: ["per-model token stacks", "session × model small multiples", "routing and transition log", "latency vs prompt-size scatter"],
    interactions: ["filter by model", "inspect calls and routing events", "jump to session"],
    zoom: { run: "per-model totals", phase: "per-model totals in range", turn: "individual calls in the scatter", event: "individual calls" },
    available: needs("models", "inference"),
    query: (/** @type {any} */ ctx) => {
      const M = { calls: ["count"], input: ["sum", "tokens.input"], output: ["sum", "tokens.output"], cacheRead: ["sum", "tokens.cacheRead"], reasoning: ["sum", "tokens.reasoning"], cost: ["sum", "cost.value"], latency: ["avg", "latencyMs"] };
      return {
        byModel: { from: "calls", where: ctx.where("calls"), range: ctx.range, groupBy: "model", measures: M, items: false },
        matrix: { from: "calls", where: ctx.where("calls"), range: ctx.range, groupBy: ["session", "model"], groupLimit: 60, measures: { cost: ["sum", "cost.value"], input: ["sum", "tokens.input"] }, items: false },
        calls: { from: "calls", where: ctx.where("calls"), range: ctx.range, items: { limit: ctx.budget } },
        routing: { from: "routing", where: ctx.where("routing"), range: ctx.range, items: { limit: 40 } },
        transitions: { from: "transitions", where: ctx.where("transitions"), range: ctx.range, items: { limit: 40 } },
      };
    },
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const w = Math.min(ctx.width, 1400), groups = data.byModel?.groups || [];
      const cards = groups.map((/** @type {any} */ g) => {
        const m = g.measures, t = { input: m.input.value, output: m.output.value, cacheRead: m.cacheRead.n ? m.cacheRead.value : null, reasoning: m.reasoning.n ? m.reasoning.value : null };
        return `<section style="margin:4px 0 10px"><h4 style="margin:0 0 3px"><button type="button" data-act="filter" data-key="model" data-value="${ctx.state.filter.model === g.key ? "" : esc(g.key)}" aria-pressed="${ctx.state.filter.model === g.key}" title="Filter every view to this model"><svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true">${glyphAt(ctx.modelShape(g.key), 0, 0, 5, ctx.modelColor(g.key))}</svg> ${esc(g.key)}</button>
 <span class="mono">${g.count} calls · ${m.cost.n ? fmt.aic(m.cost.value) : "cost not recorded"}${m.cost.missing ? ` (+${m.cost.missing} unpriced)` : ""} · avg ${m.latency.value != null ? fmt.ms(m.latency.value) : "latency n/a"}</span></h4>${stack(tokenParts(t, ctx), w - 20, fmt.tok, 22)}</section>`;
      }).join("");
      // small multiples: rows = sessions, columns = models; cell area ∝ input tokens, label = cost
      const ms = groups.map((/** @type {any} */ g) => g.key), cells = data.matrix?.groups || [];
      const sess = [...new Set(cells.map((/** @type {any} */ c) => c.parts?.[0]))];
      const maxIn = Math.max(1, ...cells.map((/** @type {any} */ c) => c.measures.input.value || 0)), CW = 120, RH = 34, LW = 180;
      const grid = `${svgOpen(LW + ms.length * CW, 24 + sess.length * RH, "Sessions by model: square area is input tokens")}${ms.map((/** @type {string} */ m, /** @type {number} */ j) => `<text class="mono" x="${LW + j * CW + CW / 2}" y="14" text-anchor="middle">${esc(m.slice(0, 16))}</text>`).join("")}`
        + sess.map((s, i) => `<g><text x="${LW - 6}" y="${24 + i * RH + RH / 2 + 4}" text-anchor="end" data-session="${esc(s)}">${esc(ctx.sessionLabel(s).slice(0, 22))}</text>${ms.map((/** @type {string} */ m, /** @type {number} */ j) => {
          const c = cells.find((/** @type {any} */ q) => q.parts?.[0] === s && q.parts?.[1] === m);
          if (!c) return "";
          const side = Math.max(4, Math.sqrt((c.measures.input.value || 0) / maxIn) * (RH - 6)), cx = LW + j * CW + CW / 2 - 24, cy = 24 + i * RH + RH / 2;
          return `<g data-session="${esc(s)}"><rect x="${r1(cx - side / 2)}" y="${r1(cy - side / 2)}" width="${r1(side)}" height="${r1(side)}" fill="${ctx.modelColor(m)}" stroke="rgba(0,0,0,.5)"/><text class="mono" x="${cx + RH / 2}" y="${cy + 4}">${c.measures.cost.n ? fmt.aic(c.measures.cost.value) : `${c.count}×`}</text><title>${esc(`${ctx.sessionLabel(s)} on ${m}: ${c.count} calls, ${fmt.tok(c.measures.input.value)} input, ${c.measures.cost.n ? fmt.aic(c.measures.cost.value) : "cost not recorded"}`)}</title></g>`;
        }).join("")}</g>`).join("") + "</svg>";
      // scatter: prompt tokens (x) vs latency (y), one mark per call
      const calls = data.calls?.items || [], SW = Math.min(w - 20, 1100), SH = clamp(Math.round(ctx.height * 0.5), 220, 520), P = 44;
      const xs = scale([0, Math.max(1, ...calls.map((/** @type {any} */ c) => c.tokens?.input || 0))], [P, SW - 10]), ys = scale([0, Math.max(1, ...calls.map((/** @type {any} */ c) => c.latencyMs || 0))], [SH - 22, 8]);
      const scatter = `${svgOpen(SW, SH, "Inference calls: prompt tokens versus latency")}<line x1="${P}" x2="${SW}" y1="${SH - 22}" y2="${SH - 22}" stroke="currentColor" opacity=".3"/><line x1="${P}" x2="${P}" y1="0" y2="${SH - 22}" stroke="currentColor" opacity=".3"/><text class="dim" x="${SW - 10}" y="${SH - 6}" text-anchor="end">prompt tokens →</text><text class="dim" x="4" y="12">latency ↑</text><g data-lane="scatter" tabindex="0" aria-label="Calls by prompt size and latency">`
        + calls.filter((/** @type {any} */ c) => c.tokens?.input != null && c.latencyMs != null).map((/** @type {any} */ c) => item(ref("call", c.index), callLabel(c, ctx), glyphAt(c.flag ? "star" : ctx.modelShape(c.model), xs(c.tokens.input), ys(c.latencyMs), c.flag ? 8 : 5, ctx.modelColor(c.model)))).join("") + "</g></svg>";
      const log = [...(data.routing?.items || []).map((/** @type {any} */ r) => ({ t: r.t, html: `${r.fallback ? "△ fallback" : r.kind === "policy" ? "■ policy" : "◇ route"} <span class="mono">${esc(r.from || "—")} → ${esc(r.to || "—")}</span> ${esc(r.source || "")}`, r: itemRef("routing", r), s: r.session })),
        ...(data.transitions?.items || []).map((/** @type {any} */ x) => ({ t: x.t, html: `${x.explained ? "⇄ switch" : "⚠ unexplained switch"} <span class="mono">${esc(x.from)} → ${esc(x.to)}</span>${x.explained ? "" : " (no routing decision recorded)"}`, r: itemRef("transitions", x), s: x.session }))].sort((a, b) => a.t - b.t);
      el.innerHTML = `${legend(ctx)}${cards || `<p class="uasx-note">No inference calls in range.</p>`}<h4>Who used which model</h4>${grid}<h4>Latency vs prompt size</h4>${scatter}<h4>Routing decisions and model transitions</h4>`
        + (log.length ? `<ol class="mono" style="font-size:14px;padding-left:22px">${log.map(l => `<li data-ref="${esc(l.r)}" tabindex="-1" role="button">${fmt.clock(l.t)} · ${esc(ctx.sessionLabel(l.s))} · ${l.html}</li>`).join("")}</ol>` : `<p class="uasx-note">No routing decisions or model transitions recorded in range.</p>`);
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      const g = data.byModel?.groups || [], tr = data.transitions?.items || [];
      return `${g.length} model(s): ${g.map((/** @type {any} */ x) => `${x.key} ${x.count} calls${x.measures.cost.n ? `, ${fmt.aic(x.measures.cost.value)}` : ""}`).join("; ")}. ${tr.filter((/** @type {any} */ x) => !x.explained).length} unexplained model transition(s).`;
    },
  });

  const DASH = ["", "6 3", "2 3", "8 3 2 3", "1 2"];
  const context = view({
    id: "context", label: "Context", glyph: "▤",
    categories: ["context", "inference"], fields: ["context.tokens", "context.window", "compactions.*", "resets.*", "footprint.*", "definitions.*"],
    representations: ["context growth lines per session (measured prompt tokens)", "window capacity lines", "compaction and reset markers", "memory map of recorded input sizes (characters)", "pressure comparison bars"],
    interactions: ["inspect a call's context", "compare sessions (⇆)", "isolate a session", "brush to zoom"],
    zoom: { run: "one line per session", phase: "lines + compaction markers", turn: "a point per inference call", event: "a point per inference call" },
    missing: "Composition is shown only as recorded sizes in characters; it is never converted to tokens or apportioned across the window.",
    available: needs("context"),
    // Compared sessions (⇆) replace the selected-session scope for the lines, so a parent can sit beside its child.
    query: (/** @type {any} */ ctx, cmp = ctx.state.compare.length ? { session: undefined } : {}) => ({
      points: { from: "context", where: ctx.where("context", cmp), range: ctx.range, items: { limit: 600 } },
      compactions: { from: "compactions", where: ctx.where("compactions", cmp), range: ctx.range, items: { limit: 50 } },
      resets: { from: "resets", where: ctx.where("resets", cmp), range: ctx.range, items: { limit: 50 } },
      footprint: { from: "footprint", where: ctx.where("footprint"), groupBy: ["session", "part"], measures: { chars: ["sum", "chars"] }, items: false },
      definitions: { from: "definitions", where: ctx.where("definitions"), items: { limit: 20 } },
    }),
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const pts = data.points?.items || [], w = ctx.width, h = clamp(Math.round(ctx.height - 110), 240, 1000), x0 = 72, x1 = w - 10, y0 = 10, y1 = h - 22;
      const bySess = new Map();
      for (const p of pts) (bySess.get(p.session) || bySess.set(p.session, []).get(p.session)).push(p);
      const compare = ctx.state.compare.length ? new Set(ctx.state.compare) : null;
      const ids = [...bySess.keys()].filter(id => !compare || compare.has(id));
      const ymax = Math.max(1, ...ids.flatMap(id => bySess.get(id).map((/** @type {any} */ p) => Math.max(p.tokens, p.window || 0))));
      const x = scale(ctx.range, [x0, x1]), y = scale([0, ymax], [y1, y0]);
      let body = "";
      for (let k = 1; k <= 4; k++) { const v = (ymax * k) / 4; body += `<line x1="${x0}" x2="${x1}" y1="${r1(y(v))}" y2="${r1(y(v))}" stroke="currentColor" opacity=".08"/><text class="dim mono" x="${x0 - 4}" y="${r1(y(v) + 4)}" text-anchor="end">${fmt.tok(v)}</text>`; }
      ids.forEach((id, k) => {
        const ps = bySess.get(id).sort((/** @type {any} */ a, /** @type {any} */ b) => a.t - b.t), s = ctx.sessions.get(id), col = ctx.modelColor(s?.model || ps[0]?.model), dash = DASH[k % DASH.length];
        const win = ps.find((/** @type {any} */ p) => p.window)?.window;
        if (win) body += `<line x1="${x0}" x2="${x1}" y1="${r1(y(win))}" y2="${r1(y(win))}" stroke="${col}" stroke-dasharray="2 4" opacity=".8"><title>${esc(`${ctx.sessionLabel(id)} window: ${fmt.tok(win)} tokens (${ps[0].windowSource || "source unknown"})`)}</title></line><text class="mono" x="${x1 - 4}" y="${r1(y(win) - 4)}" text-anchor="end">${esc(ctx.sessionLabel(id))} window ${fmt.tok(win)}</text>`;
        body += `<path d="${ps.map((/** @type {any} */ p, /** @type {number} */ i) => `${i ? "L" : "M"}${r1(x(p.t))},${r1(y(p.tokens))}`).join("")}" fill="none" stroke="${col}" stroke-width="2.5" stroke-dasharray="${dash}"><title>${esc(ctx.sessionLabel(id))}</title></path>`;
        body += ps.map((/** @type {any} */ p) => item(itemRef("context", p), `${ctx.sessionLabel(id)} call #${p.call}: ${fmt.tok(p.tokens)} prompt tokens${p.window ? ` of ${fmt.tok(p.window)} (${fmt.pct(p.tokens / p.window)})` : ", window unavailable"} · ${p.cacheRead != null ? `${fmt.tok(p.cacheRead)} cached` : "cache n/a"}`, glyphAt(k % 2 ? "square" : "circle", x(p.t), y(p.tokens), 4, col))).join("");
      });
      const shown = (/** @type {any} */ m) => !compare || compare.has(m.session);
      for (const c of (data.compactions?.items || []).filter(shown)) body += item(c.i0 != null ? ref("event", c.i0) : "", `Compaction (${c.trigger || "trigger unknown"}, ${c.strategy || ""}) in ${ctx.sessionLabel(c.session)}: ${c.pre != null ? fmt.tok(c.pre) : "?"} → ${c.post != null ? fmt.tok(c.post) : "?"} tokens`, `<line x1="${r1(x(c.t))}" x2="${r1(x(c.t))}" y1="${c.pre != null ? r1(y(c.pre)) : y0}" y2="${c.post != null ? r1(y(c.post)) : y1}" stroke="var(--uas-warn)" stroke-width="3" marker-end="url(#uasx-arrow)"/><text x="${r1(x(c.t) + 5)}" y="${y0 + 14}">⇣ compaction</text>`);
      for (const r of (data.resets?.items || []).filter(shown)) body += item(itemRef("resets", r), `Context reset in ${ctx.sessionLabel(r.session)}: new conversation (${r.evidence})`, `<line x1="${r1(x(r.t))}" x2="${r1(x(r.t))}" y1="${y0}" y2="${y1}" stroke="var(--uas-bad)" stroke-width="2" stroke-dasharray="5 3"/><text x="${r1(x(r.t) + 5)}" y="${y0 + 30}">↺ reset</text>`);
      const chart = `${svgOpen(w, h, "Context growth per session in measured prompt tokens")}<defs><marker id="uasx-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8Z" fill="currentColor"/></marker></defs><rect data-brush x="${x0}" y="0" width="${x1 - x0}" height="${h}" fill="transparent"/>${axis(ctx, x0, x1, y1, 22)}<g data-lane="context" tabindex="0" aria-label="Context points">${body}</g>${playhead(ctx, x0, x1, y0, y1)}</svg>`;
      // pressure comparison: peak utilization per session (measured tokens ÷ known window)
      const peaks = ids.map(id => { const ps = bySess.get(id), b = biggest(ps, p => p.tokens); return { key: ctx.sessionLabel(id), value: b?.window ? b.tokens / b.window : null, fill: ctx.modelColor(ctx.sessions.get(id)?.model), ref: itemRef("context", b), label: `${ctx.sessionLabel(id)} peak ${fmt.tok(b?.tokens)}${b?.window ? ` = ${fmt.pct(b.tokens / b.window)} of window` : " (window unavailable)"}` }; }).sort((a, b) => (b.value || 0) - (a.value || 0));
      // memory map: recorded input sizes per part (characters, not tokens)
      const fp = (data.footprint?.groups || []).filter((/** @type {any} */ g) => !ctx.state.session || descOf(ctx, ctx.state.session).has(g.parts?.[0]));
      const parts = new Map();
      for (const g of fp) parts.set(g.parts?.[1], (parts.get(g.parts?.[1]) || 0) + (g.measures.chars.value || 0));
      const MW = Math.min(w - 20, 900), MH = 150, tiles = treemap([...parts].map(([k, v], i) => ({ key: k, value: v, fill: PALETTE[i % PALETTE.length] })), 0, 0, MW, MH);
      const map = tiles.length ? `${svgOpen(MW, MH, "Memory map of recorded input sizes in characters")}${tiles.map((/** @type {any} */ t) => `<g><rect x="${r1(t.x)}" y="${r1(t.y)}" width="${r1(t.w)}" height="${r1(t.h)}" fill="${t.fill}" fill-opacity=".6" stroke="rgba(0,0,0,.5)"/>${t.w > 80 && t.h > 30 ? `<text x="${r1(t.x + 4)}" y="${r1(t.y + 16)}">${esc(t.key)}</text><text class="mono" x="${r1(t.x + 4)}" y="${r1(t.y + 31)}">${fmt.chars(t.value)}</text>` : ""}<title>${esc(`${t.key}: ${fmt.chars(t.value)} (recorded characters)`)}</title></g>`).join("")}</svg>` : `<p class="uasx-note">No recorded input sizes.</p>`;
      const defs = (data.definitions?.items || []).map((/** @type {any} */ d) => `${d.tools} tool definitions${d.deferred ? ` (${d.deferred} deferred)` : ""} on ${esc(d.surface)}${d.size != null ? `, ${fmt.chars(d.size)}` : " — definition size not recorded"}`).join("; ");
      el.innerHTML = `${chart}<p class="uasx-note">Lines are measured prompt tokens per inference call (one line per session; line style distinguishes sessions). Dotted horizontal lines are model windows.${compare ? " Comparing selected sessions." : " Use ⇆ in Branches to compare a parent with its children."}</p>`
        + `<h4>Context pressure (peak ÷ window)</h4>${peaks.length ? barList(peaks, Math.min(w - 20, 900), fmt.pct, "Context pressure by session") : `<p class="uasx-note">No context measurements in range.</p>`}`
        + `<h4>What fills the context ${prov("derived", "Sums of recorded character counts measured before redaction")}</h4>${map}<p class="uasx-note">Sizes are characters measured before redaction, not tokens; precise token composition is not recorded.${defs ? ` ${defs}.` : ""}</p>`;
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      const pts = data.points?.items || [], b = biggest(pts, p => (p.window ? p.tokens / p.window : 0));
      return `${pts.length} context measurement(s). ${b?.window ? `Highest pressure: ${ctx.sessionLabel(b.session)} at ${fmt.pct(b.tokens / b.window)} of its window (${fmt.clock(b.t)}).` : ""} ${(data.compactions?.items || []).length} compaction(s), ${(data.resets?.items || []).length} reset(s).`;
    },
  });
  function descOf(/** @type {any} */ ctx, /** @type {string} */ id) {
    const out = new Set(), walk = (/** @type {string} */ s) => { if (out.has(s)) return; out.add(s); for (const c of ctx.sessions.get(s)?.children || []) walk(c); };
    walk(id);
    return out;
  }

  /** Treemap SVG of [{ key, value, fill, act?, label }]; tiles larger than the median are labelled. */
  function tiles(/** @type {any[]} */ rows, /** @type {number} */ w, /** @type {number} */ h, /** @type {(v: number) => string} */ unit, /** @type {string} */ label) {
    const ts = treemap(rows, 0, 0, w, h);
    if (!ts.length) return "";
    return `${svgOpen(w, h, label)}<g data-lane="${esc(label)}" tabindex="0" aria-label="${esc(label)}">${ts.map((/** @type {any} */ t) => {
      const inner = `<rect x="${r1(t.x)}" y="${r1(t.y)}" width="${r1(Math.max(0, t.w - 1))}" height="${r1(Math.max(0, t.h - 1))}" fill="${t.fill}" fill-opacity="${t.dim ? 0.3 : 0.7}" stroke="rgba(0,0,0,.55)"/>${t.w > 90 && t.h > 34 ? `<text x="${r1(t.x + 5)}" y="${r1(t.y + 17)}">${esc(String(t.key).slice(0, Math.floor(t.w / 9)))}</text><text class="mono" x="${r1(t.x + 5)}" y="${r1(t.y + 33)}">${esc(unit(t.value))}</text>` : ""}`;
      const title = t.label || `${t.key}: ${unit(t.value)}`;
      return t.ref ? item(t.ref, title, inner) : `<g${t.act || ""} tabindex="-1" role="button" aria-label="${esc(title)}">${inner}<title>${esc(title)}</title></g>`;
    }).join("")}</g></svg>`;
  }

  const mcp = view({
    id: "mcp", label: "MCP", glyph: "⚙",
    categories: ["tool", "mcp", "security"], fields: ["tools.args", "tools.result", "tools.durationMs", "tools.ok", "rpc.*", "definitions.*", "security.kind"],
    representations: ["treemap of response sizes by server › tool", "argument vs response bars per tool", "largest individual responses", "definition overhead", "failures and blocked calls"],
    interactions: ["filter by tool (click a tile)", "inspect a call", "drill down server → tool → call"],
    zoom: { run: "server › tool aggregates", phase: "aggregates in range", turn: "largest individual calls", event: "individual calls and RPCs" },
    missing: "Sizes are recorded characters (and bytes where recorded); they are never relabelled as tokens.",
    available: needs("tools"),
    query: (/** @type {any} */ ctx) => ({
      byTool: { from: "tools", where: ctx.where("tools"), range: ctx.range, groupBy: ["server", "name"], groupLimit: 40, measures: { args: ["sum", "args.chars"], result: ["sum", "result.chars"], bytes: ["sum", "result.bytes"], ms: ["sum", "durationMs"], max: ["max", "result.chars"] }, items: false },
      failedBy: { from: "tools", where: ctx.where("tools", { ok: false }), range: ctx.range, groupBy: ["server", "name"], groupLimit: 40, items: false },
      biggest: { from: "tools", where: ctx.where("tools"), range: ctx.range, items: { sort: "result.chars", desc: true, limit: 12 } },
      failed: { from: "tools", where: ctx.where("tools", { ok: false }), range: ctx.range, items: { limit: 20 } },
      blocked: { from: "security", where: ctx.where("security", { kind: "mcp-block" }), range: ctx.range, items: { limit: 20 } },
      definitions: { from: "definitions", where: ctx.where("definitions"), items: { limit: 20 } },
    }),
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const w = ctx.width - 10, groups = data.byTool?.groups || [], servers = [...new Set(groups.map((/** @type {any} */ g) => g.parts?.[0]))];
      const f = ctx.state.filter.tool, failN = new Map((data.failedBy?.groups || []).map((/** @type {any} */ g) => [g.key, g.count]));
      const rows = groups.map((/** @type {any} */ g) => ({ key: g.parts ? `${g.parts[0] || "built-in"} › ${g.parts[1] ?? "(other)"}` : g.key, value: g.measures.result.value || 0, fill: PALETTE[servers.indexOf(g.parts?.[0]) % PALETTE.length], dim: f && g.parts?.[1] !== f,
        act: ` data-act="filter" data-key="tool" data-value="${f === g.parts?.[1] ? "" : esc(g.parts?.[1] || "")}"`, label: `${g.key}: ${g.count} call(s), ${fmt.chars(g.measures.result.value)} returned, ${fmt.chars(g.measures.args.value)} sent${failN.get(g.key) ? `, ${failN.get(g.key)} failed` : ""}. Click to filter every view to this tool.` }));
      const map = tiles(rows, w, clamp(Math.round(ctx.height - 150), 160, 900), fmt.chars, "MCP response size by server and tool (characters)");
      const totalArgs = sum(groups, (/** @type {any} */ g) => g.measures.args.value), totalRes = sum(groups, (/** @type {any} */ g) => g.measures.result.value);
      const big = (data.biggest?.items || []).filter((/** @type {any} */ t) => t.result?.chars != null);
      const median = big.length ? big[Math.floor(big.length / 2)].result.chars : 0;
      const bigRows = big.map((/** @type {any} */ t) => ({ key: `${t.name} #${t.index}`, value: t.result.chars, fill: t.result.chars > 4 * median ? "var(--uas-warn)" : PALETTE[0], ref: ref("tool", t.index), extra: `${t.args?.chars != null ? `← ${fmt.chars(t.args.chars)} args` : ""}${t.result.bytes != null ? ` · ${fmt.bytes(t.result.bytes)}` : ""}${t.durationMs != null ? ` · ${fmt.ms(t.durationMs)}` : ""}`, label: `${toolLabel(t, ctx)}` }));
      const defs = (data.definitions?.items || []);
      const fails = [...(data.failed?.items || []).map((/** @type {any} */ t) => ({ t: t.t, r: ref("tool", t.index), txt: `✗ ${t.name} failed in ${ctx.sessionLabel(t.session)}` })), ...(data.blocked?.items || []).map((/** @type {any} */ s) => ({ t: s.t, r: ref("security", s.index), txt: `⛔ blocked ${s.server || ""}${s.tool ? ` › ${s.tool}` : ""}: ${s.cause || s.label || ""}` }))].sort((a, b) => a.t - b.t);
      el.innerHTML = `<div class="uasx-kpis">${kpi("tool calls", fmt.n(sum(groups, (/** @type {any} */ g) => g.count)))}${kpi("chars sent as arguments", fmt.n(totalArgs), "recorded", "Recorded character counts")}${kpi("chars returned", fmt.n(totalRes), "recorded", "Recorded character counts")}${kpi("servers", String(servers.length))}${kpi("failed / blocked", `${(data.failed?.total) || 0} / ${(data.blocked?.total) || 0}`)}</div>`
        + `<h4>Where response volume comes from</h4>${map || `<p class="uasx-note">No measured MCP responses in range.</p>`}<p class="uasx-note">Tile area is proportional to response characters. Faded tiles are outside the tool filter. Click a tile to filter every view.</p>`
        + `<h4>Largest individual responses</h4>${bigRows.length ? barList(bigRows, w, fmt.chars, "Largest tool responses") : `<p class="uasx-note">No response sizes recorded.</p>`}`
        + `<h4>Tool definition overhead</h4>${defs.length ? `<table><thead><tr><th>surface</th><th>session</th><th>tools</th><th>deferred</th><th>definition size</th></tr></thead><tbody>${defs.map((/** @type {any} */ d) => `<tr><td>${esc(d.surface)}</td><td>${esc(ctx.sessionLabel(d.session))}</td><td class="n">${d.tools ?? "—"}</td><td class="n">${d.deferred ?? "—"}</td><td class="n">${d.size != null ? fmt.chars(d.size) : `not recorded ${prov("unavailable")}`}</td></tr>`).join("")}</tbody></table>` : `<p class="uasx-note">No tool catalogue recorded.</p>`}`
        + `<h4>Failures and gateway blocks</h4>${fails.length ? `<ol class="mono" style="font-size:14px;padding-left:22px">${fails.map(x => `<li data-ref="${esc(x.r)}" tabindex="-1" role="button">${fmt.clock(x.t)} · ${esc(x.txt)}</li>`).join("")}</ol>` : `<p class="uasx-note">No failed or blocked MCP calls in range.</p>`}`;
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      const g = [...(data.byTool?.groups || [])].sort((a, b) => (b.measures.result.value || 0) - (a.measures.result.value || 0)), b = data.biggest?.items?.[0];
      return `${g.length} tool(s) in range. ${g[0] ? `${String(g[0].key).replace("(none) › ", "built-in › ")} returned the most (${fmt.chars(g[0].measures.result.value)}).` : ""} ${b?.result?.chars != null ? `Largest single response: ${b.name} with ${fmt.chars(b.result.chars)}.` : ""} ${data.failed?.total || 0} failed, ${data.blocked?.total || 0} blocked.`;
    },
  });

  const economics = view({
    id: "economics", label: "Economics", glyph: "¤",
    categories: ["inference", "cost"], fields: ["calls.cost", "calls.tokens", "sessions.cost", "cost.recorded", "cost.derived"],
    representations: ["cumulative cost curve", "treemap of exclusive cost per session (no double counting)", "per-model cost bars", "most expensive calls", "recorded vs derived totals"],
    interactions: ["inspect an expensive call", "jump to a session", "brush a time range"],
    zoom: { run: "cumulative curve + per-session treemap", phase: "curve in range", turn: "expensive calls", event: "individual call costs" },
    missing: "Derived costs come from recorded per-call units; recorded totals are shown beside them and never summed together. Unpriced calls are counted, not guessed.",
    available: needs("inference"),
    query: (/** @type {any} */ ctx) => ({
      curve: { from: "calls", where: ctx.where("calls"), range: ctx.range, bins: { n: ctx.binsN, cumulative: true }, measures: { cost: ["sum", "cost.value"], input: ["sum", "tokens.input"], cached: ["sum", "tokens.cacheRead"] }, items: false },
      byModel: { from: "calls", where: ctx.where("calls"), range: ctx.range, groupBy: "model", measures: { cost: ["sum", "cost.value"], input: ["sum", "tokens.input"], cached: ["sum", "tokens.cacheRead"] }, items: false },
      top: { from: "calls", where: ctx.where("calls"), range: ctx.range, items: { sort: "cost.value", desc: true, limit: 10 } },
    }),
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const w = ctx.width - 10, h = clamp(Math.round(ctx.height - 150), 180, 900), x0 = 64, x1 = w - 10, y0 = 10, y1 = h - 22;
      const bins = data.curve?.bins || [], last = bins[bins.length - 1]?.measures?.cost?.cumulative || 0;
      const x = scale(ctx.range, [x0, x1]), y = scale([0, Math.max(1e-9, last)], [y1, y0]);
      const path = bins.map((/** @type {any} */ b, /** @type {number} */ i) => `${i ? "L" : "M"}${r1(x(b.t0))},${r1(y((b.measures.cost.cumulative || 0) - (b.measures.cost.value || 0)))}L${r1(x(b.t1))},${r1(y(b.measures.cost.cumulative || 0))}`).join("");
      const ticks = [0.25, 0.5, 0.75, 1].map(k => `<line x1="${x0}" x2="${x1}" y1="${r1(y(last * k))}" y2="${r1(y(last * k))}" stroke="currentColor" opacity=".08"/><text class="dim mono" x="${x0 - 4}" y="${r1(y(last * k) + 4)}" text-anchor="end">${fmt.aic(last * k)}</text>`).join("");
      const top = (data.top?.items || []).filter((/** @type {any} */ c) => c.cost?.value != null);
      const marks = top.map((/** @type {any} */ c) => item(ref("call", c.index), callLabel(c, ctx), glyphAt("star", x(c.t), y1 - 8, 7, ctx.modelColor(c.model)))).join("");
      const curve = last ? `${svgOpen(w, h, "Cumulative derived cost over time")}<rect data-brush x="${x0}" y="0" width="${x1 - x0}" height="${h}" fill="transparent"/>${ticks}${axis(ctx, x0, x1, y1, 22)}<path d="${path}L${r1(x1)},${r1(y(last))}" fill="none" stroke="var(--uas-sel)" stroke-width="3"/><g data-lane="expensive" tabindex="0" aria-label="Most expensive calls">${marks}</g>${playhead(ctx, x0, x1, y0, y1)}</svg>` : `<p class="uasx-note">No priced inference calls in range: cost is unavailable rather than zero.</p>`;
      // exclusive cost per agent session sums to the run total without double counting
      const sess = (ctx.struct.sessions || []).filter((/** @type {any} */ s) => (s.kind === "agent" || s.kind === "subagent") && (!ctx.state.session || descOf(ctx, ctx.state.session).has(s.id)));
      const tm = tiles(sess.map((/** @type {any} */ s, /** @type {number} */ i) => ({ key: s.label, value: s.cost?.exclusive?.value || 0, fill: ctx.modelColor(s.model), act: ` data-session="${esc(s.id)}"`, label: `${s.label}: ${fmt.aic(s.cost?.exclusive?.value)} exclusive (${s.cost?.exclusive?.calls ?? 0} calls${s.cost?.exclusive?.missing ? `, ${s.cost.exclusive.missing} unpriced` : ""}); ${fmt.aic(s.cost?.inclusive?.value)} including children. Click to focus.` })), Math.min(w, 1100), 180, fmt.aic, "Exclusive cost per agent session");
      const models = (data.byModel?.groups || []).map((/** @type {any} */ g) => ({ key: g.key, value: g.measures.cost.n ? g.measures.cost.value : null, fill: ctx.modelColor(g.key), extra: g.measures.input.value ? `· cache ${fmt.pct((g.measures.cached.value || 0) / g.measures.input.value)} of input` : "", label: `${g.key}: ${g.measures.cost.n ? fmt.aic(g.measures.cost.value) : "cost not recorded"}` })).sort((/** @type {any} */ a, /** @type {any} */ b) => (b.value || 0) - (a.value || 0));
      const c = ctx.struct.cost?.[0] || {}, rec = (ctx.struct.cost || []).flatMap((/** @type {any} */ k) => k.recorded || []);
      const allIn = sum(bins, (/** @type {any} */ b) => b.measures.input.value), allCached = sum(bins, (/** @type {any} */ b) => b.measures.cached.value);
      el.innerHTML = `<div class="uasx-kpis">${kpi("derived from calls", fmt.aic(sum(ctx.struct.cost || [], (/** @type {any} */ k) => k.derived?.value)), "derived", "Sum of recorded per-call AIC units")}${rec.map((/** @type {any} */ r) => kpi(r.label, fmt.aic(r.value), "recorded", r.source)).join("")}${kpi("of input served from cache", allIn ? fmt.pct(allCached / allIn) : "—", allIn ? "recorded" : "unavailable")}${kpi("calls unpriced", String(c.derived?.missing ?? 0))}</div>`
        + `<h4>Where cost accumulates</h4>${curve}<p class="uasx-note">Step curve of cumulative derived cost; ★ marks the most expensive calls. Brush to zoom into a burst.</p>`
        + `<h4>Cost by session (exclusive, sums to the total)</h4>${tm || `<p class="uasx-note">No session costs.</p>`}`
        + `<h4>Cost by model</h4>${models.length ? barList(models, Math.min(w, 1100), fmt.aic, "Cost by model") : ""}`
        + `<h4>Most expensive calls</h4>${top.length ? barList(top.map((/** @type {any} */ c) => ({ key: `${ctx.sessionLabel(c.session)} · ${c.model}`, value: c.cost.value, fill: ctx.modelColor(c.model), ref: ref("call", c.index), extra: `· in ${fmt.tok(c.tokens?.input)}`, label: callLabel(c, ctx) })), Math.min(w, 1100), fmt.aic, "Most expensive calls") : `<p class="uasx-note">No priced calls.</p>`}`;
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      const t = data.top?.items?.[0], bins = data.curve?.bins || [];
      const total = bins[bins.length - 1]?.measures?.cost?.cumulative;
      const s = [...(ctx.struct.sessions || [])].filter((/** @type {any} */ x) => x.cost?.exclusive?.value).sort((a, b) => b.cost.exclusive.value - a.cost.exclusive.value)[0];
      return `${total ? `${fmt.aic(total)} derived cost in range.` : "Cost unavailable in range."} ${s ? `${s.label} spent the most (${fmt.aic(s.cost.exclusive.value)} exclusive).` : ""} ${t?.cost?.value != null ? `Most expensive call: ${t.model} in ${ctx.sessionLabel(t.session)} at ${fmt.clock(t.t)} (${fmt.aic(t.cost.value)}).` : ""}`;
    },
  });

  const SEC_ROWS = [
    { id: "network", label: "Network / firewall", from: "network", glyph: "diamond" },
    { id: "security", label: "Policy & gateway", from: "security", glyph: "square" },
    { id: "safe", label: "Safe outputs", from: "safeOutputs", glyph: "circle" },
    { id: "routing", label: "Routing policy", from: "routing", glyph: "triangle" },
    { id: "audit", label: "Audit / provenance", from: "events", glyph: "star" },
  ];
  const security = view({
    id: "security", label: "Security", glyph: "⛨",
    categories: ["network", "security", "safe-output", "routing", "audit"], fields: ["network.verdict", "network.host", "security.kind", "security.severity", "safeOutputs.status", "routing.kind", "events.cat"],
    representations: ["intervention strip per control", "destination table by verdict", "safe-output pipeline (request → execution → result)", "trigger → control → session list"],
    interactions: ["inspect an intervention", "jump to the affected session", "filter by text (host, tool)"],
    zoom: { run: "counts per control", phase: "intervention strip", turn: "individual interventions", event: "individual decisions" },
    missing: "Only recorded decisions are shown; payloads are never displayed, only sizes and hosts that survived sanitization.",
    available: () => true,
    query: (/** @type {any} */ ctx) => ({
      network: { from: "network", where: ctx.where("network"), range: ctx.range, items: { limit: ctx.budget } },
      hosts: { from: "network", where: ctx.where("network"), range: ctx.range, groupBy: ["host", "verdict"], groupLimit: 30, items: false },
      security: { from: "security", where: ctx.where("security"), range: ctx.range, items: { limit: ctx.budget } },
      safe: { from: "safeOutputs", where: ctx.where("safeOutputs"), range: ctx.range, items: { limit: 60 } },
      routing: { from: "routing", where: ctx.where("routing", { kind: "policy" }), range: ctx.range, items: { limit: 40 } },
      audit: { from: "events", where: ctx.where("events", { cat: "audit" }), range: ctx.range, items: { limit: 60 } },
    }),
    render(/** @type {HTMLElement} */ el, /** @type {any} */ data, /** @type {any} */ ctx) {
      const w = ctx.width - 10, x0 = GUTTER, x1 = w - 10, RH = clamp(Math.floor(((ctx.height || 0) - 150) / SEC_ROWS.length), 40, 96), h = SEC_ROWS.length * RH + 26, x = scale(ctx.range, [x0, x1]);
      const bad = (/** @type {any} */ e) => e.verdict === "blocked" || e.severity === "blocked" || e.status === "failed" || e.kind === "mcp-block" || e.kind === "network-block";
      const lanes = SEC_ROWS.map((r, i) => {
        const its = data[r.id]?.items || [], y = i * RH + RH / 2;
        const marks = its.map((/** @type {any} */ e) => {
          const blocked = bad(e), from = r.id === "safe" ? "safeOutputs" : r.id === "audit" ? "events" : r.from;
          const label = r.id === "network" ? `${e.verdict || e.decision || "observed"} ${e.method || ""} ${e.host || "?"}${e.status ? ` (${e.status})` : ""}` : r.id === "security" ? `${e.severity || ""} ${e.label || e.kind}${e.tool ? ` · ${e.tool}` : ""}${e.host ? ` · ${e.host}` : ""} in ${ctx.sessionLabel(e.session)}${e.cause ? ` — cause: ${e.cause}` : ""}` : r.id === "safe" ? `safe output ${e.type}: ${e.status || "pending"}${e.staged ? " (staged)" : ""}` : r.id === "routing" ? `routing policy ${e.from || ""} → ${e.to || ""} (${e.source || "source n/a"})` : `${e.type}`;
          return item(itemRef(from, e), `${fmt.clock(e.t)} ${label}`, glyphAt(blocked ? "cross" : r.glyph, x(e.t), y, blocked ? 8 : 5, blocked ? BAD : r.id === "safe" ? OK : FAINT));
        }).join("");
        const total = data[r.id]?.total || 0, nBad = its.filter(bad).length;
        return `<g data-lane="${r.id}" tabindex="0" role="group" aria-label="${esc(`${r.label}: ${total} event(s), ${nBad} intervention(s)`)}"><rect class="lane-bg" data-brush x="${x0}" y="${i * RH + 2}" width="${x1 - x0}" height="${RH - 4}" fill="currentColor" opacity=".03"/><text x="8" y="${y + 5}">${esc(r.label)}</text><text class="dim mono" x="${x0 - 8}" y="${y + 5}" text-anchor="end">${total}${nBad ? ` · ${nBad}✗` : ""}</text>${marks}${data[r.id]?.truncated ? `<text class="dim" x="${x1}" y="${i * RH + 12}" text-anchor="end">top ${its.length} of ${total}</text>` : ""}</g>`;
      }).join("");
      const strip = `${svgOpen(w, h, "Security controls over time; crosses are interventions")}${lanes}${axis(ctx, x0, x1, h - 26, 22)}${playhead(ctx, x0, x1, 0, h - 26)}</svg>`;
      const hosts = new Map();
      for (const g of data.hosts?.groups || []) { const [host, verdict] = g.parts || [g.key, ""]; const o = hosts.get(host) || hosts.set(host, { host, allowed: 0, blocked: 0, other: 0 }).get(host); o[verdict === "blocked" ? "blocked" : verdict === "allowed" ? "allowed" : "other"] += g.count; }
      const hostRows = [...hosts.values()].sort((a, b) => b.blocked - a.blocked || (b.allowed + b.other) - (a.allowed + a.other));
      const sec = (data.security?.items || []).filter(bad);
      const pipe = (data.safe?.items || []).map((/** @type {any} */ s) => {
        const step = (/** @type {any} */ v, /** @type {string} */ l) => `<span title="${esc(l)}">${v ? "●" : "○"} ${esc(l)}</span>`;
        return `<li data-ref="${esc(itemRef("safeOutputs", s))}" tabindex="-1" role="button">${fmt.clock(s.t)} <b>${esc(s.type || "output")}</b> ${step(s.request, "requested")} → ${step(s.execution, "executed")} → ${s.status === "failed" ? "✗ failed" : s.status === "success" ? "✓ applied" : "… no result recorded"}${s.staged ? " (staged)" : ""}</li>`;
      }).join("");
      el.innerHTML = `<div class="uasx-kpis">${kpi("network requests", String(data.network?.total || 0))}${kpi("blocked destinations", String(hostRows.filter(r => r.blocked).length))}${kpi("policy / gateway decisions", String(data.security?.total || 0))}${kpi("safe outputs", String(data.safe?.total || 0))}${kpi("audit checkpoints", String(data.audit?.total || 0))}</div>`
        + `<h4>When controls intervened</h4>${strip}<p class="uasx-note">✗ marks a blocked or failed operation; other marks are observed decisions. Shape identifies the control, so the strip reads without colour.</p>`
        + `<h4>Which operation triggered them</h4>${sec.length ? `<table><thead><tr><th>time</th><th>control</th><th>operation</th><th>session</th><th>cause</th></tr></thead><tbody>${sec.map((/** @type {any} */ e) => `<tr data-ref="${esc(itemRef("security", e))}" tabindex="-1"><td class="mono">${fmt.clock(e.t)}</td><td>${esc(e.kind)}</td><td class="mono">${esc([e.server, e.tool, e.host].filter(Boolean).join(" › ") || e.label || "—")}</td><td><button type="button" data-session="${esc(e.session || "")}">${esc(ctx.sessionLabel(e.session))}</button></td><td>${esc(e.cause || "not recorded")}</td></tr>`).join("")}</tbody></table>` : `<p class="uasx-note">No blocking policy or gateway decisions recorded in range.</p>`}`
        + `<h4>Network destinations</h4>${hostRows.length ? `<table><thead><tr><th>host</th><th>allowed</th><th>blocked</th><th>other</th></tr></thead><tbody>${hostRows.slice(0, 16).map(r => `<tr><td class="mono">${r.blocked ? "⛔ " : ""}${esc(r.host)}</td><td class="n">${r.allowed}</td><td class="n">${r.blocked}</td><td class="n">${r.other}</td></tr>`).join("")}</tbody></table>${hostRows.length > 16 ? `<p class="uasx-note">${hostRows.length - 16} more destinations aggregated.</p>` : ""}` : `<p class="uasx-note">No network activity recorded.</p>`}`
        + `<h4>Safe-output pipeline</h4>${pipe ? `<ol style="font-size:15px;padding-left:22px">${pipe}</ol>` : `<p class="uasx-note">No safe outputs recorded.</p>`}`;
    },
    describe(/** @type {any} */ data, /** @type {any} */ ctx) {
      const blockedNet = (data.network?.items || []).filter((/** @type {any} */ e) => e.verdict === "blocked"), sec = (data.security?.items || []).filter((/** @type {any} */ e) => e.severity === "blocked");
      const failed = (data.safe?.items || []).filter((/** @type {any} */ s) => s.status === "failed").length;
      return `${data.network?.total || 0} network request(s), ${blockedNet.length} blocked${blockedNet[0] ? ` (first: ${blockedNet[0].host} at ${fmt.clock(blockedNet[0].t)})` : ""}. ${sec.length} blocking policy decision(s)${sec[0] ? `, first ${sec[0].kind} in ${ctx.sessionLabel(sec[0].session)}` : ""}. ${data.safe?.total || 0} safe output(s), ${failed} failed. ${data.audit?.total || 0} audit checkpoint(s).`;
    },
  });

  // ---------- registration ----------
  const VIEWS = [timeline, branches, models, context, mcp, economics, security];
  /** Registers every built-in track and view with the explorer registry (idempotent). */
  function registerAll() {
    for (const m of [...TRACKS, ...VIEWS]) if (!X.getModule(m.id, m.kind)) X.register(m);
  }
  registerAll();
  return { TRACKS, VIEWS, track, view, registerAll, helpers: { barList, stack, tiles, item, glyphAt, missingAt, svgOpen, axis, binBars } };
});
