import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compose } from "./dashboard.mjs";

const checker = fileURLToPath(new URL("./kql-check/bin/Release/net8.0/KqlCheck.dll", import.meta.url));
const enabled = process.env.CRACKTRO_KQL_CHECK_TEST === "1";
const optional = { skip: !enabled && "build the optional .NET checker and set CRACKTRO_KQL_CHECK_TEST=1" };
const schemaData = {
  database: "Samples",
  tables: { StormEvents: { StartTime: "datetime", EventType: "string" } },
};

test("offline KQL checker validates syntax and schema-bound fields", optional, t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-kql-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const query = join(dir, "query.kql");
  const schema = join(dir, "schema.json");
  writeFileSync(schema, JSON.stringify(schemaData));
  const run = (text, withSchema = true) => {
    writeFileSync(query, text);
    const result = spawnSync("dotnet", [checker, query, ...(withSchema ? ["--schema", schema] : [])], { encoding: "utf8" });
    assert.ifError(result.error);
    return result;
  };

  const good = run("let Events = view () { StormEvents | where StartTime >= datetime(2007-01-01) }; Events | summarize Total = count() by EventType | project EventType, Total");
  assert.equal(good.status, 0, good.stderr || good.stdout);
  assert.deepEqual(JSON.parse(good.stdout), { mode: "syntax-and-semantics", diagnostics: [] });

  const dashboard = JSON.parse(readFileSync(new URL("./storm-events.dashboard.json", import.meta.url), "utf8"));
  const bind = { _startTime: ["2007-01-01T00:00:00Z"], _endTime: ["2007-02-01T00:00:00Z"], _eventTypes: ["Hail"] };
  const composed = compose(dashboard, "tile-by-type", { bind }).csl;
  assert.equal(run(composed).status, 0);
  assert.equal(run(composed.replace("StartTime >=", "MissingField >=")).status, 1);

  const invalid = run("StormEvents | where (", false);
  assert.equal(invalid.status, 1);
  assert.ok(JSON.parse(invalid.stdout).diagnostics.some(d => d.severity === "Error"));

  const unknownColumn = run("StormEvents | project MissingField");
  assert.equal(unknownColumn.status, 1);
  assert.ok(JSON.parse(unknownColumn.stdout).diagnostics.some(d => d.severity === "Error"));
  assert.ok(!unknownColumn.stdout.includes("MissingField"), "diagnostics do not disclose field names");

  const syntaxOnly = run("StormEvents | project MissingField", false);
  assert.equal(syntaxOnly.status, 0);
  assert.equal(JSON.parse(syntaxOnly.stdout).mode, "syntax");

  const unknownTable = run("NotATable | project EventType");
  assert.equal(unknownTable.status, 1);

  writeFileSync(schema, '{"database":"Samples","tables":{"StormEvents":{"StartTime":"unsupported"}}}');
  assert.equal(run("StormEvents | count").status, 2);
  writeFileSync(schema, '{"database":"Samples","tables":{"StormEvents":{"StartTime":"datetime","StartTime":"string"}}}');
  assert.equal(run("StormEvents | count").status, 2);
  writeFileSync(schema, '{"database":"Samples","tables":{},"tablez":{}}');
  assert.equal(run("StormEvents | count").status, 2);
});

function storms() {
  const dashboard = JSON.parse(readFileSync(new URL("./storm-events.dashboard.json", import.meta.url), "utf8"));
  const bind = {
    _startTime: ["2007-01-01T00:00:00Z"], _endTime: ["2007-02-01T00:00:00Z"],
    _eventTypes: ["Hail", "Thunderstorm Wind"],
  };
  const { csl } = compose(dashboard, "tile-by-type", { bind });
  const id = "hail-share";
  const kql = `${csl}
| extend Hail = iff(EventType == "Hail", Events, 0)
| summarize HailEvents = sum(Hail), Eligible = sum(Events)
| take 1`;
  return {
    active: [id], queries: [{ id, kql }], evidence: [id],
    contracts: [{
      id, output: ["HailEvents:long", "Eligible:long"], sources: ["StormEvents"],
      filters: [["StartTime", "StartTime"], ["EventType"]], joins: [], aggregates: ["count", "sum", "sum"],
    }],
    mutations: [{ id, before: "Eligible = sum(Events)", after: "Eligible = sum(Hail)" }],
  };
}

