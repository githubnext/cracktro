import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SKILL = fileURLToPath(new URL("./", import.meta.url));
const setup = readFileSync(new URL("./setup.md", import.meta.url), "utf8");
const workflow = setup.match(/```yaml\n(name: Publish cracktro to Pages[\s\S]*?)```/)?.[1];
const preparation = setup.match(/- name: Prepare cracktro\n\s+run: \|\n((?: {10}.+\n)+)/)?.[1]
  .replace(/^ {10}/gm, "");

test("Pages workflow uses slim runners for preparation, upload, and deployment", () => {
  assert.ok(workflow, "setup must provide a Pages workflow");
  for (const job of ["prepare-cracktro", "upload", "deploy"]) {
    const body = workflow.match(new RegExp(`^  ${job}:\\n([\\s\\S]*?)(?=^  [\\w-]+:|$(?![\\s\\S]))`, "m"))?.[1];
    assert.ok(body, `workflow includes ${job}`);
    assert.match(body, /^    runs-on: ubuntu-slim$/m);
  }
});

test("Pages preparation installs the pinned skill before using it", () => {
  assert.ok(workflow);
  const install = workflow.match(/- name: Install pinned Cracktro skill\n([\s\S]*?)(?=      - name: Prepare cracktro)/)?.[1];
  assert.ok(install, "install the skill before preparing the deck");
  assert.match(install, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(install, /gh skill install githubnext\/cracktro cracktro/);
  assert.match(install, /--agent universal --scope project --pin (?:v\d+\.\d+\.\d+|[a-f0-9]{40}) --force/);
});

test("Pages publishing transfers the prepared artifact and limits deployment permissions", () => {
  assert.ok(workflow);
  const body = job => workflow.match(new RegExp(`^  ${job}:\\n([\\s\\S]*?)(?=^  [\\w-]+:|$(?![\\s\\S]))`, "m"))?.[1];
  const prepare = body("prepare-cracktro");
  const upload = body("upload");
  const deploy = body("deploy");
  assert.ok(prepare && upload && deploy);
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.match(prepare, /permissions:\n      contents: read/);
  assert.match(prepare, /persist-credentials: false/);
  assert.doesNotMatch(prepare, /(?:pages|id-token|contents): write/);
  assert.match(prepare, /actions\/upload-artifact@[\da-f]{40}[\s\S]*name: cracktro-static[\s\S]*path: _cracktro-site/);
  assert.match(upload, /needs: prepare-cracktro/);
  assert.match(upload, /permissions: \{\}/);
  assert.match(upload, /actions\/download-artifact@[\da-f]{40}[\s\S]*name: cracktro-static[\s\S]*path: _cracktro-site/);
  assert.match(upload, /actions\/upload-pages-artifact@[\da-f]{40}[\s\S]*path: _cracktro-site/);
  assert.match(deploy, /needs: upload/);
  assert.match(deploy, /permissions:\n      pages: write[^\n]*\n      id-token: write/);
});

test("Pages publishing runs for relevant default-branch changes", () => {
  assert.ok(workflow);
  assert.match(workflow, /push:\n    branches: \[main\][^\n]*\n    paths:/);
  for (const path of [".github/cracktro.md", ".github/workflows/cracktro-pages.yml", "website/static/cracktro/**"]) {
    assert.ok(workflow.includes(`- '${path}'`), `push filter includes ${path}`);
  }
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /if: github\.ref == 'refs\/heads\/main'/);
  assert.doesNotMatch(workflow, /pull_request_target:/);
});

