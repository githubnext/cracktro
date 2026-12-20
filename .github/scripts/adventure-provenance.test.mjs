import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const read = path => readFileSync(new URL(`../../docs/adventure/${path}`, import.meta.url), "utf8");
const index = read("README.md");
const files = ["communication", "museum", "games", "narrative", "experience", "learning"];

test("every research use resolves in both directions with source and adaptation kept separate", () => {
  const ids = new Set();
  for (const file of files) {
    const records = JSON.parse(read(`${file}.json`));
    assert.ok(records.length);
    for (const row of records) {
      for (const key of ["id", "citation", "version", "locator", "method", "population", "finding",
        "limitations", "application", "instruction", "hypothesis"]) {
        assert.ok(typeof row[key] === "string" && row[key].trim(), `${row.id}: ${key}`);
      }
      assert.equal(new URL(row.url).protocol, "https:");
      assert.equal(new Date(row.retrieved).toISOString().slice(0, 10), row.retrieved);
      assert.ok(["empirical", "instrument", "framework", "precedent"].includes(row.kind));
      assert.ok(!ids.has(row.id), row.id);
      ids.add(row.id);
      assert.ok(index.includes("`" + row.id + "`"), row.id);
    }
  }
  for (const text of [index, read("../../skills/cracktro/adventure-profile.md")]) {
    for (const [id] of text.matchAll(/\b(?:comm|story|museum|game|ux|learn)-[a-z0-9-]+/g))
      assert.ok(ids.has(id), id);
  }
});
