import { diagnostic, families, list, normalize } from "./spec.mjs";
import { graphPage, inspectGeometry, pairLayouts, tourCamera } from "./geometry.mjs";
import { sequencePages } from "./sequence.mjs";
import { timePage } from "./time.mjs";
import { Graph, msagl } from "../graph/layout.mjs";

// Resolve a tour once, against the actual routes, then play ordinary absolute poses.
function tourSteps(s, pages, diagnostics) {
  const marks = pages.flatMap(p => p.marks);
  const targets = new Map(marks.filter(m => m.id && !["lifeline", "dependency"].includes(m.kind)).map(m => [m.id, m]));
  const edges = marks.filter(m => m.kind === "edge");
  const layout = s.nodes && {
    format: Graph.FORMAT, version: Graph.FORMAT_VERSION,
    nodes: marks.filter(m => m.kind === "card").map(({ id, box: b }) =>
      ({ id, x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h })),
    edges: edges.map(m => ({ source: m.from, target: m.to, d: m.parts[0][1].d })),
  };
  return s.tour.map((stop, i) => {
    const error = message => diagnostics.push(diagnostic("tour", `tour[${i}]`, message,
      "Choose a visible target or follow a connected path in arrow direction"));
    const step = { label: stop.caption, stop: i + 1, zoom: stop.zoom };
    const operation = stop.beam ? "beam" : "trace";
    if (stop.overview) return { ...step, label: stop.caption ?? s.title };
    if (stop.path) {
      try {
        const [route] = Graph.tourSync(msagl(), layout, { stops: [stop], directed: true }).stops;
        const trace = route.edges.map(index => edges[index].id);
        return { ...step, label: stop.caption ?? route.path.map(id => targets.get(id).label).join(" → "),
          focus: [...route.path, ...trace], [operation]: trace, fractions: route.marks };
      } catch (e) {
        error(e.message);
        return step;
      }
    }
    const id = stop.node ?? stop.edge ?? stop.group ?? stop.target;
    const m = targets.get(id);
    if (!m) {
      error(`Target ${id} is outside the visible diagram`);
      return step;
    }
    step.label ??= m.label ?? (m.from ? `${targets.get(m.from).label} → ${targets.get(m.to).label}` : id);
    step.focus = [id];
    if (m.kind === "edge" || m.kind === "message") {
      step.focus.push(m.from, m.to);
      step[operation] = [id];
    }
    if (m.kind === "span") step.trace = [id];
    if (m.kind === "event" || m.kind === "span") step.cursor = Math.max(pages[0].axis.start, m.start);
    return step;
  });
}

