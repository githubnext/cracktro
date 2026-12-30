import test from "node:test";
import assert from "node:assert/strict";
import { extractEvidence, summarizeEvidence } from "./evidence.mjs";

test("static hints work without docs and never imply runtime calls", () => {
  const code = [
    "// import 'ignored'",
    'import { order } from "./orders.js";',
    "const db = require('@vendor/driver');",
    "const url = process.env.DATABASE_URL || 'private';",
    "app.listen(8080)",
  ].join("\r\n");
  const records = extractEvidence("api/server.ts", code);
  assert.deepEqual(records.map(r => [r.line, r.kind, r.target ?? r.key ?? r.type, r.status]), [
    [2, "import", "./orders.js", "declared"],
    [3, "import", "@vendor/driver", "declared"],
    [4, "configuration", "DATABASE_URL", "declared"],
    [5, "entrypoint", "listen", "inferred"],
  ]);
  assert.deepEqual(extractEvidence("README.md", code), []);
  assert.deepEqual(records, extractEvidence("api/server.ts", code));
  assert.doesNotMatch(JSON.stringify(records), /private/);
  const python = extractEvidence("worker.py", "from queue import Queue\nif __name__ == '__main__':");
  assert.equal(python[0].target, "queue");
  assert.equal(python[1].kind, "entrypoint");
  const go = extractEvidence("cmd/main.go", 'package main\nimport (\n "net/http"\n)\nfunc main() {}');
  assert.equal(go[0].target, "net/http");
  assert.equal(go[1].line, 5);
  assert.deepEqual(extractEvidence("lib.js", 'const a = 3; /*\nimport "not-real";\n*/'), []);
  assert.deepEqual(extractEvidence("lib.py", '"""\nfrom fictional import thing\n"""'), []);
  assert.deepEqual(extractEvidence("lib.js", 'import "https://private@example.org"\nrequire(nonLiteral)'), []);
  const [candidate] = extractEvidence("app.js", "// not necessarily an executable\nexport const version = 1;");
  assert.equal(candidate.line, 2);
  assert.equal(candidate.status, "hypothesized");
});

test("literal route and topic hints are static, never outbound URLs, arguments or runtime links", () => {
  const rows = extractEvidence("shop.js", [
    'app.post("/v1/orders", save);',
    'const response = await fetch("/v1/orders");',
    'await bus.publish("orders", data);',
    'queue.subscribe("orders", worker);',
    'fetch("https://example.org");',
    'fetch("/me?private=value");',
    'bus.publish("orders" + env, data);',
  ].join("\n"));
  assert.deepEqual(rows.map(r => [r.line, r.operation, r.target]), [
    [1, "app.post", "/v1/orders"], [2, "fetch", "/v1/orders"],
    [3, "bus.publish", "orders"], [4, "queue.subscribe", "orders"],
  ]);
  assert.ok(rows.every(r => r.kind === "callsite" && r.status === "inferred" && !r.to));
});

test("package manifests keep section and key lines, not scripts, versions or registry credentials", () => {
  const input = `{
    "name": "@team/app", "scripts": {"start":"node server.js --key private"},
    "main": "lib.js",
    "bin": {"tool": "cli.js"},
    "dependencies": {"driver":"https://private@example.org/driver"},
    "devDependencies": {
      "driver": "file:private"
    }
  }`;
  const records = extractEvidence("packages/app/package.json", input);
  assert.deepEqual(records.map(r => [r.line, r.type ?? r.kind, r.name ?? r.target]), [
    [2, "package", "@team/app"], [2, "start", "server.js"], [3, "main", "lib.js"],
    [4, "bin", "cli.js"], [5, "dependencies", "driver"], [7, "devDependencies", "driver"],
  ]);
  assert.ok(records.every(r => r.format === "package" && r.status === "declared"));
  assert.doesNotMatch(JSON.stringify(records), /private/);
  assert.deepEqual(extractEvidence("package.json", input.slice(0, -1)), []);
  assert.deepEqual(extractEvidence("package.json", '{\n"old":{"constructor":{"caller":{}}},"old":{}\n}'), []);
  const module = extractEvidence("go.mod", "module org/web\nrequire (\n  org/util v1.3.0\n)");
  assert.deepEqual(module.map(r => [r.kind, r.name]), [["package", "org/web"], ["dependency", "org/util"]]);
  const project = extractEvidence("pyproject.toml", '[project]\nname="orders"\n[project.scripts]\ncli="private:main"');
  assert.deepEqual(project.map(r => [r.kind, r.name]), [["package", "orders"], ["entrypoint", "cli"]]);
});

