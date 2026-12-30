// File inventory is deliberately independent of the import allowlist. A suffix,
// schema marker or language tag is a lead, not evidence that a model is valid.
const formats = [
  // ID, family, display name, distinctive extensions, content signature
  ['structurizr-json', 'C4', 'Structurizr workspace JSON', 'structurizr.json'],
  ['structurizr-dsl', 'C4', 'Structurizr DSL', 'dsl', /^workspace\b[^\n{]*\{/m],
  ['likec4', 'C4', 'LikeC4', 'likec4 c4', /^(?:specification\s*\{\s*element\s+|model\s*\{\s*[\w.-]+\s*=\s*\w+\s+['"]|import\s+.*\.likec4['"])/m],
  ['c4-plantuml', 'C4', 'C4-PlantUML', 'c4.puml', /^(?:!include\S*\s+.*C4[_/.]|(?:Person|System|Container|Component)(?:Db|Queue)?(?:_Ext|_Boundary)?\s*\(\s*[\w.:-]+\s*,\s*")/m],
  ['mermaid-c4', 'C4', 'Mermaid C4', '', /^C4(?:Context|Container|Component|Dynamic|Deployment)\b/m],

  ['archimate', 'enterprise', 'ArchiMate', 'archimate', /(?:opengroup\.org\/xsd\/archimate|<archimate:model\b|xmlns:archimate=)/i],
  ['uaf', 'enterprise', 'Unified Architecture Framework', 'uaf', /(?:xmlns:uaf=|omg\.org\/spec\/UAF\b|<uaf:)/i],
  ['dodaf', 'enterprise', 'DoDAF', 'dodaf', /(?:xmlns:dodaf=|<dodaf:|DoDAF\s+(?:model|viewpoint))/i],
  ['modaf', 'enterprise', 'MODAF', 'modaf', /(?:xmlns:modaf=|<modaf:|MODAF\s+(?:model|viewpoint))/i],
  ['naf', 'enterprise', 'NATO Architecture Framework', 'naf', /(?:xmlns:naf=|<naf:|NAF\s+(?:model|viewpoint))/i],
  ['sysml', 'enterprise', 'SysML', 'sysml kerml', /(?:xmlns:sysml=|<sysml:|omg\.org\/spec\/SysML|^part def \w+)/im],
  ['uml-xmi', 'enterprise', 'UML / XMI', 'uml xmi', /<(?:uml:Model|xmi:XMI)\b|xmlns:(?:uml|xmi)=/i],
  ['aadl', 'enterprise', 'AADL', 'aadl', /^(?:with\s+Base_Types;|system implementation\s+\w+\.|annex\s+\w+\s*\{\*\*)/im],

  ['mermaid', 'diagram', 'Mermaid', 'mmd mermaid', /^(?:flowchart|graph\s+(?:TD|TB|LR|RL|BT)|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|journey|gantt|mindmap|gitGraph|architecture-beta|block-beta|quadrantChart|requirementDiagram|timeline)\b/m],
  ['plantuml', 'diagram', 'PlantUML', 'puml plantuml pu iuml', /^@start(?:uml|mindmap|wbs|json|yaml|ditaa|salt|gantt|archimate)\b/im],
  ['d2', 'diagram', 'D2', 'd2', /^(?:direction:\s*(?:right|left|down|up)|vars:\s*\{|[\w.]+\.shape:\s*\w+)/m],
  ['graphviz', 'diagram', 'Graphviz DOT', 'dot gv', /^(?:strict\s+)?(?:di)?graph(?:\s+(?:\w+|"[^"\n]+"))?\s*\{/im],
  ['graphml', 'diagram', 'GraphML', 'graphml', /<(?:\w+:)?graphml\b/i],
  ['gexf', 'diagram', 'GEXF', 'gexf', /<(?:\w+:)?gexf\b/i],
  ['drawio', 'diagram', 'Draw.io / diagrams.net', 'drawio dio drawio.png drawio.svg', /<(?:mxfile|mxGraphModel)\b/i],
  ['excalidraw', 'diagram', 'Excalidraw', 'excalidraw excalidraw.json excalidraw.svg'],
  ['visio', 'diagram', 'Visio', 'vsd vsdx vsdm vdx vssx', /<VisioDocument\b/i],
  ['ilograph', 'diagram', 'Ilograph', 'ilograph ilograph.yaml ilograph.yml'],

  ['bpmn', 'process', 'BPMN', 'bpmn bpmn2', /(?:omg\.org\/spec\/BPMN\/|<bpmn2?:definitions\b)/i],
  ['dmn', 'process', 'DMN', 'dmn', /(?:omg\.org\/spec\/DMN\/|<dmn:definitions\b)/i],
  ['cmmn', 'process', 'CMMN', 'cmmn', /(?:omg\.org\/spec\/CMMN\/|<cmmn:definitions\b)/i],
  ['erd', 'data', 'Entity relationship diagram', 'erd', /^(?:erDiagram|@startchen)\b/m],
  ['dbml', 'data', 'DBML', 'dbml', /^(?:Table(?:Group|Partial)?\s+[\w."]+\s*\{|Ref:\s+[\w.]+\s*[<>-])/im],
  ['database-schema', 'data', 'Database schema', 'prisma ddl dbschema', /^(?:CREATE\s+(?:OR REPLACE\s+)?(?:TABLE|VIEW|SCHEMA)\b|datasource\s+\w+\s*\{)/im],

  ['arc42', 'documentation', 'arc42', '', /\barc42\b/i],
  ['adr', 'documentation', 'Architecture decision record', '', /^(?:#+|=+)\s+(?:ADR[- :#]*\d+|Architecture Decision Record)\b/im],
  ['architecture-doc', 'documentation', 'Architecture Markdown / AsciiDoc', '', /^(?:#+|=+)\s+(?:\w+\s+){0,4}(?:architecture|system context|deployment view)\b/im],
  ['backstage', 'catalog', 'Backstage catalog', '', /^apiVersion:\s*['"]?backstage\.io\//m],
  ['openapi', 'catalog', 'OpenAPI / Swagger', '', /^(?:openapi|swagger):\s*['"]?[23]\./m],
  ['asyncapi', 'catalog', 'AsyncAPI', '', /^asyncapi:\s*['"]?[23]\./m],

  ['iac', 'repository', 'Infrastructure as code', 'tf tf.json tfvars bicep', /^(?:resource\s+"[^"\n]+"\s+"[^"\n]+"\s*\{|AWSTemplateFormatVersion:|terraform\s*\{)/m],
  ['kubernetes', 'repository', 'Kubernetes', 'k8s k8s.yaml'],
  ['docker', 'repository', 'Dockerfile / Compose', 'dockerfile', /^FROM\s+(?:--platform=\S+\s+)?[\w./:$-]+(?:\s+AS\s+\S+)?\s*$/m],
  ['package', 'repository', 'Package manifest', 'csproj fsproj vbproj'],
  ['source', 'repository', 'Source code', 'js jsx mjs cjs ts tsx mts cts go py java kt kts rs cs fs rb php c cc cpp h hpp swift scala ex exs'],
  ['ci', 'repository', 'CI/CD', '', /^jobs:\s*$/m],
  ['sbom', 'repository', 'SBOM (SPDX / CycloneDX)', 'spdx spdx.json cdx.json sbom.json', /^(?:SPDXVersion:\s*SPDX-|bomFormat:\s*CycloneDX)|cyclonedx\.org\/schema\/bom/m],
  ['otel', 'trace', 'OpenTelemetry', 'otlp otel otel.json otlp.json'],
  ['uas', 'trace', 'Unified Agent Session', 'uas uas.jsonl uas.json'],
];

const subsets = {
  'structurizr-json': 'Workspace elements, relationships, deployment nodes, instances and named views',
  'structurizr-dsl': 'Named elements, nesting, arrows and simple views',
  likec4: 'Built-in C4 element kinds, nesting, arrows and simple views',
  'c4-plantuml': 'Literal C4 elements, boundaries and Rel calls',
  'mermaid-c4': 'Literal C4 elements, boundaries and Rel calls',
  archimate: 'ArchiMate Exchange XML element and relationship subset',
  backstage: 'Backstage catalog JSON or simple YAML documents and local references',
};

const paths = {
  adr: /(?:^|\/)(?:adrs?|decisions)\/|(?:^|\/)adr[-_ ]?\d/i,
  arc42: /(?:^|\/)arc42\b/i,
  'architecture-doc': /(?:^|\/)(?:architecture|architecture[-_ ](?:overview|design)|system[-_ ]design)(?:\/|\.|$)/i,
  docker: /(?:^|\/)(?:(?:docker|container)file(?:\..+)?|(?:docker-)?compose(?:\.[^/]+)?\.ya?ml)$/i,
  package: /(?:^|\/)(?:package(?:-lock)?\.json|composer\.json|Cargo\.toml|go\.mod|pyproject\.toml|requirements\.txt|pom\.xml|build\.gradle(?:\.kts)?|Gemfile|Pipfile|yarn\.lock|pnpm-lock\.yaml)$/i,
  ci: /(?:^|\/)(?:\.github\/workflows\/[^/]+\.ya?ml|\.gitlab-ci\.yml|\.circleci\/config\.yml|azure-pipelines\.ya?ml|Jenkinsfile)$/i,
  iac: /(?:^|\/)(?:Pulumi(?:\.\w+)?\.ya?ml|terragrunt\.hcl)$/i,
};

const jsonSchemas = new Set(['structurizr-json', 'excalidraw', 'openapi', 'asyncapi', 'backstage',
  'kubernetes', 'sbom', 'otel', 'uas', 'iac', 'ilograph']);
export const registry = formats.map(([id, family, name, extensions, signature]) => ({
  id, family, name, extensions: extensions.split(' ').filter(Boolean),
  coverage: {
    extension: !!extensions, filename: Object.hasOwn(paths, id),
    content: !!signature, schema: jsonSchemas.has(id), embedded: family !== 'documentation' && id !== 'source',
  },
  parser: Object.hasOwn(subsets, id) ? id : null,
  capabilities: { detect: true, import: Object.hasOwn(subsets, id), subset: subsets[id] ?? null },
}));

function schemas(text, add) {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    // JSONL trace files can be identified from the first record alone.
    try { doc = JSON.parse(text.trimStart().split('\n', 1)[0]); } catch { return; }
  }
  if (Array.isArray(doc)) doc = doc[0];
  if (!doc || typeof doc !== 'object') return true;
  if (doc.model && ['people', 'softwareSystems', 'deploymentNodes', 'customElements'].some(k => Array.isArray(doc.model[k]))) add('structurizr-json');
  if (doc.type === 'excalidraw' && Array.isArray(doc.elements)) add('excalidraw');
  if ((typeof doc.openapi === 'string' && doc.openapi.startsWith('3.')) || doc.swagger === '2.0') add('openapi');
  if (typeof doc.asyncapi === 'string' && /^[23]\./.test(doc.asyncapi)) add('asyncapi');
  if (typeof doc.apiVersion === 'string' && typeof doc.kind === 'string')
    add(doc.apiVersion.startsWith('backstage.io/') ? 'backstage' : 'kubernetes');
  if (doc.bomFormat === 'CycloneDX' || doc.spdxVersion) add('sbom');
  if (doc.resourceSpans || doc.resource_spans || doc.resourceMetrics || doc.resourceLogs ||
      (doc.traceId && doc.spanId) || (doc.trace_id && doc.span_id)) add('otel');
  const event = doc.type ?? doc.event;
  if (doc.uasVersion || (typeof event === 'string' &&
      /^(?:session\.(?:format|start|init|info|shutdown)|tool\.execution_(?:start|complete)|context\.inference|mcp\.tool_call)$/.test(event))) add('uas');
  if (doc.AWSTemplateFormatVersion) add('iac');
  if (doc.perspectives && doc.resources) add('ilograph');
  return true;
}

function standalone(file, text, language = '') {
  const found = new Map();
  const add = (id, via = 'schema') => { if (!found.has(id)) found.set(id, via); };
  const source = registry.find(r => r.id === 'source').extensions;
  if (source.some(ext => file.endsWith(`.${ext}`) || ext === language)) {
    if (paths.package.test(file)) add('package', 'filename');
    else if (file) add('source', 'extension');
    return found;
  }
  const trimmed = text.trimStart();
  const json = (trimmed.startsWith('{') || trimmed.startsWith('[')) && schemas(text, add);
  if (!json) {
    if (/^apiVersion:\s*\S+/m.test(text) && /^kind:\s*\S+/m.test(text) && !/^apiVersion:\s*['"]?backstage\.io\//m.test(text)) add('kubernetes');
    if (/^resources:/m.test(text) && /^perspectives:/m.test(text)) add('ilograph');
    const sample = text.replace(/^[ \t]+/gm, '');
    for (const [id, family, , , signature] of formats) {
      if (id === 'docker' && (language === 'sql' || file.endsWith('.sql'))) continue;
      if (family !== 'documentation' && signature?.test(sample)) add(id, 'content');
    }
  }
  for (const { id, extensions } of registry) {
    if (extensions.some(ext => file.endsWith(`.${ext}`))) add(id, 'extension');
    if (language && (id === language || extensions.includes(language))) add(id, 'language');
  }
  if (language === 'structurizr' && !json) add('structurizr-dsl', 'language');
  if (language === 'c4plantuml') add('c4-plantuml', 'language');
  for (const [id, path] of Object.entries(paths)) {
    if (!['arc42', 'adr', 'architecture-doc'].includes(id) && path.test(file)) add(id, 'filename');
  }
  // Prefer specific dialects to ambiguous family signatures.
  if (found.has('mermaid-c4')) {
    found.delete('c4-plantuml');
    found.delete('mermaid');
  }
  if (found.has('c4-plantuml')) found.delete('plantuml');
  if (found.has('structurizr-dsl')) found.delete('likec4');
  return found;
}

function* blocks(lines) {
  for (let i = 0; i < lines.length; i++) {
    const markdown = lines[i].match(/^\s*(`{3,}|~{3,})\s*([\w.-]*)/);
    const ascii = lines[i].match(/^\s*\[(?:source,\s*)?([\w.-]+)[^\]]*\]\s*$/);
    let fence, language;
    if (markdown) [, fence, language] = markdown;
    else if (ascii && /^(?:-{4,}|\.{4,})$/.test(lines[i + 1]?.trim())) {
      fence = lines[++i].trim();
      language = ascii[1];
    } else continue;
    const start = i + 1;
    while (++i < lines.length) {
      const close = lines[i].trim();
      if (close.startsWith(fence) && !close.split('').some(c => c !== fence[0])) break;
    }
    if (start < i) yield { language: language.toLowerCase(), line: start + 1, endLine: i };
  }
}

export function detect(file, text = '') {
  file = file.replaceAll('\\', '/').toLowerCase();
  const matches = [];
  if (/\.(?:md|mdx|markdown|adoc|asciidoc|asc)$/.test(file)) {
    const lines = text.split(/\r?\n/);
    const prose = lines.slice();
    for (const block of blocks(lines)) {
      const body = lines.slice(block.line - 1, block.endLine).join('\n');
      prose.fill('', block.line - 1, block.endLine);
      for (const [format, via] of standalone('', body, block.language)) {
        matches.push({ format, via, embedded: true, ...block });
      }
    }
    const outside = prose.join('\n');
    for (const [format, family, , , signature] of formats) {
      if (family !== 'documentation') continue;
      const path = paths[format].test(file);
      if (path || signature.test(outside)) matches.push({ format, line: 1, via: path ? 'filename' : 'content' });
    }
  } else {
    for (const [format, via] of standalone(file, text)) matches.push({ format, line: 1, via });
  }
  return matches;
}
