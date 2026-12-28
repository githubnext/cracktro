import registry from "../icons/registry.js";

// Version 1 is data only. Builders supply the envelope; JSON callers supply it explicitly.
export const families = {
  architecture: "request dependency response async failure retry",
  workflow: "transition request response async failure retry dependency",
  dataFlow: "transformation async dependency failure",
  lifecycle: "transition failure retry cancellation",
  tree: "contains",
  sequence: "call request response async return failure retry",
  timeline: "",
  waterfall: "",
};
export const roles = ("service database cache queue actor agent tool gateway decision external frontend " +
  "securityBoundary boundary group lane operation approval parallel source transformation store consumer " +
  "state initial terminal module repository owner event milestone span").split(" ");
const defaults = { architecture: "service", workflow: "operation", dataFlow: "transformation", lifecycle: "state", tree: "module" };
const fields = {
  nodes: "group lane parent shape x y w h icon state iconMode sublabel",
  groups: "parent", boundaries: "parent", lanes: "parent",
  edges: "from to type guard primary",
  participants: "icon state iconMode sublabel",
  messages: "from to type time note",
  regions: "from to type", activations: "from to participant",
  events: "start end timing lane track", spans: "start end timing parent dependsOn critical",
  annotations: "target",
};
const operations = ["focus", "highlight", "dim", "reveal", "hide", "trace", "beam", "upstream", "downstream", "isolate", "advance", "cursor", "interval"];
const timings = ["measured", "inferred", "illustrative"];
const regions = ["alt", "else", "loop", "parallel", "phase"];
const sizes = ["fontSize", "layerSep", "nodeSep", "edgePadding", "edgeSeparation", "arrowLength"];
const directions = ["LR", "RL", "TB", "BT"];
const shapes = ["box", "round", "circle", "diamond"];
const channel = /^--[a-zA-Z_][\w-]*$/;
const idPattern = "^[\\w][\\w.:-]*$";
const object = x => x && typeof x === "object" && !Array.isArray(x);
const text = x => typeof x === "string" && x.trim().length > 0;
const identifier = new RegExp(idPattern);
const idOk = x => text(x) && identifier.test(x);
const interval = x => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite) && x[1] > x[0];
const icons = "copilot claude codex pi agy tag comment pr issue repo discussion tasklist stopwatch merge person calendar key lock repoLocked github globe package xCircle shieldCheck file star branch check".split(" ");
const evidenceKinds = "code yaml markdown issue pull comment review discussion diff run".split(" ");
const itemPaths = {
  issue: /^issues\/\d+$/, pull: /^pull\/\d+$/, comment: /^(issues|pull)\/\d+#issuecomment-\d+$/,
  review: /^pull\/\d+#discussion_r\d+$/, discussion: /^discussions\/\d+(#discussioncomment-\d+)?$/,
};
function excerpt(ev) {
  return object(ev) && Array.isArray(ev.lines) && ev.lines.length && ev.lines.every(x => typeof x === "string") &&
    (ev.language == null || !itemPaths[ev.kind] && text(ev.language) && /^[a-z][a-z0-9_-]*$/i.test(ev.language)) &&
    Number.isInteger(ev.first) && ev.first > 0 && text(ev.href) && ev.href.startsWith("https://") && URL.canParse(ev.href) &&
    (ev.mark === undefined || Array.isArray(ev.mark) && ev.mark.every(n => Number.isInteger(n) && n >= ev.first && n < ev.first + ev.lines.length));
}
function pinned(ev) {
  if (!excerpt(ev)) return false;
  const pin = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/[0-9a-f]{40}\/[^#?\s]+\?plain=1#L(\d+)(?:-L(\d+))?$/.exec(ev.href);
  return pin && +pin[1] === ev.first && +(pin[2] ?? pin[1]) === ev.first + ev.lines.length - 1;
}
const hasSource = value => text(value) || object(value) && Object.keys(value).length > 0;
export const list = x => x == null ? [] : Array.isArray(x) ? x : [x];
export const diagnostic = (code, path, message, repair, severity = "error") => ({ severity, code, path, message, repair });

function vocabulary(family) {
  const graph = Object.hasOwn(defaults, family), sequence = family === "sequence", temporal = !graph && !sequence;
  const main = graph ? "nodes" : sequence ? "messages" : family === "timeline" ? "events" : "spans";
  const collections = ["annotations", "steps", main, ...graph ? ["groups", "boundaries", "lanes", "edges"] :
    sequence ? ["participants", "regions", "activations"] : family === "timeline" ? ["lanes"] : []];
  const options = graph ? ["options", "alternate", "placement"] : sequence ? ["pageSize"] : ["domain", "unit", "timing"];
  return { graph, sequence, temporal, main, collections, options };
}
const keysFor = key => ["id", "label", "description", "role", "evidence", "url", "source", "bind", ...fields[key].split(" ")];
const stopsFor = graph => graph ? ["node", "edge", "group", "path", "target", "overview"] : ["target", "overview"];
const channels = family => ["progress", ...Object.hasOwn(defaults, family) ? ["layout"] : ["timeline", "waterfall"].includes(family) ? ["cursor"] : []];
const markChannels = key => ["opacity", "emphasis", ...["edges", "messages"].includes(key) ? ["trace", "beam"] : key === "spans" ? ["trace"] : []];

// Editor completion and generation schema. References, containment, playback and geometry need inspect().
export function schema(family) {
  if (!Object.hasOwn(families, family)) throw new Error(`Expected one of ${Object.keys(families).join(", ")}`);
  const { collections, main, options, sequence, graph } = vocabulary(family);
  const string = { type: "string", pattern: "\\S" }, number = { type: "number" }, positive = { ...number, exclusiveMinimum: 0 };
  const id = { type: "string", pattern: idPattern };
  const array = (items, minItems = 0) => ({ type: "array", items, minItems });
  const targets = { oneOf: [id, array(id, 1)] }, pair = { ...array(number, 2), maxItems: 2 };
  const record = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
  const props = (names, value) => Object.fromEntries(names.map(name => [name, value]));
  const bindings = names => ({ ...record(props(names, { type: "string", pattern: channel.source })), minProperties: 1 });
  const evidence = { type: "object", required: ["title", "kind", "lines", "first", "href"] };
  const choices = stopsFor(graph);
  const stop = record({ caption: string, target: id, overview: { const: true }, ...graph || sequence ? { beam: { type: "boolean" } } : {},
    ...graph ? { node: id, edge: id, group: id, path: array(id, 2), zoom: { ...number, minimum: 1 } } : {} });
  const stops = { ...array({ ...stop, oneOf: choices.map(key => ({ required: [key] })) }, 1), maxItems: 4096 };
  const types = {
    ...props(["id", "group", "lane", "parent", "from", "to", "participant", "target"], id),
    evidence: { oneOf: [id, evidence] }, url: { type: "string", pattern: "^https://[^\\s]+$" },
    ...props(["x", "y", "start", "end"], number), w: positive, h: positive,
    source: { type: ["object", "string", "array"] }, dependsOn: targets, role: { enum: roles },
    icon: { enum: [...icons, ...registry.list().flatMap(i => [i.id, ...i.aliases])] },
    state: { enum: ["running", "pending", "success", "failure", "blocked", "skipped"] },
    iconMode: { enum: ["symbolic", "branded", "spatial"] },
    shape: { enum: shapes }, timing: { enum: timings }, time: { oneOf: [number, string] },
    critical: { type: "boolean" }, primary: { type: "boolean" },
  };
  const config = {
    placement: { enum: ["auto", "fixed"] }, domain: pair, unit: string, timing: types.timing,
    pageSize: { type: "integer", minimum: 1 },
    options: record({ ...props(sizes, positive), direction: { enum: directions }, algorithm: string, routing: string }),
  };
  config.alternate = { ...config.options, minProperties: 1 };
  const root = {
    version: { const: 1 }, family: { const: family }, title: string, description: string,
    frame: record({ w: positive, h: positive, maxScale: positive, pad: { ...number, minimum: 0 }, align: { enum: ["start", "center"] } }),
    bind: bindings(channels(family)),
    evidence: { type: "object", additionalProperties: evidence },
    tour: { oneOf: [stops, record({ stops }, ["stops"])] },
    steps: array(record({ ...props(operations.filter(k => k !== "beam" || graph || sequence), targets), label: string, advance: id, cursor: number, interval: pair })),
  };
  for (const key of options) root[key] = config[key];
  const required = { edges: ["from", "to"], messages: ["from", "to", "label"], regions: ["from", "to", "type"],
    activations: ["participant", "from", "to"], annotations: ["target"], events: ["id", "start"], spans: ["id", "start", "end"] };
  for (const key of collections) {
    if (key === "steps") continue;
    const fields = Object.fromEntries(keysFor(key).map(k => [k, types[k] ?? string]));
    fields.bind = bindings(markChannels(key));
    if (key === "spans") fields.parent = { ...id, type: ["string", "null"] };
    if (fields.type) fields.type = { enum: key === "regions" ? regions : families[family].split(" ") };
    root[key] = array({ ...record(fields, required[key] ?? ["id"]), not: { required: ["url", "evidence"] } },
      key === main || key === "participants" ? 1 : 0);
  }
  const result = record(root, ["version", "family", "title", main, ...sequence ? ["participants"] : []]);
  result.not = { required: ["tour", "steps"] };
  if (root.alternate) {
    result.if = { required: ["alternate"] };
    result.then = { required: ["bind"], properties: { bind: { required: ["layout"] } } };
    result.else = { properties: { bind: { not: { required: ["layout"] } } } };
  }
  return { $schema: "https://json-schema.org/draft/2020-12/schema", ...result };
}

export function normalize(input) {
  const diagnostics = [];
  const fail = (...args) => diagnostics.push(diagnostic(...args));
  const family = input?.family;
  if (!object(input) || input.version !== 1 || !text(family) || !Object.hasOwn(families, family)) {
    fail("schema", "$", "Unknown diagram version or family", `Set version: 1 and family to one of ${Object.keys(families).join(", ")}`);
    return { diagnostics };
  }
  const { graph, sequence, temporal, main, collections, options } = vocabulary(family);
  const allowed = new Set(["version", "family", "title", "description", "frame", "evidence", "bind", "tour", ...collections, ...options]);
  const unknown = (o, keys, path) => {
    for (const k of Object.keys(o)) if (!keys.has(k)) fail("field", `${path}.${k}`, `Unknown ${family} field`, `Use ${[...keys].join(", ")}`);
  };
  unknown(input, allowed, "$");
  const s = { ...input, frame: { w: 1680, h: 720, ...input.frame } };
  if (!text(s.title)) fail("accessible-name", "title", "Missing accessible name", "Summarize the relationship in title");
  if (s.description != null && !text(s.description)) fail("label", "description", "Invalid description", "Use plain text");
  unknown(s.frame, new Set(["w", "h", "pad", "align", "maxScale"]), "frame");
  if (s.frame.align != null && !["start", "center"].includes(s.frame.align))
    fail("frame", "frame.align", "Invalid alignment", "Use start or center");
  if (input.frame != null && !object(input.frame) || ![s.frame.w, s.frame.h, s.frame.maxScale ?? 1].every(x => Number.isFinite(x) && x > 0) ||
      !Number.isFinite(s.frame.pad ?? 0) || s.frame.pad < 0 || s.frame.pad * 2 >= Math.min(s.frame.w, s.frame.h))
    fail("frame", "frame", "Invalid canvas", "Use positive pixel dimensions w and h");
  const bindings = (bind, names, path) => {
    if (bind == null) return;
    if (!object(bind) || !Object.keys(bind).length || Object.values(bind).some(v => !text(v) || !channel.test(v)))
      fail("binding", path, "Invalid signal binding", "Map a property to a graph channel such as --load");
    else unknown(bind, new Set(names), path);
  };
  bindings(s.bind, channels(family), "bind");
  if (s.bind?.layout && !s.alternate || s.alternate && !s.bind?.layout)
    fail("binding", "bind.layout", "Layout needs both poses and a driver", "Supply alternate layout options and bind.layout");
  if (s.evidence != null && !object(s.evidence)) fail("evidence", "evidence", "Invalid evidence map", "Key bundled Cracktro evidence by ID");
  const validateEvidence = (ev, path) => {
    if (!excerpt(ev) || !text(ev.title) || !evidenceKinds.includes(ev.kind)) {
      fail("evidence", path, "Invalid source excerpt", "Provide kind, title, https href, first and lines (CracktroDeck.Evidence)");
      return;
    }
    const item = itemPaths[ev.kind];
    if (["code", "yaml", "markdown"].includes(ev.kind) && !pinned(ev) || ev.source != null && (!item || !pinned(ev.source)))
      fail("evidence", path, "Source does not match pinned lines", "Use a full commit permalink with ?plain=1#Lfirst-Llast");
    if (item && !item.test(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(.+)$/.exec(ev.href)?.[1]) ||
        ev.outcome != null && (!item || !text(ev.outcome)))
      fail("evidence", path, "Invalid generated item", "Link the exact GitHub item; only generated items accept an outcome");
  };
  for (const [key, ev] of Object.entries(s.evidence ?? {})) {
    if (!idOk(key)) fail("evidence", `evidence.${key}`, "Invalid evidence key", "Use a stable ID");
    validateEvidence(ev, `evidence.${key}`);
  }
  const ids = new Map();
  for (const key of collections) {
    const xs = s[key] ?? [];
    if (!Array.isArray(xs) || xs.some(x => !object(x))) {
      fail("schema", key, "Expected records", `Use an array of ${key} objects`);
      continue;
    }
    s[key] = xs.map((x, i) => {
      if (key === "steps") return { ...x };
      const path = `${key}[${i}]`;
      unknown(x, new Set(keysFor(key)), path);
      bindings(x.bind, markChannels(key), `${path}.bind`);
      for (const flag of ["critical", "primary"]) if (x[flag] != null && typeof x[flag] !== "boolean")
        fail("encoding", path, "Invalid emphasis", `Use true or false for ${flag}`);
      if (x.time != null && !Number.isFinite(x.time) && !text(x.time)) fail("time", path, "Invalid time", "Use a number or short timestamp");
      if (x.icon != null && !icons.includes(x.icon)) {
        try { registry.tree(x.icon, { state: x.state, mode: x.iconMode }); }
        catch (error) { fail("icon", `${path}.icon`, error.message, "Use a registered semantic icon, state and mode"); }
      } else if (x.state != null || x.iconMode != null) {
        fail("icon", path, "Unsupported icon options", "Use a registered semantic icon with state or iconMode");
      }
      const link = key === "edges" || key === "messages";
      const id = x.id ?? (link || ["regions", "activations", "annotations"].includes(key) ? `${key}-${i + 1}` : undefined);
      if (!idOk(id) || ids.has(id)) fail("id", path, `Invalid or duplicate ID: ${id}`, "Use a unique stable ID with letters, digits, _, ., : or -");
      const role = x.role ?? ({ nodes: defaults[family], groups: "group", boundaries: "securityBoundary", lanes: "lane",
        participants: "service", events: "event", spans: "span" })[key];
      if (role != null && !roles.includes(role)) fail("role", path, `Unknown role ${role}`, `Choose ${roles.join(", ")}`);
      if (object(x.evidence)) validateEvidence(x.evidence, `${path}.evidence`);
      else if (x.evidence != null && (!idOk(x.evidence) || !Object.hasOwn(s.evidence ?? {}, x.evidence)))
        fail("reference", path, "Missing evidence", "Define the excerpt in evidence");
      if (x.url != null) {
        const url = text(x.url) && /^https:\/\/[^\s]+$/.test(x.url) && URL.canParse(x.url) && new URL(x.url);
        if (!url || url.username || url.password) fail("url", `${path}.url`, "Invalid link", "Use an absolute HTTPS URL without credentials");
        if (x.evidence != null) fail("url", path, "Conflicting actions", "Choose url or evidence; evidence already links its source");
      }
      for (const prop of ["label", "sublabel", "description", "icon", "guard", "note"])
        if (x[prop] != null && !text(x[prop])) fail("label", `${path}.${prop}`, "Empty or invalid text", "Supply a short, nonempty string");
      if (x.color != null || x.colour != null) fail("encoding", path, "Color-only override", "Use a role and a visible label, not color alone");
      const item = { ...x, id, role, label: x.label ?? (link ? x.guard : id) };
      if (link) {
        item.type ??= families[family].split(" ")[0];
        if (!families[family].split(" ").includes(item.type)) fail("relationship", path, `Incompatible ${item.type}`, `Use ${families[family]}`);
        if (sequence && !text(x.label)) fail("label", path, "Message needs a label", "Describe the exchange");
      }
      ids.set(id, item);
      return item;
    });
  }
  if (diagnostics.length) return { diagnostics };
  if (!s[main].length || sequence && !s.participants.length) fail("empty", main, "Empty view", "Supply at least one item and its endpoints");
  const check = (value, items, path) => {
    if (!idOk(value) || !(items instanceof Map ? items.has(value) : items.some(x => x.id === value)))
      fail("reference", path, `Unknown target ${value}`, "Use a declared ID of the correct kind");
  };
  const acyclic = (items, links) => {
    const pending = new Set(), done = new Set();
    function visit(x) {
      if (!x || done.has(x.id)) return;
      if (pending.has(x.id)) {
        fail("cycle", x.id, "Circular containment or dependency", "Remove the back-link");
        return;
      }
      pending.add(x.id);
      for (const id of list(links(x))) visit(ids.get(id));
      pending.delete(x.id);
      done.add(x.id);
    }
    items.forEach(visit);
  };
  const endpoints = s.nodes ?? s.participants;
  const links = s.edges ?? s.messages ?? [];
  for (const e of links) {
    check(e.from, endpoints, `${e.id}.from`);
    check(e.to, endpoints, `${e.id}.to`);
    if (e.from === e.to && !sequence && family !== "lifecycle" && e.type !== "retry")
      fail("relationship", e.id, "Unexpected self-link", "Model a retry or use lifecycle for state loops");
  }
  if (graph) {
    s.containers = [...s.groups, ...s.boundaries, ...s.lanes];
    const margin = s.placement === "fixed" ? 0 : s.containers.length ? 30 : s.frame.pad ?? (s.edges.some(e => e.from === e.to) ? 94 : 26);
    if (margin * 2 >= Math.min(s.frame.w, s.frame.h)) fail("frame", "frame", "No room for layout", "Increase the frame or decrease padding");
    for (const c of s.containers) if (c.parent != null) check(c.parent, s.containers, c.id);
    acyclic(s.containers, c => c.parent);
    if (s.placement && !["auto", "fixed"].includes(s.placement)) fail("placement", "placement", "Unknown placement", "Use auto or fixed");
    for (const key of ["options", "alternate"]) {
      const opts = s[key];
      if (opts == null) continue;
      if (!object(opts) || key === "alternate" && !Object.keys(opts).length) {
        fail("options", key, "Expected layout options", "Supply an option such as direction: TB");
        continue;
      }
      unknown(opts, new Set(["direction", "routing", "algorithm", ...sizes]), key);
      for (const k of sizes) if (opts[k] != null && !(Number.isFinite(opts[k]) && opts[k] > 0))
        fail("options", `${key}.${k}`, "Invalid layout size", "Use positive pixels");
      if (opts.direction != null && !directions.includes(opts.direction))
        fail("options", `${key}.direction`, "Invalid orientation", "Choose LR, RL, TB or BT");
    }
    for (const n of s.nodes) {
      if (n.shape != null && !shapes.includes(n.shape))
        fail("shape", n.id, "Unsupported node shape", "Use box, round, circle or diamond");
      if ([n.w, n.h].some(v => v != null && (!Number.isFinite(v) || v <= 0)) ||
          (s.placement === "fixed" ? ![n.x, n.y].every(Number.isFinite) : n.x != null || n.y != null))
        fail("placement", n.id, "Invalid node geometry", "Use positive w/h; supply every x/y only in fixed placement");
      if ([n.lane, n.group, family !== "tree" ? n.parent : null].filter(v => v != null).length > 1)
        fail("containment", n.id, "Multiple parents", "Nest containers and name only the innermost one");
      if (n.lane != null) check(n.lane, s.lanes, n.id);
      if (n.group != null) check(n.group, s.containers, n.id);
      if (n.parent != null) check(n.parent, family === "tree" ? s.nodes : s.containers, n.id);
      const out = s.edges.filter(e => e.from === n.id);
      if (n.role === "terminal" && out.length) fail("terminal", n.id, "Terminal has outgoing links", "Remove the transition or use a state");
      if (n.role === "decision" && (out.length < 2 || out.some(e => !e.label) || new Set(out.map(e => e.label)).size !== out.length))
        fail("decision", n.id, "Ambiguous decision", "Label at least two outgoing branches with guards");
      if (family === "dataFlow" && (n.role === "consumer" && out.length || n.role === "source" && s.edges.some(e => e.to === n.id)))
        fail("lineage", n.id, "Direction contradicts role", "Direct flows from source toward consumer");
    }
    if (family === "tree") {
      if (s.edges.length || s.nodes.filter(n => n.parent == null).length !== 1) fail("root", "nodes", "Not a single rooted tree", "Use parent on every non-root node instead of edges");
      acyclic(s.nodes, n => n.parent);
      s.edges = s.nodes.filter(n => n.parent != null).map(n => ({ id: `contains:${n.id}`, from: n.parent, to: n.id, type: "contains" }));
      for (const e of s.edges) {
        if (ids.has(e.id)) fail("id", e.id, "Reserved tree edge ID", "Rename the conflicting item");
        ids.set(e.id, e);
      }
    }
  }
  if (sequence) {
    if (s.pageSize != null && (!Number.isInteger(s.pageSize) || s.pageSize < 1)) fail("page", "pageSize", "Invalid page size", "Use a positive integer");
    for (const r of [...s.regions, ...s.activations]) {
      check(r.from, s.messages, r.id);
      check(r.to, s.messages, r.id);
      if (s.messages.indexOf(ids.get(r.to)) < s.messages.indexOf(ids.get(r.from))) fail("order", r.id, "Reversed event range", "Name first and last messages in order");
      if (s.activations.includes(r)) check(r.participant, s.participants, r.id);
      else if (!regions.includes(r.type)) fail("region", r.id, "Unknown region", "Use alt, else, loop, parallel or phase");
    }
  }
  if (temporal) {
    if (s.domain != null && !interval(s.domain)) fail("domain", "domain", "Invalid crop", "Use an increasing numeric pair");
    if (s.unit != null && !text(s.unit)) fail("unit", "unit", "Invalid unit", "Name the common time unit");
    for (const x of s[main]) {
      x.timing ??= s.timing;
      if (!timings.includes(x.timing)) fail("timing", x.id, "Unspecified timing basis", "Declare measured, inferred or illustrative");
      if (x.timing !== "illustrative" && !x.evidence && !(list(x.source).length && list(x.source).every(hasSource)))
        fail("provenance", x.id, "Missing timing provenance", "Link source or evidence; never guess");
      if (!Number.isFinite(x.start) || (s.spans || x.end != null) && (!Number.isFinite(x.end) || x.end < x.start))
        fail("time", x.id, "Missing or reversed time", "Use recorded start/end in one unit; show instants as events");
      if (x.lane != null) check(x.lane, s.lanes, x.id);
      if (x.track != null && (!text(x.track) || x.lane != null)) fail("track", x.id, "Invalid track", "Use a track name or a lane ID, not both");
      if (x.parent === null) delete x.parent;
      if (x.parent != null) {
        check(x.parent, s.spans ?? [], x.id);
        const p = ids.get(x.parent);
        if (p && (x.start < p.start || x.end > p.end)) fail("containment", x.id, "Child outside parent", "Verify span bounds or remove parent");
      }
      for (const id of list(x.dependsOn)) {
        check(id, s.spans ?? [], x.id);
        if (id === x.id || ids.get(id)?.end > x.start) fail("causality", x.id, "Dependency not complete", "Check ordering; do not infer causality from overlap");
      }
    }
    if (s.spans) {
      acyclic(s.spans, x => x.parent);
      acyclic(s.spans, x => x.dependsOn);
    }
  }
  for (const a of s.annotations) check(a.target, s[main], a.id);
  if (s.tour !== undefined) {
    if (input.steps !== undefined) fail("tour", "tour", "Two presentation orders", "Choose tour or steps");
    if (object(s.tour)) {
      unknown(s.tour, new Set(["stops"]), "tour");
      s.tour = s.tour.stops;
    }
    const keys = stopsFor(graph);
    if (!Array.isArray(s.tour) || !s.tour.length || s.tour.length > 4096)
      fail("tour", "tour", "Expected 1-4096 stops", "Use a nonempty array of stops");
    else for (const [i, stop] of s.tour.entries()) {
      const path = `tour[${i}]`;
      if (!object(stop) || keys.filter(k => Object.hasOwn(stop, k)).length !== 1) {
        fail("tour", path, "Ambiguous stop", `Choose exactly one of ${keys.join(", ")}`);
        continue;
      }
      unknown(stop, new Set([...keys, "caption", ...graph ? ["zoom"] : [], ...graph || sequence ? ["beam"] : []]), path);
      if (stop.caption !== undefined && !text(stop.caption)) fail("tour", path, "Invalid caption", "Write a short spoken caption");
      if (stop.zoom !== undefined && !(Number.isFinite(stop.zoom) && stop.zoom >= 1)) fail("tour", path, "Invalid zoom", "Use a maximum zoom of 1 or more");
      const key = keys.find(k => Object.hasOwn(stop, k));
      if (stop.beam !== undefined && (typeof stop.beam !== "boolean" ||
          stop.beam && key !== "path" && !links.some(e => e.id === stop[key])))
        fail("tour", path, "Beam needs a route", "Use beam: true with a directed path, edge or message");
      if (key === "overview") {
        if (stop.overview !== true) fail("tour", path, "Invalid overview", "Use overview: true to reset framing");
      } else if (key === "path") {
        if (!Array.isArray(stop.path) || stop.path.length < 2 || stop.path.some((id, i) => i && id === stop.path[i - 1]))
          fail("tour", path, "Invalid path", "Name two or more distinct consecutive nodes; use edge for a self-loop");
        else for (const id of stop.path) check(id, s.nodes, path);
      } else check(stop[key], { node: s.nodes, edge: s.edges, group: s.containers, target: ids }[key], path);
    }
  }
  for (const [i, step] of s.steps.entries()) {
    const path = `steps[${i}]`;
    if (step.label != null && !text(step.label)) fail("step", path, "Invalid step label", "Use a plain text caption");
    unknown(step, new Set([...operations, "label"]), path);
    if (!operations.some(k => list(step[k]).length)) fail("step", path, "Empty step", "Name an operation and target");
    for (const k of operations) {
      if (step[k] == null) continue;
      if (k === "interval" || k === "cursor") {
        if (!temporal || !(k === "interval" ? interval(step[k]) : Number.isFinite(step[k])))
          fail("step", path, "Invalid time target", "Use a numeric cursor or increasing interval on a temporal view");
      } else {
        if (!list(step[k]).length) fail("step", path, "Empty targets", "Supply one or more IDs");
        const targets = k === "beam" ? links : k === "trace" ? (s.spans ?? s.edges ?? s.messages ?? []) :
          k === "advance" ? s[main] : k === "isolate" ? (s.containers ?? s.lanes ?? []) :
          ["upstream", "downstream"].includes(k) ? (endpoints ?? []) : ids;
        for (const id of list(step[k])) check(id, targets, path);
        if (k === "advance" && !idOk(step[k])) fail("step", path, "Ambiguous advance", "Name a single item");
      }
    }
  }
  return { spec: s, diagnostics };
}
