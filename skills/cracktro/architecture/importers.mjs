import { detect, registry } from './registry.mjs';
import { structurizr } from './structurizr.mjs';
import { c4Calls, c4Dsl } from './c4.mjs';
import { archimate, backstage } from './catalog.mjs';

const parsers = new Map([
  ['structurizr-json', structurizr], ['structurizr-dsl', c4Dsl], ['likec4', c4Dsl],
  ['c4-plantuml', c4Calls], ['mermaid-c4', c4Calls], ['archimate', archimate], ['backstage', backstage],
]);

function identifier(value) {
  if (typeof value === 'number' && Number.isSafeInteger(value)) value = String(value);
  if (typeof value !== 'string' || !/^\w[\w.:-]{0,511}$/.test(value)) throw new Error('Invalid or missing architecture ID');
  return value;
}

function label(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 16384) throw new Error('Invalid or missing architecture label');
  return value.trim();
}

// These are raw declarations. Resolution of cross-file references, conflicts
// and projection is deliberately left to the canonical model layer.
function builder(file, model) {
  const counts = new Map();
  function next(key) {
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return count === 1 ? key : `${key}.${count}`;
  }
  let remaining = 50000;
  function reserve(count) {
    remaining -= count;
    if (remaining < 0) throw new Error('Architecture import exceeds record limit');
  }
  function sources(line) {
    reserve(1);
    return [{ file, line }];
  }
  return {
    reserve,
    loss(line, reason, type, value, owner) {
      model.losses.push({ reason, sources: sources(line) });
      if (type) model.foreign.push({ type, value, owner, sources: sources(line) });
    },
    ambiguity(line, reason) {
      model.ambiguities.push({ reason, sources: sources(line) });
    },
    entity(line, id, kind, title, fields = {}) {
      const item = { id: identifier(id), kind, label: label(title), sources: sources(line) };
      for (const key of ['parent', 'instanceOf']) if (fields[key] != null) item[key] = identifier(fields[key]);
      for (const key of ['technology', 'description', 'role']) if (fields[key]) item[key] = label(fields[key]);
      model.entities.push(item);
      return item;
    },
    edge(line, from, to, title, kind = 'dependency', id, technology) {
      from = identifier(from);
      to = identifier(to);
      const edge = {
        id: identifier(id ?? next(`rel.${from}.${to}`)), from, to, label: title ? label(title) : 'Uses',
        kind, status: 'declared', confidence: 1, sources: sources(line),
      };
      if (technology) edge.technology = label(technology);
      model.relationships.push(edge);
      return edge;
    },
    view(line, id, kind, title, scope) {
      const view = { id: identifier(id ?? next(kind)), kind, title: label(title || kind), sources: sources(line) };
      if (scope && scope !== '*') view.scope = identifier(scope);
      model.views.push(view);
      return view;
    },
  };
}

export function importSource(file, text, format) {
  if (typeof text !== 'string' || text.includes('\0') || Buffer.byteLength(text) > 4 * 1024 * 1024)
    throw new Error('Expected text architecture input of at most 4 MiB');
  let linesRead = 1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n' && ++linesRead > 200000) throw new Error('Architecture input exceeds line limit');
  }
  if (format && !parsers.has(format)) throw new Error(`Unsupported architecture format: ${format}`);
  text = text.replace(/^\uFEFF/, '');
  const found = detect(file, text);
  const embedded = found.filter(item => item.embedded);
  const candidates = embedded.length ? embedded : format ? [{ format, line: 1 }] : found;
  const inputs = candidates.filter(item => parsers.has(item.format) && (!format || item.format === format));
  if (!inputs.length) throw new Error(`Unsupported architecture input: ${found[0]?.format ?? 'unknown'}`);
  if (inputs.length > 256) throw new Error('Too many embedded architecture diagrams');
  if (new Set(inputs.map(item => item.line)).size !== inputs.length)
    throw new Error('Ambiguous architecture input; select a format');
  const model = {
    version: 1, id: 'architecture', entities: [], relationships: [], views: [],
    losses: [], foreign: [], ambiguities: [], conflicts: [], evidence: [],
  };
  const ctx = builder(file, model);
  const lines = embedded.length ? text.split(/\r?\n/) : [];
  for (const item of inputs) {
    const body = item.embedded ? lines.slice(item.line - 1, item.endLine).join('\n') : text;
    const parser = registry.find(r => r.id === item.format).parser;
    parsers.get(parser)(ctx, body, item.line, item.format);
  }
  for (const item of embedded) {
    if (!inputs.some(input => input.line === item.line)) ctx.loss(item.line, `Skipped embedded ${item.format}`);
  }
  if (!model.entities.length && !model.relationships.length) throw new Error('No supported architecture declarations');
  return model;
}