test("deployment and configuration identifiers exclude arguments, credentials and secret references", () => {
  const records = [
    ...extractEvidence("web/Dockerfile", 'FROM private\nCMD ["node", "private"]'),
    ...extractEvidence("infra/main.tf", 'resource "aws_sqs_queue" "jobs" {\n  name = "private"\n}'),
    ...extractEvidence(".github/workflows/publish.yml", "jobs:\n  deploy:\n    env:\n      ENDPOINT: private"),
    ...extractEvidence(".env.example", "export API_URL=https://private@example.com\nPASSWORD=private"),
    ...extractEvidence("infra/services.yml", `kind: Deployment
metadata:
  name: worker
spec:
  secretRef:
    name: private
---
kind: Secret
metadata:
  name: private`),
  ];
  assert.deepEqual(records.map(r => r.name ?? r.type ?? r.key), [
    "dockerfile", "cmd", "jobs", "deploy", "ENDPOINT", "API_URL", "PASSWORD", "worker",
  ]);
  assert.doesNotMatch(JSON.stringify(records), /private/);
  const k8s = extractEvidence("deployment.json", JSON.stringify({
    apiVersion: "v1", metadata: { name: "worker" }, kind: "Service", spec: { type: "ClusterIP" },
  }));
  assert.equal(k8s[0].name, "worker");
  assert.equal(k8s[0].kind, "infrastructure");
});

test("OTLP JSON joins parents by trace and span id, not order or a shared span id", () => {
  const resource = (service, spans) => ({
    resource: { attributes: [{ key: "service.name", value: { stringValue: service } }] },
    scopeSpans: [{ spans }],
  });
  const text = JSON.stringify({ resourceSpans: [
    resource("worker", [{ traceId: "private", spanId: "child", parentSpanId: "parent", name: "private" }]),
    resource("unrelated", [{ traceId: "other", spanId: "parent" }]),
    resource("web", [{ traceId: "private", spanId: "parent",
      attributes: [{ key: "http.url", value: { stringValue: "https://private" } }] }]),
  ] }, null, 2);
  const rows = extractEvidence("spans.json", text);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].service, "worker");
  assert.equal(rows[0].parentService, "web");
  assert.equal(rows[0].parentLine, rows[2].line);
  assert.equal(rows[0].line, text.split("\n").findIndex(l => l.includes('"traceId"')));
  assert.ok(rows.every(r => r.status === "observed" && r.format === "otel"));
  assert.doesNotMatch(JSON.stringify(rows), /private|child|https/);
  const partial = extractEvidence("other.otel", '{"traceId":"x","spanId":"y"}');
  assert.equal(summarizeEvidence(partial).ambiguities[0].reason, "missing-service");
  assert.deepEqual(extractEvidence("other.otel", '{"attributes":{"service.name":"worker"}}'), []);
  const duplicate = extractEvidence("spans.ndjson", [
    '{"traceId":"t","spanId":"a","serviceName":"web"}',
    '{"traceId":"t","spanId":"a","serviceName":"proxy"}',
    '{"traceId":"t","spanId":"b","serviceName":"api","parentSpanId":"a"}',
  ].join("\n"));
  assert.equal(duplicate[2].unresolvedParent, true);
  assert.ok(!duplicate[2].parentService);
});

test("JSONL tolerates malformed records, aggregates repeat UAS events and strips payloads", () => {
  const ev = { type: "tool.execution_start", data: { toolName: "search", arguments: "private", toolCallId: "private" } };
  const rows = extractEvidence("synthetic/aw_session.jsonl", [
    "{", JSON.stringify(ev), JSON.stringify(ev),
    JSON.stringify({ type: "user.message", data: { content: "private" } }),
    JSON.stringify({ type: "mcp.rpc.request", data: { serverName: `npm_${"x".repeat(25)}`, toolName: `ghp_${"x".repeat(25)}` } }),
    '{"type":"private"}',
  ].join("\n"));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].line, 2);
  assert.equal(rows[0].tool, "search");
  assert.equal(rows[0].count, 2);
  assert.ok(rows.every(r => r.format === "uas" && r.synthetic));
  assert.doesNotMatch(JSON.stringify(rows), /private|ghp_|npm_/);
});

test("conflicting deployments, unknown peers and missing parents remain visible", () => {
  const compose = image => `services:
  api:
    image: ${image}
    environment:
      NAME: private`;
  const rows = [
    ...extractEvidence("compose.yml", compose("api:v1")),
    ...extractEvidence("compose.dev.yaml", compose("api:v2")),
    ...extractEvidence("spans.jsonl", JSON.stringify({
      traceId: "t", spanId: "s", parentSpanId: "missing", attributes: { "service.name": "api", "peer.service": "db" },
    })),
  ];
  const { ambiguities, conflicts } = summarizeEvidence(rows);
  assert.deepEqual(conflicts[0].sources, [
    { file: "compose.yml", line: 3, target: "api:v1" },
    { file: "compose.dev.yaml", line: 3, target: "api:v2" },
  ]);
  assert.deepEqual(ambiguities.map(a => a.reason), ["unresolved-parent", "multiple-deployables", "unmapped-service"]);
  assert.equal(ambiguities[2].name, "db");
  assert.doesNotMatch(JSON.stringify(rows), /private/);
  assert.deepEqual(summarizeEvidence([]), { ambiguities: [], conflicts: [] });
});