// Compile cumulative visibility and momentary emphasis to absolute poses. Seeking never replays a command log.
function storyboard(s, pages, diagnostics) {
  const items = s.nodes ?? s.messages ?? s.events ?? s.spans;
  const links = s.edges ?? s.messages ?? [];
  const order = items.map(x => x.id);
  const steps = s.tour ? tourSteps(s, pages, diagnostics) : s.steps.length ? s.steps :
    s.messages?.map(m => ({ advance: m.id, trace: m.id, highlight: [m.from, m.to] })) ?? [];
  const camera = s.tour && s.nodes ? tourCamera(pages[0]) : undefined;
  if (steps.length > 4096) throw new Error("More than 4096 steps: filter the recording or split the tour");
  const hidden = new Set(steps.flatMap(step => list(step.reveal)));
  const members = [...s.containers ?? [], ...s.nodes ?? [], ...s.events ?? [], ...s.spans ?? [], ...s.annotations];
  const expand = set => {
    if (!set.size) return;
    for (const id of set) {
      for (const x of members) if ([x.group, x.lane, x.parent, x.target].includes(id)) set.add(x.id);
    }
    for (const e of links) if (set.has(e.from) && set.has(e.to)) set.add(e.id);
  };
  const pageOf = new Map();
  if (s.messages) for (const [i, p] of pages.entries())
    for (const m of p.marks) if (!pageOf.has(m.id)) pageOf.set(m.id, i);
  let page = 0, cursor, limit = steps.some(step => step.advance) ? -1 : order.length;
  const poses = [];
  for (const step of [{}, ...steps]) {
    if (s.tour) { cursor = undefined; page = 0; }
    for (const id of list(step.reveal)) hidden.delete(id);
    for (const id of list(step.hide)) hidden.add(id);
    if (step.advance) limit = order.indexOf(step.advance);
    const focus = new Set([...list(step.focus), ...list(step.isolate)]), hot = new Set(list(step.highlight));
    for (const dir of ["upstream", "downstream"]) {
      const from = dir === "upstream" ? "to" : "from", to = from === "to" ? "from" : "to";
      const queue = new Set(list(step[dir]));
      for (const id of queue) {
        hot.add(id);
        for (const e of links) if (e[from] === id) { queue.add(e[to]); hot.add(e.id); }
      }
    }
    for (const id of [...list(step.trace), ...list(step.beam)]) hot.add(id);
    if (s.messages) {
      const target = step.advance ?? list(step.trace)[0] ?? list(step.beam)[0] ?? list(step.focus)[0];
      if (pageOf.has(target) && !pages[page].marks.some(m => m.id === target)) page = pageOf.get(target);
      if (list(step.beam).some(id => pageOf.get(id) !== page))
        diagnostics.push(diagnostic("step", `steps[${poses.length - 1}].beam`, "Messages span multiple pages",
          "Send simultaneous beams only on the same page, or use separate steps"));
    }
    if (step.interval) {
      page = pages.findIndex(p => p.axis.start === step.interval[0] && p.axis.end === step.interval[1]);
      if (page < 0) page = pages.push(timePage(s, step.interval)) - 1;
    }
    if (step.cursor != null) cursor = step.cursor;
    else if (step.advance && pages[page].axis) cursor = items[limit].end ?? items[limit].start;
    const axis = pages[page].axis;
    if (axis && step.cursor != null && (cursor < axis.start || cursor > axis.end))
      throw new Error(`Step ${poses.length} cursor outside the visible domain; adjust interval or cursor`);
    if (!step.stop || (s.containers ?? s.lanes ?? []).some(c => focus.has(c.id))) expand(focus);
    else for (const a of s.annotations) {
      if (focus.has(a.id)) focus.add(a.target);
      if (focus.has(a.target)) focus.add(a.id);
    }
    const off = new Set(hidden);
    expand(off);
    const dim = new Set(list(step.dim));
    expand(dim);
    const tour = step.stop && { stop: step.stop, fractions: step.fractions, camera: camera?.(focus, off, step.zoom) };
    poses.push({ page, label: step.label, limit, cursor, hidden: [...off], dim: [...dim], focus: [...focus],
      hot: [...hot], trace: list(step.trace), ...step.beam && { beam: list(step.beam) }, ...tour });
  }
  return { poses, order };
}

export function inspect(input) {
  const { spec: s, diagnostics } = normalize(input);
  if (diagnostics.length) return { diagnostics };
  try {
    const pages = s.nodes ? [graphPage(s, diagnostics)] : s.messages ? sequencePages(s) : [timePage(s)];
    if (s.alternate) {
      const alternate = graphPage({ ...s, options: { ...s.options, ...s.alternate } }, diagnostics);
      inspectGeometry(alternate, diagnostics);
      pairLayouts(pages[0], alternate);
    }
    const story = storyboard(s, pages, diagnostics);
    if (diagnostics.some(d => d.severity === "error")) return { diagnostics };
    for (const page of pages) inspectGeometry(page, diagnostics);
    const scene = { format: "cracktro-technical", version: 1, family: s.family, title: s.title, description: s.description,
      evidence: s.evidence, bind: s.bind, pages, ...story };
    return { diagnostics, scene };
  } catch (error) {
    diagnostics.push(diagnostic("layout", "$", error.message, "Check bounds, intervals, layout options and group membership"));
    return { diagnostics };
  }
}

export function compile(input) {
  const result = inspect(input);
  if (!result.scene) throw Object.assign(new Error(result.diagnostics.map(d => `${d.path}: ${d.message}. ${d.repair}`).join("\n")), result);
  return result.scene;
}

export const diagram = Object.fromEntries(Object.keys(families).map(family => [family, spec =>
  compile({ version: 1, title: family, ...spec, family })]));
export { diagram as CracktroDiagram };
export { schema } from "./spec.mjs";
