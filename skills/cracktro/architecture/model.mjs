// Version 1 is data, not a diagram. In particular, observations are not excerpts
// and the order of a set of static dependencies is not an execution trace.
import { isDeepStrictEqual } from "node:util";

const entityKinds = ["person", "system", "container", "component", "code", "boundary", "deploymentNode", "instance"];
const relationshipKinds = ["dependency", "request", "response", "async", "failure", "retry"];
const statuses = ["declared", "observed", "inferred", "hypothesized"];
export const entityLevels = {
  landscape: ["person", "system"],
  context: ["system"],
  container: ["container"],
  component: ["component"],
  code: ["code"],
  dynamic: [],
  deployment: ["deploymentNode", "instance"],
};
const notes = ["foreign", "losses", "ambiguities", "conflicts", "evidence"];
const collections = ["entities", "relationships", "views"];
const record = x => x && typeof x === "object" && !Array.isArray(x);
const text = x => typeof x === "string" && x.trim();
const defaultView = kind => ({ id: kind, kind, title: `System ${kind}`, generated: true });

function check(valid, message) {
  if (!valid) throw new TypeError(`Architecture: ${message}`);
}

function identifier(id, path) {
  check(typeof id === "string" && /^\w[\w.:-]*$/.test(id), `${path}: invalid ID ${id}`);
}

// Sort object keys too: provenance and foreign records can come from different parsers.
function canonical(x) {
  if (Array.isArray(x)) return x.map(canonical);
  if (record(x)) {
    check([Object.prototype, null].includes(Object.getPrototypeOf(x)), "expected JSON data");
    return Object.fromEntries(Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => [k, canonical(x[k])]));
  }
  check(x === null || ["string", "boolean"].includes(typeof x) || Number.isFinite(x), "expected JSON data");
  return x;
}

function unique(items) {
  const entries = new Map(items.map(x => [JSON.stringify(x), x]));
  return [...entries.keys()].sort().map(k => entries.get(k));
}

function validate(item, collection) {
  check(record(item), `expected ${collection} records`);
  identifier(item.id, collection);
  const path = `${collection}.${item.id}`;
  const kinds = collection === "entities" ? entityKinds : collection === "relationships" ? relationshipKinds : Object.keys(entityLevels);
  check(kinds.includes(item.kind), `${path}: invalid kind ${item.kind}`);
  const title = collection === "views" ? "title" : "label";
  check(text(item[title]), `${path}: expected ${title}`);
  for (const key of ["description", "technology", "role", "icon", "environment"]) {
    if (key in item) check(text(item[key]), `${path}: invalid ${key}`);
  }
  if ("sources" in item) {
    check(Array.isArray(item.sources) && item.sources.every(s => text(s?.file) &&
      (s.line === undefined || Number.isInteger(s.line) && s.line > 0)), `${path}: invalid sources`);
  }
  if ("evidence" in item) check(record(item.evidence), `${path}: expected inline diagram evidence`);
  if (collection === "entities") {
    if ("parent" in item) identifier(item.parent, `${path}.parent`);
    if (item.kind === "instance" || "instanceOf" in item) {
      check(item.kind === "instance", `${path}: only instances take instanceOf`);
      identifier(item.instanceOf, `${path}.instanceOf`);
    }
  } else if (collection === "relationships") {
    identifier(item.from, `${path}.from`);
    identifier(item.to, `${path}.to`);
    check(statuses.includes(item.status), `${path}: invalid status`);
    check(Number.isFinite(item.confidence) && item.confidence >= 0 && item.confidence <= 1, `${path}: invalid confidence`);
    if ("dynamicOnly" in item) check(typeof item.dynamicOnly === "boolean", `${path}: invalid dynamicOnly`);
  } else {
    if ("generated" in item) check(typeof item.generated === "boolean", `${path}: invalid generated flag`);
    if ("scope" in item) identifier(item.scope, `${path}.scope`);
    if ("options" in item) check(record(item.options), `${path}: expected diagram options`);
    for (const key of ["entities", "relationships"]) {
      if (!(key in item)) continue;
      check(Array.isArray(item[key]), `${path}: expected ${key} IDs`);
      for (const id of item[key]) identifier(id, `${path}.${key}`);
      check(new Set(item[key]).size === item[key].length, `${path}: duplicate ${key} ID`);
    }
  }
}

// Merging a normalized model with fresh declarations cannot resolve a conflict
// by implicitly restoring one of the quarantined alternatives.
function* claims(entries, collection, conflicts) {
  const groups = Map.groupBy(entries, ([id]) => id);
  const blocked = new Map(conflicts.filter(c => c?.collection === collection).map(c => [c.id, c]));
  for (const id of [...groups.keys()].sort()) {
    const alternatives = unique(groups.get(id).map(([, value]) => value));
    const prior = blocked.get(id);
    if (prior) prior.alternatives = unique([...(prior.alternatives ?? []), ...alternatives]);
    else yield [id, alternatives];
  }
}

