import test from 'node:test';
import assert from 'node:assert/strict';
import { importSource } from './importers.mjs';
import { normalizeModel } from './model.mjs';
import { projectView } from './projection.mjs';

const calls = `Person(user, "User")
System(app, "App")
Rel(user, app, "Uses")`;
const catalog = (kind, name, spec = '') => `apiVersion: backstage.io/v1alpha1
kind: ${kind}
metadata:
  name: ${name}
${spec}`;
const exchange = `<model xmlns="http://www.opengroup.org/xsd/archimate/3.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <elements>
    <element identifier="user" xsi:type="BusinessActor"><name>User</name></element>
    <element identifier="app" xsi:type="ApplicationComponent"><name>App</name></element>
  </elements>
  <relationships>
    <relationship identifier="r" source="user" target="app" xsi:type="Access"><name>Uses</name></relationship>
  </relationships>
</model>`;

test('equivalent declarations survive seven formats with source locations and no observations', () => {
  const inputs = [
    ['workspace.json', `{
  "model": {
    "people": [
      {"id":"user","name":"User","relationships":[
        {"id":"r","sourceId":"user","destinationId":"app","description":"Uses"}
      ]}
    ],
    "softwareSystems":[{"id":"app","name":"App"}]
  }
}`, 4, 5],
    ['workspace.dsl', `workspace {
  model {
    user = person "User"
    app = softwareSystem "App"
    user -> app "Uses"
  }
}`, 3, 5],
    ['app.likec4', `specification { element person; element system }
model {
  user = person 'User'
  app = system 'App'
  user -> app 'Uses'
}`, 3, 5],
    ['app.puml', `@startuml\n${calls}\n@enduml`, 2, 4],
    ['app.mmd', `C4Context\n${calls}`, 2, 4],
    ['model.xml', exchange, 3, 7],
    ['catalog.yml', `${catalog('User', 'User', 'spec:\n  dependsOn: [system:App]')}\n---\n${catalog('System', 'App')}`, 4, 6],
  ];
  for (const [file, text, nodeLine, edgeLine] of inputs) {
    const model = normalizeModel(importSource(file, text));
    const byId = new Map(model.entities.map(e => [e.id, e]));
    assert.equal(model.relationships.length, 1, file);
    const [r] = model.relationships;
    assert.deepEqual([byId.get(r.from).kind, byId.get(r.from).label, byId.get(r.to).kind, byId.get(r.to).label],
      ['person', 'User', 'system', 'App'], file);
    assert.deepEqual([r.kind, r.status, r.confidence], ['dependency', 'declared', 1], file);
    assert.deepEqual(byId.get(r.from).sources, [{ file, line: nodeLine }], file);
    assert.deepEqual(r.sources, [{ file, line: edgeLine }], file);
  }
});

test('Structurizr retains nested ownership, instances, repeated interactions and unmapped semantics', () => {
  const input = {
    model: {
      people: [{ id: '1', name: 'User', relationships: [{ id: 'r', destinationId: '3', description: 'Uses' }] }],
      softwareSystems: [{ id: '2', name: 'System', containers: [
        { id: '3', name: 'API', technology: 'Go', properties: { custom: 'Review' } },
      ] }],
      deploymentNodes: [{ id: '4', name: 'Cloud', containerInstances: [{ id: '5', containerId: '3' }] }],
    },
    views: {
      containerViews: [{ key: 'services', softwareSystemId: '2', elements: [{ id: '3' }] }],
      dynamicViews: [{ key: 'flow', relationships: [
        { id: 'r', order: '2', response: true }, { id: 'r', order: '1' },
      ] }],
    },
  };
  const model = normalizeModel(importSource('model.json', JSON.stringify(input)));
  assert.deepEqual(model.entities.map(n => n.parent), [undefined, undefined, '2', undefined, '4']);
  assert.equal(model.entities.at(-1).instanceOf, '3');
  assert.equal(model.entities.at(-1).label, 'API');
  assert.equal(model.views.find(v => v.id === 'services').scope, '2');
  const flow = model.views.find(v => v.id === 'flow');
  assert.deepEqual(flow.relationships.map(id => {
    const r = model.relationships.find(link => link.id === id);
    return [r.kind, r.from, r.to, r.dynamicOnly];
  }), [['request', '1', '3', true], ['response', '3', '1', true]]);
  assert.deepEqual(model.foreign.find(x => x.owner === '3').value, { custom: 'Review' });
  assert.ok(model.losses.length);
});

