import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { placeSlide } from "./organize.mjs";
import { organizeDeck, readPlacement, slideSections, writePlacement } from "./reorder.mjs";

const slide = id => `### ${id} {#${id}}\n\n#### Summary\n\nAbout ${id}.\n\n#### Keywords\n\n${id}\n\n#### Captions\n\n- One ${id}.\n- Two ${id}.\n`;
const doc = ids => `# Slides\n\n\`\`\`\n### Not a slide {#ghost}\n\`\`\`\n\n${ids.map(slide).join("\n")}`;
const order = md => slideSections(md).sections.map(s => s.id);
const top = (id, ...kids) => ({ id, kids });
const core = { group: "core", header: "core-header", chapters: [0, 1], slides: [top("one", "example"), top("two"), top("three")] };
const close = { group: "close", slides: [top("last")] };
const files = ["one", "example", "two", "three", "last"];
const html = "<!doctype html>\n<head>\n</head>\n";

test("stages reordering, nesting and band creation without changing the original layout", () => {
  const before = [core, close];
  const reordered = placeSlide(before, "three", { band: "core", before: "one" });
  const nested = placeSlide(reordered, "two", { band: "close", parent: "last" });
  const after = placeSlide(nested, "one", { band: "close", newGroup: "new-band-1" });
  assert.deepEqual(core.slides, [top("one", "example"), top("two"), top("three")]);
  assert.deepEqual(after.map(row => row.slides), [[top("three")], [top("one", "example")], [top("last", "two")]]);
  const result = organizeDeck(doc(["core-header", ...files]), html, files, { before, after });
  assert.deepEqual(order(result.markdown), ["core-header", "three", "one", "example", "last", "two"]);
  assert.deepEqual(result.ids, ["three", "one", "example", "last", "two"]);
  assert.deepEqual(readPlacement(writePlacement(html, result.placement)), {
    bands: ["core", "new-band-1", "close"],
    slides: [
      ["one", { group: "new-band-1", parent: null }],
      ["example", { group: "new-band-1", parent: "one" }],
      ["two", { group: "close", parent: "last" }],
    ],
    chapters: [["core", [0, 1]]],
  });
  assert.match(result.markdown, /### Not a slide \{#ghost\}/);
});

test("examples can change columns or become main-line slides, and columns cannot nest", () => {
  const before = [core, close];
  assert.equal(placeSlide(before, "one", { band: "close", parent: "last" }), null);
  assert.equal(placeSlide(before, "one", { band: "core", parent: "example" }), null);
  const nested = placeSlide(before, "example", { band: "close", parent: "last" });
  const after = placeSlide(nested, "example", { band: "close", before: "last" });
  assert.deepEqual(after[1].slides, [top("example"), top("last")]);
});

test("save preserves line endings and rejects incomplete, duplicated or unknown slides", () => {
  const before = [{ group: "core", slides: [top("one"), top("two")] }];
  const after = placeSlide(before, "two", { band: "core", before: "one" });
  for (const eol of ["\n", "\r\n"]) {
    const md = doc(["one", "two"]).trimEnd().replaceAll("\n", eol);
    const result = organizeDeck(md, html, ["one", "two"], { before, after }).markdown;
    assert.ok(result.includes(`- Two two.${eol}${eol}### one`));
    assert.ok(result.endsWith("- Two one."));
  }
  for (const ids of [["one"], ["one", "one"], ["one", "nope"]]) {
    assert.throws(() => organizeDeck(doc(["one", "two"]), html, ["one", "two"],
      { before, after: [{ group: "core", slides: ids.map(id => top(id)) }] }), /must keep every slide|Unknown or duplicate slide/);
  }
});

test("CLI lists literal columns and batches moves with a read-only dry run", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-organize-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const index = join(dir, "index.html"), markdown = join(dir, "slides.md");
  mkdirSync(join(dir, "deck"));
  const authored = {
    one: 'group: "core", key: "pattern"',
    example: 'group: "core", under: "pattern"',
    two: 'group: "core"',
    three: 'group: "core"',
    last: 'group: "close"',
  };
  for (const [id, props] of Object.entries(authored)) {
    writeFileSync(join(dir, "deck", `${id}.js`), `CracktroDeck.slide({ id: "${id}", build: () => ({ ${props} }) });`);
  }
  writeFileSync(join(dir, "deck.js"), `
    const BANDS = { core: { title: "Core", id: "core-header", chapters: [["one", "First"], ["two", "Second"]] } };
    throw new Error("never execute deck source");
    CracktroDeck.create({ bands: BANDS, last: "close" });
  `);
  const scripts = files.map(id => `<script type="module" src="./deck/${id}.js"></script>\n`).join("");
  const originalIndex = html + scripts + '<script type="module" src="./deck.js"></script>\n';
  writeFileSync(index, originalIndex);
  writeFileSync(markdown, doc(["core-header", ...files]));
  const cli = fileURLToPath(new URL("./cli.mjs", import.meta.url));
  const run = (args, moves) => spawnSync(process.execPath, [cli, "--dir", dir, ...args],
    { encoding: "utf8", input: moves && JSON.stringify(moves) });
  const start = run(["--list"]);
  assert.equal(start.status, 0, start.stderr);
  assert.deepEqual(JSON.parse(start.stdout), [core, close]);
  const moves = [{ id: "three", before: "one" }, { id: "two", parent: "last" }, { id: "one", newGroup: "extra", band: "close" }];
  const dry = run(["--moves", "-", "--dry-run"], moves);
  assert.equal(dry.status, 0, dry.stderr);
  assert.deepEqual(JSON.parse(dry.stdout).map(row => row.group), ["core", "extra", "close"]);
  assert.equal(readFileSync(index, "utf8"), originalIndex);
  assert.deepEqual(order(readFileSync(markdown, "utf8")), ["core-header", ...files]);
  assert.equal(run(["--moves", "-"], [...moves, { id: "missing", band: "core" }]).status, 1);
  assert.equal(readFileSync(index, "utf8"), originalIndex);
  const save = run(["--moves", "-"], moves);
  assert.equal(save.status, 0, save.stderr);
  assert.deepEqual(order(readFileSync(markdown, "utf8")), ["core-header", "three", "one", "example", "last", "two"]);
  const reopened = run(["--list"]);
  assert.equal(reopened.status, 0, reopened.stderr);
  assert.deepEqual(JSON.parse(reopened.stdout).map(row => row.slides), [[top("three")], [top("one", "example")], [top("last", "two")]]);
});
