// Every value below is SYNTHETIC, not an observation.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { acquire, replaceSnapshotDirectory, verify } from "../data/pipeline.mjs";
import { SOURCES } from "../data/sources.mjs";
import { transformLosAngeles, transformWorldBank } from "../data/transforms.mjs";

const envelope = rows => JSON.stringify([{ page: 1, pages: 1, total: rows.length }, rows]);
const countries = envelope([
  { id: "AAA", iso2Code: "AA", name: "Synthetic A", region: { id: "XXX" } },
  { id: "WLD", iso2Code: "1W", name: "World", region: { id: "NA" } },
]);
const row = (iso3, date, value) => ({
  indicator: { id: "IS.SHP.GOOD.TU" }, country: { id: iso3 === "WLD" ? "1W" : "AA" },
  countryiso3code: iso3, date, value,
});
const series = envelope([row("AAA", "2007", 0), row("AAA", "2006", null), row("AAA", "2005", 1234567.5), row("WLD", "2005", 9)]);
const csv = "Year,TEUs in Million\r\n1980,0.633\r\n1981,\r\n1982,0\r\n";

test("World Bank transform keeps countries, nulls, zeros and TEU", () => {
  const out = transformWorldBank(series, countries);
  assert.deepEqual(out.rows.map(r => [r.iso3, r.year, r.teu]), [["AAA", 2005, 1234567.5], ["AAA", 2006, null], ["AAA", 2007, 0]]);
  assert.equal(out.unit, "TEU");
  assert.equal(out.excludedAggregateRows, 1);
  assert.deepEqual(out.requestedPeriod, { start: 2005, end: 2024 });
  assert.deepEqual(out.observedPeriod, { start: 2005, end: 2007 });
  assert.equal(out.missingness.nullValues, 1);
  assert.equal(out.missingness.absentCountryYears.length, 17);
});

test("World Bank transform rejects invalid or incomplete responses", () => {
  const bad = [
    "<html>", JSON.stringify([{ message: [{ id: "120" }] }]), envelope([]),
    JSON.stringify([{ pages: 2, total: 2 }, [row("AAA", "2005", 1)]]),
    envelope([row("AAA", "2005", "")]), envelope([row("AAA", "2005", undefined)]),
    envelope([row("AAA", "2004", 1)]), envelope([row("AAA", "2005", 1), row("AAA", "2005", 1)]),
    envelope([row("AAA", "2005", null)]),
  ];
  for (const text of bad) assert.throws(() => transformWorldBank(text, countries), /wdi-series/, text);
});

test("Los Angeles transform preserves million TEU, nulls and absent years", () => {
  const out = transformLosAngeles(csv);
  assert.deepEqual(out.rows, [{ year: 1980, teuMillions: 0.633 }, { year: 1981, teuMillions: null }, { year: 1982, teuMillions: 0 }]);
  assert.equal(out.unit, "million TEU");
  assert.deepEqual(out.observedPeriod, { start: 1980, end: 1982 });
  assert.equal(out.missingness.absentYears.length, 33);
  assert.equal(out.missingness.absentYears[0], 1983);
  assert.equal(transformLosAngeles('"Year","TEUs in Million"\n"2015","8.16"\n').rows[0].year, 2015);
  assert.deepEqual(transformLosAngeles('"year","teus_in_million"\n"1980","0.633"\n').rows, [{ year: 1980, teuMillions: 0.633 }]);
});

test("Los Angeles transform rejects changed schemas and unparseable values", () => {
  for (const text of ["", "Year,TEU\n1980,1\n", "Year,TEUs in Million\n2016,1\n",
    "Year,TEUs in Million\n1980,N/A\n", 'Year,TEUs in Million\n1980,"1,5"\n',
    "Year,TEUs in Million\n1980,1\n1980,2\n", "Year,TEUs in Million\n1980,\n"]) {
    assert.throws(() => transformLosAngeles(text), /la-port/, text);
  }
});