// Merge complementary fields. Quarantine incompatible claims, retaining each
// variant with its own provenance, rather than choosing by file or input order.
function merge(items, collection, conflicts) {
  const result = [];
  for (const [id, alternatives] of claims(items.map(x => [x.id, x]), collection, conflicts)) {
    const fields = new Map();
    let conflict = collection === "relationships" && alternatives.some(x => x.dynamicOnly) && alternatives.some(x => !x.dynamicOnly);
    for (const item of alternatives) for (const [key, value] of Object.entries(item)) {
      if (key === "sources") continue;
      if (fields.has(key) && JSON.stringify(fields.get(key)) !== JSON.stringify(value)) conflict = true;
      fields.set(key, value);
    }
    if (conflict) {
      conflicts.push({ collection, id, alternatives });
      continue;
    }
    if (collection !== "views" || alternatives.some(x => x.sources)) {
      fields.set("sources", unique(alternatives.flatMap(x => x.sources ?? [])));
    }
    result.push(Object.fromEntries(fields));
  }
  return result;
}

function properties(entries, collection, conflicts) {
  return Object.fromEntries([...claims(entries, collection, conflicts)].flatMap(([id, alternatives]) => {
    if (alternatives.length === 1) return [[id, alternatives[0]]];
    conflicts.push({ collection, id, alternatives });
    return [];
  }));
}

function references(model) {
  const entities = new Map(model.entities.map(x => [x.id, x]));
  const relationships = new Set(model.relationships.map(x => x.id));
  for (const c of model.conflicts) {
    if (c?.collection === "entities") entities.set(c.id, null);
    if (c?.collection === "relationships") relationships.add(c.id);
  }
  const requireEntity = (id, path) => check(entities.has(id), `${path}: unknown entity ${id}`);
  const visited = new Set();
  for (const entity of model.entities) {
    if (entity.instanceOf) {
      requireEntity(entity.instanceOf, entity.id);
      check(entities.get(entity.instanceOf)?.kind !== "instance", `${entity.id}: cannot instantiate an instance`);
    }
    const chain = new Set();
    for (let item = entity; item && !visited.has(item.id); item = entities.get(item.parent)) {
      check(!chain.has(item.id), `${item.id}: containment cycle`);
      chain.add(item.id);
      if (item.parent) requireEntity(item.parent, item.id);
    }
    for (const id of chain) visited.add(id);
  }
  for (const id of relationships) check(!entities.has(id), `${id}: duplicate entity and relationship ID`);
  for (const link of model.relationships) {
    requireEntity(link.from, link.id);
    requireEntity(link.to, link.id);
  }
  for (const view of model.views) {
    if (view.scope) requireEntity(view.scope, view.id);
    for (const id of view.entities ?? []) requireEntity(id, view.id);
    for (const id of view.relationships ?? []) check(relationships.has(id), `${view.id}: unknown relationship ${id}`);
  }
  for (const [key, path] of Object.entries(model.paths)) {
    identifier(key, "paths");
    check(Array.isArray(path) && path.length >= 2, `paths.${key}: expected at least two entities`);
    path.forEach((id, i) => {
      requireEntity(id, key);
      check(id !== path[i - 1], `paths.${key}: repeated waypoint ${id}`);
    });
  }
}

export function normalizeModel(input) {
  const models = canonical(Array.isArray(input) ? input : [input]);
  check(models.length, "expected at least one model");
  for (const model of models) {
    check(record(model) && model.version === 1, "expected model version 1");
    if ("id" in model) identifier(model.id, "model");
    if ("paths" in model) check(record(model.paths), "expected a paths object");
    for (const key of [...collections, ...notes]) {
      if (key in model) check(Array.isArray(model[key]), `expected ${key} array`);
    }
    for (const key of collections) for (const item of model[key] ?? []) validate(item, key);
  }
  const all = key => models.flatMap(m => m[key] ?? []);
  const ids = new Set(models.map(m => m.id ?? "architecture"));
  const result = { version: 1, id: ids.size === 1 ? [...ids][0] : "architecture" };
  for (const key of notes) result[key] = unique(all(key));
  // Rebuild unchanged fallbacks after merging. An edited fallback is authored.
  const authored = all("views").filter(view => {
    if (!view.generated) return true;
    if (isDeepStrictEqual(view, defaultView(view.kind))) return false;
    delete view.generated;
    return true;
  });
  for (const key of collections) result[key] = merge(key === "views" ? authored : all(key), key, result.conflicts);
  result.paths = properties(models.flatMap(m => Object.entries(m.paths ?? {})), "paths", result.conflicts);
  const extra = models.flatMap(m => Object.entries(m).filter(([key]) => !Object.hasOwn(result, key)));
  const extensions = properties(extra, "fields", result.conflicts);
  result.conflicts = unique(result.conflicts.map(canonical));
  if (!result.views.length && !result.conflicts.some(c => c?.collection === "views")) {
    result.views = Object.keys(entityLevels).sort().filter(kind => result.entities.some(x => entityLevels[kind].includes(x.kind)))
      .map(defaultView);
  }
  references(result);
  return canonical({ ...extensions, ...result });
}