// Model only this bounded pipeline. Reject any change outside the exercised denominator.
function stormRows(kql, rows) {
  const prefix = `let _endTime = datetime(2007-02-01T00:00:00Z);
let _eventTypes = dynamic(["Hail", "Thunderstorm Wind"]);
let _startTime = datetime(2007-01-01T00:00:00Z);
let WindowStorms = view () { StormEvents
| where StartTime >= _startTime and StartTime < _endTime };
let TypedStorms = view () { WindowStorms
| where EventType in (_eventTypes) };
TypedStorms
| summarize Events = count() by EventType
| order by EventType asc
| take 10
| extend Hail = iff(EventType == "Hail", Events, 0)
| summarize HailEvents = sum(Hail), Eligible = sum(`;
  assert.ok(kql.startsWith(prefix), "unmodelled StormEvents pipeline");
  const match = /^(Events|Hail)\)\n\| take 1$/u.exec(kql.slice(prefix.length));
  assert.ok(match, "unmodelled StormEvents denominator");
  const groups = new Map();
  for (const { StartTime, EventType } of rows) {
    if (StartTime < "2007-01-01" || StartTime >= "2007-02-01" || !["Hail", "Thunderstorm Wind"].includes(EventType)) continue;
    groups.set(EventType, (groups.get(EventType) ?? 0) + 1);
  }
  const counts = [...groups].map(([type, Events]) => ({ Events, Hail: type === "Hail" ? Events : 0 }));
  const sum = column => counts.reduce((total, row) => total + row[column], 0);
  return [{ HailEvents: sum("Hail"), Eligible: sum(match[1]) }];
}

const hail = { StartTime: "2007-01-01", EventType: "Hail" };
const wind = { StartTime: "2007-01-02", EventType: "Thunderstorm Wind" };
const flood = { StartTime: "2007-01-03", EventType: "Flood" };
const atEnd = { StartTime: "2007-02-01", EventType: "Hail" };

test("StormEvents F1 separates four definitions even when a rival passes its own controls", t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE StormEvents (StartTime TEXT, EventType TEXT, State TEXT) STRICT");
  const insert = db.prepare("INSERT INTO StormEvents VALUES (?, ?, 'A')");
  const add = row => insert.run(row.StartTime, row.EventType);
  const january = `WITH events AS (
    SELECT * FROM StormEvents WHERE StartTime >= '2007-01-01' AND StartTime < '2007-02-01'
  )`;
  function counts(sql) {
    const statement = db.prepare(`${january} ${sql}`);
    statement.setReturnArrays(true);
    return statement.all();
  }
  const selected = () => counts(`SELECT count(*) FILTER (WHERE EventType = 'Hail'), count(*)
    FROM events WHERE EventType IN ('Hail', 'Thunderstorm Wind')`);
  const all = () => counts("SELECT count(*) FILTER (WHERE EventType = 'Hail'), count(*) FROM events");
  const days = () => counts(`SELECT count(DISTINCT date(StartTime)) FILTER (WHERE EventType = 'Hail'),
    31 FROM events`);
  const states = () => counts(`SELECT count(DISTINCT State) FILTER (WHERE EventType = 'Hail'),
    count(DISTINCT State) FROM events`);
  const { kql } = storms().queries[0];
  add(hail);
  add(wind);
  assert.deepEqual(selected(), [[1, 2]]);
  assert.deepEqual(all(), selected());

  add(flood);
  assert.deepEqual(selected(), [[1, 2]]);
  assert.deepEqual(all(), [[1, 3]]);
  assert.deepEqual(days(), [[1, 31]]);
  assert.deepEqual(states(), [[1, 1]]);

  const measured = stormRows(kql, [hail, wind, flood]).map(({ HailEvents, Eligible }) => [HailEvents, Eligible]);
  assert.deepEqual(measured, selected());
  assert.notDeepEqual(measured, all(), "the selected-event result cannot support an all-events headline");

  add(hail);
  assert.deepEqual(selected(), [[2, 3]]);
  assert.deepEqual(all(), [[2, 4]]);
  assert.deepEqual(days(), [[1, 31]]);
  assert.deepEqual(states(), [[1, 1]]);
});

test("StormEvents behavior distinguishes a well-typed denominator mutation", () => {
  const { queries: [{ kql }], mutations: [{ before, after }] } = storms();
  const labelled = [
    [{ ...hail, StartTime: "2006-12-31" }, "outside"], [hail, "numerator"],
    [wind, "other"], [wind, "other"], [flood, "outside"], [atEnd, "outside"],
  ];
  const expected = [{
    HailEvents: labelled.filter(([, label]) => label === "numerator").length,
    Eligible: labelled.filter(([, label]) => label !== "outside").length,
  }];
  const rows = labelled.map(([row]) => row);
  assert.deepEqual(stormRows(kql, rows), expected);
  const changed = stormRows(kql.replace(before, after), rows);
  assert.deepEqual(changed, [{ HailEvents: 1, Eligible: 1 }]);
  assert.notDeepEqual(changed, expected);
});

