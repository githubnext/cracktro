import test from 'node:test';
import assert from 'node:assert/strict';
import { detect, registry } from './registry.mjs';

const corpus = [
  ['structurizr-json', 'workspace.json', '{"model":{"people":[]}}'],
  ['structurizr-dsl', 'workspace.txt', 'workspace "Project" { model { } }'],
  ['likec4', 'design.txt', 'specification { element system }'],
  ['c4-plantuml', 'design.puml', '@startuml\nPerson(user, "Customer")\n@enduml'],
  ['mermaid-c4', 'design.mmd', 'C4Container\nContainer(web, "Web")'],
  ['archimate', 'design.xml', '<model xmlns="http://www.opengroup.org/xsd/archimate/3.0/"/>'],
  ['uaf', 'model.xml', '<uaf:Project/>'],
  ['dodaf', 'model.xmi', '<dodaf:Project/>'],
  ['modaf', 'model.xml', '<modaf:Project/>'],
  ['naf', 'model.xml', '<naf:Project/>'],
  ['sysml', 'model.xmi', '<sysml:Block/>'],
  ['uml-xmi', 'model.xml', '<xmi:XMI/>'],
  ['aadl', 'model.txt', 'system implementation foo.impl'],
  ['mermaid', 'diagram.txt', 'flowchart TD\nA-->B'],
  ['plantuml', 'diagram.txt', '@startuml\nA -> B\n@enduml'],
  ['d2', 'diagram.txt', 'direction: right\nfoo -> bar'],
  ['graphviz', 'diagram.txt', 'strict digraph example { a -> b }'],
  ['graphml', 'model.xml', '<graphml>'],
  ['gexf', 'model.xml', '<gexf>'],
  ['drawio', 'diagram.xml', '<mxfile>'],
  ['excalidraw', 'diagram.json', '{"type":"excalidraw","elements":[]}'],
  ['visio', 'diagram.vsdx', ''],
  ['ilograph', 'system.yml', 'resources:\n  - name: A\nperspectives: []'],
  ['bpmn', 'diagram.xml', '<bpmn:definitions>'],
  ['dmn', 'diagram.xml', '<dmn:definitions>'],
  ['cmmn', 'diagram.xml', '<cmmn:definitions>'],
  ['erd', 'diagram.mmd', 'erDiagram'],
  ['dbml', 'tables.txt', 'Table users {'],
  ['database-schema', 'data.sql', 'CREATE TABLE users (id int);'],
  ['arc42', 'overview.adoc', '= arc42'],
  ['adr', 'decisions/0001-keep.md', '# Keep this'],
  ['architecture-doc', 'README.md', '# System architecture'],
  ['backstage', 'catalog.yaml', 'apiVersion: backstage.io/v1alpha1\nkind: Component'],
  ['openapi', 'api.json', '{"openapi":"3.1.0"}'],
  ['asyncapi', 'api.yaml', 'asyncapi: 3.0.0'],
  ['iac', 'infra.txt', 'resource "aws_lambda_function" "worker" {'],
  ['kubernetes', 'pod.yaml', 'apiVersion: v1\nkind: Pod'],
  ['docker', 'containers/compose.yaml', 'services: {}'],
  ['package', 'go.mod', 'module example'],
  ['source', 'core.py', 'class Worker: pass'],
  ['ci', '.github\\workflows\\test.yml', 'name: test'],
  ['sbom', 'deps.json', '{"bomFormat":"CycloneDX"}'],
  ['otel', 'trace.json', '{"resourceSpans":[]}'],
  ['uas', 'recording.jsonl', '{"type":"session.start"}\n{"type":"session.info"}'],
];

test('every inventory entry has a positive fixture and only advertised subsets offer parsers', () => {
  for (const [format, file, text] of corpus) {
    assert.ok(detect(file, text).some(hit => hit.format === format), format);
  }
  assert.deepEqual(registry.map(r => r.id).sort(), corpus.map(([id]) => id).sort());
  assert.deepEqual(registry.filter(r => r.capabilities.import).map(r => r.id), [
    'structurizr-json', 'structurizr-dsl', 'likec4', 'c4-plantuml', 'mermaid-c4', 'archimate', 'backstage',
  ]);
  assert.ok(registry.every(r => !!r.parser === r.capabilities.import));
});

test('negative corpus: prose, unrelated schemas, ordinary source and base diagram families', () => {
  for (const [file, text] of [
    ['README.md', 'We support Mermaid, C4Context, ArchiMate, OpenAPI, Backstage, UAS.'],
    ['README.md', '```js\nPerson(user, "Customer");\n```'],
    ['training.json', '{"model":{"parameters":[]},"type":"diagram"}'],
    ['metadata.json', '{"example":"<graphml>","openapi":true}'],
    ['config.yml', 'kind: book\nname: C4Context'],
    ['query.sql', 'SELECT id FROM system;'],
    ['notes.txt', 'model { data }\nPerson(user)'],
  ]) assert.deepEqual(detect(file, text), [], file);
  assert.deepEqual(detect('test.mjs', corpus.map(([, , text]) => text).join('\n')).map(r => r.format), ['source']);
  assert.deepEqual(detect('d.puml', '@startuml\nactor User\n@enduml').map(r => r.format), ['plantuml']);
  assert.deepEqual(detect('d.mmd', 'sequenceDiagram\nUser->>App: Hello').map(r => r.format), ['mermaid']);
});

test('fenced diagrams retain the first and last body lines, not the wrapper location', () => {
  const prose = ['Intro', '~~~mermaid', 'C4Context', 'Person(a, "A")', '~~~',
    '[source,plantuml]', '----', '@startuml', 'Person(a, "A")', '@enduml', '----'];
  for (const file of ['README.md', 'design.asciidoc']) {
    assert.deepEqual(detect(file, prose.join('\r\n')).map(x => [x.format, x.line, x.endLine]), [
      ['mermaid-c4', 3, 4], ['c4-plantuml', 8, 10],
    ]);
  }
});
