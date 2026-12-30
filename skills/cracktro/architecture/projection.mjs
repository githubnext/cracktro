import { entityLevels } from "./model.mjs";

const defaults = {
  person: ["actor", "person"],
  system: ["service", "infra.service"],
  container: ["service", "infra.container"],
  component: ["module", "package"],
  code: ["module", "dev.code"],
  boundary: ["boundary", "infra.network"],
  deploymentNode: ["service", "infra.server"],
  instance: ["service", "infra.service"],
};
const icons = { database: "data.database", gateway: "infra.gateway", queue: "data.queue", store: "data.storage" };

function mark(item) {
  const { id, label, kind, sources, description, evidence, status, confidence, instanceOf, parent } = item;
  return {
    id, label, ...description && { description }, ...evidence && { evidence },
    source: { kind, sources, ...status && { status, confidence }, ...instanceOf && { instanceOf }, ...parent && { parent } },
  };
}

function card(entity, get) {
  const original = entity.instanceOf && get(entity.instanceOf);
  const [defaultRole, defaultIcon] = defaults[original?.kind ?? entity.kind];
  const role = entity.role ?? original?.role ?? defaultRole;
  const icon = entity.icon ?? original?.icon ?? (Object.hasOwn(icons, role) ? icons[role] : defaultIcon);
  const sublabel = [entity.kind, original?.label, entity.technology].filter(Boolean).join(" · ");
  return { ...mark(entity), role, icon, sublabel };
}

function link(item) {
  const { from, to, kind, status, label } = item;
  const uncertain = status === "inferred" || status === "hypothesized";
  return { ...mark(item), from, to, type: kind, label: uncertain ? `${label} (${status})` : label };
}

// Select the requested level and any direct external collaborators, never
// synthesizing roll-up relationships between the parents of their endpoints.
function select(model, view, get, candidates) {
  const { kind, scope } = view;
  const kinds = entityLevels[kind];
  function inScope(entity) {
    if (!scope) return true;
    for (let x = entity; x; x = x.parent && get(x.parent)) if (x.id === scope) return true;
    return false;
  }
  const ids = new Set(model.entities.filter(e => kinds.includes(e.kind) &&
    (kind !== "deployment" || !view.environment || e.environment === view.environment) &&
    (inScope(e) || e.instanceOf && inScope(get(e.instanceOf)))).map(e => e.id));
  const adjacent = new Set();
  if (kind !== "deployment") for (const { from, to } of candidates) {
    if (ids.has(from)) adjacent.add(to);
    if (ids.has(to)) adjacent.add(from);
  }
  const levels = ["person", "system", "container", "component", "code"];
  const collaborators = levels.slice(0, levels.indexOf(kinds.at(-1)) + 1);
  for (const id of adjacent) if (collaborators.includes(get(id).kind)) ids.add(id);
  return ids;
}

export function projectView(model, viewId) {
  const view = model.views.find(v => v.id === viewId);
  if (!view) throw new Error(`Unknown or conflicting architecture view: ${viewId}`);
  const entities = new Map(model.entities.map(e => [e.id, e]));
  const relationships = new Map(model.relationships.map(r => [r.id, r]));
  function get(id) {
    if (!entities.has(id)) throw new Error(`${viewId}: unknown or conflicting entity ${id}`);
    return entities.get(id);
  }
  if (view.scope) get(view.scope);
  const dynamic = view.kind === "dynamic";
  const spec = { version: 1, family: dynamic ? "sequence" : "architecture", title: view.title };
  if (view.description) spec.description = view.description;
  const links = view.relationships?.map(id => {
    if (!relationships.has(id)) throw new Error(`${viewId}: unknown or conflicting relationship ${id}`);
    return relationships.get(id);
  });
  const candidates = links ?? model.relationships.filter(r => !r.dynamicOnly);
  const ids = view.entities ? new Set(view.entities) : dynamic ? new Set() : select(model, view, get, candidates);
  for (const r of links ?? []) {
    ids.add(r.from);
    ids.add(r.to);
  }
  if (dynamic) {
    if (!links?.length || links.some(r => r.kind === "dependency"))
      throw new Error(`${viewId}: dynamic views need ordered interactions, not static dependencies`);
    return { ...spec, participants: [...ids].map(id => card(get(id), get)), messages: links.map(link) };
  }

  // An implicit inclusion rule cannot safely decide which alternative would
  // have been visible. Explicit membership can still select an unaffected view.
  const couldInclude = r => !r.dynamicOnly && (view.entities
    ? ids.has(r.from) && ids.has(r.to)
    : ids.has(r.from) || ids.has(r.to));
  for (const c of model.conflicts) {
    if (c?.collection === "entities" && !view.entities &&
        (!c.alternatives || c.alternatives.some(e => entityLevels[view.kind].includes(e.kind))))
      throw new Error(`${viewId}: conflicting entity ${c.id}; resolve it or list the entities explicitly`);
    if (c?.collection === "relationships" && !links && (!c.alternatives || c.alternatives.some(couldInclude)))
      throw new Error(`${viewId}: conflicting relationship ${c.id}; resolve it or list the relationships explicitly`);
  }
  const parents = new Set();
  for (const id of ids) {
    if (view.kind === "deployment" && view.environment && get(id).environment !== view.environment)
      throw new Error(`${viewId}: ${id} is not in deployment environment ${view.environment}`);
    for (let p = get(id).parent; p && !parents.has(p); p = get(p).parent) parents.add(p);
  }
  const nodes = [...ids].filter(id => !parents.has(id)).map(id => {
    const entity = get(id);
    return { ...card(entity, get), ...entity.parent && { parent: entity.parent } };
  });
  if (!nodes.length) throw new Error(`${viewId}: no entities at ${view.kind} level${view.environment ? ` in ${view.environment}` : ""}`);
  const boundaries = [...parents].map(id => {
    const entity = get(id);
    return { ...mark(entity), role: "boundary", ...entity.parent && { parent: entity.parent } };
  });
  const leaves = new Set(nodes.map(x => x.id));
  const edges = links ?? candidates.filter(r => leaves.has(r.from) && leaves.has(r.to));
  for (const r of edges) {
    if (!leaves.has(r.from) || !leaves.has(r.to)) throw new Error(`${viewId}: ${r.id} targets a boundary, not a node`);
  }
  // The grouped solver packs the boxes before routing the labeled links.
  // Leave a corridor for relationship labels and visible uncertainty.
  const options = { ...boundaries.length && edges.length && { layerSep: 300 }, ...view.options };
  return { ...spec, nodes, boundaries, edges: edges.map(link), options };
}