test("StormEvents totals ignore input order, excluded types and the exclusive end", () => {
  const { kql } = storms().queries[0];
  const rows = [hail, wind, wind];
  const baseline = stormRows(kql, rows);
  assert.deepEqual(stormRows(kql, rows.toReversed()), baseline);
  assert.deepEqual(stormRows(kql, [...rows, flood]), baseline);
  assert.deepEqual(stormRows(kql, [...rows, atEnd]), baseline);
});

test("adding one eligible wind event exposes the wrong denominator even from empty input", () => {
  const { queries: [{ kql }], mutations: [{ before, after }] } = storms();
  const mutant = kql.replace(before, after);
  function windDelta(query, rows) {
    const [base] = stormRows(query, rows);
    const [next] = stormRows(query, [...rows, wind]);
    return { HailEvents: next.HailEvents - base.HailEvents, Eligible: next.Eligible - base.Eligible };
  }

  for (const rows of [[hail, wind, wind], [hail], []]) {
    assert.deepEqual(windDelta(kql, rows), { HailEvents: 0, Eligible: 1 });
    assert.deepEqual(windDelta(mutant, rows), { HailEvents: 0, Eligible: 0 });
  }
  assert.deepEqual(stormRows(kql, []), [{ HailEvents: 0, Eligible: 0 }]);
  assert.deepEqual(stormRows(kql, [wind]), [{ HailEvents: 0, Eligible: 1 }]);
  assert.deepEqual(stormRows(mutant, [wind]), [{ HailEvents: 0, Eligible: 0 }]);
});

test("StormEvents static contracts reject type and structural errors, not the wrong denominator", optional, t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-intent-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const manifest = join(dir, "manifest.json");
  const schema = join(dir, "schema.json");
  writeFileSync(schema, JSON.stringify(schemaData));
  const run = (modify, status) => {
    const batch = storms();
    modify(batch);
    writeFileSync(manifest, JSON.stringify(batch));
    const result = spawnSync("dotnet", [checker, "--manifest", manifest, "--schema", schema], { encoding: "utf8" });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr || result.stdout);
    if (status !== 2) return JSON.parse(result.stdout).failures;
  };
  assert.deepEqual(run(() => {}, 0), []);
  // Apply the full baseline tree checks to the wrong query, not just mutation binding.
  assert.deepEqual(run(({ queries, mutations }) => {
    const { before, after } = mutations[0];
    queries[0].kql = queries[0].kql.replace(before, after);
    mutations[0] = { id: queries[0].id, before: after, after: before };
  }, 0), []);
  const typeErrors = run(({ queries }) => {
    queries[0].kql = queries[0].kql.replace("StartTime >=", "startofday(EventType) >=");
  }, 1);
  assert.ok(typeErrors.some(d => d.variant === "baseline" && d.errors.includes("KS107")));
  for (const rule of ["output", "sources", "filters", "joins", "aggregates"]) {
    const failures = run(({ contracts }) => {
      contracts[0][rule] = rule === "joins" ? ["leftouter"] : rule === "output" ? ["Eligible:long"] : [];
    }, 1);
    assert.ok(failures.some(d => d.rule === rule), rule);
  }
  const joined = ({ queries, contracts }) => {
    queries[0].kql = queries[0].kql.replace("| extend Hail", "| join kind=leftouter (StormEvents) on EventType\n| extend Hail");
    contracts[0].sources.push("StormEvents");
    contracts[0].joins.push("leftouter");
  };
  assert.deepEqual(run(joined, 0), []);
  const changedJoin = run(batch => {
    joined(batch);
    batch.queries[0].kql = batch.queries[0].kql.replace("kind=leftouter", "kind=inner");
  }, 1);
  assert.ok(changedJoin.some(d => d.rule === "joins"));
  run(({ queries }) => queries.push(queries[0]), 2);
  run(({ contracts }) => contracts.pop(), 2);
  run(({ evidence }) => { evidence[0] = "stale"; }, 2);
  run(({ mutations }) => { mutations[0].before = "sum("; }, 2);
  const invalid = run(({ mutations }) => { mutations[0].after = "Eligible = ("; }, 1);
  assert.ok(invalid.some(d => d.variant === "mutation" && d.errors.length));
});
