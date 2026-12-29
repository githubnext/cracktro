import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deckSources, engineFiles, engineSource } from "./scaffold.mjs";
import { parseSlides, readSlidesMarkdown } from "./build/slides.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SCAFFOLD = fileURLToPath(new URL("./scaffold.mjs", import.meta.url));
const BUILD = fileURLToPath(new URL("./build/cli.mjs", import.meta.url));

test("scaffold and build CLIs work with spaced paths and CRLF sources", t => {
  const root = mkdtempSync(join(ROOT, ".cracktro-portable repo-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", root]);
  mkdirSync(join(root, ".github"));
  mkdirSync(join(root, "web assets"));
  writeFileSync(join(root, ".github/cracktro.md"), [
    "---",
    "deck: web assets/public/talks/portable",
    "slides: content/talk notes.md",
    "serve: web assets/public",
    "url: https://example.test/project/talks/portable/",
    "---",
    "",
  ].join("\r\n"));

  const run = (script, args = []) => {
    const result = spawnSync(process.execPath, [script, ...args], {
      cwd: join(root, "web assets"),
      encoding: "utf8",
      timeout: 30_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    return result.stdout;
  };
  run(SCAFFOLD, ["--title", "A portable talk"]);
  const deck = join(root, "web assets/public/talks/portable");
  const indexFile = join(deck, "index.html");
  const index = readFileSync(indexFile, "utf8");
  const deckFile = join(deck, "deck.js");
  const authoredDeck = `${readFileSync(deckFile, "utf8")}\n// Author's change.\n`;
  writeFileSync(deckFile, authoredDeck);
  for (const file of engineFiles(deckSources(deck))) {
    assert.deepEqual(readFileSync(join(deck, file)), readFileSync(engineSource(file)), file);
  }
  const scripts = [...index.matchAll(/<script\b[^>]*\bsrc="\.\/([^"]+)"/g)].map(match => match[1]);
  assert.ok(scripts.some(file => file.startsWith("deck/")), "starter slide modules are loaded");
  for (const file of scripts) {
    assert.ok(!file.includes("\\"), `web script URL must use forward slashes: ${file}`);
    if (file === "captions.js" || file === "images.js") continue;
    execFileSync(process.execPath, ["--check", join(deck, file)]);
  }

  const slidesFile = join(root, "content/talk notes.md");
  const markdown = readSlidesMarkdown(slidesFile);
  const slides = parseSlides(markdown);
  assert.equal(slides[0].heading, "A portable talk");
  const caption = "Captions refreshed from CRLF sources.";
  const authoredSlides = markdown.replace(slides[0].captions[0], caption).replace(/\r?\n/g, "\r\n");
  // Recreate a legacy checkout to exercise both refresh and migration.
  renameSync(join(root, "content/slides"), join(root, "starter-originals"));
  writeFileSync(slidesFile, authoredSlides);
  assert.match(run(SCAFFOLD), /new: none/);
  assert.equal(readFileSync(deckFile, "utf8"), authoredDeck);
  assert.equal(readFileSync(slidesFile, "utf8"), authoredSlides);
  const split = fileURLToPath(new URL("./split-slides.mjs", import.meta.url));
  run(split);
  const manifest = readFileSync(slidesFile, "utf8");
  assert.match(manifest, /- \[title\]\(slides\/title.md\)\r\n/);
  assert.ok(!manifest.includes(caption));
  assert.equal(readSlidesMarkdown(slidesFile), authoredSlides);
  run(split);
  assert.equal(readFileSync(slidesFile, "utf8"), manifest);
  assert.match(run(SCAFFOLD, ["--validate-sources"]), /source files validated/);
  run(SCAFFOLD, ["--reading", "--sync-scripts"]);
  assert.ok(readFileSync(join(deck, "captions.json"), "utf8").includes(caption));

  const args = ["--base", "/project/", "--out-dir", "site output"];
  assert.match(run(BUILD, [...args, "--check"]), new RegExp(`validated ${slides.length} slides`));
  const output = join(root, "site output/talks/portable");
  cpSync(deck, output, { recursive: true });
  run(BUILD, args);
  const built = readFileSync(join(output, "index.html"), "utf8");
  const metadata = [...built.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]))
    .find(value => value["@type"] === "PresentationDigitalDocument");
  assert.deepEqual(metadata.hasPart.map(slide => slide.url), slides.map(slide =>
    `https://example.test/project/talks/portable/#${slide.id}`));
  assert.ok(readFileSync(join(output, "captions.js"), "utf8").includes(caption));
  run(BUILD, args);
  assert.equal(readFileSync(join(output, "index.html"), "utf8"), built);
  assert.equal(readFileSync(indexFile, "utf8"), index);
});
