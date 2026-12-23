/* Optional authoring pass. Only the existing graph and scene adapter own a visit. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroArt = api;
})(globalThis, function () {
  "use strict";

  // Default visual, detail allowance, minimum projected pixels for full detail.
  const roles = {
    subject: ["landmark", 3, 6], context: ["surface", 1, 64], path: ["route", 2, 12],
    boundary: ["barrier", 2, 18], evidence: ["population", 3, 4], hazard: ["barrier", 2, 10],
    atmosphere: ["atmosphere", 1, 96], reference: ["landmark", 2, 16],
  };
  const relations = ["contains", "connects", "flows-to", "blocks", "supports", "compares-with",
    "transforms-to", "threatens", "annotates"];
  const visuals = {
    landmark: ["cylinder", [1, 1.6, 1]], population: ["box", [.65, .75, .85]],
    route: ["box", [7, .08, .6]], ribbon: ["box", [7, .08, .6]], barrier: ["box", [.28, 2, 2]],
    enclosure: ["box", [4, .18, 2]], field: ["box", [1, 1, 1.8]], surface: ["box", [8, .1, 3]],
    trail: ["lines", [6, 1, 1]], callout: ["plane", [.3, .3, .1]], atmosphere: ["plane", [1, 1, 1]],
    voxels: ["box", [1, 1, 1]], // Proxy cost only; the transform node has no mesh.
  };
  // Small authored templates, not a layout solver. Positions can be overridden.
  const patterns = {
    "corridor-and-gate": { view: "structure", boundary: [2.7, 0, 0], path: [0, -.55, 0], evidence: [-.8, 0, 0] },
    "inside-outside": { view: "overview", boundary: [0, 1, 0], context: [0, -1, 0] },
    "layered-cutaway": { view: "cutaway", boundary: [0, 1.2, 0], reference: [0, -1.2, 0] },
    "guided-route": { view: "track", subject: [-3, .6, 0], hazard: [1, .6, 0] },
    "population-and-threshold": { view: "profile", boundary: [3, 0, 0], reference: [0, -1, 0] },
    "paired-worlds": { view: "orthographic-summary", subject: [-2, 0, 0], reference: [2, 0, 0] },
    "plan-depth-plan": { view: "overview", hazard: [0, 1, 0], reference: [0, -2, 0] },
  };
  const rigs = {
    overview: [0, 10, .01], structure: [4, 4, 9], cutaway: [-3, 3, 9],
    track: [6, 4, 7], profile: [0, 1.5, 10], "orthographic-summary": [0, 0, 10],
  };
  const lights = { focus: [2, 4, 3], cutaway: [-2, 3, 4], silhouette: [0, 2, -3],
    topographic: [-4, 3, 1], "flat-technical": [0, 1, 4] };
  function family(background, ink, muted, accent, edge, lighting, limit, mode) {
    return { background, ink, muted, accent, edge, lighting, limit, mode,
      colors: { subject: ink, context: muted, evidence: ink, hazard: ink, reference: muted,
        path: ink, atmosphere: muted, boundary: muted } };
  }
  const families = {
    "technical-ink": family("#102334", "#bee5ef", "#7196ad", "#ffbf62", "ink", "cutaway", 2, 0),
    "editorial-toon": family("#241e36", "#eadfff", "#998aba", "#84edc8", "bold", "focus", 4, 1),
    "data-topographic": family("#082c30", "#8ad4ca", "#568a91", "#ffad77", "contour", "topographic", 0, 2),
    "atmospheric-depth": family("#101932", "#aaceff", "#687fa6", "#ffd178", "fade", "silhouette", 8, 3),
  };
  const standard = { drawCalls: 64, instances: 4096, triangles: 100000, dynamicBytes: 524288 };
  const registry = { roles, relations, visuals, patterns, rigs, lights, families, standard };
  const text = x => typeof x === "string" && !!x.trim();
  const identifier = x => text(x) && /^[a-zA-Z][\w-]*$/.test(x);
  const unique = a => new Set(a).size === a.length;
  const tuple = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  const clamp = x => Math.max(0, Math.min(1, x));
  const area = r => r[2] * r[3];
  const screen = [0, 0, 1, 1];
  function intersect([x, y, w, h], [a, b, c, d]) {
    const left = Math.max(x, a), top = Math.max(y, b);
    return [left, top, Math.max(0, Math.min(x + w, a + c) - left), Math.max(0, Math.min(y + h, b + d) - top)];
  }
  // Sweep vertical strips so coincident occluders don't hide the same area twice.
  function coverage(rects) {
    if (rects.length < 2) return rects.length ? area(rects[0]) : 0;
    const edges = [...new Set(rects.flatMap(([x,,w]) => [x, x+w]))].sort((a,b) => a-b);
    const sorted = rects.toSorted((a,b) => a[1]-b[1]);
    let total = 0;
    for (let i = 1; i < edges.length; i++) {
      let bottom = -Infinity;
      for (const [x,y,w,h] of sorted) if (x < edges[i] && x+w > edges[i-1]) {
        total += Math.max(0, y+h - Math.max(y, bottom)) * (edges[i]-edges[i-1]);
        bottom = Math.max(y+h, bottom);
      }
    }
    return total;
  }
  function variation(seed, id, stage) {
    let hash = 2166136261;
    for (const c of `${seed}:${id}:${stage}`) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    return (hash >>> 0) / 4294967296;
  }
  function lod(role, pixels, allowance = roles[role][1]) {
    if (role === "atmosphere" && pixels < roles[role][2]) return 0;
    return Math.min(allowance, roles[role][1], pixels < roles[role][2] ? 1 : 3);
  }
  function dressing(spec, protectedAreas) {
    const { seed, cast, staging, style } = spec;
    const placed = [];
    for (const { id } of cast.filter(x => x.dressing).sort((a, b) => a.id < b.id ? -1 : 1)) {
      for (let i = 0; i < 64; i++) {
        const rand = axis => variation(seed, `${id}:${i}:${axis}`, staging[0].id);
        const rect = [rand("x") * .95, rand("y") * .95, .05, .05];
        if (![...protectedAreas, ...placed.map(p => p.rect)].some(r => area(intersect(r, rect)))) {
          placed.push({ id, rect, motif: style.motif });
          break;
        }
      }
    }
    return placed;
  }
  function identity(hybrid, ids, error, host) {
    const { keys = [], phases = [] } = hybrid;
    if (!text(hybrid.transition) || !keys.length || phases.length < 3 || phases[0]?.medium !== "2d" ||
        phases.at(-1)?.medium !== "2d" || phases.at(-1)?.exact !== true ||
        !phases.some(p => p.kind === "view") || !unique(phases.map(p => p.id)))
      error("endpoint", "hybrid", "Name the transition and finish a spatial view with an exact native 2D endpoint.");
    const members = keys.flatMap(k => k.members ?? [k.key]);
    if (!unique(members) || !members.every(identifier) || !unique(keys.flatMap(k => [k.source, k.target])) ||
        ["key", "spatial"].some(field => !unique(keys.map(k => k[field]))))
      error("identity", "hybrid", "Use one key per mark or disjoint explicit aggregation members.");
    for (const k of keys) {
      if (!identifier(k.key) || !ids.has(k.spatial) || !["source", "target"].every(f => /^#[a-zA-Z][\w-]*$/.test(k[f])) ||
          (k.members && !k.members.length)) error("identity", k.key, "Resolve both native IDs, members and the spatial ID.");
      if (host) for (const field of ["source", "target"]) {
        const matches = host.querySelectorAll(k[field]);
        const mark = matches[0];
        if (matches.length !== 1 || mark.closest("canvas") || mark.dataset.key !== k.key ||
            (k.members && mark.dataset.members !== k.members.join(" ")))
          error("identity", k.key, `Bind ${field} to one native mark with matching data-key and data-members.`);
      }
    }
    if (host && !text(hybrid.reason)) {
      const order = field => keys.map(k => host.querySelector(k[field]));
      const a = order("source"), b = order("target");
      if (a.some((m, i) => m.dataset.orientation !== b[i].dataset.orientation ||
          (i && (!(a[i-1].compareDocumentPosition(m) & 4) || !(b[i-1].compareDocumentPosition(b[i]) & 4)))))
        error("order", "hybrid", "Keep endpoint order and orientation, or explain the change.");
    }
    if ((hybrid.reorder || hybrid.reorient) && !text(hybrid.reason))
      error("order", "hybrid", "Explain why order or orientation changes.");
  }

  function check(spec, observed = {}) {
    const { id, seed, intent, cast = [], relationships = [], composition: c = {}, style = {},
      accessibility: access = {}, export: output = {}, hybrid, budget = "standard", medium } = spec;
    const stages = hybrid?.phases ?? spec.staging ?? [];
    const errors = [], warnings = [], metrics = [], overlays = [];
    const add = list => (code, role, repair) => list.push({ code, role, repair });
    const error = add(errors), warn = add(warnings);
    const ids = new Set(cast.map(x => x.id)), bands = c.depth ?? [];
    const paired = c.pattern === "paired-worlds" && !cast.some(x => x.visual === "voxels");
    const family = families[style.family];
    const accent = style.accentRole ?? "evidence";
    if (!identifier(id) || !Number.isSafeInteger(seed)) error("determinism", id, "Give the scene a stable ID and integer seed.");
    if (!text(intent?.claim) || !text(intent?.question) || !text(access.conclusion))
      error("conclusion", id, "State the claim, question and a textual conclusion.");
    if (!cast.length || ids.size !== cast.length || ![...ids].every(identifier))
      error("identity", id, "Name each cast member once with a stable ID.");
    if (!unique([...ids, ...cast.flatMap(x => x.members ?? [])]))
      error("identity", id, "Keep population membership disjoint and separate from cast IDs.");
    if ((medium && !["2d", "3d", "hybrid"].includes(medium)) || (medium === "hybrid" && !hybrid) ||
        (c.height !== undefined && !(Number.isFinite(c.height) && c.height > 0)))
      error("composition", id, "Choose an available medium and positive camera height.");
    if (!Object.hasOwn(patterns, c.pattern) || !Object.hasOwn(families, style.family) || !text(style.motif) ||
        (style.lighting && !Object.hasOwn(lights, style.lighting)) || style.forbidden?.includes(style.motif))
      error("registry", id, "Choose a registered pattern, family, light and permitted motif.");
    if (!["subject", "evidence", "hazard"].includes(accent) ||
        !access.redundantCues?.some(x => ["count", "direct-label", "shape", "pattern", "text"].includes(x)))
      error("palette", accent, "Choose one factual accent role and add a non-color cue.");
    if (style.family === "atmospheric-depth" && intent?.model === "exact")
      error("lookup", id, "Use native marks, not atmospheric depth, for exact lookup.");
    if (bands.length < 2 || bands.length > 4 || !unique(bands))
      warn("depth", id, "Group the composition into two to four distinct bands.");
    if (!stages.length || !unique(stages.map(s => s.id)) || !stages.every(s => identifier(s.id) && s.readable !== false) ||
        output.stage !== stages.at(-1)?.id || output.ambient !== "neutral")
      error("still", id, "Name each readable beat and export the last hold with neutral ambient.");
    for (const r of relationships) {
      if (!relations.includes(r.type) || !ids.has(r.from) || !ids.has(r.to) || r.from === r.to)
        error("relationship", r.from, "Connect distinct cast IDs using a registered relationship.");
    }
    for (const [i, stage] of stages.entries()) {
      const focus = [stage.focus ?? c.focus].flat();
      if (!focus.length || !unique(focus) || focus.length > (paired ? 2 : 1) ||
          focus.some(f => !ids.has(f) || cast.find(x => x.id === f)?.dressing))
        error("focus", stage.id, "Choose one primary cast ID (two only for paired worlds without volumes).");
      if (stage.view && !Object.hasOwn(rigs, stage.view)) error("rig", stage.id, "Choose a registered camera rig.");
      if ((stage.action && !["peel", "remove", "clear"].includes(stage.action)) ||
          ((stage.action || stage.target) && !cast.some(x => x.id === stage.target || x.role === stage.target)))
        error("action", stage.id, "Select an action and resolve its target to a role or cast ID.");
      if ((stage.kind === "encoding" && stage.cameraLocked !== true) ||
          ((stage.kind === "encoding" || stage.hold || stage.cameraLocked) && (stage.view || stage.kind === "view")))
        error("camera-lock", stage.id, "Separate camera moves from encoding and holds.");
      if (i && (stage.view || stage.kind === "view") && !relationships.some(r => !stage.reveals || stage.reveals === r.type))
        error("camera", stage.id, "Name a relationship the move reveals.");
      if (stage.action === "peel" && !cast.some(x => x.role === "boundary" && [x.role, x.id].includes(stage.target) &&
          relationships.some(r => ["blocks", "contains"].includes(r.type) && r.from === x.id)))
        error("peel", stage.id, "Peel only a boundary that contains or blocks a mark.");
    }
    if (hybrid) {
      identity(hybrid, ids, error);
      if (medium === "2d" || spec.staging || hybrid.keys?.some(k => cast.find(x => x.id === k.spatial)?.dressing))
        error("phases", id, "Use hybrid.phases as the only staging list and map substantive spatial marks.");
      for (const key of hybrid.keys ?? []) {
        const population = cast.find(x => x.id === key.spatial)?.members;
        if (population && population.join(" ") !== key.members?.join(" "))
          error("identity", key.key, "Carry every population member in the same order through aggregation.");
      }
    }
    for (const rect of [c.copySafe, c.focusArea, ...(c.regions ?? [])].filter(Boolean))
      if (!tuple(rect, 4) || rect[2] <= 0 || rect[3] <= 0 || rect.some(v => v < 0) || rect[0]+rect[2] > 1 || rect[1]+rect[3] > 1)
        error("region", id, "Give normalized x,y,width,height.");
    const totals = { drawCalls: 0, triangles: 0, instances: 0, dynamicBytes: 0 };
    const counts = new Map(), materials = new Set();
    const protectedAreas = [c.copySafe, c.focusArea, ...(c.regions ?? [])].filter(Boolean);
    const rectOf = x => observed.rects?.[x.id] ?? x.rect;
    const occluders = cast.filter(x => x.foreground && tuple(rectOf(x), 4));
    for (const item of cast) {
      const { role, id: key, visual = roles[role]?.[0], native, count, members } = item;
      const name = `${role}:${key}`;
      if (!Object.hasOwn(roles, role) || !Object.hasOwn(visuals, visual))
        error("role", name, "Use a registered role and visual even on native overrides.");
      const volume = item.volume;
      if (visual === "voxels") {
        if (!volume || medium === "2d" || item.dressing || native || members || count != null || item.source ||
            item.size || item.ambient || volume.ambient || volume.decorative || volume.parent != null ||
            volume.position != null || volume.id != null)
          error("volume", name, "Give one spatial cast member a volume. Put id and position on the mark, size in volume.");
        const palette = Object.keys(volume?.palette ?? {});
        if (!palette.length || palette.length > 6 || !palette.every(identifier))
          error("palette", name, "Use one to six named semantic voxel materials.");
        for (const stage of stages) if ([role, key].includes(stage.target) && stage.action) {
          const field = { peel: "position.y", clear: "position.z", remove: "opacity" }[stage.action];
          if (volume?.bind?.[field]) error("action", name, `Give ${field} one owner: stage action or graph binding.`);
        }
      } else if (volume != null) error("volume", name, 'Use visual: "voxels" with a volume.');
      if (item.ambient && (role === "evidence" || visual === "callout" || item.measured || item.axis || item.label))
        error("ambient", name, "Keep measured marks, evidence, labels and axes still.");
      if ((item.position && !tuple(item.position, 3)) || (item.size && (!tuple(item.size, 3) || item.size.some(x => x <= 0))) ||
          (item.detail != null && (!Number.isInteger(item.detail) || item.detail < 1 || item.detail > roles[role]?.[1])) ||
          (item.maxOcclusion != null && (!Number.isFinite(item.maxOcclusion) || clamp(item.maxOcclusion) !== item.maxOcclusion)) ||
          (count != null && (!Number.isSafeInteger(count) || count < 1)) ||
          (members && (!members.length || !unique(members) || !members.every(identifier) || (count && members.length !== count))))
        error("detail", name, "Use finite placement, positive sizes, stable members and bounded detail.");
      if (item.dressing && (!["context", "atmosphere"].includes(role) || !(item.motif === style.motif ||
          relationships.some(r => r.from === key || r.to === key))))
        error("dressing", name, "Justify removable context by relationship or recurring motif.");
      if (native && (medium === "2d" || item.dressing || !item.budget || item.budget.drawCalls < 1 ||
          !Object.keys(standard).every(k => Number.isSafeInteger(item.budget[k]) && item.budget[k] >= 0)))
        error("native", name, "Declare calls, triangles, instances and dynamic bytes for native work.");
      if (native?.pass?.setup && !native.pass.dispose) error("lifecycle", name, "Dispose resources acquired during setup.");
      if (medium !== "2d" && !item.dressing) {
        const n = members?.length ?? count ?? (visual === "population" ? 1 : 0);
        const geometry = native?.geometry ?? visuals[visual]?.[0];
        const triangles = typeof geometry === "object"
          ? (geometry.mode && geometry.mode !== "triangles" ? 0 : (geometry.indices?.length ?? geometry.positions.length/3)/3)
          : ({ cylinder: 128, sphere: 1024, box: 12, plane: 2, lines: 0, points: 0 })[geometry] ?? 0;
        if (native && (item.budget?.triangles < triangles * (n || 1) || item.budget?.instances < n || item.budget?.dynamicBytes < n*76))
          error("budget", name, "Include the geometry and instance uploads in the native budget.");
        const cost = native ? item.budget : { drawCalls: 1, triangles: triangles * (n || 1), instances: n, dynamicBytes: n * 76 };
        for (const k of Object.keys(totals)) totals[k] += cost?.[k] ?? 0;
        if (volume?.maxPatches) {
          // Worst case: new tiles, old and new pages, and one new macro per patch.
          totals.dynamicBytes += volume.maxPatches * (512 * (volume.channels?.length ?? 1) + 9);
          if (volume.editable) {
            totals.drawCalls += Math.min(2, volume.maxPatches);
            totals.triangles += 2 * volume.maxPatches;
            totals.instances += volume.maxPatches;
          }
        }
        materials.add(native?.material?.program ?? native?.material ?? style.family);
        if (!n) counts.set(`${role}:${visual}`, (counts.get(`${role}:${visual}`) ?? 0) + 1);
      }
      const rect = rectOf(item);
      if (item.critical && !rect) error("safe-area", name, "Supply a critical label rectangle.");
      if (!rect) continue;
      if (!tuple(rect, 4) || rect[2] <= 0 || rect[3] <= 0) {
        error("region", name, "Supply a positive normalized silhouette.");
        continue;
      }
      const protectedMark = ["subject", "evidence"].includes(role) || c.protect?.includes(`${key}-silhouette`);
      if (protectedMark) protectedAreas.push(rect);
      const clipped = intersect(rect, screen);
      const covered = coverage(occluders.filter(o => o !== item).map(o => intersect(clipped, rectOf(o))));
      const intrusion = clamp(covered / area(rect)), visible = clamp(area(clipped) / area(rect) - intrusion);
      const pixels = Math.min(rect[2] * (observed.width ?? 1920), rect[3] * (observed.height ?? 1080));
      metrics.push({ key, role, visible, intrusion, pixels, dominance: visible * area(rect) * (item.contrast ?? 1) });
      overlays.push({ key, rect, kind: item.foreground ? "occluder" : "silhouette" });
      if (protectedMark && visible < (role === "evidence" ? .9 : .8)) warn("visibility", name, "Move the silhouette inside the frame or peel the shell.");
      if (protectedMark && intrusion > Math.min(.15, item.maxOcclusion ?? .15)) warn("occlusion", name, "Reduce foreground overlap.");
      if (pixels < 2) warn("subpixel", name, "Simplify details below two pixels.");
      if (item.critical && (visible < 1 - 1e-8 || (c.copySafe && area(intersect(rect, c.copySafe)))))
        error("safe-area", name, "Move the critical label clear of copy, clipping and occluders.");
    }
    const focus = observed.focus ?? c.focus;
    const focal = metrics.find(m => m.key === focus);
    if (focal) {
      if (c.focusArea && !area(intersect(rectOf(cast.find(x => x.id === focus)), c.focusArea)))
        warn("focus-area", focus, "Place the subject in the focal region.");
      for (const m of metrics) if (m.role === "context" && m.dominance * 1.5 >= focal.dominance)
        warn("dominance", m.key, "Mute or shrink context to separate it from the focus.");
    }
    if (c.copySafe) overlays.push({ key: "copy", rect: c.copySafe, kind: "safe-area" });
    if (c.focusArea) overlays.push({ key: "focus", rect: c.focusArea, kind: "focus" });
    for (const [name, n] of counts) if (n >= 8) warn("repeat", name, "Use one population or generator.");
    if (materials.size > 3 + Number(!!style.hero)) warn("materials", id, "Consolidate materials.");
    if (cast.filter(x => x.role === "atmosphere").length > family?.limit) error("atmosphere", id, "Remove excess atmosphere.");
    if (budget !== "standard" && (!budget || typeof budget !== "object" || Object.keys(budget).some(k => !Object.hasOwn(standard, k))))
      error("budget", id, "Use standard or explicit renderer limits.");
    const caps = budget === "standard" ? standard : { ...standard, ...budget };
    for (const k of Object.keys(standard)) if (!Number.isSafeInteger(caps[k]) || caps[k] < 0 ||
        Math.max(totals[k], observed[k] ?? 0) > caps[k]) error("budget", id, `Reduce ${k} to ${caps[k]}.`);
    if (observed.fps !== undefined && (!Number.isFinite(observed.fps) || observed.fps < 30))
      error("fps", id, "Simplify the moving step to reach 30 FPS.");
    for (const key of ["lifecycle", "determinism", "cameraLocked", "readable"])
      if (observed[key] === false) error(key, id, `Repair ${key} before publication.`);
    const fingerprint = [c.pattern, stages.map(s => s.view).filter(Boolean).join("/") || patterns[c.pattern]?.view,
      [...new Set(cast.map(x => x.visual ?? roles[x.role]?.[0]))].sort().join("/"), bands.join("/"),
      style.motif, family?.accent, style.family, cast.reduce((n, x) => n + (x.members?.length ?? x.count ?? 1), 0)].join("|");
    return { id, errors, warnings, metrics, overlays, totals, fingerprint,
      dressing: errors.length ? [] : dressing({ ...spec, staging: stages }, protectedAreas) };
  }
  function readable(report) {
    return [report.id, ...["errors", "warnings"].flatMap(level =>
      report[level].map(x => `${level} ${x.code} (${x.role}): ${x.repair}`)),
      JSON.stringify(report.totals), ...report.metrics.map(m => `${m.role}:${m.key} ${Math.round(m.visible * 100)}% visible`)].join("\n");
  }
  function sameness(slides) {
    const substantive = slides.filter(s => s.substantive !== false);
    const prints = substantive.map(s => check(s).fingerprint);
    return substantive.flatMap((s, i) => {
      const band = substantive.filter(x => x.band === s.band);
      const repeats = substantive.filter((x, j) => x.band === s.band && prints[j] === prints[i]).length;
      return !text(s.continuity) && (prints[i] === prints[i-1] || (band.length >= 3 && repeats > band.length / 2))
        ? [`${s.id}: vary the staging or name the continuity callback.`] : [];
    });
  }

  // Fixed, reviewed program; data selects a family, never shader source.
  const illustration = {
    vertex: `#version 300 es
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 normal;
      layout(location=2) in mat4 instance;
      layout(location=6) in vec3 tint;
      uniform mat4 viewProjection, world;
      uniform bool instanced;
      uniform vec3 color;
      out vec3 n, rgb, local;
      void main() {
        mat4 model = instanced ? world * instance : world;
        gl_Position = viewProjection * model * vec4(position,1.);
        n = transpose(inverse(mat3(model))) * normal;
        rgb = color * (instanced ? tint : vec3(1.));
        local = position;
      }`,
    fragment: `#version 300 es
      precision highp float;
      in vec3 n, rgb, local;
      uniform vec3 light;
      uniform float opacity, familyMode, detailLevel, hazardMark;
      out vec4 pixel;
      void main() {
        float form = .5 + .5 * dot(normalize(n),normalize(light));
        vec3 col = rgb * mix(vec3(.46,.59,.73), vec3(1.1,1.04,.93),form);
        vec3 d = abs(local);
        float edge = max(min(d.x,d.y),max(min(d.y,d.z),min(d.z,d.x)));
        if (familyMode == 1.) col = rgb * (.52 + .24 * floor(form * 2.99));
        if (familyMode == 2. && detailLevel > 1. && fract(local.y * 6.) < .065) col *= .68;
        if (familyMode == 3.) col = mix(col,vec3(.14,.23,.37),smoothstep(.04,.08,gl_FragCoord.z));
        if (detailLevel > 1. && edge > (familyMode == 1. ? .46 : .485)) col *= .52;
        if (hazardMark > 0. && fract((local.x+local.y+local.z)*4.) < .23) col *= .4;
        pixel = vec4(col,opacity);
      }`,
  };

  function debug(host, report) {
    const layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5";
    const order = [...report.metrics].sort((a, b) => b.dominance - a.dominance);
    for (const { key, rect, kind } of report.overlays) {
      const mark = document.createElement("div");
      const [x, y, w, h] = rect.map(v => `${100 * v}%`);
      const rank = order.findIndex(m => m.key === key) + 1;
      mark.dataset.overlay = kind;
      mark.style.cssText = `position:absolute;left:${x};top:${y};width:${w};height:${h};outline:3px dashed ${kind === "occluder" ? "salmon" : "cyan"};color:white;background:#08172844;font:20px monospace`;
      mark.textContent = `${rank || ""} ${kind} ${key}`;
      layer.append(mark);
    }
    host.append(layer);
    return layer;
  }

  function compile(spec) {
    const report = check(spec);
    if (report.errors.length) throw new TypeError(readable(report));
    const { cast, style, composition, relationships, hybrid, medium } = spec;
    const stages = hybrid?.phases ?? spec.staging;
    const pattern = patterns[composition.pattern], family = families[style.family];
    const tokens = { ...family, colors: { ...family.colors, [style.accentRole ?? "evidence"]: family.accent } };
    const count = stages.length - 1;
    const graph = count ? {
      operators: { art: { op: "StepRise", params: { count } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
      } },
      stepMs: 850, stillMs: 0,
    } : undefined;
    let view = pattern.view;
    const poses = stages.map((stage, i) => {
      view = stage.view ?? (stage.kind === "view" ? "structure" : view);
      return { eye: rigs[view], focus: stage.focus ?? composition.focus,
        reveals: i && (stage.view || stage.kind === "view")
          ? relationships.find(r => !stage.reveals || r.type === stage.reveals) : undefined };
    });
    const channels = Array.from({ length: count }, (_, i) => `--reveal-${i+1}`);
    function phaseAt(frame) {
      // Sum independent StepRise ramps before slicing the single phase axis.
      let phase = 0;
      for (let i = 0; i < channels.length; i++) phase += clamp(frame?.values?.[channels[i]] ?? 0);
      if (!Number.isFinite(phase)) throw new TypeError("Non-finite art phase");
      return phase;
    }
    function setEye(eye, phase) {
      const i = Math.floor(phase), next = Math.ceil(phase);
      for (let k = 0; k < 3; k++)
        eye[k] = poses[i].eye[k] + (poses[next].eye[k] - poses[i].eye[k]) * (phase - i);
    }
    const endpoint = phase => !phase ? "source" : phase === count ? "target" : "spatial";
    const sample = frame => poseAt(phaseAt(frame));
    function poseAt(phase) {
      const i = Math.floor(phase), eye = [];
      setEye(eye, phase);
      return Object.freeze({ phase, eye: Object.freeze(eye), stage: stages[i].id, focus: poses[i].focus,
        endpoint: endpoint(phase) });
    }
    const scene = { camera: { type: "orthographic", height: composition.height ?? 6, position: poses[0].eye },
      light: lights[style.lighting ?? family.lighting], objects: [], materials: {}, geometries: {} };
    const programs = new Map([["art", illustration]]), passes = [];
    const entries = [], volumes = [];
    for (const item of cast) {
      const { role, id, visual = roles[role][0], native } = item;
      if (medium === "2d" || item.dressing) continue;
      const [shape, size] = visuals[visual];
      const band = composition.depth?.indexOf(item.band ?? role) ?? -1;
      const position = item.position ?? pattern[role] ?? [0, 0, band < 0 ? 0 : (band - 1) * .45];
      const actions = stages.map((s, i) => ({ ...s, i }))
        .filter(s => [id, role].includes(s.target) || (s.kind === "encoding" && !s.target && visual === "field"));
      if (visual === "voxels") {
        const object = { ...item.volume, id, position: [...position] };
        volumes.push(object);
        entries.push({ item, object, actions });
        continue;
      }
      const instances = item.members?.length ?? item.count ?? (visual === "population" ? 1 : 0);
      const key = `art-${id}`;
      const geometry = native?.geometry ?? shape;
      const material = native?.material ?? (geometry === "lines" || geometry === "points" || (typeof geometry === "object" && !geometry.normals) ? "unlit" :
        { program: "art", opacity: role === "atmosphere" ? .24 : 1,
          uniforms: { familyMode: family.mode, detailLevel: roles[role][1], hazardMark: +(role === "hazard") } });
      if (typeof geometry !== "string") scene.geometries[key] = geometry;
      if (typeof material !== "string") scene.materials[key] = material;
      for (const [name, program] of native?.programs ?? []) {
        if (programs.has(name)) throw new TypeError(`Duplicate program ${name}`);
        programs.set(name, program);
      }
      if (native?.pass) passes.push(native.pass);
      const object = { id, position: [...position], scale: [...(item.size ?? size)], color: tokens.colors[role], instances,
        geometry: typeof geometry === "string" ? geometry : key, material: typeof material === "string" ? material : key };
      if (item.ambient) object.ambient = item.ambient;
      scene.objects.push(object);
      entries.push({ item, object, actions });
    }
    function inspect(ctx) {
      const rects = {};
      const { clientWidth: width, clientHeight: height } = ctx.canvas;
      for (const { item, object } of entries) {
        const node = ctx.scene.nodes.get(item.id);
        if (!node.shown || !node.opacity || (node.instances && !node.count)) {
          rects[item.id] = false;
          continue;
        }
        // Bounding boxes, not a pixel-visibility test. Include both ends of an instance row.
        const m = node.world, unit = (item.volume?.cellSize ?? 1) / 2;
        const [w,h,d] = item.volume?.size ?? [1,1,1];
        const start = (1 - (object.instances ?? 0)) / 2;
        const points = [];
        for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
          const offset = node.instances ? (start + (a < 0 ? 0 : node.count-1)) * 1.18 : 0;
          const x = a*w*unit + offset, y = b*h*unit, z = c*d*unit;
          const p = ctx.project([m[0]*x + m[4]*y + m[8]*z + m[12],
            m[1]*x + m[5]*y + m[9]*z + m[13], m[2]*x + m[6]*y + m[10]*z + m[14]]);
          if (p) points.push(p);
        }
        if (!points.length) continue;
        const xs = points.map(p => p[0]/width), ys = points.map(p => p[1]/height);
        rects[item.id] = [Math.min(...xs), Math.min(...ys), Math.max(...xs)-Math.min(...xs), Math.max(...ys)-Math.min(...ys)];
      }
      return check(spec, { rects, width, height, focus: sample(ctx.frame).focus });
    }
    let viewportHeight = 1080;
    const options = {
      programs, antialias: false,
      update({ nodes, camera }, frame, snapshot) {
        const phase = phaseAt(frame), eye = camera.position;
        setEye(eye, phase);
        for (const { item, object, actions } of entries) {
          const n = nodes.get(item.id);
          if (!item.volume) {
            n.position.set(object.position);
            n.scale.set(object.scale);
          } else {
            if (!object.bind?.["position.y"]) n.position[1] = object.position[1];
            if (!object.bind?.["position.z"]) n.position[2] = object.position[2];
          }
          for (const action of actions) {
            const t = clamp(phase - action.i + 1);
            if (action.action === "peel") n.position[1] += t * 1.1;
            if (action.action === "clear") n.position[2] -= t * 1.7;
            if (action.action === "remove") n.opacity = 1 - t;
            if (!item.volume && action.kind === "encoding") {
              n.scale[1] = .08 + (object.scale[1] - .08) * t;
              n.position[1] -= (object.scale[1] - n.scale[1]) / 2;
            }
          }
          if (item.volume) continue;
          const projected = Math.max(n.scale[0], n.scale[1] * Math.hypot(eye[0], eye[2]) / Math.hypot(...eye),
            n.scale[2] * Math.abs(eye[1]) / Math.hypot(...eye)) * viewportHeight / camera.height;
          const detail = lod(item.role, projected, item.detail);
          if ("detailLevel" in n.uniforms) n.uniforms.detailLevel = detail;
          n.visible = +(detail > 0 && !(item.role === "atmosphere" && globalThis.CracktroDeck?.reducedMotion()));
          if (!object.instances) continue;
          const active = item.source && snapshot ? snapshot.state?.[item.source] : object.instances;
          if (!Number.isInteger(active) || active < 0 || active > object.instances) throw new RangeError(`${item.id}: invalid population`);
          n.count = active;
          if (!n.version) for (let i = 0; i < object.instances; i++) {
            const member = item.members?.[i] ?? `${item.id}-${i}`;
            const tint = item.role === "context" ? .8 + .2 * variation(spec.seed, member, stages[0].id) : 1;
            n.instance(i, [(i - (object.instances - 1) / 2) * 1.18, 0, 0], [tint, tint, tint]);
          }
        }
      },
      pass: {
        setup(ctx) { viewportHeight = ctx.height; },
        draw(ctx) {
          viewportHeight = ctx.height;
          const host = ctx.canvas.parentElement;
          if (host?.hasAttribute("data-art-debug") && ctx.canvas.clientWidth) {
            host.querySelector("[data-art-overlay]")?.remove();
            debug(host, inspect(ctx)).dataset.artOverlay = "";
          }
          for (const { item } of entries) if (item.label) {
            const label = host.querySelector(`[data-anchor="${item.id}"]`);
            if (!label) continue;
            const node = ctx.scene.nodes.get(item.id);
            const point = ctx.project(node.position);
            label.hidden = !point || !node.shown;
            if (point) label.style.transform = `translate(${point[0]}px,${point[1]}px) translate(-50%,-50%)`;
          }
        },
        dispose(ctx) {
          ctx.canvas.parentElement?.querySelector("[data-art-overlay]")?.remove();
        },
      },
    };
    if (passes.length) {
      options.passes = [...passes, options.pass];
      delete options.pass;
    }
    if (volumes.length && !globalThis.CracktroVoxels)
      throw new Error("Load the optional CracktroVoxels module before compiling voxel marks.");
    const model = volumes.length ? globalThis.CracktroVoxels.compile({ scene, volumes }, options) : { scene, options };
    function bind(el, host, renderer, paint) {
      if (!el.contains(host) || (medium !== "2d" && !renderer)) throw new TypeError("Expected a slide host and its renderer");
      if (hybrid) identity(hybrid, new Set(cast.map(x => x.id)), (code, key, message) => {
        throw new TypeError(`${code} ${key}: ${message}`);
      }, host);
      const steps = globalThis.CracktroDeck.stepper(count, { el, describe: stages.slice(1).map(s => s.id) });
      function apply(time, frame) {
        const phase = phaseAt(frame), stage = stages[Math.floor(phase)].id, end = endpoint(phase);
        if (host.dataset.endpoint !== end) host.dataset.endpoint = end;
        if (host.dataset.stage !== stage) host.dataset.stage = stage;
        paint?.(poseAt(phase), frame);
        renderer?.tick(time, frame);
      }
      return { ...renderer, ...steps, graph, el,
        enter(dir) { steps.enter(dir); apply(0); return renderer?.enter(dir); },
        tick: apply,
        still() { steps.still(); return renderer?.still(); },
        reading: { blocks: [{ type: "text", text: spec.accessibility.conclusion }] } };
    }
    return Object.assign(model, { graph, tokens, poses, sample, bind, report });
  }
  return { registry, check, readable, debug, sameness, compile, lod };
});
