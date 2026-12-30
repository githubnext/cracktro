const kinds = new Map([
  ['person', 'person'], ['actor', 'person'], ['softwareSystem', 'system'], ['system', 'system'],
  ['container', 'container'], ['component', 'component'], ['code', 'code'], ['boundary', 'boundary'],
  ['deploymentNode', 'deploymentNode'], ['softwareSystemInstance', 'instance'], ['containerInstance', 'instance'],
]);
const views = new Map([
  ['systemLandscape', 'landscape'], ['systemContext', 'context'], ['container', 'container'],
  ['component', 'component'], ['dynamic', 'dynamic'], ['deployment', 'deployment'],
]);

// Literal tokens only. Braces, arrows and comment markers in quoted labels
// are not syntax. Never preprocess the file or expand a variable/include.
function* statements(ctx, text, start, plant = false) {
  const token = /[ \t]+|\/\/.*|\/['*]|%%.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|->|<-|[{};=(),]|(?:[^\s{};=(),'"<>/-]|-(?!>)|\/(?!['*/]))+/y;
  let comment, directiveDepth = 0, line = start;
  for (let row of text.split(/\r?\n/)) {
    row = row.trim();
    if (row.length > 65536) throw new Error('C4 line exceeds length limit');
    if (comment) {
      const end = row.indexOf(comment);
      if (end === -1) { line++; continue; }
      comment = undefined;
      row = row.slice(end + 2).trimStart();
    }
    if (directiveDepth || row.startsWith('!')) {
      if (!directiveDepth) ctx.loss(line, 'Ignored directive; includes, macros and scripts are not evaluated');
      if (/^!(?:procedure|function|definelong|if|ifdef|ifndef|while|foreach)\b/i.test(row)) directiveDepth++;
      if (directiveDepth && /^!end(?:procedure|function|definelong|if|while|foreach)\b/i.test(row)) directiveDepth--;
    } else if (!row.startsWith('#') && !(plant && row.startsWith("'"))) {
      let words = [], i = 0;
      while (i < row.length) {
        if (plant && row[i] === "'") break;
        token.lastIndex = i;
        const match = token.exec(row);
        if (!match) {
          ctx.loss(line, 'Unsupported C4 syntax');
          words = [];
          break;
        }
        const word = match[0];
        i = token.lastIndex;
        if (!word.trim()) continue;
        if (word.startsWith('//') || word.startsWith('%%')) break;
        if (word === '/*' || (plant && word === "/'")) {
          const close = word === '/*' ? '*/' : "'/";
          const end = row.indexOf(close, i);
          if (end === -1) { comment = close; break; }
          i = end + 2;
          continue;
        }
        if (word === '{' || word === '}' || word === ';') {
          if (words.length || word === '{') yield { words, line, open: word === '{' };
          if (word === '}') yield { words: [], line, close: true };
          words = [];
        } else words.push(word);
      }
      if (words.length) yield { words, line };
    }
    line++;
  }
}

const literal = value => value?.replace(/^(["'])(.*)\1$/, '$2').replace(/\\(["'\\])/g, '$1');
const quoted = value => /^["']/.test(value);

function* nested(ctx, text, start, plant) {
  const stack = [{}];
  for (const item of statements(ctx, text, start, plant)) {
    if (item.close) {
      if (stack.length === 1) throw new Error(`Unexpected closing brace at ${item.line}`);
      stack.pop();
      continue;
    }
    const parent = stack.at(-1), child = { ...parent };
    if (item.open) {
      if (stack.length >= 96) throw new Error('C4 nesting exceeds depth limit');
      stack.push(child);
    }
    if (!parent.skip) yield { ...item, parent, child };
  }
  if (stack.length !== 1) throw new Error('Unclosed C4 block');
}

export function c4Dsl(ctx, text, start, format) {
  const like = format === 'likec4';
  const elements = new Map(), children = new Map(), environments = new Map();
  const refs = [], scoped = [], deployments = [];
  for (const { words, line, open, parent, child } of nested(ctx, text, start)) {
    const [first, second, third, fourth] = words;
    if (open && (first === 'deploymentEnvironment' || (second === '=' && third === 'deploymentEnvironment'))) {
      child.environment = literal(first === 'deploymentEnvironment' ? second : fourth);
      if (!child.environment) throw new Error(`Missing deployment environment at ${line}`);
      for (const key of second === '=' ? [first, child.environment] : [child.environment]) {
        if (environments.has(key) && environments.get(key) !== child.environment)
          throw new Error(`Ambiguous deployment environment ${key} at ${line}`);
        environments.set(key, child.environment);
      }
      continue;
    }
    if (open && ['workspace', 'model', 'views'].includes(first)) {
      child.section = first;
      continue;
    }
    if (parent.section === 'views' && !parent.view && open && (views.has(first) || first === 'view')) {
      const scope = first === 'view' ? (third === 'of' ? fourth : undefined) : first === 'systemLandscape' ? undefined : second;
      const kind = first === 'view' ? (scope ? 'context' : 'landscape') : views.get(first);
      const key = literal(first === 'view' || first === 'systemLandscape' ? second : first === 'deployment' ? fourth : third);
      child.view = ctx.view(line, key, kind, key, scope);
      if (kind === 'deployment') deployments.push({ view: child.view, environment: literal(third), line });
      if (like && first === 'view' && child.view.scope) scoped.push(child.view);
      if (kind === 'dynamic') child.view.relationships = [];
      continue;
    }
    if (parent.view && first === 'include' && second === '*') continue;
    if (like && parent.view?.kind === 'context' && parent.view.scope && first === 'include' && words.length === 2 &&
        /^[\w.:-]+(?:\.\*)?$/.test(second)) {
      (parent.view.entities ??= []).push(second);
      continue;
    }
    if (parent.view && first === 'title' && quoted(second)) {
      parent.view.title = literal(second);
      continue;
    }
    if (second === '->' || second === '<-') {
      const from = first === 'this' ? parent.id : first;
      const dynamic = parent.view?.kind === 'dynamic';
      const edge = ctx.edge(line, second === '->' ? from : third, second === '->' ? third : from,
        literal(fourth), dynamic ? 'request' : 'dependency', undefined, literal(words[4]));
      if (dynamic) {
        edge.dynamicOnly = true;
        parent.view.relationships.push(edge.id);
      }
      if (like) refs.push(edge);
      if (words.length > 5 || open) ctx.loss(line, 'Relationship modifiers not imported');
      child.skip = true;
      continue;
    }
    if (parent.section !== 'views' && (second === '=' || (like && kinds.has(first)))) {
      const type = second === '=' ? third : first;
      const kind = kinds.get(type);
      if (kind) {
        const id = second === '=' ? first : second;
        const args = words.slice(second === '=' ? 3 : 2).map(literal);
        const instance = kind === 'instance';
        const node = ctx.entity(line, id, kind, instance ? id : args[0] || id, {
          parent: parent.id, description: args[1], technology: args[2],
          instanceOf: instance ? args[0] : undefined,
        });
        if (parent.environment) node.environment = parent.environment;
        child.id = node.id;
        elements.set(id, node);
        if (like && parent.id) {
          if (!children.has(parent.id)) children.set(parent.id, []);
          children.get(parent.id).push(node);
        }
        if (args.length > 3) ctx.loss(line, 'Element modifiers not imported');
        continue;
      }
    }
    if (parent.id && ['description', 'technology'].includes(first) && quoted(second)) {
      elements.get(parent.id)[first] = literal(second);
      continue;
    }
    ctx.loss(line, 'Unsupported C4 declaration or view option', first, words.slice(1), parent.id);
    child.skip = true;
  }
  for (const { view, environment, line } of deployments) {
    if (!environment) throw new Error(`Missing deployment environment at ${line}`);
    view.environment = environments.get(environment) ?? environment;
    if (!environments.has(environment)) ctx.ambiguity(line, `Unknown deployment environment: ${environment}`);
  }
  // Accept a qualified LikeC4 reference only when every parent matches.
  function resolve(ref) {
    if (elements.has(ref)) return ref;
    const parts = ref.split('.');
    return parts.every((id, i) => !i || elements.get(id)?.parent === parts[i - 1]) ? parts.at(-1) : ref;
  }
  for (const edge of refs) {
    edge.from = resolve(edge.from);
    edge.to = resolve(edge.to);
  }
  const nextLevel = { system: 'container', container: 'component', component: 'code' };
  for (const view of scoped) {
    view.scope = resolve(view.scope);
    const kind = elements.get(view.scope)?.kind;
    const level = nextLevel[kind];
    if (view.entities) {
      const members = new Set();
      for (const ref of new Set(view.entities)) {
        if (!ref.endsWith('.*')) {
          members.add(resolve(ref));
          continue;
        }
        const owner = ref === 'this.*' ? view.scope : resolve(ref.slice(0, -2));
        if (!elements.has(owner)) throw new Error(`${view.id}: unknown LikeC4 selector ${ref}`);
        const selected = children.get(owner) ?? [];
        ctx.reserve(selected.length);
        for (const entity of selected) members.add(entity.id);
      }
      view.entities = [...members];
    }
    const members = view.entities?.map(id => elements.get(id)) ?? children.get(view.scope) ?? [];
    if (level && members.some(e => e?.kind === level)) view.kind = level;
    else if (['container', 'component', 'code'].includes(kind)) view.kind = kind;
  }
}

const callKinds = new Map([
  ['Person', 'person'], ['System', 'system'], ['Container', 'container'], ['Component', 'component'],
  ['Boundary', 'boundary'], ['Enterprise_Boundary', 'boundary'], ['System_Boundary', 'system'],
  ['Container_Boundary', 'container'], ['Deployment_Node', 'deploymentNode'], ['Node', 'deploymentNode'],
]);

export function c4Calls(ctx, text, start, format) {
  let view, title;
  for (const { words, line, parent, child } of nested(ctx, text, start, format === 'c4-plantuml')) {
    const [name, second] = words;
    if (name === '@startuml' || name === '@enduml') continue;
    if (/^C4(Context|Container|Component|Dynamic|Deployment)$/.test(name)) {
      const kind = name.slice(2).toLowerCase();
      view = ctx.view(line, undefined, kind, title || kind);
      if (kind !== 'dynamic') view.entities = [];
      view.relationships = [];
      continue;
    }
    if (name === 'title') {
      title = words.slice(1).map(literal).join(' ');
      if (view) view.title = title;
      continue;
    }
    if (second !== '(' || words.at(-1) !== ')' || words.slice(2, -1).some(w => w === '(' || w === ')')) {
      ctx.loss(line, 'Unsupported C4 syntax or nested macro');
      child.skip = true;
      continue;
    }
    const parameters = words.slice(2, -1);
    if (parameters.some((w, i) => i % 2 ? w !== ',' : w === ',' || w.startsWith('$') || w.startsWith('%'))) {
      ctx.loss(line, 'Unsupported C4 macro arguments', name, parameters, parent.id);
      child.skip = true;
      continue;
    }
    const args = parameters.filter(w => w !== ',').map(literal);
    const [a, b, c, d] = args;
    const kind = callKinds.get(name.replace(/(?:Db|Queue)?(?:_Ext)?$/, ''));
    if (kind) {
      const technology = ['container', 'component', 'deploymentNode'].includes(kind);
      const role = name.includes('Db') ? 'database' : name.includes('Queue') ? 'queue' :
        name.endsWith('_Ext') ? 'external' : undefined;
      child.id = ctx.entity(line, a, kind, b, {
        parent: parent.id, role, technology: technology ? c : undefined, description: technology ? d : c,
      }).id;
      view?.entities?.push(child.id);
      if (args.length > (technology ? 4 : 3) || (name.endsWith('_Ext') && role !== 'external'))
        ctx.loss(line, 'Additional specialization or optional parameters not represented', name, args, a);
    } else if (/^(?:Bi)?Rel(?:_[UDLR]|_Back)?$/.test(name)) {
      const dynamic = view?.kind === 'dynamic';
      const link = (from, to) => {
        const edge = ctx.edge(line, from, to, c, dynamic ? 'request' : 'dependency', undefined, d);
        if (dynamic) edge.dynamicOnly = true;
        view?.relationships.push(edge.id);
      };
      if (name !== 'Rel_Back') link(a, b);
      if (name === 'Rel_Back' || name.startsWith('Bi')) link(b, a);
      if (args.length > 4 || name.includes('_')) ctx.loss(line, 'Relationship formatting not represented');
    } else {
      ctx.loss(line, 'Unsupported C4 call', name, args, parent.id);
      child.skip = true;
    }
  }
}