test("acquire pins content, verifies offline and fails without replacing snapshots", async t => {
  const root = await mkdtemp(fileURLToPath(new URL("./.data-pipeline-", import.meta.url)));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, "snapshots");
  const bodies = {
    [SOURCES["wdi-countries"].url]: countries,
    [SOURCES["wdi-container-port-traffic"].url]: series,
    [SOURCES["la-port-historical-teu"].url]: csv,
  };
  const fetch = async url => new Response(bodies[url]);

  await assert.rejects(verify({ dir }), /not been acquired/);
  await assert.rejects(acquire({ dir, fetch: async () => { throw new Error("ENOTFOUND"); } }), /source unavailable/);
  await assert.rejects(acquire({ dir, fetch: async () => new Response("no", { status: 503 }) }), /HTTP 503/);
  await assert.rejects(verify({ dir }), /not been acquired/);

  const manifest = await acquire({ dir, fetch, now: () => new Date("2000-01-02T00:00:00Z") });
  assert.equal(manifest.transport, "injected");
  assert.equal(manifest.sources["la-port-historical-teu"].retrievedAt, "2000-01-02T00:00:00.000Z");
  assert.deepEqual(await verify({ dir }), manifest);

  const pinned = await readFile(join(dir, "manifest.json"), "utf8");
  bodies[SOURCES["la-port-historical-teu"].url] = `${csv}1983,1\n`;
  await assert.rejects(acquire({ dir, fetch }), /differs from pinned/);
  assert.equal(await readFile(join(dir, "manifest.json"), "utf8"), pinned);

  await writeFile(join(dir, SOURCES["la-port-historical-teu"].file), `${csv} `);
  await assert.rejects(verify({ dir }), /SHA-256 mismatch/);
});

test("snapshot replacement restores the prior directory when installing the staged snapshot fails", async t => {
  const root = await mkdtemp(fileURLToPath(new URL("./.snapshot-replace-", import.meta.url)));
  t.after(() => rm(root, { recursive: true, force: true }));
  const target = join(root, "snapshots");
  const staging = join(root, "snapshots.staging");
  await mkdir(target);
  await mkdir(staging);
  await writeFile(join(target, "manifest.json"), "previous");
  await writeFile(join(staging, "manifest.json"), "candidate");

  let rejectedInstall = false;
  const move = async (from, to) => {
    if (from === staging && to === target && !rejectedInstall) {
      rejectedInstall = true;
      const error = new Error("simulated device error");
      error.code = "EIO";
      throw error;
    }
    return rename(from, to);
  };

  await assert.rejects(replaceSnapshotDirectory(staging, target, { move }), /simulated device error/);
  assert.equal(await readFile(join(target, "manifest.json"), "utf8"), "previous");
  assert.deepEqual((await readdir(root)).sort(), ["snapshots", "snapshots.staging"]);
});

test("snapshot replacement reports the backup location if rollback itself fails", async t => {
  const root = await mkdtemp(fileURLToPath(new URL("./.snapshot-rollback-", import.meta.url)));
  t.after(() => rm(root, { recursive: true, force: true }));
  const target = join(root, "snapshots");
  const staging = join(root, "snapshots.staging");
  await mkdir(target);
  await mkdir(staging);
  await writeFile(join(target, "manifest.json"), "previous");
  await writeFile(join(staging, "manifest.json"), "candidate");

  const move = async (from, to) => {
    if (from === staging && to === target) {
      const error = new Error("simulated install failure");
      error.code = "EIO";
      throw error;
    }
    if (from.includes(".snapshots.backup-") && to === target) {
      const error = new Error("simulated rollback failure");
      error.code = "EACCES";
      throw error;
    }
    return rename(from, to);
  };

  let failure;
  try {
    await replaceSnapshotDirectory(staging, target, { move });
  } catch (error) {
    failure = error;
  }
  assert.ok(failure instanceof AggregateError);
  assert.match(failure.message, /previous snapshot remains at /);
  const backup = failure.message.match(/previous snapshot remains at (.+)$/)?.[1];
  assert.ok(backup);
  assert.equal(await readFile(join(backup, "manifest.json"), "utf8"), "previous");
});