test('C4 nested boundaries and quoted text are distinguished from syntax', () => {
  const model = normalizeModel(importSource('model.dsl', `workspace {
    model {
      store = softwareSystem "Store" {
        web-api = container "API { public }" "read -> write" "JS"
      }
      shopper = person "Buyer"; shopper -> web-api "Calls"
    }
    views {
      container store "Services" { include * }
    }
  }`));
  const web = model.entities.find(e => e.id === 'web-api');
  assert.deepEqual([web.parent, web.label, web.description, web.technology], ['store', 'API { public }', 'read -> write', 'JS']);
  assert.equal(model.views[0].scope, 'store');
  const c4 = importSource('app.puml', `System_Boundary(app, "Store") {
    ContainerDb_Ext(db, "Data, records", "SQL")
  }`);
  assert.equal(c4.entities[1].parent, 'app');
  assert.equal(c4.entities[1].label, 'Data, records');
  assert.equal(c4.foreign[0].type, 'ContainerDb_Ext');
  const [db] = projectView(normalizeModel(c4), 'container').nodes;
  assert.deepEqual([db.role, db.icon], ['database', 'data.database']);
});

test('embedded import offsets every source, restricts by format and reports skipped diagrams', () => {
  const text = ['# Architecture', '```mermaid', 'C4Context', calls, '```',
    '[source,plantuml]', '----', 'System(db, "Data")', '----', '```d2', 'A -> B', '```'].join('\n');
  const model = importSource('architecture.adoc', text);
  assert.deepEqual(model.entities.map(e => e.sources[0].line), [4, 5, 10]);
  assert.equal(model.relationships[0].sources[0].line, 6);
  assert.ok(model.losses.some(loss => loss.reason.includes('d2')));
  assert.deepEqual(importSource('architecture.md', text, 'c4-plantuml').entities.map(e => e.id), ['db']);
  const workspace = 'Introduction\n```structurizr\n{\n"model":{"people":[\n{"id":"u","name":"User"}\n]}}\n```';
  assert.equal(importSource('guide.md', workspace).entities[0].sources[0].line, 5);
});

test('Backstage resolves only local references, quarantines duplicate parent choices and preserves spec.type', () => {
  const docs = [
    catalog('System', 'shop'), catalog('Component', 'api'),
    catalog('Component', 'worker', `spec:
  type: website
  system: shop
  subcomponentOf: api
  dependsOn:
    - api
    - resource:unknown`),
  ];
  const m = normalizeModel(importSource('catalog.yaml', docs.join('\n---\n')));
  const node = m.entities.find(n => n.label === 'worker');
  assert.equal(node.parent, undefined);
  assert.equal(node.role, undefined);
  assert.equal(m.foreign.find(f => f.type === 'type' && f.owner === node.id).value, 'website');
  assert.equal(m.ambiguities.length, 2);
  assert.equal(m.relationships.length, 1);
  assert.equal(m.relationships[0].to, 'component:default:api');
  assert.equal(m.relationships[0].sources[0].line, docs.join('\n---\n').split('\n').indexOf('    - api') + 1);
  const json = `{
    "apiVersion": "backstage.io/v1alpha1", "kind": "Component",
    "metadata": {
      "name": "api"
    }
  }`;
  assert.equal(importSource('catalog.json', json).entities[0].sources[0].line, 4);
  const inline = 'apiVersion: backstage.io/v1alpha1\nkind: System\nmetadata: { name: site }\nspec: { system: site }';
  const self = importSource('catalog.yml', inline);
  assert.equal(self.entities[0].parent, undefined);
  assert.equal(self.ambiguities.length, 1);
});

test('Exchange XML retains foreign concepts and decodes only built-in literal entities', () => {
  const xml = exchange.replace('App</name>', 'A &amp; B</name>')
    .replace('</elements>', '<element identifier="idea" xsi:type="Meaning"><name>Unknown</name></element></elements>');
  const m = normalizeModel(importSource('architecture.xml', xml));
  assert.equal(m.entities[0].label, 'A & B');
  assert.ok(m.foreign.some(f => f.owner === 'idea' && f.type === 'Meaning'));
  assert.equal(m.entities.length, 2);
});

