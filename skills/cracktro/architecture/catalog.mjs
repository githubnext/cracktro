import { locatedJson } from './json.mjs';

const archiKinds = new Map([
  ['BusinessActor', 'person'], ['BusinessRole', 'person'], ['ApplicationComponent', 'system'],
  ['ApplicationService', 'system'], ['ApplicationInterface', 'component'],
  ['Grouping', 'boundary'], ['Node', 'deploymentNode'], ['Device', 'deploymentNode'],
  ['SystemSoftware', 'container'], ['TechnologyService', 'system'],
]);

function decode(text) {
  const entities = { amp: '&', lt: '<', gt: '>', apos: "'", quot: '"' };
  return text.replace(/&(?:#(?:x[\da-fA-F]+|\d+)|amp|lt|gt|apos|quot);|&/g, match => {
    if (match === '&') throw new Error('Unsupported XML entity');
    const key = match.slice(1, -1);
    if (!key.startsWith('#')) return entities[key];
    return String.fromCodePoint(key.startsWith('#x') ? parseInt(key.slice(2), 16) : Number(key.slice(1)));
  });
}

// A bounded Exchange XML reader, not a general XML processor. There is no
// entity resolver, namespace loader, stylesheet, XInclude or DTD support.
function exchange(text, start) {
  const tags = /<!--[\s\S]*?-->|<\?xml\s[^?]*\?>|<\/?[\w:.-]+(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+/y;
  const attributes = /\s+([\w:.-]+)\s*=\s*("[^"]*"|'[^']*')/y;
  const stack = [{ children: [] }];
  let offset = 0, line = start, count = 0;
  while (offset < text.length) {
    tags.lastIndex = offset;
    const token = tags.exec(text)?.[0];
    if (!token) throw new Error(`Unsupported or invalid XML at line ${line}`);
    const at = line;
    offset += token.length;
    line += token.split('\n').length - 1;
    if (token.startsWith('<!--') || token.startsWith('<?xml')) continue;
    const parent = stack.at(-1);
    if (token.startsWith('</')) {
      if (stack.length === 1 || stack.pop().tag !== token.slice(2, -1).trim()) throw new Error('Mismatched XML element');
    } else if (token.startsWith('<')) {
      if (++count > 50000 || stack.length > 96) throw new Error('XML exceeds import limit');
      const tag = token.match(/^<([\w:.-]+)/)[1];
      const node = { tag, name: tag.split(':').at(-1), attrs: Object.create(null), children: [], text: '', line: at };
      if (/^(?:include|script|stylesheet)$/i.test(node.name)) throw new Error('Unsupported XML directive');
      let index = tag.length + 1;
      while (index < token.length - 1) {
        attributes.lastIndex = index;
        const match = attributes.exec(token);
        if (!match) break;
        const key = match[1];
        if (Object.hasOwn(node.attrs, key)) throw new Error('Duplicate XML attribute');
        node.attrs[key] = decode(match[2].slice(1, -1));
        index = attributes.lastIndex;
      }
      if (!/^\s*\/?>$/.test(token.slice(index))) throw new Error('Invalid XML attributes');
      parent.children.push(node);
      if (!token.endsWith('/>')) stack.push(node);
    } else if (token.trim()) {
      if (stack.length === 1) throw new Error('Unexpected XML content');
      parent.text += decode(token);
    }
  }
  const [root] = stack[0].children;
  if (stack.length !== 1 || stack[0].children.length !== 1 || root.name !== 'model') throw new Error('Expected ArchiMate Exchange model');
  return root;
}

export function archimate(ctx, text, start) {
  const root = exchange(text, start);
  const ids = new Set(), links = [];
  for (const group of root.children) {
    if (!['elements', 'relationships'].includes(group.name)) {
      ctx.loss(group.line, `Unmapped ArchiMate ${group.name}`, group.name, group, root.attrs.identifier);
      continue;
    }
    for (const item of group.children) {
      const { identifier, source, target } = item.attrs;
      const type = (item.attrs['xsi:type'] ?? item.attrs.type ?? item.name).split(':').at(-1);
      const name = item.children.find(child => child.name === 'name')?.text.trim();
      const kind = archiKinds.get(type);
      if (item.name === 'element' && kind) {
        ctx.entity(item.line, identifier, kind, name || identifier);
        ids.add(identifier);
      } else if (item.name === 'relationship') {
        links.push({ identifier, type, source, target, name, line: item.line });
      }
      ctx.loss(item.line, `ArchiMate ${type} has no exact C4 equivalent`, type, item, identifier);
    }
  }
  for (const { identifier, source, target, name, line, type } of links) {
    if (!ids.has(source) || !ids.has(target)) {
      ctx.ambiguity(line, `Unresolved ArchiMate relationship ${identifier}`);
    } else if (['Serving', 'Access', 'Flow', 'Triggering', 'Association', 'UsedBy'].includes(type)) {
      ctx.edge(line, source, target, name || type, 'dependency', identifier);
    }
  }
}

const catalogKinds = new Map([
  ['User', 'person'], ['Group', 'boundary'], ['Domain', 'boundary'], ['System', 'system'],
  ['Component', 'container'], ['Resource', 'container'], ['API', 'component'],
]);
const references = new Map([
  ['system', 'system'], ['domain', 'domain'], ['subcomponentOf', 'component'],
  ['dependsOn', 'component'], ['dependencyOf', 'component'], ['consumesApis', 'api'], ['providesApis', 'api'],
]);

function scalar(value) {
  const match = value.match(/^(?:"([^"]*)"|'([^']*)'|([^!"'&*{}|>[\]]+))$/);
  if (!match) throw new Error('Unsupported Backstage YAML scalar or directive');
  return match[1] ?? match[2] ?? match[3].trim();
}

// The catalog subset only needs top-level scalars and one mapping level
// (metadata/spec), with literal scalar lists. Never resolve YAML tags or aliases.
function* catalogDocuments(ctx, text, start) {
  if (/^\s*[[{]/.test(text)) {
    const { doc: input, at } = locatedJson(text, start);
    for (const doc of Array.isArray(input) ? input : [input]) {
      yield { doc, at(path) {
        const [key, field] = path.split('.');
        return field ? at(doc[key], field) : at(doc, key);
      } };
    }
    return;
  }
  let doc, lines, section, key;
  const rows = text.split(/\r?\n/);
  for (let i = 0; i <= rows.length; i++) {
    const line = i + start;
    const row = rows[i]?.replace(/(?:^|\s)#.*$/, '').trimEnd();
    if (i === rows.length || row === '---' || row === '...') {
      if (doc) {
        const locations = lines;
        yield { doc, at: path => locations.get(path) ?? locations.get(path.split('.', 2).join('.')) ?? locations.get('kind') };
      }
      doc = undefined;
      continue;
    }
    if (!row) continue;
    if (row.length > 65536) throw new Error('Backstage line exceeds length limit');
    if (!doc) {
      doc = Object.create(null);
      lines = new Map();
      section = key = undefined;
    }
    if (/^ +-\s+/.test(row) && section && key && Array.isArray(doc[section][key])) {
      lines.set(`${section}.${key}.${doc[section][key].length}`, line);
      doc[section][key].push(scalar(row.trim().slice(2)));
      continue;
    }
    const match = row.match(/^( {0,2})([\w.-]+):(?:\s+(.*))?$/);
    if (!match || (match[1] && !section)) {
      ctx.loss(line, 'Unsupported nested Backstage YAML field');
      continue;
    }
    const [, indent, field, value] = match;
    key = undefined;
    if (!indent) section = undefined;
    const obj = section ? doc[section] : doc;
    if (Object.hasOwn(obj, field)) throw new Error('Duplicate Backstage field');
    lines.set(section ? `${section}.${field}` : field, line);
    if (!indent && !value) {
      section = field;
      obj[field] = Object.create(null);
    } else if (!indent && value?.startsWith('{') && value.endsWith('}')) {
      const inline = Object.create(null);
      for (const pair of value.slice(1, -1).split(',').filter(Boolean)) {
        const match = pair.trim().match(/^([\w.-]+):\s+(.+)$/);
        if (!match || Object.hasOwn(inline, match[1])) throw new Error('Unsupported inline Backstage mapping');
        inline[match[1]] = scalar(match[2]);
        lines.set(`${field}.${match[1]}`, line);
      }
      obj[field] = inline;
    } else if (!value) {
      obj[field] = [];
      key = field;
    } else if (value.startsWith('[') && value.endsWith(']')) {
      obj[field] = value.slice(1, -1).split(',').filter(Boolean).map(v => scalar(v.trim()));
    } else if (value === '|' || value === '>') {
      ctx.loss(line, 'Skipped Backstage YAML block scalar');
    } else obj[field] = scalar(value);
  }
}

function refId(kind, namespace, name) {
  if (![kind, namespace, name].every(v => typeof v === 'string' && /^\w[\w.-]*$/.test(v))) throw new Error('Invalid Backstage reference');
  return `${kind}:${namespace}:${name}`.toLowerCase();
}

export function backstage(ctx, text, start) {
  const records = [];
  const local = new Set();
  for (const { doc, at } of catalogDocuments(ctx, text, start)) {
    if (!/^backstage\.io\//.test(doc.apiVersion)) throw new Error('Expected Backstage apiVersion');
    const { kind, metadata = {}, spec = {} } = doc;
    if (!catalogKinds.has(kind)) {
      ctx.loss(at('kind'), 'Unsupported Backstage kind', kind, doc);
      continue;
    }
    const namespace = metadata.namespace || 'default';
    const id = refId(kind, namespace, metadata.name);
    const item = ctx.entity(at('metadata.name'), id, catalogKinds.get(kind), metadata.title || metadata.name,
      { description: metadata.description });
    for (const [key, value] of Object.entries(spec)) {
      if (!references.has(key)) ctx.loss(at(`spec.${key}`), `Unmapped Backstage spec.${key}`, key, value, id);
    }
    for (const [key, value] of Object.entries(metadata)) {
      if (!['title', 'description', 'namespace', 'name'].includes(key))
        ctx.loss(at(`metadata.${key}`), `Unmapped Backstage metadata.${key}`, key, value, id);
    }
    local.add(id);
    records.push({ item, spec, namespace, at });
  }
  for (const { item, spec, namespace, at } of records) {
    const parents = new Set();
    for (const [key, defaultKind] of references) {
      for (const [i, ref] of [spec[key] ?? []].flat().entries()) {
        const line = at(`spec.${key}.${i}`);
        const match = typeof ref === 'string' && ref.match(/^(?:(\w+):)?(?:([\w.-]+)\/)?([\w.-]+)$/);
        if (!match) throw new Error('Invalid Backstage entity reference');
        const target = refId(match[1] || defaultKind, match[2] || namespace, match[3]);
        if (!local.has(target)) {
          ctx.ambiguity(line, `Unresolved Backstage ${key} reference: ${ref}`);
          ctx.loss(line, 'Non-local catalog reference not followed', key, ref, item.id);
        } else if (['system', 'domain', 'subcomponentOf'].includes(key)) {
          if (target === item.id || !target.startsWith(`${defaultKind}:`)) {
            ctx.ambiguity(line, `Invalid Backstage parent ${target} on ${item.id}`);
            ctx.loss(line, 'Backstage parent not applied', key, ref, item.id);
          } else parents.add(target);
        } else if (key === 'dependencyOf') ctx.edge(line, target, item.id, 'dependsOn');
        else ctx.edge(line, item.id, target, key);
      }
    }
    if (parents.size === 1) item.parent = [...parents][0];
    if (parents.size > 1) {
      ctx.ambiguity(at('kind'), `Multiple Backstage parents on ${item.id}`);
      ctx.loss(at('kind'), 'Backstage parents not applied', 'parents', [...parents], item.id);
    }
  }
}
