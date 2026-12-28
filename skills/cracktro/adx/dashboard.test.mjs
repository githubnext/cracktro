import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkoutVisibility, compose, describe, selectedPage, urlParameters } from "./dashboard.mjs";

const fixturePath = fileURLToPath(new URL("./storm-events.dashboard.json", import.meta.url));
const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
const january = { _startTime: ["2007-01-01T00:00:00Z"], _endTime: ["2007-02-01T00:00:00Z"], _eventTypes: ["Hail", "Thunderstorm Wind"] };

test("the URL fragment selects a page and its tiles; Markdown and datatable tiles are flagged", () => {
  const url = "https://dataexplorer.azure.com/dashboards/x?p-_startTime=7days#page-storms";
  assert.equal(selectedPage(url), "page-storms");
  assert.deepEqual(urlParameters(url), { _startTime: "7days" });
  const overview = describe(fixture, { page: selectedPage(url) });
  assert.deepEqual(overview.tiles.map(t => [t.id, t.kind]), [["tile-by-type", "query"], ["tile-targets", "query"]]);
  const [byType, targets] = overview.tiles;
  assert.deepEqual(byType.baseQueries, ["WindowStorms", "TypedStorms"]);
  assert.deepEqual(byType.source, { dataSourceId: "ds-samples", clusterUri: "https://help.kusto.windows.net/", database: "Samples", via: "inline", resolved: true });
  assert.equal(targets.source.via, "parameter:param-source");
  assert.equal(targets.datatable, true);
  assert.deepEqual(describe(fixture, { page: "page-notes" }).tiles.map(t => t.kind), ["markdown"]);
  assert.throws(() => describe(fixture, { page: "missing" }), /not in pages/);
});

test("redaction drops connection identifiers from the tile listing", () => {
  const text = JSON.stringify(describe(fixture, { redact: true }));
  assert.ok(!text.includes("help.kusto") && !text.includes("ds-samples"));
  assert.match(text, /source-1/);
});

test("compose binds typed parameters and inlines base queries in dependency order", () => {
  const { csl, cluster, database } = compose(fixture, "tile-by-type", { bind: january });
  assert.equal(cluster, "https://help.kusto.windows.net/");
  assert.equal(database, "Samples");
  assert.match(csl, /let _eventTypes = dynamic\(\["Hail", "Thunderstorm Wind"\]\);/);
  assert.match(csl, /let _startTime = datetime\(2007-01-01T00:00:00Z\);/);
  assert.ok(csl.indexOf("let WindowStorms") < csl.indexOf("let TypedStorms"));
  assert.ok(csl.trimEnd().endsWith("| order by EventType asc\n| take 10"));
  assert.throws(() => compose(fixture, "tile-by-type"), /bind _startTime, _endTime, _eventTypes/);
  assert.throws(() => compose(fixture, "tile-by-type", { bind: { ...january, _startTime: ["last week"] } }), /ISO UTC datetime/);
  assert.match(compose(fixture, "tile-by-type", { bind: { ...january, _eventTypes: ['a"b'] } }).csl, /dynamic\(\["a\\"b"\]\)/);
  assert.throws(() => compose(fixture, "tile-readme"), /no query/);
});

test("compose refuses management commands and base-query cycles", () => {
  const control = structuredClone(fixture);
  control.queries.find(q => q.id === "q-targets").text = ".drop table StormEvents";
  assert.throws(() => compose(control, "tile-targets"), /management command/);
  const cycle = structuredClone(fixture);
  cycle.queries.find(q => q.id === "q-base-window").text = "TypedStorms | take 1";
  assert.throws(() => compose(cycle, "tile-by-type", { bind: january }), /cycle/);
});

test("v20 exports with a query and data source on each tile resolve too", () => {
  const legacy = {
    schema_version: "20",
    dataSources: [{ id: "d1", clusterUri: "https://help.kusto.windows.net/", database: "Samples" }],
    parameters: [{ id: "p1", kind: "duration", beginVariableName: "_startTime", endVariableName: "_endTime" }],
    tiles: [{ id: "t1", title: "Count", query: "StormEvents | where StartTime between (_startTime .. _endTime) | count", dataSourceId: "d1", usedParamVariables: ["_startTime", "_endTime"] }],
  };
  assert.throws(() => compose(legacy, "t1"), /bind _startTime, _endTime/);
  assert.match(compose(legacy, "t1", { bind: january }).csl, /^let _endTime = datetime\(2007-02-01T00:00:00Z\);\nlet _startTime/);
  assert.equal(describe(legacy).tiles[0].source.database, "Samples");
});

test("private clusters compose only in a confirmed private or internal checkout", () => {
  const priv = structuredClone(fixture);
  priv.dataSources[0].clusterUri = "https://contoso.westus.kusto.windows.net/";
  for (const visibility of ["public", undefined, () => undefined]) {
    assert.throws(() => compose(priv, "tile-by-type", { bind: january, visibility }), /Refusing to compose an ADX query/);
  }
  for (const visibility of ["private", "internal", () => "private"]) {
    assert.equal(compose(priv, "tile-by-type", { bind: january, visibility }).cluster, "https://contoso.westus.kusto.windows.net/");
  }
  let asked = false;
  compose(fixture, "tile-by-type", { bind: january, visibility: () => { asked = true; return "public"; } });
  assert.equal(asked, false, "public sample clusters need no visibility check");
  const hop = structuredClone(fixture);
  hop.queries.find(q => q.id === "q-by-type").text = 'cluster("contoso.kusto.windows.net").database("Ops").Events | count';
  assert.throws(() => compose(hop, "tile-by-type", { bind: january, visibility: "public" }), /public/);
  const dynamicHop = structuredClone(fixture);
  dynamicHop.queries.find(q => q.id === "q-by-type").text = "cluster(_c).database('x').T | count";
  assert.throws(() => compose(dynamicHop, "tile-by-type", { bind: january, visibility: "public" }), /public/);
  assert.equal(checkoutVisibility(() => "PRIVATE\n"), "private");
  assert.equal(checkoutVisibility(() => { throw new Error("no gh"); }), undefined);
  assert.equal(checkoutVisibility(() => "weird"), undefined);
  let seen;
  checkoutVisibility((cmd, args, env) => { seen = env; return "public"; }, { GH_REPO: "someone/private-repo", PATH: "/bin" });
  assert.deepEqual(seen, { PATH: "/bin" }, "GH_REPO must not redirect the visibility check away from the checkout");
});

test("CLI prints the composed query as JSON", () => {
  const script = fileURLToPath(new URL("./dashboard.mjs", import.meta.url));
  const args = ["kql", fixturePath, "--tile", "tile-by-type", "--bind", "_startTime=2007-01-01T00:00:00Z", "--bind", "_endTime=2007-02-01T00:00:00Z", "--bind", "_eventTypes=Hail", "--bind", "_eventTypes=Thunderstorm Wind"];
  const out = JSON.parse(execFileSync(process.execPath, [script, ...args], { encoding: "utf8" }));
  assert.equal(out.csl, compose(fixture, "tile-by-type", { bind: january }).csl);
});