test("Pages preparation fails instead of creating a tutorial when source files are missing", t => {
  assert.ok(preparation);
  const dir = mkdtempSync(join(ROOT, ".cracktro-pages-missing-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const deck = join(dir, "website/static/cracktro");
  mkdirSync(deck, { recursive: true });
  const files = ["index.html", "deck.js", "slides.md"];
  for (const missing of files) {
    for (const file of files) {
      if (file === missing) rmSync(join(deck, file), { force: true });
      else writeFileSync(join(deck, file), "source");
    }
    const result = spawnSync("sh", ["-eu", "-c", preparation], { cwd: dir, encoding: "utf8" });
    assert.notEqual(result.status, 0, `missing ${missing} must fail`);
    assert.match(result.stdout + result.stderr, new RegExp(`Missing required cracktro source: .*${missing.replace(".", "\\.")}`));
    assert.equal(existsSync(join(deck, missing)), false, "scaffold did not recreate missing source");
    assert.equal(existsSync(join(dir, "_cracktro-site")), false, "no site was staged");
  }
});

test("Pages preparation rejects symlinks before uploading files outside the deck", t => {
  assert.ok(preparation);
  const dir = mkdtempSync(join(ROOT, ".cracktro-pages-links-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const deck = join(dir, "website/static/cracktro");
  mkdirSync(deck, { recursive: true });
  for (const file of ["index.html", "deck.js", "slides.md"]) writeFileSync(join(deck, file), "source");
  const other = join(dir, "other.txt");
  writeFileSync(other, "not part of the deck");
  symlinkSync(other, join(deck, "linked.txt"));
  const result = spawnSync("sh", ["-eu", "-c", preparation], { cwd: dir, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /Cracktro source contains symbolic links/);
  assert.equal(existsSync(join(dir, "_cracktro-site")), false);
});

test("Pages preparation rejects symlinked parents of the deck or external slides", t => {
  assert.ok(preparation);
  for (const externalSlides of [false, true]) {
    const dir = mkdtempSync(join(ROOT, ".cracktro-pages-parent-links-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const deck = join(dir, "website/static/cracktro");
    if (externalSlides) {
      mkdirSync(deck, { recursive: true });
      mkdirSync(join(dir, "external/cracktro"), { recursive: true });
      symlinkSync(join(dir, "external"), join(dir, ".github"));
      writeFileSync(join(dir, "external/cracktro/slides.md"), "slides");
    } else {
      mkdirSync(join(dir, "website"), { recursive: true });
      mkdirSync(join(dir, "external/cracktro"), { recursive: true });
      symlinkSync(join(dir, "external"), join(dir, "website/static"));
    }
    for (const file of ["index.html", "deck.js", "slides.md"]) writeFileSync(join(deck, file), "source");
    const commands = externalSlides
      ? preparation.replaceAll("website/static/cracktro/slides.md", ".github/cracktro/slides.md")
      : preparation;
    const result = spawnSync("sh", ["-eu", "-c", commands], { cwd: dir, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stdout + result.stderr, /Cracktro source contains symbolic links/);
    assert.equal(existsSync(join(dir, "_cracktro-site")), false);
  }
});

test("Pages preparation refuses a pre-existing staging directory", t => {
  assert.ok(preparation);
  const dir = mkdtempSync(join(ROOT, ".cracktro-pages-staging-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const deck = join(dir, "website/static/cracktro");
  mkdirSync(deck, { recursive: true });
  for (const file of ["index.html", "deck.js", "slides.md"]) writeFileSync(join(deck, file), "source");
  mkdirSync(join(dir, "_cracktro-site"));
  writeFileSync(join(dir, "_cracktro-site/unrelated.txt"), "not part of the deck");
  const result = spawnSync("sh", ["-eu", "-c", preparation], { cwd: dir, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /Cracktro staging path already exists/);
  assert.deepEqual(readdirSync(join(dir, "_cracktro-site")), ["unrelated.txt"]);
});

for (const layout of [
  { name: "host static folder", serve: "website/static", deck: "website/static/cracktro", slides: "website/static/cracktro/slides.md" },
  { name: "standalone with external slides", serve: ".", deck: "cracktro", slides: ".github/cracktro/slides.md" },
]) {
  test(`Pages setup preparation stages a refreshed deck: ${layout.name}`, t => {
    assert.ok(preparation, "setup must provide executable preparation commands");
    const root = mkdtempSync(join(ROOT, ".cracktro-pages-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    execFileSync("git", ["init", "--quiet", root]);
    const installed = join(root, ".agents/skills/cracktro");
    mkdirSync(join(installed, "refresh"), { recursive: true });
    mkdirSync(join(root, ".github"), { recursive: true });
    for (const path of ["scaffold.mjs", "build", "engine", "starter", "refresh/repo.mjs"]) {
      cpSync(join(SKILL, path), join(installed, path), { recursive: true });
    }
    const url = "https://example.github.io/project/cracktro/";
    writeFileSync(join(root, ".github/cracktro.md"),
      `---\ndeck: ${layout.deck}\nslides: ${layout.slides}\nserve: ${layout.serve}\nurl: ${url}\n---\n`);
    execFileSync("node", [join(SKILL, "scaffold.mjs"), "--minimal", "--title", "An authored talk"], { cwd: root });
    const deck = join(root, layout.deck);
    const authored = readFileSync(join(deck, "deck.js"), "utf8") + "\n// Author's customization.\n";
    writeFileSync(join(deck, "deck.js"), authored);
    writeFileSync(join(deck, "runtime.js"), "// Outdated engine.\n");
    writeFileSync(join(deck, "captions.js"), "// Stale captions.\n");
    const sourceIndex = readFileSync(join(deck, "index.html"), "utf8");

    const commands = preparation.replaceAll("website/static/cracktro/slides.md", layout.slides)
      .replaceAll("website/static/cracktro", layout.deck);
    execFileSync("sh", ["-eu", "-c", commands],
      { cwd: root, encoding: "utf8", env: { ...process.env, REPO: "example/project" } });

    const output = join(root, "_cracktro-site");
    const published = join(output, "cracktro");
    assert.deepEqual(readdirSync(output), ["cracktro"], "do not publish repository or skill files");
    assert.equal(readFileSync(join(published, "deck.js"), "utf8"), authored);
    assert.equal(readFileSync(join(published, "runtime.js"), "utf8"), readFileSync(join(SKILL, "engine/runtime.js"), "utf8"));
    assert.doesNotMatch(readFileSync(join(published, "captions.js"), "utf8"), /Stale captions/);
    const html = readFileSync(join(published, "index.html"), "utf8");
    const metadata = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(metadata.url, url);
    assert.ok(metadata.hasPart.length > 0, "published metadata includes the slide inventory");
    for (const [, asset] of html.matchAll(/<script defer src="\.\/([^"]+)"/g)) {
      assert.ok(existsSync(join(published, asset)), `published script exists: ${asset}`);
    }
    assert.equal(readFileSync(join(deck, "index.html"), "utf8"), sourceIndex, "metadata enhancement does not rewrite source HTML");
    assert.equal(readFileSync(join(deck, "deck.js"), "utf8"), authored, "refresh preserves authored talk content");
  });
}