test('rejects unsupported inputs, malformed syntax, oversized files, YAML tags, XML DTDs and external entities', () => {
  for (const [file, text, format] of [
    ['plain.mmd', 'flowchart LR\nA-->B'], ['diagram.dot', 'digraph { a -> b }'],
    ['bad.dsl', 'workspace { model { p = person "User" }'],
    ['input', calls, 'constructor'], ['big.puml', ' '.repeat(4 * 1024 * 1024 + 1)],
    ['deep.dsl', 'workspace {'.repeat(120) + '}'.repeat(120)],
    ['model.json', '{"model":{"people":' + '['.repeat(100) + ']'.repeat(100) + '}}'],
    ['catalog.yaml', catalog('Component', '!include file:///not-read')],
    ['model.xml', '<!DOCTYPE model [<!ENTITY payload SYSTEM "file:///not-read">]>' + exchange],
    ['model.xml', exchange.replace('App</name>', '&payload;</name>')],
    ['model.xml', exchange.replace('</model>', '<xi:include href="https://example.invalid"/>\n</model>')],
  ]) assert.throws(() => importSource(file, text, format), file);
});

test('directives and nested macro calls remain inert and do not become system declarations', () => {
  const m = importSource('sample.puml', `@startuml
!include https://example.invalid/C4_Context.puml
!procedure $add()
System(fake, "Injected")
!endprocedure
!if $condition
System(unconfirmed, "Not evaluated")
!endif
System(fake2, %getenv("TOKEN"))
${calls}
@enduml`);
  assert.deepEqual(m.entities.map(e => e.id), ['user', 'app']);
  assert.ok(m.losses.length >= 3);
});

test('Mermaid view membership stays local to its fence, including nested deployment contents', () => {
  const text = [
    '```mermaid', 'C4Context', calls, '```',
    '```mermaid', 'C4Context', 'Person(admin, "Admin")', 'System(pay, "Payroll")',
    'Rel(admin, pay, "Manages")', '```',
    '```mermaid', 'C4Deployment', 'Deployment_Node(vm, "Host") {',
    'Container(api, "API")', 'ContainerDb(db, "Store")', '}', 'Rel(api, db, "Reads")', '```',
  ].join('\n');
  const model = normalizeModel(importSource('architecture.md', text));
  for (const [id, nodes, edge] of [
    ['context', ['user', 'app'], 'Uses'], ['context.2', ['admin', 'pay'], 'Manages'],
    ['deployment', ['api', 'db'], 'Reads'],
  ]) {
    const spec = projectView(model, id);
    assert.deepEqual(spec.nodes.map(n => n.id), nodes);
    assert.deepEqual(spec.edges.map(r => r.label), [edge]);
  }
  assert.equal(projectView(model, 'deployment').boundaries[0].id, 'vm');
});

test('deployment views do not cross environment boundaries or fall back to all hosts', () => {
  const model = normalizeModel(importSource('workspace.dsl', `workspace {
    model {
      app = softwareSystem "Shop"
      prod = deploymentEnvironment "Production" {
        vm = deploymentNode "Host" { live = softwareSystemInstance app }
      }
      deploymentEnvironment "Test" {
        testVm = deploymentNode "Test Host" { sandbox = softwareSystemInstance app }
      }
    }
    views {
      deployment * "Production" "Prod" { include * }
      deployment app prod "App" { include * }
      deployment * "Absent" "Missing" { include * }
    }
  }`));
  for (const id of ['Prod', 'App']) {
    const spec = projectView(model, id);
    assert.deepEqual(spec.nodes.map(n => n.id), ['live']);
    assert.deepEqual(spec.boundaries.map(b => b.id), ['vm']);
  }
  assert.throws(() => projectView(model, 'Missing'), /Absent/);
  assert.ok(model.ambiguities.some(a => a.reason.includes('Absent')));

  const json = normalizeModel(importSource('workspace.json', JSON.stringify({
    model: {
      softwareSystems: [{ id: 'app', name: 'Shop' }],
      deploymentNodes: ['Production', 'Test'].map(environment => ({
        id: environment, name: environment, environment,
        softwareSystemInstances: [{ id: `${environment}.app`, softwareSystemId: 'app' }],
      })),
    },
    views: { deploymentViews: [{ key: 'Live', environment: 'Production' }] },
  })));
  assert.deepEqual(projectView(json, 'Live').nodes.map(n => n.id), ['Production.app']);
  assert.throws(() => importSource('workspace.dsl', `workspace { model {
    prod = deploymentEnvironment "Production" {}
    prod = deploymentEnvironment "Test" {}
  } }`), /Ambiguous deployment environment/);
});

