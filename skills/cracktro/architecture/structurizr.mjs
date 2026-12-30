import { locatedJson } from './json.mjs';

const entityKeys = {
  people: 'person', softwareSystems: 'system', containers: 'container', components: 'component',
  deploymentNodes: 'deploymentNode', children: 'deploymentNode', infrastructureNodes: 'deploymentNode',
  softwareSystemInstances: 'instance', containerInstances: 'instance',
};
const viewKeys = {
  systemLandscapeViews: 'landscape', systemContextViews: 'context', containerViews: 'container',
  componentViews: 'component', dynamicViews: 'dynamic', deploymentViews: 'deployment',
};

function list(value) {
  if (value == null) return [];
  if (!Array.isArray(value)) throw new Error('Expected Structurizr array');
  return value;
}

export function structurizr(ctx, text, start) {
  const { doc, at } = locatedJson(text, start);
  if (!doc?.model || typeof doc.model !== 'object') throw new Error('Expected Structurizr model');
  const relationships = new Map();
  const entities = new Map();
  const instances = [];
  function omitted(obj, allowed) {
    for (const key of Object.keys(obj)) {
      if (!allowed.includes(key)) ctx.loss(at(obj, key), `Unmapped workspace property: ${key}`, key, obj[key], obj.id ?? obj.key);
    }
  }
  function walk(node, parent) {
    for (const [key, kind] of Object.entries(entityKeys)) {
      for (const value of list(node[key])) {
        const instanceOf = value.containerId ?? value.softwareSystemId;
        const item = ctx.entity(at(value), value.id, kind, value.name ?? String(value.id), {
          parent, technology: value.technology, description: value.description,
          instanceOf: kind === 'instance' ? instanceOf : undefined,
        });
        if (kind === 'instance' && !value.name) instances.push(item);
        entities.set(item.id, item);
        walk(value, item.id);
      }
    }
    for (const r of list(node.relationships)) {
      const edge = ctx.edge(at(r), r.sourceId ?? parent, r.destinationId, r.description,
        r.interactionStyle === 'Asynchronous' ? 'async' : 'dependency', r.id, r.technology);
      relationships.set(edge.id, edge);
      omitted(r, ['id', 'sourceId', 'destinationId', 'description', 'technology', 'interactionStyle']);
    }
    omitted(node, [...Object.keys(entityKeys), 'relationships', 'id', 'name', 'description', 'technology', 'containerId', 'softwareSystemId']);
  }
  walk(doc.model);
  for (const item of instances) item.label = entities.get(item.instanceOf)?.label ?? item.id;
  for (const [key, kind] of Object.entries(viewKeys)) {
    for (const v of list(doc.views?.[key])) {
      const view = ctx.view(at(v), v.key, kind, v.title ?? v.name ?? v.key, v.elementId ?? v.containerId ?? v.softwareSystemId);
      if (v.elements) view.entities = list(v.elements).map(e => {
        omitted(e, ['id']);
        return String(e.id);
      });
      if (v.relationships) {
        if (kind !== 'dynamic') view.relationships = list(v.relationships).map(r => {
          omitted(r, ['id']);
          return String(r.id);
        });
        else {
          // Dynamic views can use a static relationship more than once.
          const order = new Intl.Collator('en', { numeric: true });
          const steps = list(v.relationships).slice().sort((a, b) =>
            order.compare(String(a.order ?? ''), String(b.order ?? '')));
          view.relationships = steps.map((step, i) => {
            const base = relationships.get(String(step.id));
            if (!base) throw new Error(`Unknown dynamic relationship: ${step.id}`);
            omitted(step, ['id', 'description', 'order', 'response']);
            const { from, to, label, technology } = base;
            const message = step.response ? 'response' : base.kind === 'async' ? 'async' : 'request';
            const interaction = ctx.edge(at(step), step.response ? to : from, step.response ? from : to,
              step.description || label, message, `msg.${view.id}.${i + 1}`, technology);
            interaction.dynamicOnly = true;
            return interaction.id;
          });
        }
      }
      omitted(v, ['key', 'title', 'name', 'elementId', 'containerId', 'softwareSystemId', 'elements', 'relationships']);
    }
  }
  omitted(doc.views ?? {}, Object.keys(viewKeys));
  omitted(doc, ['model', 'views']);
}