test('PlantUML comments suppress retired declarations without shifting lines or swallowing literals', () => {
  const model = importSource('app.puml', `@startuml
Person(user, "User /' label '/")
/' retired
System(old, "Retired")
Rel(user, old, "Used")
'/ System(app, "App") ' Restored
Rel(user, app, "Uses") /' explanation '/
@enduml`);
  assert.deepEqual(model.entities.map(e => e.label), ["User /' label '/", 'App']);
  assert.deepEqual(model.relationships.map(r => [r.to, r.sources[0].line]), [['app', 7]]);
  assert.deepEqual(model.losses, []);
});

test('separately normalized imports merge just like raw declarations, without synthetic view conflicts', () => {
  const source = 'Container(api, "API")';
  const models = [importSource('app.mmd', `C4Container\n${source}`), importSource('app.puml', source)];
  const merged = normalizeModel(models.map(normalizeModel));
  assert.deepEqual(merged, normalizeModel(models));
  assert.deepEqual(merged.conflicts, []);
  assert.equal(projectView(merged, 'container').nodes[0].id, 'api');
  const edited = normalizeModel(models[1]);
  edited.views[0].title = 'Custom';
  assert.equal(normalizeModel(edited).views[0].title, 'Custom');
  assert.equal(normalizeModel([edited, merged]).conflicts[0].collection, 'views');
});

test('LikeC4 scoped views resolve qualified paths and show the direct child level', () => {
  const model = normalizeModel(importSource('app.likec4', `model {
    shop = system 'Shop' {
      api = container 'API' {
        orders = component 'Orders'
        data = component 'Data'
        shop.api.orders -> shop.api.data 'Reads'
      }
    }
    unrelated = component 'Other'
  }
  views {
    view detail of shop.api { include * }
    view local of api { include * }
    view apps of shop { include * }
    view selected of shop.api { include shop.api.orders }
    view children of shop.api { include shop.api.* }
  }`));
  for (const id of ['detail', 'local', 'children']) {
    const spec = projectView(model, id);
    assert.deepEqual(spec.nodes.map(n => n.id).sort(), ['data', 'orders']);
    assert.deepEqual(spec.edges.map(r => [r.from, r.to]), [['orders', 'data']]);
  }
  assert.deepEqual(projectView(model, 'apps').nodes.map(n => n.id), ['api']);
  assert.deepEqual(projectView(model, 'selected').nodes.map(n => n.id), ['orders']);
  assert.throws(() => importSource('app.likec4', `model { shop = system 'Shop' }
    views { view detail of shop { include wrong.shop.* } }`), /unknown LikeC4 selector/);
});

test('missing, parallel or ambiguous dynamic orders stay available for review, not playback', () => {
  for (const order of [undefined, '', '1', '01', '1a']) {
    const input = {
      model: { softwareSystems: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
        relationships: [{ id: 'r', sourceId: 'a', destinationId: 'b' }] },
      views: { dynamicViews: [{ key: 'flow', relationships: [
        { id: 'r', order: '1' }, { id: 'r', order, description: 'Maybe later' },
      ] }] },
    };
    const model = normalizeModel(importSource('model.json', JSON.stringify(input)));
    assert.ok(model.ambiguities.some(a => a.reason.includes('flow')));
    assert.ok(model.foreign.some(f => f.owner === 'flow' && f.value[1].description === 'Maybe later'));
    assert.throws(() => projectView(model, 'flow'), /ordered interactions/);
  }
});
