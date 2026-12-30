import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import CracktroPlot from "./engine/plot.js";
import CracktroViz from "./engine/viz.js";
import CracktroMeasurements from "./engine/measurements.js";
import { graphDocuments } from "./engine/animation.js";
import { evaluateAt } from "./engine/worker/runtime.js";
import { CORE_ENGINE, deckSources, ENGINE, ENGINE_DIR, engineFiles, engineSource, modularStarterDeck, modularStarterSlideFiles, optionalModules, LAYOUT, loaderAuto, loaderBody, loaderHead, loaderLight, orderSlideFiles, readLayout, shellQuote, stageDeck, starterDeck, starterIndex, starterSlideFiles, starterSlides, syncMeta, syncPeopleMeta, syncSlideScripts, unloadedSlides, validateDeckSources, deckDirIn } from "./scaffold.mjs";
import { loadLayout } from "./build/layout.js";
import { lintDeck } from "./build/lint.js";
import { installedTsc, tscOnPath } from "./lsp/typescript.mjs";
import { checkOntologyAssets, ontologyPin } from "./build/ontology.js";
import { MSAGL_VERSION } from "./graph/vendor.mjs";
import { checkImages, renderImages } from "./build/images.js";
import { captionsData, createSlidesFile, injectSlideMetadata, loadSlides, missingReading, parseSlides, readSlidesMarkdown, renderCaptions, renderReading, writeSlidesMarkdown } from "./build/slides.js";
import { renderData } from "./build/data.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SCAFFOLD = fileURLToPath(new URL("./scaffold.mjs", import.meta.url));
import { Scene } from "./engine/cracktro3d.js";
const statistics = ["population", "inference", "bayes", "regression", "causal"];

test("CLI help works without a repository or deck and writes nothing", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-scaffold-help-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const flag of ["--help", "-h"]) {
    const result = spawnSync(process.execPath, [SCAFFOLD, flag], { cwd: dir, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.match(result.stdout, /Usage: node <skill-dir>\/scaffold\.mjs/);
    for (const option of ["--root", "--dir", "--title", "--voice", "--minimal", "--scheme", "--reading", "--only", "--validate-sources", "--version", "--help", "-h"]) {
      assert.ok(result.stdout.includes(option), option);
    }
    assert.deepEqual(readdirSync(dir), []);
  }
});

// The runtime's built-in skin data, without DOM-dependent slide templates.
const runtimeSource = readFileSync(new URL("./engine/runtime.js", import.meta.url), "utf8");
const BUILTIN_SKINS = new Function(`${runtimeSource.slice(runtimeSource.indexOf("  const GITHUB_SKIN"), runtimeSource.indexOf("  const BUILTIN_SKINS"))} return deepFreeze({ github: GITHUB_SKIN, academic: ACADEMIC_SKIN, science: SCIENCE_SKIN, business: BUSINESS_SKIN, dracula: DRACULA_SKIN, ...PRESENTATION_SKINS, koka: KOKA_SKIN });`)();

// The config a starter deck.js passes to create(), with the rest of the runtime API stubbed.
const deckConfig = source => {
  let config;
  runInNewContext(source, { window: { CracktroDeck: { skins: BUILTIN_SKINS, create: value => (config = value), synth: spec => spec } } });
  return config;
};

function fixture(t) {
  const dir = mkdtempSync(join(ROOT, ".cracktro-scaffold-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", dir]);
  return dir;
}

test("--typecheck checks a shared deck with installed declarations and reports slide errors", t => {
  if (!process.env.CRACKTRO_REQUIRE_TYPESCRIPT && !installedTsc(process.env.CRACKTRO_LSP_TOOLS) && !tscOnPath()) return t.skip("requires TypeScript 7 (tsc on PATH or CRACKTRO_LSP_TOOLS)");
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: talk\nserve: .\nruntime: shared\n---\n");
  writeFileSync(join(root, "tsconfig.json"), '{ "compilerOptions": { "strict": true } }\n');
  const run = (...args) => spawnSync(process.execPath, [SCAFFOLD, "--minimal", "--typecheck", ...args], { cwd: root, encoding: "utf8" });
  const valid = run();
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);
  assert.ok(!existsSync(join(root, "talk/runtime.d.ts")));
  writeFileSync(join(root, "talk/deck/title.js"), `
    const samples = CracktroViz.compute("field", { values: [[1, 2], [2, 1]], heightScale: 1 });
    samples.then(scene => scene.geometry.positions);
    CracktroViz.transform("field", "sample", [{ values: [[1, 2], [2, 1]] }, [0, 0]]).then(s => s.value);
    CracktroViz.transform("plot", "scale", [{ kind: "log", domain: [1,10], values: [1] }]).then(s => s.positions[0].toFixed());
    CracktroViz.transform("plot", "scale", [{ kind: "sequential", domain: [0,1], values: [.5] }]).then(s => s.positions[0].toUpperCase());
    CracktroViz.transform("plot", "facet", [[{ id: "a" }], "id", { width: 20, height: 20 }]).then(f => f[0].key.toLowerCase());
    const rows = [{ id: "a", x: 1, y: -2, z: 5 }];
    CracktroViz.transform("plot", "stack", [rows, ["x", "z"]]).then(layers => {
      /** @type {"x" | "z"} */ const key = layers[0][0].key;
    });
    CracktroViz.story("matrix", { host: document.body, states: [{ values: [[1]] }, { values: [[0]] }] });
    CracktroViz.story({ host: document.body, scenes: [{ width: 80, height: 60, summary: "Origin", marks: [] },
      { width: 80, height: 60, summary: "Moved", marks: [{ id: "a", kind: "circle", x: 10, y: 20, r: 5, via: [[0, 0]] }] }] });
  `);
  const layouts = run();
  assert.equal(layouts.status, 0, layouts.stdout + layouts.stderr);
  assert.match(readFileSync(join(root, "talk/index.html"), "utf8"), /src="\.\.\/shared\/viz\.js"/);
  writeFileSync(join(root, "talk/deck/title.js"), `const layout = "hierarchy";
    CracktroViz.compute(layout, { root: { id: "queue" } }).then(scene => scene.nodes);
  `);
  const forced = run("--validate-sources", "--with", "viz-hierarchy");
  assert.equal(forced.status, 0, forced.stdout + forced.stderr);
  writeFileSync(join(root, "talk/deck/title.js"), `/** @type {number} */ const count = "wrong";
    CracktroViz.compute("matrix", { values: [["wrong"]] });
    CracktroMatrix.layout({ values: [[1]] });
    CracktroPlot.layout({ data: [] });
    CracktroViz.transform("field", "sample", [{ values: [[1, 2], [2, 1]] }, ["bad", 0]]);
    CracktroViz.transform("plot", "constructor", []);
    CracktroViz.transform("plot", "scale", [{ kind: "categorical", domain: ["a"], invert: [0] }]);
    CracktroViz.transform("plot", "stack", [[{ x: 1 }], ["missing"]]);
    CracktroViz.transform("plot", "stack", [[{ x: "oops" }], ["x"]]);
  `);
  const invalid = run();
  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout + invalid.stderr, /title\.js\(1,\d+\): error TS2322/);
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9]) assert.match(invalid.stdout + invalid.stderr, new RegExp(`title\\.js\\(${n},\\d+\\): error TS`));
});

test("--typecheck accepts the full generated tutorial", t => {
  if (!process.env.CRACKTRO_REQUIRE_TYPESCRIPT && !installedTsc(process.env.CRACKTRO_LSP_TOOLS) && !tscOnPath()) return t.skip("requires TypeScript 7 (tsc on PATH or CRACKTRO_LSP_TOOLS)");
  const root = fixture(t);
  const result = spawnSync(process.execPath, [SCAFFOLD, "--dir", "tutorial", "--typecheck"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("--typecheck resolves the visualization catalog and all guide examples from literal bindings", t => {
  if (!process.env.CRACKTRO_REQUIRE_TYPESCRIPT && !installedTsc(process.env.CRACKTRO_LSP_TOOLS) && !tscOnPath()) return t.skip("requires TypeScript 7 (tsc on PATH or CRACKTRO_LSP_TOOLS)");
  const root = fixture(t);
  const args = [SCAFFOLD, "--dir", "talk", "--minimal"];
  execFileSync(process.execPath, args, { cwd: root });
  // Compile, never execute, each guide's snippets together so later examples can reuse earlier data.
  for (const id of ["catalog", ...CracktroViz.engines]) {
    const guide = id === "catalog" ? "visualization-engines" : `visualizations/${id}`;
    const text = readFileSync(new URL(`./${guide}.md`, import.meta.url), "utf8");
    const js = [...text.matchAll(/```js\r?\n([\s\S]*?)\r?\n```/g)].map(match => match[1]).join("\n");
    if (id !== "catalog") assert.ok(optionalModules(js).includes(`viz-${id}`), guide);
    const params = id === "catalog" ? "sets, signal" : "sim, pilotState, fitState";
    writeFileSync(join(root, "talk/deck", `${id}.js`), `async function ${id}Example(${params}) {\n${js}\n}\n`);
  }
  const result = spawnSync(process.execPath, [...args, "--validate-sources", "--typecheck"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("source validation requires existing deck files and rejects symlinks", t => {
  const dir = fixture(t);
  const deck = join(dir, "website/static/cracktro");
  mkdirSync(deck, { recursive: true });
  const files = [join(deck, "index.html"), join(deck, "deck.js"), join(deck, "slides.md")];
  for (const file of files) writeFileSync(file, "source");
  assert.doesNotThrow(() => validateDeckSources(dir, deck, files[2]));

  for (const file of files) {
    const text = readFileSync(file, "utf8");
    rmSync(file);
    assert.throws(
      () => validateDeckSources(dir, deck, files[2]),
      new RegExp(`Missing required cracktro source: ${file.replace(`${dir}/`, "").replace(".", "\\.")}`)
    );
    writeFileSync(file, text);
  }

  writeFileSync(join(dir, "outside.txt"), "outside the deck");
  symlinkSync(join(dir, "outside.txt"), join(deck, "linked.txt"));
  assert.throws(() => validateDeckSources(dir, deck, files[2]), /Cracktro source contains symbolic links: website\/static\/cracktro\/linked\.txt/);
});

test("scaffold rejects stale locales until their reviews are explicitly renewed", t => {
  const root = fixture(t);
  const args = ["--dir", "talk"];
  execFileSync(process.execPath, [SCAFFOLD, ...args, "--minimal"], { cwd: root });
  const deck = join(root, "talk");
  writeFileSync(join(deck, "localization.json"), JSON.stringify({ version: 1, defaultLocale: "en", locales: {
    en: { label: "English", file: "en.json" }, fr: { label: "Français", file: "fr.json" },
  } }));
  writeFileSync(join(deck, "en.json"), '{"title":"Welcome"}');
  const french = '{"title":"Bienvenue"}';
  writeFileSync(join(deck, "fr.json"), french);
  const run = more => spawnSync(process.execPath, [SCAFFOLD, ...args, ...more], { cwd: root, encoding: "utf8" });
  const stale = run(["--validate-sources"]);
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /stale or unreviewed locales: en, fr/);
  const baselineIndex = readFileSync(join(deck, "index.html"), "utf8");
  const beforeAcceptance = run([]);
  assert.equal(beforeAcceptance.status, 1);
  assert.match(beforeAcceptance.stderr, /stale or unreviewed locales: en, fr/);
  assert.equal(readFileSync(join(deck, "index.html"), "utf8"), baselineIndex, "complete but stale locales block staging before acceptance");
  const accept = run(["--accept-localization", "en", "--accept-localization", "fr"]);
  assert.equal(accept.status, 0, accept.stdout + accept.stderr);
  assert.equal(readFileSync(join(deck, "fr.json"), "utf8"), french);
  assert.equal(run(["--validate-sources"]).status, 0);
  const candidate = run([]);
  assert.equal(candidate.status, 0, candidate.stdout + candidate.stderr);
  assert.equal(existsSync(join(deck, "index.html")), true, "acceptance permits candidate staging, not stale baseline screenshot reuse");
  writeFileSync(join(deck, "deck/new-slide.js"), "// additional prose\n");
  const index = readFileSync(join(deck, "index.html"), "utf8");
  const changed = run([]);
  assert.equal(changed.status, 1);
  assert.match(changed.stderr, /stale or unreviewed locales/);
  assert.equal(readFileSync(join(deck, "index.html"), "utf8"), index, "fail before scaffold writes");
  assert.equal(run(["--accept-localization", "en"]).status, 0);
  assert.throws(() => validateDeckSources(root, deck, join(deck, "slides.md")), /locales: fr\./);
  assert.equal(run(["--accept-localization", "fr"]).status, 0);
  assert.doesNotThrow(() => validateDeckSources(root, deck, join(deck, "slides.md")));
  writeFileSync(join(deck, "fr.json"), "{}");
  const partial = run(["--validate-sources"]);
  assert.equal(partial.status, 0, partial.stderr);
  assert.match(partial.stderr, /warning: missing translations: fr: title; using en/);
  assert.equal(readFileSync(join(deck, "fr.json"), "utf8"), "{}");
});

test("source validation rejects symlinked deck and external-slide parents", t => {
  const dir = fixture(t);
  const externalDeck = join(dir, "external/cracktro");
  mkdirSync(externalDeck, { recursive: true });
  for (const file of ["index.html", "deck.js", "slides.md"]) writeFileSync(join(externalDeck, file), "source");
  writeFileSync(join(dir, "external/slides.md"), "external slides");
  mkdirSync(join(dir, "website"), { recursive: true });
  symlinkSync(join(dir, "external"), join(dir, "website/static"));
  assert.throws(
    () => validateDeckSources(dir, "website/static/cracktro", "website/static/cracktro/slides.md"),
    /Cracktro source contains symbolic links: website\/static/
  );

  symlinkSync(join(dir, "external"), join(dir, ".github"));
  assert.throws(
    () => validateDeckSources(dir, externalDeck, ".github/slides.md"),
    /Cracktro source contains symbolic links: \.github/
  );
  assert.equal(readFileSync(join(dir, "external/slides.md"), "utf8"), "external slides");
});

test("--dir stays inside the repository or the temp folder", t => {
  const root = "/work/repo", tmp = "/scratch/tmp";
  assert.equal(deckDirIn(root, "docs/deck", tmp), "/work/repo/docs/deck");
  assert.equal(deckDirIn(root, "/work/repo/deck", tmp), "/work/repo/deck", "an absolute path inside the repository is kept, not re-rooted");
  assert.equal(deckDirIn(root, "/scratch/tmp/preview/deck", tmp), "/scratch/tmp/preview/deck");
  for (const dir of ["../elsewhere", "/work/repo-other/deck", "/home/me/deck", "/scratch"]) assert.throws(() => deckDirIn(root, dir, tmp), /outside the repository/, dir);
  const outside = fixture(t);
  const { status, stderr } = spawnSync("node", [SCAFFOLD, "--dir", "/definitely/not/here"], { cwd: outside, encoding: "utf8" });
  assert.equal(status, 1);
  assert.match(stderr, /scaffold: deck directory \/definitely\/not\/here is outside the repository/);
  assert.ok(!existsSync(join(outside, "definitely")), "nothing is written under the repository either");
});

test("--validate-sources fails before scaffold can create missing talk files", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  mkdirSync(join(dir, "deck"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: deck\nslides: deck/slides.md\n---\n");
  writeFileSync(join(dir, "deck/index.html"), "existing");
  writeFileSync(join(dir, "deck/deck.js"), "existing");
  const result = spawnSync("node", [SCAFFOLD, "--validate-sources"], { cwd: dir, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /scaffold: Missing required cracktro source: deck\/slides\.md/);
  assert.equal(existsSync(join(dir, "deck/slides.md")), false);
  assert.equal(existsSync(join(dir, "deck/runtime.js")), false);
});

test("--validate-sources reports malformed Reading before scaffold sync", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\n---\n");
  execFileSync(process.execPath, [SCAFFOLD, "--minimal"], { cwd: dir });
  const slides = join(dir, "talk/slides/first-idea.md");
  const validation = () => spawnSync(process.execPath, [SCAFFOLD, "--validate-sources"], { cwd: dir, encoding: "utf8" });
  const broken = `${readFileSync(slides, "utf8")}\n#### Reading\n\nRegular Markdown instead of a Reading block.\n`;
  writeFileSync(slides, broken);
  const result = validation();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Reading .* must be "deck" or a JSON array of reading blocks/);
  assert.equal(readFileSync(slides, "utf8"), broken);
});

test("setup skill installs the release for the universal agent", () => {
  const setup = readFileSync(join(ROOT, "skills/cracktro-setup/SKILL.md"), "utf8");
  assert.match(setup, /`metadata\.github-ref: refs\/tags\/\$release`/);
  assert.doesNotMatch(setup, /github-pinned|--pin/);
  assert.match(setup, /gh skill install githubnext\/cracktro "skills\/cracktro@\$release" --agent universal/);
  assert.match(setup, /continue with the user's original request that triggered this setup/);
});

const tarballScript = text => {
  const m = /^( *)\(\n\1  set -eu\n\1  release=vX\.Y\.Z\n\1  for tool in git curl tar awk;[\s\S]*?\n\1\)$/m.exec(text);
  return m?.[0].replace(new RegExp(`^${m[1]}`, "gm"), "");
};

test("setup guide and setup skill share the tool-checked release tarball install", t => {
  const guide = tarballScript(readFileSync(join(ROOT, "skills/cracktro/setup-install.md"), "utf8"));
  const skill = tarballScript(readFileSync(join(ROOT, "skills/cracktro-setup/SKILL.md"), "utf8"));
  assert.ok(guide && skill, "both documents include the tarball script");
  assert.equal(skill, guide);
  assert.ok(guide.indexOf("command -v") < guide.indexOf("curl --disable"), "check tools before downloading");
  if (process.platform === "win32") return t.skip("POSIX shell script");

  const sha = "0123456789abcdef0123456789abcdef01234567";
  const dir = mkdtempSync(join(tmpdir(), "cracktro-tarball-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const src = join(dir, "src", `cracktro-${sha}`, "skills");
  mkdirSync(src, { recursive: true });
  symlinkSync(join(ROOT, "skills/cracktro"), join(src, "cracktro"));
  const tarball = join(dir, "release.tar.gz");
  execFileSync("tar", ["-czhf", tarball, "-C", join(dir, "src"), `cracktro-${sha}/skills/cracktro/SKILL.md`, `cracktro-${sha}/skills/cracktro/scaffold.mjs`, `cracktro-${sha}/skills/cracktro/release.mjs`]);
  const bin = join(dir, "bin");
  mkdirSync(bin);
  const git = execFileSync("/bin/sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  writeFileSync(join(bin, "git"), `#!/bin/sh
[ "$1" = ls-remote ] || exec ${shellQuote(git)} "$@"
[ "$PWD" != ${shellQuote(join(dir, "repo"))} ] &&
  [ "$GIT_CONFIG_COUNT" = 0 ] && [ -z "\${GIT_CONFIG_PARAMETERS+x}" ] || exit 1
printf '%s\\trefs/tags/v1.2.3\\n' ffffffffffffffffffffffffffffffffffffffff
printf '%s\\trefs/tags/v1.2.3^{}\\n' ${sha}
`, { mode: 0o755 });
  const flaky = join(dir, "curl-failed-once");
  writeFileSync(join(bin, "curl"), `#!/bin/sh
[ "$1" = --disable ] || exit 1
out= url=
while [ $# -gt 0 ]; do case "$1" in -o) out=$2; shift ;; https://*) url=$1 ;; esac; shift; done
[ -e ${shellQuote(flaky)} ] || { : > ${shellQuote(flaky)}; echo partial > "$out"; exit 56; }
case "$url" in *archive/${sha}.tar.gz) cp ${shellQuote(tarball)} "$out" ;; *) exit 22 ;; esac
`, { mode: 0o755 });
  const repo = join(dir, "repo");
  mkdirSync(repo);
  const script = guide.replace("release=vX.Y.Z", "release=v1.2.3");
  const run = spawnSync("/bin/sh", ["-c", script], { cwd: repo, encoding: "utf8", env: {
    ...process.env, PATH: `${bin}:${process.env.PATH}`,
    GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "http.extraHeader", GIT_CONFIG_VALUE_0: "Authorization: test",
    GIT_CONFIG_PARAMETERS: "'http.extraHeader'='Authorization: test'",
  } });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stderr, /cracktro: download failed; retry 1\/3/);
  assert.deepEqual(readdirSync(join(repo, ".agents/skills")), ["cracktro"]);
  const installed = readFileSync(join(repo, ".agents/skills/cracktro/SKILL.md"), "utf8");
  assert.match(installed, /^metadata:\n    github-repo: githubnext\/cracktro\n    github-ref: refs\/tags\/v1\.2\.3\n    github-path: skills\/cracktro\n    github-tree-sha: [0-9a-f]{40}\n    keywords: .+\n---$/m);

  const missing = spawnSync("/bin/sh", ["-c", script], { cwd: repo, encoding: "utf8", env: { ...process.env, PATH: join(dir, "empty") } });
  assert.equal(missing.status, 127);
  assert.match(missing.stderr, /cracktro: missing git/);
});

test("update playbook is an installable instructions file whose skill paths exist", () => {
  const skill = fileURLToPath(new URL("./", import.meta.url));
  const text = readFileSync(join(skill, "update.md"), "utf8");
  const front = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  assert.match(front, /^description: "[^"]+"$/m);
  assert.doesNotMatch(front, /^applyTo:/m);
  const paths = [...new Set([...text.matchAll(/<skill-dir>\/([\w./-]+\.(?:mjs|md|js))/g)].map(m => m[1]))];
  assert.ok(paths.length > 5);
  for (const path of paths) assert.ok(existsSync(join(skill, path)), path);
  const scratch = new Set([...text.matchAll(/\.cracktro-work\/update\/([\w-]+\.md)/g)].map(m => m[1]));
  for (const [, guide] of text.matchAll(/`([\w-]+\.md)`/g)) if (!scratch.has(guide)) assert.ok(existsSync(join(skill, guide)), guide);
});

test("scaffold leaves a deck README that bootstraps a Cracktro update and keeps an existing one", t => {
  const dir = fixture(t);
  const readme = join(dir, "deck/README.md");
  const run = () => execFileSync("node", [SCAFFOLD, "--dir", "deck", "--minimal"], { cwd: dir, encoding: "utf8" });
  assert.match(run(), /new: [^\n]*deck\/README\.md/);
  const text = readFileSync(readme, "utf8");
  assert.match(text, /`release` from `\.github\/cracktro\.md`/);
  assert.match(text, /releases\/latest/);
  assert.match(text, /gh skill install githubnext\/cracktro "skills\/cracktro@\$tag_name" --agent universal --force/);
  assert.match(text, /curl --disable[^\n]+https:\/\/api\.github\.com\/repos\/githubnext\/cracktro\/releases\/latest/);
  assert.match(text, /githubnext\/cracktro\/blob\/main\/skills\/cracktro\/setup\.md#when-saml-blocks-github-cli/);
  assert.match(text, /\.agents\/skills\/cracktro\/update\.md/);
  assert.doesNotMatch(text, /gh skill install[^\n]*--pin/);
  assert.match(text, /Source-checkout fixtures.*intentionally unversioned/);
  assert.match(text, /Installed decks.*pinned immutable release/);
  assert.match(text, /node "\$SKILL\/serve\.mjs" --port 0/);
  assert.match(text, /--sync-scripts[\s\S]+--reading[\s\S]+bibliography\.mjs" check/);
  assert.doesNotMatch(text, /feature-animation-graph|citation-research|tutorial-only|interactive examples|statistical engines/i);

  writeFileSync(readme, "custom\n");
  assert.match(run(), /new: none/);
  assert.equal(readFileSync(readme, "utf8"), "custom\n");
});

test("minimal and light scaffold lint exempts the structural title, not the undocumented story", t => {
  const root = fixture(t);
  for (const [name, flags] of [["minimal", ["--minimal"]], ["light", ["--scheme", "light"]]]) {
    const dir = join(root, name);
    execFileSync(process.execPath, [SCAFFOLD, "--dir", name, ...flags], { cwd: root, encoding: "utf8" });
    const bandWarnings = () => lintDeck(dir).findings
      .filter(f => f.rule === "deck/band-size").map(f => f.message);
    assert.deepEqual(bandWarnings(), [
      "band story has 2 slide(s) without a documented arc; check its question, progression and payoff, not its length",
    ]);
    mkdirSync(join(dir, "stories"));
    writeFileSync(join(dir, "stories/deck.json"), JSON.stringify({
      bands: [{ id: "story", arc: "Ask which cutoff catches more cases; compare two cutoffs; explain the precision tradeoff." }],
    }));
    assert.deepEqual(bandWarnings(), []);
  }
});

test("full --reading refreshes citation metadata and exports after script sync and source validation", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: deck\n---\n");
  const run = (script, args) => spawnSync(process.execPath, [join(ROOT, "skills/cracktro", script), ...args], {
    cwd: root, encoding: "utf8",
  });
  const scaffold = (...args) => {
    const result = run("scaffold.mjs", args);
    assert.equal(result.status, 0, result.stderr);
  };
  const check = () => run("bibliography.mjs", ["check", "--published", "deck"]);
  scaffold();
  const slide = join(root, "deck/slides/citation-research.md");
  writeFileSync(slide, readFileSync(slide, "utf8").replace(
    "\n  locator: page 6465\n", "\n  locator: page 8, table 4\n",
  ).replace("\n  note: The result is specific to ELI5.\n", '\n  note: Section "Results".\n'));
  scaffold("--sync-scripts");
  scaffold("--validate-sources");
  const stale = check();
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /stale.*--reading/);
  scaffold("--reading");
  const refreshed = check();
  assert.equal(refreshed.status, 0, refreshed.stderr);
});

test("scaffold writes a valid starter deck and keeps existing talk files", t => {
  const dir = fixture(t);
  const run = () => execFileSync("node", [SCAFFOLD, "--dir", "deck", "--title", "My <talk>"], { cwd: dir, encoding: "utf8" });
  assert.match(run(), /new: deck\/index\.html, deck\/deck\.js, deck\/deck\/ \(55 slides\), deck\/slides\.md/);
  assert.match(readFileSync(join(dir, "deck/README.md"), "utf8"), /deck\/feature-animation-graph\.js/);
  const slides = loadSlides(join(dir, "deck/slides.md"));
  assert.deepEqual(missingReading(slides), []);
  assert.deepEqual(slides.filter(s => s.visualization?.status !== "classified").map(s => s.id), []);
  const references = JSON.parse(readFileSync(join(dir, "deck/bibliography.json"), "utf8"));
  assert.deepEqual(references.bands.cite, ["alce", "alce-code"]);
  assert.deepEqual(references.usages.alce, ["citation-research", "citation-software"]);
  assert.deepEqual(readdirSync(join(dir, "deck/slides")).sort(), slides.map(s => `${s.id}.md`).sort());
  assert.equal(slides[0].heading, "My <talk>");
  assert.deepEqual(
    slides.slice(1, 7).map(slide => slide.id),
    ["features", "feature-stage", "feature-sound-and-skins", "feature-interaction", "feature-uas-explorer", "feature-data-story"]
  );
  assert.ok(!slides.some(slide => slide.id === "feature-demos"));
  const shared = readFileSync(join(dir, "deck/deck.js"), "utf8");
  const ids = readdirSync(join(dir, "deck/deck")).map(file => file.replace(/\.js$/, ""));
  const deck = [shared, ...slides.filter(s => ids.includes(s.id)).map(s => readFileSync(join(dir, "deck/deck", `${s.id}.js`), "utf8"))].join("\n");
  assert.match(shared, /const TITLE = "My <talk>";/);
  let titleModule;
  runInNewContext(readFileSync(join(dir, "deck/deck/title.js"), "utf8"), {
    window: { CracktroDeck: { slide: slide => (titleModule = slide), aw: { icons: { github: ["M0 0Z"] } } } },
  });
  const element = (tag, attrs, ...children) => new TestElement(tag, attrs, children);
  const title = titleModule.build({
    h: element,
    s: element,
    letters: text => text,
    resetIndex: () => {},
    TITLE: "My <talk>",
  });
  assert.equal(title.el.descendants().find(element => element.tag === "h1").textContent, "My <talk>");
  assert.match(title.el.descendants().find(element => element.tag === "code").textContent, /^gh skill install githubnext\/cracktro /);
  const repo = title.el.descendants().find(element => element.tag === "a");
  assert.equal(repo.attrs.href, "https://github.com/githubnext/cracktro");
  const [icon] = repo.children;
  assert.equal(icon.tag, "svg");
  assert.equal(icon.children[0].tag, "path");
  assert.equal(icon.children[0].getAttribute("d"), "M0 0Z");
  assert.ok(deck.indexOf('group: "features"') < deck.indexOf('group: "build"'));
  // Every slide list section matches a slide object id, or a band header's pinned id in BANDS.
  for (const s of slides) assert.match(deck, new RegExp(`id: "${s.id}"|\\[[^\\]]*"${s.id}"\\],`), s.id);
  for (const id of [
    "navigate",
    "kiosk-captions-and-voice",
    "features",
    "feature-stage",
    "feature-sound-and-skins",
    "feature-interaction",
    "feature-uas-explorer",
    "feature-simulators",
    "feature-statistics",
    "pde1d",
    "feature-data-story",
    "feature-animation-graph",
    "feature-orbital-loom",
    "feature-cracktro3d",
    "feature-graph",
    "feature-graph-flow",
    "feature-split-slide",
    "feature-shaders",
    "prompt-the-skill",
    "prompt-a-data-story",
    "data-driven-augmentation",
    "show-evidence",
    "slide-map-and-timer",
    "accessibility-reading-and-voice",
    "how-the-voice-works",
    "design-a-theme",
    "sound-is-data",
    "make-it-yours",
  ])
    assert.ok(
      slides.some(s => s.id === id),
      id
    );
  const { sound } = deckConfig(shared);
  assert.equal(sound.soundtrack.slides, undefined);
  const groove = sound.soundtrack.layers.drive;
  assert.ok(groove);
  assert.ok(sound.soundtrack.motifs[groove.motif]?.degrees.length > 1);
  assert.equal(sound.music, undefined, "the tutorial never starts another tune on navigation");
  execFileSync("node", ["--check", join(dir, "deck/deck.js")]);
  for (const id of ids) execFileSync("node", ["--check", join(dir, "deck/deck", `${id}.js`)]);
  // index.html loads every slide file, in slide-list order, between captions.js and deck.js
  const tags = [...readFileSync(join(dir, "deck/index.html"), "utf8").matchAll(/<script type="module" src="\.\/([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(tags, ["runtime.js", "sim.js", "plot.js", "measurements.js", "captions.js", "images.js", ...slides.filter(s => ids.includes(s.id)).map(s => `deck/${s.id}.js`), "deck.js"]);
  assert.equal(ids.length, 55);
  const shaders = slides.findIndex(s => s.id === "feature-shaders");
  assert.deepEqual(slides.slice(shaders + 1, shaders + 5).map(s => s.id), ["flow", "field", "relief", "build-with-the-skill"]);
  for (const stage of ["land.vert", "land.frag"]) assert.ok(existsSync(join(dir, "deck/assets/shaders", stage)));
  assert.ok(existsSync(join(dir, "deck/cracktro3d.js")));
  const manifest = checkImages(join(dir, "deck"));
  assert.equal(existsSync(join(dir, "deck/images.js")), false);
  const images = loadStarter().find(slide => slide.id === "feature-images").el.descendants().filter(node => node.tag === "img");
  assert.deepEqual(manifest.assets.map(asset => [asset.id, asset.slides]), images.map(node => [node.attrs.id, ["feature-images"]]));
  const lab = slides.slice(slides.findIndex(s => s.id === "feature-simulation") + 1).slice(0, 5);
  assert.deepEqual(lab.map(s => s.id), ["workflow", "agents", "dynamics", "experiments", "pde1d"]);
  for (const slide of lab) assert.ok(slide.illustrative && slide.reading[0].text && ids.includes(slide.id), slide.id);
  // a deleted slide file stays deleted while deck.js exists; a stray one is reported
  rmSync(join(dir, "deck/deck/title.js"));
  writeFileSync(join(dir, "deck/deck/extra.js"), "");
  const { stderr } = spawnSync("node", [SCAFFOLD, "--dir", "deck"], { cwd: dir, encoding: "utf8" });
  assert.equal(existsSync(join(dir, "deck/deck/title.js")), false);
  assert.match(stderr, /deck\/extra\.js is not loaded/);
  assert.match(stderr, /loads deck\/title\.js, which does not exist/);
  rmSync(join(dir, "deck/deck/extra.js"));
  assert.match(readFileSync(join(dir, "deck/index.html"), "utf8"), /<title>My &lt;talk&gt;<\/title>/);
  // The starter uses the pipeline worker, not the legacy review-queue demo asset.
  assert.deepEqual(optionalModules(deckSources(join(dir, "deck"))), ["avatars", "sim", "pipeline", "agents", "dynamics", "monte-carlo", ...statistics, "pde1d", "kinetic", "3d", "plot", "shaders", "measurements", "repotown", "graph", "room", "uas", "graph-demo", "uas-demo", "shader-demo", "relief-demo"]);
  for (const file of engineFiles(deckSources(join(dir, "deck")))) assert.deepEqual(readFileSync(join(dir, "deck", file)), readFileSync(engineSource(file)), file);
  assert.equal(existsSync(join(dir, "deck/treemap.js")), false);
  writeFileSync(join(dir, "deck/deck.js"), "// my talk\n");
  assert.match(run(), /new: none/);
  assert.equal(readFileSync(join(dir, "deck/deck.js"), "utf8"), "// my talk\n");
  assert.equal(parseSlides(starterSlides("Talk"))[0].heading, "Talk");
});

test("tutorial images do not replace a preexisting asset or leave a partial bundle", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, "deck/assets"), { recursive: true });
  const parcel = join(dir, "deck/assets/parcel.webp");
  writeFileSync(parcel, "existing image");
  const result = spawnSync(process.execPath, [SCAFFOLD, "--dir", "deck"], { cwd: dir, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Cannot seed tutorial images over existing .*parcel\.webp/);
  assert.equal(readFileSync(parcel, "utf8"), "existing image");
  assert.equal(existsSync(join(dir, "deck/assets/depot.webp")), false);
  assert.equal(existsSync(join(dir, "deck/images.json")), false);
});

test("fresh starter page satisfies metadata injection with safely escaped title and layout URL", t => {
  const dir = fixture(t);
  const title = 'Talk " & <tag> </script><!--\u2028\u2029';
  const url = 'https://example.com/talk/?q="&tag=</script>';
  const image = 'https://example.com/cover.png?q="&size=large';
  const description = 'A #preview & </script> "card"';
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), `---\ndeck: deck\nurl: '${url}'\nsocial-title: 'Share "<tag>"'\nsocial-description: '${description}' # public summary\nsocial-image: '${image}'\nsocial-image-alt: 'Cover "<tag>"'\nshort-url: https://gh.io/talk?a=1&b=2\n---\n`);
  execFileSync("node", [SCAFFOLD, "--title", title], { cwd: dir, encoding: "utf8" });
  const html = readFileSync(join(dir, "deck/index.html"), "utf8");
  assert.equal(existsSync(join(dir, "deck/og.png")), false);
  assert.ok(html.includes('<title>Talk &quot; &amp; &lt;tag&gt; &lt;/script&gt;&lt;!--\u2028\u2029</title>'));
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  assert.doesNotMatch(blocks[0][1], /[<>&\u2028\u2029]/);
  const metadata = JSON.parse(blocks[0][1]);
  assert.equal(metadata["@type"], "PresentationDigitalDocument");
  assert.equal(metadata.name, title);
  assert.equal(metadata.description, description);
  assert.equal(metadata.url, url);
  assert.equal(metadata.inLanguage, "en");
  assert.deepEqual(metadata.hasPart, []);
  assert.equal(metadata.sameAs, "https://gh.io/talk?a=1&b=2");
  assert.ok(html.includes('<link rel="shortlink" href="https://gh.io/talk?a=1&amp;b=2">'));
  assert.match(html, /<!-- AGENT GUIDE/);
  assert.equal(html.match(/@slide-index-begin/g).length, 1);
  assert.equal(html.match(/@slide-index-end/g).length, 1);
  assert.match(html, /Ctrl\+3: break timer/);
  assert.match(html, /G: slide map/);
  for (const tag of [
    '<meta name="description" content="A #preview &amp; &lt;/script&gt; &quot;card&quot;">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="Share &quot;&lt;tag&gt;&quot;">',
    '<meta property="og:description" content="A #preview &amp; &lt;/script&gt; &quot;card&quot;">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="Share &quot;&lt;tag&gt;&quot;">',
    '<meta name="twitter:description" content="A #preview &amp; &lt;/script&gt; &quot;card&quot;">',
    '<meta property="og:image" content="https://example.com/cover.png?q=&quot;&amp;size=large">',
    '<meta name="twitter:image" content="https://example.com/cover.png?q=&quot;&amp;size=large">',
    '<meta property="og:image:alt" content="Cover &quot;&lt;tag&gt;&quot;">',
    '<meta name="twitter:image:alt" content="Cover &quot;&lt;tag&gt;&quot;">',
  ]) assert.ok(html.includes(tag), tag);
  const escapedUrl = 'https://example.com/talk/?q=&quot;&amp;tag=&lt;/script&gt;';
  for (const tag of [
    `<link rel="canonical" href="${escapedUrl}">`,
    `<meta property="og:url" content="${escapedUrl}">`,
    `<meta name="twitter:url" content="${escapedUrl}">`,
  ]) assert.ok(html.includes(tag), tag);
  const scripts = [...html.matchAll(/<script type="module" src="([^"]+)"><\/script>/g)].map(match => match[1]);
  assert.equal(scripts[0], "./runtime.js");
  assert.equal(scripts[1], "./sim.js");
  assert.equal(scripts[2], "./plot.js");
  assert.equal(scripts[3], "./measurements.js");
  assert.equal(scripts[4], "./captions.js");
  assert.equal(scripts[5], "./images.js");
  assert.equal(scripts.at(-1), "./deck.js");
  assert.ok(scripts.slice(6, -1).every(src => /^\.\/deck\/[a-z0-9-]+\.js$/.test(src)));
  const slides = loadSlides(join(dir, "deck/slides.md"));
  const enhanced = injectSlideMetadata(html, slides, url);
  assert.equal(injectSlideMetadata(enhanced, slides, url), enhanced);
  assert.equal(injectSlideMetadata(enhanced, slides, url, "https://gh.io/talk?a=1&b=2"), enhanced);
  assert.ok(enhanced.includes("#feature-stage"));
  assert.ok(enhanced.includes('<meta property="og:title" content="Share &quot;&lt;tag&gt;&quot;">'));
  assert.equal(readFileSync(join(dir, "deck/captions.json"), "utf8"), renderData(captionsData(slides)));
});

test("social metadata rejects unsafe URLs and falls back to a text card without an image", () => {
  for (const url of [
    "javascript:", "data:image/png,", "//example.com/cover.png", "https:///example.com/cover.png",
    "https://reader:password@example.com/cover.png", "https://@example.com/cover.png",
    "https://example.com/a\tb", "https://example.com\\cover.png", "https://example.com/#cover",
  ]) {
    assert.throws(() => starterIndex("Talk", undefined, undefined, url), /layout url must be an absolute HTTP\(S\) URL/);
    assert.throws(() => starterIndex("Talk", undefined, undefined, "", [], "auto", false, { "social-image": url }), /layout social-image must be an absolute HTTP\(S\) URL/);
  }
  const html = starterIndex("Talk");
  assert.match(html, /<meta name="twitter:card" content="summary">/);
  assert.match(html, /<meta property="og:title" content="Talk">/);
  assert.doesNotMatch(html, /og:image|twitter:image|rel="canonical"/);
});

test("new decks get editable publishing assets without inventing image metadata", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), `---\ndeck: deck\nurl: https://example.test/talk/\nsocial-title: 'Share <this> & "that"'\nsocial-description: 'A </script> preview'\n---\n`);
  const run = () => execFileSync("node", [SCAFFOLD, "--minimal", "--scheme", "light", "--title", "Talk"], { cwd: dir, encoding: "utf8" });
  run();
  assert.doesNotMatch(readFileSync(join(dir, "deck/README.md"), "utf8"), /feature-animation-graph|citation-research/);
  const html = readFileSync(join(dir, "deck/index.html"), "utf8");
  assert.match(html, /<link rel="icon" href="\.\/favicon\.svg" type="image\/svg\+xml">/);
  assert.match(html, /twitter:card" content="summary"/);
  assert.doesNotMatch(html, /og:image|twitter:image/);
  assert.equal(readFileSync(join(dir, "deck/favicon.svg"), "utf8"), readFileSync(join(ROOT, "skills/cracktro/starter/favicon.svg"), "utf8"));
  const social = readFileSync(join(dir, "deck/og.html"), "utf8");
  assert.match(social, /<h1>Share &lt;this&gt; &amp; &quot;that&quot;<\/h1>/);
  assert.match(social, /A &lt;\/script&gt; preview/);
  assert.match(social, /--bg: #f6f8fa/);
  assert.match(social, /url\("\.\/fonts\/MonaSansVF\.woff2"\)/);
  assert.doesNotMatch(social, /%[A-Z]+%|<script\b/);
  for (const file of ["favicon.svg", "og.html", "og.png"]) writeFileSync(join(dir, "deck", file), `custom ${file}`);
  run();
  assert.equal(readFileSync(join(dir, "deck/index.html"), "utf8"), html);
  for (const file of ["favicon.svg", "og.html", "og.png"]) assert.equal(readFileSync(join(dir, "deck", file), "utf8"), `custom ${file}`);
});

test("a new light deck takes the layout's social title and an explicit built-in skin", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), `---\ndeck: deck\nsocial-title: 'Edits that outlast actions'\n---\n`);
  const run = (...args) => spawnSync(process.execPath, [SCAFFOLD, ...args], { cwd: dir, encoding: "utf8" });
  for (const [args, error] of [[["--skin", "academic"], /--minimal or --scheme light/], [["--minimal", "--scheme", "light", "--skin", "nope"], /--skin must be one of .*academic/]]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, error);
    assert.equal(existsSync(join(dir, "deck")), false, "a rejected skin writes nothing");
  }
  assert.equal(run("--minimal", "--scheme", "light", "--skin", "academic").status, 0);
  const deck = readFileSync(join(dir, "deck/deck.js"), "utf8");
  assert.match(deck, /skin: "academic"/);
  assert.match(deck, /"Edits that outlast actions"/);
  assert.match(readFileSync(join(dir, "deck/index.html"), "utf8"), /<title>Edits that outlast actions<\/title>/);
});

test("sticker art distinguishes equally titled decks, refreshes the mark and preserves edits", t => {
  const root = fixture(t);
  const run = name => execFileSync("node", [SCAFFOLD, "--dir", name, "--minimal", "--title", "Ocean Carbon"], { cwd: root });
  run("one");
  run("two");
  const path = join(root, "one/sticker.svg");
  const original = readFileSync(path, "utf8");
  assert.match(original, />OC<\/text>/);
  assert.notEqual(original, readFileSync(join(root, "two/sticker.svg"), "utf8"));
  const icon = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="8"/></svg>';
  writeFileSync(join(root, "one/favicon.svg"), icon);
  run("one");
  const refreshed = readFileSync(path, "utf8");
  assert.ok(refreshed.includes(Buffer.from(icon).toString("base64")));
  const custom = refreshed.replace("#0d1117", "#332211");
  writeFileSync(path, custom);
  run("one");
  assert.equal(readFileSync(path, "utf8"), custom);
});

test("publishing scaffold preserves preexisting assets and never retrofits existing talk HTML", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, "deck"));
  for (const file of ["favicon.svg", "og.html", "og.png"]) writeFileSync(join(dir, "deck", file), `custom ${file}`);
  execFileSync("node", [SCAFFOLD, "--dir", "deck", "--minimal"], { cwd: dir, encoding: "utf8" });
  for (const file of ["favicon.svg", "og.html", "og.png"]) assert.equal(readFileSync(join(dir, "deck", file), "utf8"), `custom ${file}`);
  const html = readFileSync(join(dir, "deck/index.html"), "utf8").replace(/    <link rel="icon"[^\n]+\n/, "");
  writeFileSync(join(dir, "deck/index.html"), html);
  rmSync(join(dir, "deck/favicon.svg"));
  rmSync(join(dir, "deck/og.html"));
  execFileSync("node", [SCAFFOLD, "--dir", "deck"], { cwd: dir, encoding: "utf8" });
  assert.equal(readFileSync(join(dir, "deck/index.html"), "utf8"), html);
  assert.equal(existsSync(join(dir, "deck/favicon.svg")), false);
  assert.equal(existsSync(join(dir, "deck/og.html")), false);
});

test("invalid layout URLs fail before the scaffold writes a deck", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: deck\nsocial-image: https://example.com/cover.png#fragment\n---\n");
  const result = spawnSync("node", [SCAFFOLD, "--title", "Talk"], { cwd: dir, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /layout social-image must be an absolute HTTP\(S\) URL/);
  assert.equal(existsSync(join(dir, "deck")), false);
});

test("slide files load in slide-list order and unloaded files are reported", () => {
  const md = starterSlides("Order");
  assert.deepEqual(orderSlideFiles(["zeta", "make-it-yours", "title", "alpha"], md), ["title", "make-it-yours", "alpha", "zeta"]);
  assert.deepEqual(orderSlideFiles(["b", "a"]), ["a", "b"]);
  const html = starterIndex("Order", undefined, undefined, "", ["title", "gone"]);
  assert.match(html, /src="\.\/deck\/title\.js"><\/script>\n    <script type="module" src="\.\/deck\/gone\.js"><\/script>\n    <script type="module" src="\.\/deck\.js"/);
  assert.deepEqual(unloadedSlides(html, ["title", "new-one"]), [
    'deck/new-one.js is not loaded; add <script type="module" src="./deck/new-one.js"></script> before deck.js',
    "loads deck/gone.js, which does not exist",
  ]);
  assert.deepEqual(unloadedSlides(starterIndex("Order"), []), []);
});

test("starter without a public URL does not invent canonical or social URLs", () => {
  const html = starterIndex("Local talk");
  assert.doesNotMatch(html, /rel="canonical"|property="og:url"|name="twitter:url"/);
  assert.match(html, /"url":""/);
  assert.doesNotThrow(() => injectSlideMetadata(html, parseSlides(starterSlides("Local talk")), ""));
});

test("minimal starter has a title, one generated band, content and finale in per-slide modules", t => {
  const dir = fixture(t);
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", 'Small "talk"', "--minimal"], { cwd: dir, encoding: "utf8" });
  const read = file => readFileSync(join(dir, "talk", file), "utf8");
  const deck = read("deck.js");
  assert.equal(existsSync(join(dir, "talk/images.json")), false);
  assert.doesNotMatch(read("index.html"), /src="\.\/images\.js"/);
  const slides = loadSlides(join(dir, "talk/slides.md"));
  assert.match(read("slides/your-story.md"), /^### Your story \{#your-story\}/);
  assert.deepEqual(slides.map(slide => slide.id), ["title", "your-story", "first-idea", "next-step"]);
  assert.equal(slides[0].heading, 'Small "talk"');
  assert.equal(slides[1].summary.startsWith("Band header (Your story):"), true);
  let config;
  const modules = [];
  const sandbox = {
    window: {
      CracktroDeck: {
        skins: BUILTIN_SKINS,
        slide: mod => modules.push(mod),
        create: value => (config = value),
      },
    },
  };
  for (const id of ["title", "first-idea", "next-step"]) {
    assert.equal(existsSync(join(dir, "talk/deck", `${id}.js`)), true, `deck/${id}.js exists`);
    execFileSync("node", ["--check", join(dir, "talk/deck", `${id}.js`)]);
    runInNewContext(read(`deck/${id}.js`), sandbox);
  }
  runInNewContext(deck, sandbox);
  const kit = { h: (tag, attrs, ...children) => new TestElement(tag, attrs, children), ...config.kit() };
  const rendered = modules.map(mod => ({ id: mod.id, ...mod.build(kit) }));
  assert.deepEqual(Array.from(rendered, slide => slide.id), ["title", "first-idea", "next-step"]);
  assert.deepEqual(Array.from(config.bands.story), ["Your story", "Replace this band with your first chapter", "your-story"]);
  assert.equal(rendered[0].el.textContent, 'Small "talk"Your audience. Your story.');
  assert.equal(rendered.at(-1).group, config.last);
  assert.ok(rendered.every(slide => /What:.*\nWhy:.*\nWhen:/.test(slide.notes)));
  execFileSync("node", ["--check", join(dir, "talk/deck.js")]);
  assert.doesNotMatch(deck, /feature-stage|gh skill install|const TOURS/);
  assert.match(
    read("index.html"),
    /src="\.\/deck\/title\.js"><\/script>\n    <script type="module" src="\.\/deck\/first-idea\.js"><\/script>\n    <script type="module" src="\.\/deck\/next-step\.js"><\/script>\n    <script type="module" src="\.\/deck\.js"/,
  );
  assert.deepEqual(parseSlides(starterSlides("Small talk", true)).map(slide => slide.id), slides.map(slide => slide.id));
  assert.equal(read("captions.json"), renderData(captionsData(slides)));
  const before = Object.fromEntries(["index.html", "deck.js", "slides.md", "captions.json", "deck/title.js", "deck/first-idea.js", "deck/next-step.js"].map(file => [file, read(file)]));
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Replacement tutorial"], { cwd: dir, encoding: "utf8" });
  for (const [file, text] of Object.entries(before)) assert.equal(read(file), text, `${file} preserved when minimal is omitted`);
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Replacement skeleton", "--minimal"], { cwd: dir, encoding: "utf8" });
  for (const [file, text] of Object.entries(before)) assert.equal(read(file), text, `${file} preserved on minimal rerun`);
});

test("minimal option cannot replace an existing tutorial or its captions", t => {
  const dir = fixture(t);
  const run = args => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Tutorial", ...args], { cwd: dir, encoding: "utf8" });
  run([]);
  const files = ["index.html", "deck.js", "slides.md", "captions.json"];
  const before = files.map(file => readFileSync(join(dir, "talk", file), "utf8"));
  assert.match(run(["--minimal"]), /new: none/);
  files.forEach((file, i) => assert.equal(readFileSync(join(dir, "talk", file), "utf8"), before[i], file));
  assert.match(before[0], /src="\.\/deck\/feature-stage\.js"/);
  assert.ok(existsSync(join(dir, "talk/deck/feature-stage.js")));
});

test("unknown topics get stable, scheme-compatible skins across project names", () => {
  for (const scheme of ["auto", "dark", "light"]) {
    const palettes = new Set();
    for (let i = 0; i < 48; i++) {
      const config = deckConfig(starterDeck(`project-${i}`, true, scheme));
      const skin = config.skins[config.skin];
      assert.ok(skin, config.skin);
      if (scheme !== "light") assert.ok(skin.dark && !skin.scheme, config.skin);
      palettes.add((scheme === "light" ? skin.light : skin.dark).base.join(","));
    }
    assert.ok(palettes.size >= 5, `${scheme}: ${palettes.size} distinct canvases`);
  }
});

test("the origin project name, not the talk title, seeds new deck skins", t => {
  const dir = fixture(t);
  execFileSync("git", ["remote", "add", "origin", "git@github.com:owner/Atlas.git"], { cwd: dir });
  for (const title of ["Bright", "Revised"]) {
    execFileSync("node", [SCAFFOLD, "--dir", title, "--title", title, "--minimal"], { cwd: dir });
    const config = deckConfig(readFileSync(join(dir, title, "deck.js"), "utf8"));
    assert.equal(config.skin, deckConfig(starterDeck("atlas", true)).skin);
  }
});

test("--scheme light writes the light skeleton with a light first paint", t => {
  const dir = fixture(t);
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Bright", ...args], { cwd: dir, encoding: "utf8" });
  run("--scheme", "light");
  assert.equal(existsSync(join(dir, "talk/images.json")), false);
  const read = file => readFileSync(join(dir, "talk", file), "utf8");
  let config;
  runInNewContext(read("deck.js"), { window: { CracktroDeck: { skins: BUILTIN_SKINS, create: value => (config = value) } } });
  assert.equal(config.scheme, "light");
  assert.equal(config.skin, deckConfig(starterDeck("Bright", true, "light")).skin);
  assert.ok(Object.values(config.themes).every(theme => theme.light === undefined), "bands inherit light from the scheme");
  assert.deepEqual(loadSlides(join(dir, "talk/slides.md")).map(slide => slide.id), ["title", "your-story", "first-idea", "next-step"]);
  assert.match(read("slides/title.md"), /^### Bright \{#title\}/);
  assert.deepEqual(["title", "first-idea", "next-step"].map(id => existsSync(join(dir, "talk/deck", `${id}.js`))), [true, true, true]);
  assert.equal(existsSync(join(dir, "talk/deck/feature-stage.js")), false, "no tutorial slide files");
  const html = read("index.html");
  assert.match(html, /<meta name="color-scheme" content="light">/);
  assert.match(html, /src="\.\/deck\/title\.js"/);
  assert.ok(html.includes(`${loaderHead}\n${loaderLight}\n  </head>`), "light loader overrides follow the shared loader block");
  assert.equal(starterIndex("Bright", "mascots", "workflow", "", [], "dark").includes(loaderLight), false);
  assert.equal(starterDeck("Bright", true, "light"), starterDeck("Bright", false, "light"));
  const before = Object.fromEntries(["index.html", "deck.js", "slides.md", "captions.json"].map(file => [file, read(file)]));
  run();
  for (const [file, text] of Object.entries(before)) assert.equal(read(file), text, `${file} preserved on a dark rerun`);
});

test("the default tutorial uses the GitHub skin and preserves explicit dark mode", t => {
  const dir = fixture(t);
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Dual"], { cwd: dir, encoding: "utf8" });
  const read = file => readFileSync(join(dir, "talk", file), "utf8");
  const deck = read("deck.js");
  const dark = deckConfig(starterDeck("Dual", false, "dark"));
  assert.equal(dark.scheme, "dark");
  assert.equal(dark.skin ?? Object.keys(dark.skins)[0], "night", "--scheme dark opts out of the GitHub default");
  assert.equal(deck, starterDeck("Dual"));
  const tutorial = deckConfig(deck);
  assert.equal(tutorial.scheme, "auto");
  assert.equal(tutorial.skin, "github");
  assert.equal(tutorial.skins.github, BUILTIN_SKINS.github);
  assert.equal(tutorial.skins.academic, BUILTIN_SKINS.academic);
  assert.equal(tutorial.skins.dracula, BUILTIN_SKINS.dracula);
  assert.equal(tutorial.skins.science, BUILTIN_SKINS.science);
  assert.equal(tutorial.skins.business, BUILTIN_SKINS.business);
  assert.equal(deckConfig(starterDeck("Dual", true, "dark")).scheme, "dark");
  assert.ok(existsSync(join(dir, "talk/deck/title.js")), "the tutorial's slide files");
  assert.equal(deckConfig(starterDeck("Dual", true, "auto")).scheme, "auto");
  const html = read("index.html");
  assert.match(html, /<meta name="color-scheme" content="dark light">/);
  assert.ok(html.includes(`${loaderHead}\n${loaderAuto}\n  </head>`), "auto loader overrides follow the shared loader block");
  assert.match(loaderAuto, /html\[data-scheme="light"\] #cracktro-loader \{ --ld-bg: #f6f8fa;/);
  // the first paint follows the viewer's pick (aw-scheme), else prefers-color-scheme, and copies that scheme's
  // saved loader map before the loader script reads aw-loader
  const storage = { "aw-loader-light": "L", "aw-loader-dark": "D" };
  const localStorage = { getItem: k => storage[k] ?? null, setItem: (k, v) => (storage[k] = v) };
  for (const [pick, matches, want] of [[null, true, "light"], [null, false, "dark"], ["dark", true, "dark"], ["light", false, "light"], ["sepia", true, "light"]]) {
    if (pick) storage["aw-scheme"] = pick;
    else delete storage["aw-scheme"];
    const documentElement = { dataset: {} };
    runInNewContext(inlineScript(loaderAuto), { location: { pathname: "/" }, localStorage, matchMedia: () => ({ matches }), document: { documentElement } });
    assert.equal(documentElement.dataset.scheme, want, `pick ${pick}, prefers light ${matches}`);
    assert.equal(storage["aw-loader"], want === "light" ? "L" : "D");
  }
  // storage that throws still paints the system preference
  const documentElement = { dataset: {} };
  runInNewContext(inlineScript(loaderAuto), { location: { pathname: "/" }, localStorage: { getItem() { throw new Error("blocked"); } }, matchMedia: () => ({ matches: true }), document: { documentElement } });
  assert.equal(documentElement.dataset.scheme, "light");
});

// The generated loader blocks hold exactly one inline module.
function inlineScript(html) {
  const tag = '<script type="module">';
  const start = html.indexOf(tag) + tag.length;
  const end = html.indexOf("</script>", start);
  assert.ok(start >= tag.length && end > start, "one inline module");
  return html.slice(start, end);
}

// GitHub Pages serves an owner's project sites from one origin: the inline scripts key storage with the deck's directory,
// as runtime.js does, so another deck's (or the site root's) pick never reaches this deck's first paint.
test("index.html's inline loader scripts key storage with the deck's directory", () => {
  const storage = {
    "aw-scheme": "light", "aw-scheme@/repo-b/": "light", "aw-loader-dark@/repo-a/": "A",
    "aw-skin": "neon", "aw-motion": "off", "aw-skin@/repo-a/": "paper",
  };
  const localStorage = { getItem: k => storage[k] ?? null, setItem: (k, v) => (storage[k] = v) };
  const documentElement = { dataset: {} };
  const location = { pathname: "/repo-a/", hash: "", search: "" };
  runInNewContext(inlineScript(loaderAuto), { location, localStorage, matchMedia: () => ({ matches: false }), document: { documentElement } });
  assert.equal(documentElement.dataset.scheme, "dark", "another repo's light pick is not read back");
  assert.equal(storage["aw-loader@/repo-a/"], "A");
  assert.equal(storage["aw-loader"], undefined, "the site root's map is untouched");
  storage["aw-loader@/repo-a/"] = JSON.stringify({ skins: { neon: { "--ld-bg": "#f00" }, paper: { "--ld-bg": "#fff" } } });
  const props = {}, l = { style: { setProperty: (k, v) => (props[k] = v) }, dataset: {} };
  runInNewContext(inlineScript(loaderBody("T")), { location, localStorage, URLSearchParams, document: { getElementById: () => l }, addEventListener() {} });
  assert.equal(props["--ld-bg"], "#fff", "this repo's skin, not the site root's");
  assert.equal(l.dataset.motion, undefined, "the site root's motion choice is not read back");
  // a second deck in the same repo keeps its own picks
  const nested = { pathname: "/repo-a/talks/b/index.html", hash: "", search: "" };
  delete documentElement.dataset.scheme;
  runInNewContext(inlineScript(loaderAuto), { location: nested, localStorage, matchMedia: () => ({ matches: false }), document: { documentElement } });
  assert.equal(storage["aw-loader@/repo-a/talks/b/"], undefined, "the repo-root deck's map is not copied");
  storage["aw-loader@/repo-a/talks/b/"] = JSON.stringify({ skins: { paper: { "--ld-bg": "#000" }, neon: { "--ld-bg": "#0f0" } }, default: "neon" });
  runInNewContext(inlineScript(loaderBody("T")), { location: nested, localStorage, URLSearchParams, document: { getElementById: () => l }, addEventListener() {} });
  assert.equal(props["--ld-bg"], "#0f0", "the repo-root deck's skin is not read back");
});

test("an unknown --scheme fails before writing any file", t => {
  const dir = fixture(t);
  const result = spawnSync("node", [SCAFFOLD, "--dir", "talk", "--scheme", "sepia"], { cwd: dir, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--scheme must be dark, light, auto, not "sepia"/);
  assert.equal(existsSync(join(dir, "talk")), false);
  assert.throws(() => starterDeck("x", false, "sepia"), /scheme must be dark, light, auto/);
  assert.throws(() => starterIndex("x", "mascots", "workflow", "", [], "sepia"), /scheme must be dark, light, auto/);
});

test("both starters expose the presentation skins with distinct display families", () => {
  const community = ["circuit", "folio", "tempo", "transit", "storybook", "broadcast", "courtroom", "weather", "flightdeck", "playbill", "tabletop", "comics", "recipe", "pattern", "chalkboard", "labpaper"];
  const names = ["editorial", "fieldbook", "workshop", "poster", "gallery", ...community, "koka"];
  for (const scheme of ["auto", "light"]) {
    const { skins } = deckConfig(starterDeck("Talk", false, scheme));
    for (const name of names) assert.equal(skins[name], BUILTIN_SKINS[name], `${scheme}: ${name}`);
    for (const name of community) assert.match(skins[name].imageStyle, /\S/, `${name}: image guidance`);
    assert.equal(new Set(names.map(name => skins[name].type.display)).size, names.length);
  }
});

test("light starter skins stay light and keep text readable on the darkest tint", () => {
  const { SCHEMES } = new Function(`${runtimeSource.slice(runtimeSource.indexOf("  const DEFAULT_THEME"), runtimeSource.indexOf("  const GITHUB_SKIN"))} return { SCHEMES };`)();
  let config;
  runInNewContext(starterDeck("Light", false, "light"), { window: { CracktroDeck: { skins: BUILTIN_SKINS, create: value => (config = value) } } });
  const rgb = hex => hex.match(/\w\w/g).map(value => parseInt(value, 16));
  const luminance = color => {
    const [r, g, b] = color.map(value => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  assert.ok(Object.keys(config.skins).length >= 2);
  for (const name of ["gallery", "circuit", "tempo", "chalkboard"]) {
    const { dark, tokens } = config.skins[name];
    for (const ink of ["#8b949e", dark.accent[0], dark.accent[2], tokens["--ui-accent"]]) {
      assert.ok(contrast(rgb(ink), dark.base) >= 4.5, `${name}: ${ink} on dark canvas`);
    }
  }
  assert.equal(config.skins.academic, BUILTIN_SKINS.academic);
  assert.equal(config.skins.dracula, BUILTIN_SKINS.dracula);
  assert.equal(config.skins.science, BUILTIN_SKINS.science);
  assert.equal(config.skins.business, BUILTIN_SKINS.business);
  for (const [name, skin] of Object.entries({ none: {}, ...config.skins })) {
    assert.equal(skin.band, undefined, `${name}: overlay light bands only`);
    // {} is a band that only inherits the runtime's light default
    for (const theme of [{}, ...Object.values(config.themes)]) {
      const th = { ...SCHEMES.light, ...theme, ...skin.light };
      assert.equal(th.light, true);
      assert.equal(th.blend, "multiply", `${name}: glows tint rather than brighten`);
      const ga = 0.1 * th.glow;
      // Worst case: every glow centre multiplied in, then a major pattern mark drawn over it.
      const alpha = th.pattern === "none" ? 0 : th.grid[4] * (th.pattern === "dots" || th.pattern === "cross" ? 2.5 : 1);
      const darkest = th.base.map((value, i) => {
        const tinted = th.pal.map(rgb).reduce((v, color) => v * (1 - ga + ga * color[i] / 255), value);
        return tinted * (1 - alpha) + th.grid[i] * alpha;
      });
      for (const background of [th.base, darkest]) {
        if (name === "academic") {
          for (const [token, floor] of [["--academic-ink", 7], ["--academic-navy", 4.5], ["--academic-muted", 4.5]]) {
            assert.ok(contrast(rgb(skin.lightTokens[token].slice(1)), background) >= floor, `${token} contrast`);
          }
          if (name === "koka") {
            const tokens = skin.lightTokens;
            assert.ok(contrast(rgb(tokens["--koka-ink"].slice(1)), background) >= 7, "Koka body contrast");
            for (const surface of [background, rgb(tokens["--koka-code"].slice(1))]) {
              assert.ok(contrast(rgb(tokens["--koka-red"].slice(1)), surface) >= 4.5, "Koka red contrast");
            }
          }
        }
        if (name === "dracula") {
          for (const [token, value] of Object.entries(skin.lightTokens)) {
            if (/^--dracula-(ink|purple|pink|cyan|green|orange|yellow|red)/.test(token)) assert.ok(contrast(rgb(value.slice(1)), background) >= 4.5, `light ${token} contrast`);
          }
        }
        if (name === "science") {
          const tokens = Object.entries(skin.lightTokens);
          for (const [token, floor] of [["--sci-ink", 7], ["--sci-ink-2", 7], ["--sci-muted", 4.5], ["--sci-accent", 4.5], ["--sci-axis", 7],
            ...tokens.filter(([k]) => k.endsWith("-ink") && k !== "--sci-ink").map(([k]) => [k, 4.5]),
            ...tokens.filter(([k]) => /^--sci-c[1-4]$/.test(k)).map(([k]) => [k, 3])]) {
            assert.ok(contrast(rgb(skin.lightTokens[token].slice(1)), background) >= floor, `${token} contrast >= ${floor}`);
          }
        }
        if (name === "business") {
          for (const [token, floor] of [["--biz-ink", 7], ["--biz-ink-2", 7], ["--biz-muted", 4.5], ["--biz-accent", 4.5], ["--biz-up", 4.5], ["--biz-down", 4.5], ["--biz-warn", 4.5]]) {
            assert.ok(contrast(rgb(skin.lightTokens[token].slice(1)), background) >= floor, `${token} contrast`);
          }
        }
        assert.ok(contrast(rgb("1f2328"), background) >= 7, `${name}: body text >= 7:1 on ${background}`);
        assert.ok(contrast(rgb("424a53"), background) >= 4.5, `${name}: secondary text >= 4.5:1 on ${background}`);
        assert.ok(contrast(rgb("59636e"), background) >= 4.5, `${name}: muted text >= 4.5:1 on ${background}`);
        assert.ok(contrast(rgb(th.accent[2].slice(1)), background) >= 4.5, `${name}: band header text accent[2] on ${background}`);
      }
      assert.ok(contrast(rgb(th.accent[2].slice(1)), [255, 255, 255]) >= 4.5, `${name}: accent[2] on band header cards`);
      assert.ok(contrast([255, 255, 255], rgb(th.accent[2].slice(1))) >= 4.5, `${name}: white key on accent[2]`);
    }
  }
});

test("the Dracula skin keeps its dark text tokens and code panel colours readable", () => {
  const { dracula } = BUILTIN_SKINS;
  const rgb = hex => hex.slice(1).match(/\w\w/g).map(value => parseInt(value, 16));
  const luminance = color => color.reduce((y, value, i) => {
    const channel = value / 255;
    return y + [0.2126, 0.7152, 0.0722][i] * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const contrast = (a, b) => {
    const [x, y] = [luminance(rgb(a)), luminance(rgb(b))].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const canvas = dracula.tokens["--dracula-canvas"];
  for (const [token, value] of Object.entries(dracula.tokens)) {
    if (/^--dracula-(ink|purple|pink|cyan|green|orange|yellow|red)/.test(token)) assert.ok(contrast(value, canvas) >= 4.5, `${token} on ${canvas}`);
  }
  assert.ok(contrast(dracula.dark.accent[2], canvas) >= 4.5, "band header accent[2]");
  // ANSI 1-15 are text colours on the always-dark code panel; 0 is a background.
  const ansi = Object.fromEntries([...dracula.css.matchAll(/--cr-ansi-(\w+): (#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
  assert.equal(ansi.bgd, "#282a36");
  for (let n = 1; n < 16; n++) assert.ok(contrast(ansi[n], ansi.bgd) >= 4.5, `--cr-ansi-${n} on the panel`);
});

test("derived light bands of the dark starters keep text readable under every skin", () => {
  const { SCHEMES, autoLight } = new Function(`${runtimeSource.slice(runtimeSource.indexOf("  const DEFAULT_THEME"), runtimeSource.indexOf("  const GITHUB_SKIN"))} return { SCHEMES, autoLight };`)();
  const rgb = hex => {
    const s = hex.replace("#", "");
    return (s.length < 6 ? [...s].map(c => c + c).join("") : s).match(/\w\w/g).map(value => parseInt(value, 16));
  };
  const luminance = color =>
    color.reduce((y, value, i) => {
      const channel = value / 255;
      return y + [0.2126, 0.7152, 0.0722][i] * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    }, 0);
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  for (const minimal of [false, true]) {
    const config = deckConfig(starterDeck("Dual", minimal, "auto"));
    for (const [name, skin] of Object.entries({ none: {}, ...config.skins })) {
      for (const [group, theme] of Object.entries({ "": {}, ...config.themes })) {
        const own = { ...SCHEMES.dark, ...theme, ...skin.band, ...(theme.light ? skin.light : skin.dark), ...skin.bands?.[group] };
        if (own.light) continue;
        const th = { ...autoLight(own), ...config.lightThemes?.[group], ...skin.light };
        const at = `${minimal ? "minimal" : "tutorial"} ${name} ${group || "default"}`;
        assert.equal(th.light, true);
        assert.equal(th.blend, "multiply", `${at}: glows tint rather than brighten`);
        const ga = 0.1 * th.glow;
        const alpha = th.pattern === "none" ? 0 : th.grid[4] * (th.pattern === "dots" || th.pattern === "cross" ? 2.5 : 1);
        const darkest = th.base.map((value, i) => {
          const tinted = th.pal.map(rgb).reduce((v, color) => v * (1 - ga + ga * color[i] / 255), value);
          return tinted * (1 - alpha) + th.grid[i] * alpha;
        });
        for (const background of [th.base, darkest]) {
          assert.ok(contrast(rgb("1f2328"), background) >= 7, `${at}: body text >= 7:1 on ${background}`);
          assert.ok(contrast(rgb("59636e"), background) >= 4.5, `${at}: muted text >= 4.5:1 on ${background}`);
          assert.ok(contrast(rgb(th.accent[2]), background) >= 4.5, `${at}: band header text accent[2] on ${background}`);
          assert.ok(contrast(rgb(th.accent[0]), background) >= 3, `${at}: accent[0] >= 3:1 on ${background}`);
        }
        assert.ok(contrast(rgb(th.accent[2]), [255, 255, 255]) >= 4.5, `${at}: accent[2] on band header cards`);
      }
    }
  }
});

test("--reading warns about the minimal authoring skeleton without changing authored files", t => {
  const dir = fixture(t);
  execFileSync("node", [SCAFFOLD, "--dir", "deck", "--minimal"], { cwd: dir, encoding: "utf8" });
  const slidesPath = join(dir, "deck/slides.md");
  const deckPath = join(dir, "deck/deck.js");
  const slides = readFileSync(slidesPath, "utf8");
  const deck = readFileSync(deckPath, "utf8");
  const refresh = () => spawnSync("node", [SCAFFOLD, "--dir", "deck", "--reading"], { cwd: dir, encoding: "utf8" });
  rmSync(join(dir, "deck/captions.json"));

  const warning = refresh();
  assert.equal(warning.status, 0, warning.stderr);
  assert.match(warning.stderr, /deck[/\\]slides\.md: still contains the minimal authoring skeleton/);
  assert.match(warning.stderr, /update the canonical slide descriptions and captions to match the deck/);
  assert.match(warning.stdout, /generated.*captions\.json/);
  assert.ok(existsSync(join(dir, "deck/captions.json")));
  assert.equal(readFileSync(slidesPath, "utf8"), slides);
  assert.equal(readFileSync(deckPath, "utf8"), deck);

  writeFileSync(slidesPath, slides.replace(/^Minimal authoring skeleton:.*\n/m, ""));
  const authored = refresh();
  assert.equal(authored.status, 0, authored.stderr);
  assert.doesNotMatch(authored.stderr, /minimal authoring skeleton/);
});

test("--reading refreshes static captions and reading metadata without replacing the deck", t => {
  const dir = fixture(t);
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "deck", ...args], { cwd: dir, encoding: "utf8" });
  run("--title", "Test");
  const deckPath = join(dir, "deck/deck.js");
  const captionsPath = join(dir, "deck/captions.json");
  const slidesPath = join(dir, "deck/slides/title.md");
  const original = readFileSync(captionsPath, "utf8");
  writeFileSync(deckPath, "// keep this deck\n");
  writeFileSync(slidesPath, readFileSync(slidesPath, "utf8").replace("Welcome to Cracktro!", "Welcome to the updated talk!"));
  run();
  assert.equal(readFileSync(captionsPath, "utf8"), original);
  run("--reading");
  assert.match(readFileSync(captionsPath, "utf8"), /Welcome to the updated talk/);
  assert.equal(readFileSync(deckPath, "utf8"), "// keep this deck\n");
});

for (const legacy of [false, true]) {
  const name = legacy ? "inline slides and reading.js" : "split slides and captions.js";
  test(`--reading --only b refreshes just b's captions, Reading and steps (${name})`, t => {
    const dir = fixture(t);
    mkdirSync(join(dir, ".github"));
    mkdirSync(join(dir, "talk"));
    writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nslides: .github/list.md\n---\n");
    const file = join(dir, ".github/list.md");
    const output = join(dir, legacy ? "talk/reading.js" : "talk/captions.js");
    const render = legacy ? renderReading : renderCaptions;
    const slide = (id, value, steps = "") => `### Slide ${id} {#${id}}
#### Summary
${id}: ${value}
#### Keywords
${id}
#### Captions
- What changed?
- ${value}
${steps}#### Reading
[{"type":"text","text":"${value}"}]
`;
    const source = slide("a", "Original A") + slide("b", "Original B");
    if (legacy) {
      writeFileSync(join(dir, "talk/index.html"), '<script type="module" src="./reading.js"></script>');
      writeFileSync(file, source);
    } else createSlidesFile(file, source);
    const original = loadSlides(file);
    writeFileSync(output, render(original));
    const refresh = id => {
      const result = spawnSync(process.execPath, [SCAFFOLD, "--reading", "--only", id], { cwd: dir, encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr);
      return result.stderr;
    };
    for (const steps of ["#### Steps\n- Highlight B.\n", ""]) {
      const updated = slide("a", "Pending A") + slide("b", "Updated <B> & more", steps);
      writeSlidesMarkdown(file, updated, readSlidesMarkdown(file));
      refresh("b");
      assert.equal(readFileSync(output, "utf8"), render([original[0], loadSlides(file)[1]]));
      assert.equal(readSlidesMarkdown(file), updated);
    }
    rmSync(output);
    assert.match(refresh("b"), /creating metadata for #b only.*--reading without --only/);
    const dataOutput = join(dir, legacy ? "talk/reading.json" : "talk/captions.json");
    const expected = legacy ? JSON.parse(renderReading([loadSlides(file)[1]]).match(/= (.*);\n$/)[1]) : captionsData([loadSlides(file)[1]]);
    assert.deepEqual(JSON.parse(readFileSync(dataOutput, "utf8")), expected);
    assert.doesNotMatch(refresh("a"), /creating metadata/);
    const all = legacy ? JSON.parse(renderReading(loadSlides(file)).match(/= (.*);\n$/)[1]) : captionsData(loadSlides(file));
    assert.deepEqual(JSON.parse(readFileSync(dataOutput, "utf8")), all);
  });
}

test("--only rejects invalid requests without replacing existing captions", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, "talk"));
  writeFileSync(join(dir, "talk/slides.md"), starterSlides("Original", true));
  const output = join(dir, "talk/captions.js");
  const invalid = "window.CracktroCaptions = notJSON;\n";
  writeFileSync(output, invalid);
  const reject = (args, message) => {
    const result = spawnSync(process.execPath, [SCAFFOLD, "--dir", "talk", ...args], { cwd: dir, encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, message);
    assert.equal(readFileSync(output, "utf8"), invalid);
  };
  reject(["--only", "title"], /--only requires --reading/);
  reject(["--reading", "--only", "missing"], /unknown slide.*missing/);
  reject(["--reading", "--only", "title"], /captions\.js.*--reading/);
});

test("scaffold defaults the starter title to the repository name", t => {
  const dir = fixture(t);
  execFileSync("node", [SCAFFOLD, "--dir", "deck"], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, REPO: "octo/sample-project" },
  });
  assert.match(readFileSync(join(dir, "deck/index.html"), "utf8"), /<title>sample-project<\/title>/);
  assert.match(readFileSync(join(dir, "deck/deck.js"), "utf8"), /const TITLE = "sample-project";/);
  assert.equal(loadSlides(join(dir, "deck/slides.md"))[0].heading, "sample-project");
});

test("readLayout parses front matter keys", () => {
  const md = "---\ndeck: site/static/talk  # deck dir\nslides: '.github/talk/slides.md'\nurl:\n---\n# Layout\ndeck: ignored\n";
  assert.deepEqual(readLayout(md), { deck: "site/static/talk", slides: ".github/talk/slides.md" });
  assert.deepEqual(readLayout("# no front matter"), {});
});

test("scaffold follows the layout file and refuses to guess without one", t => {
  const dir = fixture(t);
  const run = () => execFileSync("node", [SCAFFOLD, "--title", "T"], { cwd: dir, encoding: "utf8", stdio: "pipe" });
  assert.throws(run, /setup\.md/);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nslides: .github/talk/slides.md\nserve: site/static\n---\n");
  const out = run();
  assert.ok(out.includes(`preview: node ${shellQuote(fileURLToPath(new URL("./serve.mjs", import.meta.url)))}  (no-store`));
  assert.doesNotMatch(out, /http\.server|--dir /);
  assert.ok(existsSync(join(dir, "site/static/talk/runtime.js")));
  assert.ok(existsSync(join(dir, ".github/talk/slides.md")));
  assert.ok(!existsSync(join(dir, "site/static/talk/slides.md")));
  const slides = loadSlides(join(dir, ".github/talk/slides.md"));
  assert.equal(readFileSync(join(dir, "site/static/talk/captions.json"), "utf8"), renderData(captionsData(slides)));
});

test("scaffold resolves the nearest nested layout and accepts --root", t => {
  const dir = fixture(t);
  const nested = join(dir, "docs/deck-project");
  mkdirSync(join(nested, ".github"), { recursive: true });
  writeFileSync(join(nested, LAYOUT), "---\ndeck: talk\n---\n");

  execFileSync("node", [SCAFFOLD, "--title", "Nested"], { cwd: nested, encoding: "utf8", stdio: "pipe" });
  assert.ok(existsSync(join(nested, "talk/index.html")));
  assert.ok(!existsSync(join(dir, "talk")));

  rmSync(join(nested, "talk"), { recursive: true, force: true });
  execFileSync("node", [SCAFFOLD, "--root", nested, "--title", "Root override"], { cwd: dir, encoding: "utf8", stdio: "pipe" });
  assert.ok(existsSync(join(nested, "talk/index.html")));
  assert.ok(!existsSync(join(dir, "talk")));
});

test("scaffold groups repeated roots by runtime and keeps each page's own dependencies", t => {
  const root = fixture(t);
  const demo = join(root, "demos", "example");
  const starter = join(root, "starter deck");
  const local = join(root, "local");
  for (const [dir, layout] of [
    [root, "deck: starter deck\nserve: ."],
    [demo, "deck: .\nserve: ../..\nruntime: ../../starter deck"],
    [local, "deck: ."],
  ]) {
    mkdirSync(join(dir, ".github"), { recursive: true });
    writeFileSync(join(dir, LAYOUT), `---\n${layout}\n---\n`);
  }
  const run = (...args) => execFileSync(process.execPath, [
    SCAFFOLD, "--root", demo, "--root", root, "--root", local, "--title", "Set", "--minimal", ...args,
  ], { cwd: root });
  run();
  assert.equal(loadLayout(demo).runtime, starter);
  assert.ok(!existsSync(join(demo, "fonts")));
  assert.ok(existsSync(join(starter, "fonts/MonaSansVF.woff2")));
  assert.ok(!existsSync(join(demo, "runtime.js")));
  assert.ok(existsSync(join(local, "runtime.js")));
  writeFileSync(join(demo, "deck/title.js"), "CracktroSim.pipeline();");
  writeFileSync(join(starter, "deck/title.js"), "CracktroPlot.line();");
  run();
  const page = dir => readFileSync(join(dir, "index.html"), "utf8");
  const html = page(demo);
  assert.match(html, /src="\.\.\/\.\.\/starter%20deck\/runtime\.js"[\s\S]*src="\.\.\/\.\.\/starter%20deck\/sim\.js"[\s\S]*src="\.\/captions\.js"[\s\S]*src="\.\/deck\/title\.js"/);
  assert.doesNotMatch(html, /plot\.js/);
  assert.match(page(starter), /src="\.\/plot\.js"/);
  assert.doesNotMatch(page(starter), /sim\.js/);
  for (const file of ["runtime.js", "sim.js", "knobs.js", "pipeline.js", "plot.js"]) {
    assert.ok(existsSync(join(starter, file)), file);
    assert.ok(!existsSync(join(demo, file)), file);
  }
  assert.ok(!existsSync(join(local, "sim.js")));
  assert.ok(!existsSync(join(starter, "measurements.js")));
  const runtime = join(starter, "runtime.js");
  utimesSync(runtime, 1000000000, 1000000000);
  run();
  assert.equal(statSync(runtime).mtimeMs, 1000000000000);
  assert.equal(page(demo), html);
  writeFileSync(join(demo, "deck/title.js"), "CracktroMeasurements.scale();");
  run("--runtime-only");
  assert.ok(existsSync(join(starter, "measurements.js")));
  assert.equal(page(demo), html);
});

test("scaffold checks later roots before writing a shared runtime consumer", t => {
  const root = fixture(t);
  const consumer = join(root, "gallery");
  mkdirSync(join(consumer, ".github"), { recursive: true });
  writeFileSync(join(consumer, LAYOUT), "---\ndeck: .\nserve: ..\nruntime: ../starter\n---\n");
  mkdirSync(join(root, ".github"));
  const reject = (layout, error) => {
    writeFileSync(join(root, LAYOUT), `---\ndeck: starter\n${layout}\n---\n`);
    const result = spawnSync(process.execPath, [
      SCAFFOLD, "--root", consumer, "--root", root, "--title", "Set", "--minimal",
    ], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, error);
    assert.deepEqual(readdirSync(consumer), [".github"]);
  };
  reject("serve: starter\nruntime: elsewhere", /runtime must be a relative directory inside serve/);
  reject("people: invalid", /layout people/);
  assert.ok(!existsSync(join(root, "starter")));
  mkdirSync(join(root, "starter"));
  symlinkSync(consumer, join(root, "starter/fonts"), "junction");
  reject("serve: .", /symbolic links: fonts/);
  assert.deepEqual(readdirSync(join(root, "starter")), ["fonts"]);
});

test("a runtime reference never creates or refreshes another deck's engine without its owner", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: gallery\nserve: .\nruntime: starter\n---\n");
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--title", "Gallery", "--with", "sim", ...args], { cwd: root });
  run();
  assert.match(readFileSync(join(root, "gallery/index.html"), "utf8"), /src="\.\.\/starter\/runtime\.js"/);
  assert.ok(!existsSync(join(root, "starter")));
  assert.deepEqual(ENGINE.filter(file => existsSync(join(root, "gallery", file))), []);
  mkdirSync(join(root, "starter"));
  writeFileSync(join(root, "starter/runtime.js"), "// separately managed");
  run();
  run("--sync-scripts", "--with", "measurements");
  assert.match(readFileSync(join(root, "gallery/index.html"), "utf8"), /src="\.\.\/starter\/measurements\.js"/);
  assert.ok(!existsSync(join(root, "gallery/measurements.js")));
  run("--runtime-only");
  assert.deepEqual(readdirSync(join(root, "starter")), ["runtime.js"]);
  assert.equal(readFileSync(join(root, "starter/runtime.js"), "utf8"), "// separately managed");
});

test("switching to a shared runtime cleans verified copies and preserves custom files", t => {
  const root = fixture(t);
  const dir = join(root, "gallery");
  mkdirSync(join(root, ".github"));
  const layout = runtime => writeFileSync(join(root, LAYOUT), `---\ndeck: gallery\nserve: .\n${runtime}\n---\n`);
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--title", "Cleanup", ...args], { cwd: root, encoding: "utf8", stdio: "pipe" });
  layout("");
  run("--minimal", "--with", "sim,avatars");
  writeFileSync(join(dir, "scenes.js"), "// authored scene");
  writeFileSync(join(dir, "assets/notes.txt"), "keep");
  writeFileSync(join(dir, "pdf.js"), "// customized export");
  layout("runtime: starter");
  run("--runtime-only");
  assert.ok(existsSync(join(dir, "runtime.js")), "the page still loads the local engine");
  run();
  for (const file of ["runtime.js", "sim.js", "knobs.js", "worker", "fonts", "assets/avatars"]) {
    assert.ok(!existsSync(join(dir, file)), file);
  }
  assert.equal(readFileSync(join(dir, "scenes.js"), "utf8"), "// authored scene");
  assert.equal(readFileSync(join(dir, "pdf.js"), "utf8"), "// customized export");
  assert.equal(readFileSync(join(dir, "assets/notes.txt"), "utf8"), "keep");
  assert.match(readFileSync(join(dir, "og.html"), "utf8"), /\.\.\/starter\/fonts\/MonaSansVF\.woff2/);
  assert.ok(!existsSync(join(root, "starter")));
  writeFileSync(join(dir, "sim.js"), readFileSync(join(ENGINE_DIR, "sim.js")));
  run("--runtime-only");
  assert.ok(!existsSync(join(dir, "sim.js")));
  assert.doesNotMatch(run(), /removed \d+ local runtime/);
});

test("a shared deck keeps slide-relative worker models and standalone host modules local", t => {
  const root = fixture(t);
  const dir = join(root, "gallery");
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: gallery\nserve: .\nruntime: starter\n---\n");
  const run = () => execFileSync(process.execPath, [SCAFFOLD, "--minimal", "--title", "Host"], { cwd: root });
  run();
  writeFileSync(join(dir, "deck/title.js"), `
    const model = new URL("../physics2d.js", document.currentScript.src).href;
    const other = new URL("../plot.js", runtimeBase);
    import("./graph.js");
  `);
  writeFileSync(join(dir, "deck.js"), 'import { scheduleGraph } from "./animation.js";');
  mkdirSync(join(dir, "workers"));
  writeFileSync(join(dir, "workers/total.js"), "CracktroWorker.register(values => values.length);");
  run();
  for (const file of ["slide-worker.js", "physics2d.js", "animation.js", "applier.js", "protocol.js", "worker/index.js", "worker/runtime.js",
    "worker/validate.js", "worker/tracks.js", "worker/expression.js", "migrations/index.js", "operators/Ambient.js"]) {
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(ENGINE_DIR, file)), file);
  }
  for (const file of ["runtime.js", "pdf.js", "fonts", "plot.js", "graph.js", "sim.js", "knobs.js"]) {
    assert.ok(!existsSync(join(dir, file)), file);
  }
});

test("runtime-only refreshes slide imports and their dependencies without replacing local helpers", t => {
  const root = fixture(t);
  const dir = join(root, "gallery");
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: gallery\nserve: .\nruntime: starter\n---\n");
  mkdirSync(join(dir, "deck"), { recursive: true });
  const html = '<script type="module" src="../starter/runtime.js"></script><script type="module" src="./deck/title.js"></script>';
  writeFileSync(join(dir, "index.html"), html);
  writeFileSync(join(dir, "scenes.js"), "// authored helper");
  writeFileSync(join(dir, "deck/title.js"), "import('../shaders.js'); import('../scenes.js');");
  writeFileSync(join(dir, "shaders.js"), "// stale");
  writeFileSync(join(dir, "shader-program.js"), "// stale dependency");
  execFileSync(process.execPath, [SCAFFOLD, "--runtime-only"], { cwd: root });
  for (const file of ["shaders.js", "shader-program.js", "shader-presets.js", "shader-graph.js"]) {
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(ENGINE_DIR, file)), file);
  }
  assert.equal(readFileSync(join(dir, "index.html"), "utf8"), html);
  assert.equal(readFileSync(join(dir, "scenes.js"), "utf8"), "// authored helper");
  assert.ok(!existsSync(join(dir, "cracktro3d.js")));
});

test("shared runtime cleanup does not follow a symlink into another deck", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: gallery\nserve: .\nruntime: starter\n---\n");
  const dir = join(root, "gallery");
  mkdirSync(dir);
  writeFileSync(join(dir, "index.html"), '<script type="module" src="../starter/runtime.js"></script>');
  const outside = join(root, "other-worker");
  mkdirSync(outside);
  writeFileSync(join(outside, "index.js"), readFileSync(join(ENGINE_DIR, "worker/index.js")));
  symlinkSync(outside, join(dir, "worker"), "junction");
  const result = spawnSync(process.execPath, [SCAFFOLD, "--runtime-only"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /symbolic links: worker/);
  assert.ok(existsSync(join(outside, "index.js")));
});

test("sync-scripts never tags a worker simulator model as a page script", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: site/talk\nserve: site\nruntime: site\n---\n");
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, ...args], { cwd: root });
  run("--minimal", "--title", "Models", "--with", "sim");
  writeFileSync(join(root, "site/talk/deck/lab-model.js"), "CracktroSim.simulator({ service: \"x.v1.Lab\" });\n");
  writeFileSync(join(root, "site/talk/deck/helper.js"), "window.labHelper = 1;\n");
  run("--sync-scripts");
  const html = readFileSync(join(root, "site/talk/index.html"), "utf8");
  assert.doesNotMatch(html, /deck\/lab-model\.js/);
  assert.match(html, /src="\.\/deck\/helper\.js"/, "authored helpers still load");
});

test("staging a shared deck restores local engine links without changing the source", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: site/talk\nserve: site\nruntime: site\nurl: https://example.org/talk/\n---\n");
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, ...args], { cwd: root });
  run("--minimal", "--title", "Shared", "--with", "sim");
  run("--sync-scripts");
  const index = join(root, "site/talk/index.html");
  writeFileSync(join(root, "site/talk/scenes.js"), "// authored scene");
  writeFileSync(join(root, "site/talk/viz.js"), "// authored chart");
  const source = readFileSync(index, "utf8").replace('<script type="module" src="../sim.js"></script>',
    '$&\n    <script type="module" src="./scenes.js"></script>\n    <script type="module" src="./viz.js"></script>');
  writeFileSync(index, source);
  assert.equal(source.match(/src="\.\.\/sim\.js"/g)?.length, 1);
  assert.ok(!existsSync(join(root, "site/talk/sim.js")));
  const card = readFileSync(join(root, "site/talk/og.html"), "utf8");
  assert.match(card, /\.\.\/fonts\/MonaSansVF\.woff2/);
  run("--stage", "dist");
  assert.equal(readFileSync(join(root, "dist/talk/og.html"), "utf8"), card.replaceAll("../fonts/", "./fonts/"));
  assert.equal(readFileSync(join(root, "site/talk/og.html"), "utf8"), card);
  const html = readFileSync(join(root, "dist/talk/index.html"), "utf8");
  assert.match(html, /src="\.\/runtime\.js"[\s\S]*src="\.\/sim\.js"/);
  assert.match(html, /src="\.\/scenes\.js"/);
  assert.equal(readFileSync(join(root, "dist/talk/scenes.js"), "utf8"), "// authored scene");
  assert.match(html, /src="\.\/viz\.js"/);
  assert.equal(readFileSync(join(root, "dist/talk/viz.js"), "utf8"), "// authored chart");
  assert.ok(!existsSync(join(root, "dist/talk/viz-worker.js")));
  assert.ok(existsSync(join(root, "dist/talk/knobs.js")));
  assert.equal(readFileSync(join(root, "site/talk/index.html"), "utf8"), source);
});

test("explicit engine tags migrate to the shared runtime while authored scripts stay local", t => {
  const root = fixture(t);
  const dir = join(root, "gallery");
  const owner = join(root, "starter");
  for (const [base, layout] of [[root, "deck: gallery\nserve: ."], [owner, "deck: ."]]) {
    mkdirSync(join(base, ".github"), { recursive: true });
    writeFileSync(join(base, LAYOUT), `---\n${layout}\n---\n`);
  }
  const run = () => execFileSync(process.execPath, [SCAFFOLD, "--root", root, "--root", owner, "--minimal"], { cwd: root });
  run();
  const index = join(dir, "index.html");
  const tags = ["kinetic", "room", "scenes", "viz"].map(name => `<script type="module" src="./${name}.js"></script>`).join("\n");
  writeFileSync(index, readFileSync(index, "utf8").replace('<script type="module" src="./runtime.js"></script>', `$&\n${tags}`));
  writeFileSync(join(dir, "kinetic.js"), "// stale engine");
  writeFileSync(join(dir, "scenes.js"), "// authored scene");
  writeFileSync(join(dir, "viz.js"), "// authored chart");
  run();
  assert.equal(readFileSync(join(dir, "viz.js"), "utf8"), "// authored chart");
  writeFileSync(join(root, LAYOUT), "---\ndeck: gallery\nserve: .\nruntime: starter\n---\n");
  run();
  run();
  const html = readFileSync(index, "utf8");
  assert.match(html, /src="\.\.\/starter\/kinetic\.js"[\s\S]*src="\.\.\/starter\/room\.js"[\s\S]*src="\.\/scenes\.js"/);
  for (const file of ["kinetic.js", "room.js"]) assert.ok(existsSync(join(owner, file)), file);
  assert.ok(!existsSync(join(owner, "scenes.js")));
  assert.equal(readFileSync(join(dir, "scenes.js"), "utf8"), "// authored scene");
  assert.match(html, /src="\.\/viz\.js"/);
  assert.ok(!existsSync(join(owner, "viz.js")));
  assert.equal(readFileSync(join(dir, "viz.js"), "utf8"), "// authored chart");

  writeFileSync(join(owner, "viz.js"), "// shared owner's chart");
  const conflict = spawnSync(process.execPath, [SCAFFOLD, "--sync-scripts", "--with", "viz-plot"], { cwd: root, encoding: "utf8" });
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /refusing to overwrite authored .*viz\.js/);
  assert.equal(readFileSync(index, "utf8"), html);
  assert.equal(readFileSync(join(owner, "viz.js"), "utf8"), "// shared owner's chart");

  writeFileSync(join(dir, "scenes.js"), readFileSync(join(ENGINE_DIR, "scenes.js")));
  run();
  assert.match(readFileSync(index, "utf8"), /src="\.\.\/starter\/scenes\.js"/);
  assert.ok(existsSync(join(owner, "scenes.js")));
});

test("--dir rebases existing shared scripts in staging and in place without a runtime layout", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: demo\nserve: .\nurl: https://example.org/talk/\n---\n");
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--dir", "demos/talk", ...args], { cwd: root });
  run("--minimal", "--with", "sim");
  const index = join(root, "demos/talk/index.html");
  const shared = readFileSync(index, "utf8").replace(/src="\.\/(runtime|sim)\.js"/g, 'src="../../demo/$1.js"');
  writeFileSync(index, shared);
  run("--stage", "dist", "--page-url", "https://example.org/talk/");
  const local = /src="\.\/runtime\.js"[\s\S]*src="\.\/sim\.js"/;
  assert.match(readFileSync(join(root, "dist/talk/index.html"), "utf8"), local);
  assert.equal(readFileSync(index, "utf8"), shared);
  run();
  assert.match(readFileSync(index, "utf8"), local);
});

test("scaffold rejects a shared runtime outside the served tree before seeding", t => {
  const root = fixture(t);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: site/talk\nserve: site\nruntime: other\n---\n");
  const result = spawnSync(process.execPath, [SCAFFOLD, "--minimal"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /runtime must be a relative directory inside serve/);
  assert.ok(!existsSync(join(root, "site")));
  assert.ok(!existsSync(join(root, "other")));
});

test("scaffold copies a voice track kept outside the deck and loads it from the page", t => {
  const dir = fixture(t);
  const track = join(dir, "recordings/talk");
  mkdirSync(track, { recursive: true });
  writeFileSync(join(track, "index.js"), "window.CracktroVoice = {};\n");
  writeFileSync(join(track, "title.webm"), "clip");
  writeFileSync(join(track, "notes.txt"), "not part of the track");
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nvoice: recordings/talk\n---\n");
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--title", "T", ...args], { cwd: dir, encoding: "utf8", stdio: "pipe" });
  assert.match(run(), /talk\/voice\/ \(2 files from recordings\/talk\)/);
  assert.deepEqual(readdirSync(join(dir, "talk/voice")).sort(), ["index.js", "title.webm"]);
  const scripts = [...readFileSync(join(dir, "talk/index.html"), "utf8").matchAll(/<script type="module" src="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts.slice(0, 6), ["./runtime.js", "./sim.js", "./plot.js", "./measurements.js", "./captions.js", "./voice/index.js"]);
  assert.doesNotMatch(run(), /talk\/voice\//, "unchanged clips are not rewritten");
  writeFileSync(join(track, "title.webm"), "new clip");
  assert.match(run(), /talk\/voice\/ \(1 files from recordings\/talk\)/);
  assert.equal(readFileSync(join(dir, "talk/voice/title.webm"), "utf8"), "new clip");
  // --voice overrides the layout and must name a built track
  mkdirSync(join(dir, "other"));
  writeFileSync(join(dir, "other/index.js"), "window.CracktroVoice = { version: 2 };\n");
  assert.match(run("--voice", "other"), /talk\/voice\/ \(1 files from other\)/);
  assert.throws(() => run("--voice", "missing"), /--voice missing has no index\.json or legacy index\.js/);
});

test("an external legacy voice track overrides a previously copied JSON track", t => {
  const root = fixture(t);
  const track = join(root, "recordings");
  mkdirSync(track);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: talk\nvoice: recordings\n---\n");
  writeFileSync(join(track, "index.json"), JSON.stringify({ version: 1, slides: { old: ["old", 1] } }));
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--minimal", ...args], { cwd: root, encoding: "utf8" });
  run();
  const replacement = { version: 1, slides: { title: ["new", 2] } };
  rmSync(join(track, "index.json"));
  writeFileSync(join(track, "index.js"), `window.CracktroVoice = ${JSON.stringify(replacement)};\n`);

  run("--stage", "site", "--offline");
  const staged = readFileSync(join(root, "site/talk/voice/index.js"), "utf8");
  assert.deepEqual(JSON.parse(staged.match(/window\.CracktroVoice = (\{.*\});/)[1]), replacement);

  run();
  assert.deepEqual(JSON.parse(readFileSync(join(root, "talk/voice/index.json"), "utf8")), replacement);
});

test("loadLayout resolves deck paths and exposes the repository's skill release", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\nurl: https://example.com/talk/\nrelease: v1.2.3\n---\n");
  assert.deepEqual(loadLayout(dir), {
    root: dir,
    deck: join(dir, "site/static/talk"),
    slides: join(dir, "site/static/talk/slides.md"),
    voice: join(dir, "site/static/talk/voice"),
    serve: join(dir, "site/static"),
    page: "talk/",
    url: "https://example.com/talk/",
    release: "v1.2.3",
    people: "mascots",
    engines: "workflow",
    imageGeneration: "auto",
    thumbnailGeneration: "on",
    dataSnapshots: "on",
    visualization: "editorial",
    checkpoints: "off",
  });
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nimageGeneration: off\n---\n");
  assert.equal(loadLayout(dir).imageGeneration, "off");
  assert.equal(loadLayout(dir).thumbnailGeneration, "on");
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nthumbnailGeneration: off\n---\n");
  assert.equal(loadLayout(dir).thumbnailGeneration, "off");
  assert.equal(loadLayout(dir).imageGeneration, "auto");
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nthumbnailGeneration: of\n---\n");
  assert.throws(() => loadLayout(dir), /thumbnailGeneration must be on or off/);
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nimageGeneration: of\n---\n");
  assert.throws(() => loadLayout(dir), /imageGeneration/);
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\ndataSnapshots: off\n---\n");
  assert.equal(loadLayout(dir).dataSnapshots, "off");
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\ndataSnapshots: of\n---\n");
  assert.throws(() => loadLayout(dir), /dataSnapshots must be on or off/);
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\nvoice: recordings/talk\n---\n");
  assert.equal(loadLayout(dir).voice, join(dir, "recordings/talk"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\nstories: research\n---\n");
  assert.equal(loadLayout(dir).stories, join(dir, "research"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\nvisualization: experimental # thresholds\n---\n");
  assert.equal(loadLayout(dir).visualization, "experimental");
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\nvisualization: fancy\n---\n");
  assert.throws(() => loadLayout(dir), /layout visualization "fancy" is not one of analytical, editorial, experimental/);
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\npeople: github\n---\n");
  assert.equal(loadLayout(dir).people, "github");
  writeFileSync(join(dir, LAYOUT), "---\ndeck: site/static/talk\nserve: site/static\npeople: logins\n---\n");
  assert.throws(() => loadLayout(dir), /people "logins" is not one of mascots, github/);
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nserve: site\n---\n");
  assert.throws(() => loadLayout(dir), /not inside serve/);
  writeFileSync(join(dir, LAYOUT), "---\ndeck: cracktro\nserve: cracktro\n---\n");
  assert.equal(loadLayout(dir).page, "");
});

// The layout's people mode reaches the runtime (aw.people, aw.who) through the deck page's cracktro-people meta.
test("scaffold mirrors the layout's people mode into the deck page", t => {
  assert.match(starterIndex("T"), /<meta name="cracktro-people" content="mascots">/);
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  const index = join(dir, "talk/index.html");
  const run = people => {
    writeFileSync(join(dir, LAYOUT), `---\ndeck: talk\n${people ? `people: ${people}\n` : ""}---\n`);
    execFileSync("node", [SCAFFOLD, "--title", "T"], { cwd: dir, encoding: "utf8", stdio: "pipe" });
    return readFileSync(index, "utf8").match(/<meta name="cracktro-people" content="([^"]*)">/g);
  };
  assert.deepEqual(run(""), ['<meta name="cracktro-people" content="mascots">']);
  assert.deepEqual(run("github"), ['<meta name="cracktro-people" content="github">']);
  writeFileSync(index, readFileSync(index, "utf8").replace(/\s*<meta name="cracktro-people"[^>]*>/, ""));
  assert.deepEqual(run("mascots"), ['<meta name="cracktro-people" content="mascots">']);
  assert.equal(syncPeopleMeta('<meta charset="utf-8">', "github"), '<meta charset="utf-8">\n<meta name="cracktro-people" content="github">\n');
});

// The layout's engines mode reaches aw.pickEngine through the cracktro-engines meta: workflow (default) or random.
test("scaffold mirrors the layout's engines mode into the deck page", t => {
  assert.match(starterIndex("T"), /<meta name="cracktro-engines" content="workflow">/);
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  const index = join(dir, "talk/index.html");
  const run = engines => {
    writeFileSync(join(dir, LAYOUT), `---\ndeck: talk\n${engines ? `engines: ${engines}\n` : ""}---\n`);
    execFileSync("node", [SCAFFOLD, "--title", "T"], { cwd: dir, encoding: "utf8", stdio: "pipe" });
    return readFileSync(index, "utf8").match(/<meta name="cracktro-engines" content="([^"]*)">/g);
  };
  assert.deepEqual(run(""), ['<meta name="cracktro-engines" content="workflow">']);
  assert.deepEqual(run("random"), ['<meta name="cracktro-engines" content="random">']);
  writeFileSync(index, readFileSync(index, "utf8").replace(/\s*<meta name="cracktro-engines"[^>]*>/, ""));
  assert.deepEqual(run("workflow"), ['<meta name="cracktro-engines" content="workflow">']);
  assert.equal(syncMeta('<meta charset="utf-8">', "engines", "random"), '<meta charset="utf-8">\n<meta name="cracktro-engines" content="random">\n');
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nengines: shuffle\n---\n");
  assert.throws(() => loadLayout(dir), /engines "shuffle" is not one of workflow, random/);
});

test("the no-script landing page tracks the deck PDF across scaffold refreshes", t => {
  const dir = fixture(t);
  const index = join(dir, "talk/index.html");
  const pdf = join(dir, "talk/slides.pdf");
  const refresh = () => {
    execFileSync(process.execPath, [SCAFFOLD, "--dir", "talk", "--minimal", "--title", "A <talk> & B"], { cwd: dir });
    return readFileSync(index, "utf8");
  };
  const original = refresh();
  assert.match(original, /<noscript>\s*<main[^>]*>[\s\S]*?<h1[^>]*>A &lt;talk&gt; &amp; B<\/h1>[\s\S]*?Enable JavaScript[\s\S]*?<\/noscript>/);
  assert.doesNotMatch(original, /href="\.\/slides\.pdf"/);
  writeFileSync(index, original.replace(/<noscript>\s*<main[\s\S]*?<\/noscript>/, "<noscript>This interactive talk requires JavaScript.</noscript>"));
  writeFileSync(pdf, "%PDF-1.7");
  const linked = refresh();
  assert.match(linked, /<a href="\.\/slides\.pdf" type="application\/pdf">View slides \(PDF\)<\/a>\s*<\/div>\s*<\/main>\s*<\/noscript>/);
  assert.equal(refresh(), linked);
  rmSync(pdf);
  assert.equal(refresh(), original);
});

// The loader must paint before any script runs: inline, ahead of deferred scripts, and identical to the scaffold's.
test("deck pages paint the first-paint loader before deferred scripts", t => {
  const starter = starterIndex("My <talk>");
  const dir = fixture(t);
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "My <talk>"], { cwd: dir, encoding: "utf8" });
  const page = readFileSync(join(dir, "talk/index.html"), "utf8");
  for (const html of [starter, page]) {
    const at = html.indexOf('<div id="cracktro-loader"');
    assert.ok(at > 0 && html.includes(loaderHead), "loader markup and styles");
    assert.ok(at < html.indexOf('<script type="module" src='), "loader comes before the scripts");
    assert.doesNotMatch(html, /<script\b(?! type="module")[^>]*\ssrc=/, "every external script must be a module");
  }
  assert.ok(starter.includes(loaderBody("My <talk>")));
  const title = /<p class="ld-title">([^<]*)<\/p>/.exec(page)[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const home = /<p class="ld-error">[^<]*<a href="([^"]*)"/.exec(page)?.[1] ?? "";
  assert.ok(page.includes(loaderBody(title, home)), "index.html loader differs from scaffold.mjs loaderBody; edit both");
});

test("scaffold refreshes all engine files without replacing the talk", t => {
  const dir = fixture(t);
  const run = () => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Refresh"], { cwd: dir, encoding: "utf8" });
  run();
  const files = engineFiles(deckSources(join(dir, "talk")));
  for (const file of files) writeFileSync(join(dir, "talk", file), "outdated");
  writeFileSync(join(dir, "talk/deck.js"), "// preserved talk\n");
  run();
  for (const file of files) {
    assert.deepEqual(readFileSync(join(dir, "talk", file)), readFileSync(engineSource(file)), file);
  }
  assert.equal(readFileSync(join(dir, "talk/deck.js"), "utf8"), "// preserved talk\n");
});

test("--with measurements adds its script tag to an existing deck before slide scripts", t => {
  const dir = fixture(t);
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal", ...args], { cwd: dir, encoding: "utf8" });
  run();
  const index = join(dir, "talk/index.html");
  assert.doesNotMatch(readFileSync(index, "utf8"), /src="\.\/measurements\.js"/);

  run("--with", "measurements");
  let html = readFileSync(index, "utf8");
  assert.match(html, /runtime\.js[\s\S]*measurements\.js[\s\S]*deck\/title\.js[\s\S]*deck\.js/);
  assert.equal((html.match(/src="\.\/measurements\.js"/g) ?? []).length, 1);
  assert.equal(existsSync(join(dir, "talk/measurements.js")), true);

  run("--with", "measurements");
  html = readFileSync(index, "utf8");
  assert.equal((html.match(/src="\.\/measurements\.js"/g) ?? []).length, 1);

  writeFileSync(index, html.replace(/^.*src="\.\/measurements\.js".*\r?\n?/m, ""));
  rmSync(join(dir, "talk/measurements.js"));
  run("--sync-scripts", "--with", "measurements");
  assert.deepEqual(readFileSync(join(dir, "talk/measurements.js")), readFileSync(join(ENGINE_DIR, "measurements.js")));
  html = readFileSync(index, "utf8");
  assert.match(html, /runtime\.js[\s\S]*measurements\.js[\s\S]*deck\/title\.js[\s\S]*deck\.js/);
  assert.equal((html.match(/src="\.\/measurements\.js"/g) ?? []).length, 1);
});

test("--with statistics installs every catalog worker but loads only the host on the page", async t => {
  const { CracktroSim } = await import("./sim.mjs");
  const dir = fixture(t);
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal", "--with", "statistics"], { cwd: dir });
  const page = readFileSync(join(dir, "talk/index.html"), "utf8");
  assert.match(page, /src="\.\/runtime\.js"[\s\S]*src="\.\/sim\.js"[\s\S]*src="\.\/deck\.js"/);
  const workers = Object.entries(CracktroSim.statistics.catalog).map(([id, entry]) => CracktroSim[id](entry.example).model);
  for (const worker of workers) {
    assert.deepEqual(readFileSync(join(dir, "talk", worker)), readFileSync(join(ENGINE_DIR, worker)));
    assert.ok(!page.includes(`src="./${worker}"`));
  }
  assert.deepEqual(engineFiles("", ["statistics", "inference"]).filter(file => !CORE_ENGINE.includes(file)).sort(),
    ["sim.js", "knobs.js", ...workers].sort());
  assert.deepEqual(optionalModules("CracktroSim.statistics.dataFrom(state, 'bayes')"), ["sim"]);
});

test("visualization bindings copy requested layouts but keep worker-only scripts off the page", t => {
  const dir = fixture(t), deck = join(dir, "talk");
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal", ...args], { cwd: dir });
  const page = () => readFileSync(join(deck, "index.html"), "utf8");
  run();
  assert.ok(!existsSync(join(deck, "viz.js")));
  writeFileSync(join(deck, "deck.js"), `CracktroViz.story("dynamics", { host, states });`);
  run("--sync-scripts");
  for (const file of ["viz.js", "viz-worker.js", "viz-plot.js", "viz-dynamics.js", "viz-dynamics.d.ts",
    "phase.js", "phase-models.js", "phase-analysis.js", "sim.js"])
    assert.deepEqual(readFileSync(join(deck, file)), readFileSync(join(ENGINE_DIR, file)));
  for (const file of ["viz-field.js", "viz-matrix.js", "dynamics.js", "phase-worker.js", "phase-render.js"])
    assert.ok(!existsSync(join(deck, file)));
  assert.match(page(), /runtime\.js[\s\S]*src="\.\/viz\.js"[\s\S]*deck\/title\.js/);
  run("--with", CracktroViz.engines.map(id => `viz-${id}`).join(","));
  assert.doesNotMatch(page(), /(?:plot|sim|phase[\w-]*|viz-[\w-]+)\.js/);
  assert.equal(page().match(/viz\.js/g).length, 1);
  assert.ok(existsSync(join(deck, "viz-field.js")) && existsSync(join(deck, "viz-contours.js")));
});

test("CracktroD3 is copied and loaded after viz.js only when deck code calls it", t => {
  for (const prose of ["<html><title>CracktroD3.story</title></html>\nconst a = 1;", "// CracktroD3.story({ host })", 'h("p", {}, "CracktroD3.story")'])
    assert.deepEqual(optionalModules(prose), [], prose);
  for (const code of ["return { el, ...CracktroD3.story({ host, states, draw }) };", "CracktroD3?.compile(options)", "`${CracktroD3.compile(o)}`"])
    assert.deepEqual(optionalModules(code), ["viz", "d3"], code);
  assert.deepEqual(optionalModules("", ["d3"]), ["viz", "d3"]);
  const dir = fixture(t), deck = join(dir, "talk");
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal", ...args], { cwd: dir });
  run();
  writeFileSync(join(deck, "deck.js"), "// A later slide may try CracktroD3.story.");
  run("--sync-scripts");
  assert.ok(!existsSync(join(deck, "cracktro-d3.js")) && !existsSync(join(deck, "viz.js")));
  writeFileSync(join(deck, "deck.js"), "CracktroDeck.slide({ id: 'q', build: ({ s }) => ({ ...CracktroD3.story({ host: s('svg'), states, draw }) }) });");
  run("--sync-scripts");
  for (const file of ["cracktro-d3.js", "cracktro-d3.d.ts", "viz.js", "viz-worker.js"])
    assert.deepEqual(readFileSync(join(deck, file)), readFileSync(join(ENGINE_DIR, file)));
  assert.ok(!existsSync(join(deck, "viz-plot.js")));
  assert.match(readFileSync(join(deck, "index.html"), "utf8"), /runtime\.js[\s\S]*src="\.\/viz\.js"[\s\S]*src="\.\/cracktro-d3\.js"[\s\S]*deck\/title\.js/);
});

test("a shared visualization stages with its own worker dependencies, not the owner's other layouts", t => {
  const root = fixture(t), shared = join(root, "shared"), deck = join(root, "talk");
  for (const [dir, layout] of [[root, "deck: talk\nserve: .\nruntime: shared\nurl: https://example.org/talk/"], [shared, "deck: ."]]) {
    mkdirSync(join(dir, ".github"), { recursive: true });
    writeFileSync(join(dir, LAYOUT), `---\n${layout}\n---\n`);
  }
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--minimal", ...args], { cwd: root });
  const both = ["--root", root, "--root", shared];
  run(...both);
  writeFileSync(join(shared, "deck/title.js"), `CracktroViz.compute("sets", { sets });`);
  writeFileSync(join(deck, "deck/title.js"), `CracktroViz.mount(host, { engine: "math", states });`);
  run(...both);
  assert.match(readFileSync(join(deck, "index.html"), "utf8"), /src="\.\.\/shared\/viz\.js"/);
  assert.ok(existsSync(join(shared, "viz-sets.js")));
  run("--stage", "dist");
  const staged = join(root, "dist/talk");
  const page = readFileSync(join(staged, "index.html"), "utf8");
  assert.match(page, /src="\.\/viz\.js"/);
  assert.doesNotMatch(page, /src="\.\/viz-/);
  for (const file of ["viz.js", "viz-worker.js", "viz-math.js", "viz-math.d.ts", "viz-plot.js", "viz-contours.js"]) {
    assert.ok(!existsSync(join(deck, file)), file);
    assert.deepEqual(readFileSync(join(staged, file)), readFileSync(join(shared, file)), file);
  }
  assert.ok(!existsSync(join(staged, "viz-sets.js")));
});

test("every visualization has independent graph, worker and --with detection", () => {
  for (const name of CracktroViz.engines) {
    const expected = ["viz", `viz-${name}`];
    assert.deepEqual(optionalModules("", [`viz-${name}`]), expected);
    assert.deepEqual(optionalModules(`CracktroViz.compute('${name}', state)`), expected);
    assert.deepEqual(optionalModules(`graph: {viz: {host, engine: "${name}", states: [a,b]}}`), expected);
    assert.deepEqual(optionalModules(`CracktroViz.story("${name}", opts)`), expected);
    assert.deepEqual(optionalModules(`CracktroViz.mount(makeHost(el, i), { engine: "${name}", states })`), expected);
  }
  assert.deepEqual(optionalModules('CracktroViz.transform("field", "sample", [grid, point])'), ["viz", "viz-field"]);
  assert.deepEqual(optionalModules('const caption = `p95: ${await CracktroViz.transform("plot", "quantile", [times, .95])}`'),
    ["viz", "viz-plot"]);
  assert.deepEqual(optionalModules('`sample ${`nested ${CracktroViz.compute("field", { values })}`} end`'),
    ["viz", "viz-field"]);
  assert.deepEqual(optionalModules('`a ${CracktroViz.compute("sets", x)} b ${CracktroViz.compute("matrix", y)}`'),
    ["viz", "viz-matrix", "viz-sets"]);
  assert.deepEqual(optionalModules('`CracktroViz.compute("field", data) \\${CracktroViz.compute("matrix", x)}`'), []);
  assert.deepEqual(optionalModules("graph: {viz: [{host, engine:'field', states}, {engine:'sets', host, states}]}"),
    ["viz", "viz-field", "viz-sets"]);
  assert.deepEqual(optionalModules("graph: {viz: [custom, { host, states, engine: 'math' }]}"), ["viz", "viz-math"]);
  assert.deepEqual(optionalModules("graph: {viz: {host, scenes}}"), ["viz"]);
  assert.deepEqual(optionalModules("CracktroViz.story({ host, scenes: [start, end] })"), ["viz"]);
  assert.deepEqual(optionalModules(`model: "./dynamics.js"; const engine = "matrix"`), ["sim", "dynamics"]);
});

test("phase portraits install separately from stock-flow dynamics and never run workers as page scripts", t => {
  const dir = fixture(t);
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal", ...args], { cwd: dir });
  run("--with", "dynamics");
  assert.ok(!existsSync(join(dir, "talk/phase.js")));
  assert.deepEqual(optionalModules("CracktroDynamics.run('hopf')"), ["sim", "plot", "phase"]);
  run("--with", "phase");
  run("--sync-scripts");
  const page = readFileSync(join(dir, "talk/index.html"), "utf8");
  assert.match(page, /phase\.js[\s\S]*phase-models\.js[\s\S]*phase-analysis\.js[\s\S]*phase-playback\.js[\s\S]*deck\.js/);
  assert.equal(page.match(/phase\.js/g).length, 1);
  assert.doesNotMatch(page, /phase-(worker|sim)\.js/);
  for (const file of ["phase-sim.js", "phase-worker.js", "phase-render.js", "phase-observations.js", "phase.d.ts"])
    assert.deepEqual(readFileSync(join(dir, "talk", file)), readFileSync(join(ENGINE_DIR, file)));
  const index = join(dir, "talk/index.html");
  writeFileSync(index, page.replace(/<script type="module" src="\.\/phase-[^"]+\.js"><\/script>/g, ""));
  run("--sync-scripts");
  assert.match(readFileSync(index, "utf8"), /phase\.js[\s\S]*phase-analysis\.js[\s\S]*phase-playback\.js[\s\S]*deck\.js/);
});

test("voxel decks load the compiler before slide scripts and copy its worker and reviewed shader assets", t => {
  const dir = fixture(t);
  const run = (...args) => execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal", ...args], { cwd: dir });
  run("--with", "3d");
  for (const path of ["voxels.js", "voxel-worker.js", "assets/voxels"]) assert.ok(!existsSync(join(dir, "talk", path)));
  run("--with", "voxels");
  run();
  const page = readFileSync(join(dir, "talk/index.html"), "utf8");
  assert.match(page, /runtime\.js"[\s\S]*<script type="module" src="\.\/voxels\.js"><\/script>[\s\S]*src="\.\/deck\//);
  assert.equal(page.match(/voxels\.js/g).length, 1);
  assert.doesNotMatch(page, /voxel-worker\.js|art-direction\.js/);
  for (const path of ["cracktro3d.js", "shader-program.js", "shader-graph.js", "shader-presets.js",
    "voxels.js", "voxel-worker.js", "voxel-writer.js", "voxel-patches.js", "voxel-bricks.js",
    "assets/voxels/raycast.vert", "assets/voxels/raycast.frag", "assets/voxels/write.vert",
    "assets/voxels/write.frag", "assets/voxels/city.glsl", "assets/voxels/replace.glsl"])
    assert.deepEqual(readFileSync(join(dir, "talk", path)), readFileSync(join(ENGINE_DIR, path)));
  for (const source of ['import "./voxels.js"', "CracktroVoxels.compile({})", 'visual: "voxels"'])
    assert.deepEqual(optionalModules(source), ["3d", "voxels"]);
});

test("scaffold copies optional engine modules and demo assets only when the deck uses them", t => {
  const dir = fixture(t);
  const scaffold = (...args) => spawnSync("node", [SCAFFOLD, "--dir", "talk", "--title", "Static", ...args], { cwd: dir, encoding: "utf8" });
  const optional = ["sim.js", "knobs.js", "agents.js", "dynamics.js", "monte-carlo.js", "pde1d.js", "physics2d.js", "kinetic.js", "treemap.js", "repotown.js", "repotown/repotown.js", "repotown/LICENSE.txt", "repotown/release.json", "repotown/assets/avatars/mona.jpg", "repotown/assets/avatars/ducky.jpg", "assets/avatars/mona.jpg", "assets/avatars/ducky.jpg", "assets/github-skin/mona-full.png", "graph.js", "msagl.js", "msagl-LICENSE.txt", "uas.js", "uas-explorer.js", "uas-modules.js", "room.js", "quiz.js"];
  const has = file => existsSync(join(dir, "talk", file));
  assert.equal(scaffold("--minimal").status, 0);
  for (const file of CORE_ENGINE) assert.ok(has(file), file);
  assert.equal(has("measurements.js"), false);
  for (const name of statistics) assert.ok(!has(`${name}.js`));
  for (const file of optional) assert.equal(has(file), false, file);
  assert.equal(has("assets/graph"), false);
  assert.equal(has("assets/uas"), false);
  assert.equal(has("assets/sim"), false);
  assert.equal(has("plot.js"), false);
  assert.equal(has("shaders.js"), false);
  assert.doesNotMatch(readFileSync(join(dir, "talk/index.html"), "utf8"), /(?:sim|plot)\.js/);
  // an upgrade keeps the static deck static
  assert.equal(scaffold().status, 0);
  for (const file of optional) assert.equal(has(file), false, file);
  // --with adds a module (and its dependencies) but never Cracktro's #feature-* demo data
  assert.equal(scaffold("--with", "uas,physics2d").status, 0);
  for (const file of ["uas.js", "uas-explorer.js", "uas-modules.js", "sim.js", "knobs.js", "physics2d.js"]) assert.ok(has(file), file);
  assert.equal(has("assets/uas"), false);
  assert.equal(has("assets/sim"), false);
  assert.equal(has("graph.js"), false);
  assert.equal(has("pde1d.js"), false);
  assert.equal(has("pipeline.js"), false);
  assert.equal(scaffold("--with", "sim-demo").status, 0);
  assert.ok(has("pipeline.js"));
  assert.equal(has("assets/sim"), false);
  assert.equal(scaffold("--with", "pde1d,pipeline,agents,dynamics,monte-carlo").status, 0);
  for (const file of ["agents.js", "dynamics.js", "monte-carlo.js"]) assert.ok(has(file), file);
  assert.equal(scaffold("--with", statistics.join(",")).status, 0);
  for (const name of statistics) assert.ok(has(`${name}.js`), name);
  assert.ok(has("pde1d.js"));
  const bad = scaffold("--with", "graph,charts");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /unknown optional module charts/);
  // a slide that starts using a global receives its module on the next run
  writeFileSync(join(dir, "talk/deck.js"), `${readFileSync(join(dir, "talk/deck.js"), "utf8")}\n// window.CracktroGraph window.CracktroMeasurements\nconst shaderModule = () => import("./shaders.js");\n`);
  assert.equal(scaffold().status, 0);
  assert.ok(has("measurements.js"));
  assert.ok(has("shaders.js"));
  assert.doesNotMatch(readFileSync(join(dir, "talk/index.html"), "utf8"), /shaders\.js/);
  for (const file of ["graph.js", "msagl.js", "msagl-LICENSE.txt"]) assert.ok(has(file), file);
  assert.equal(has("assets/graph"), false);
});

test("optionalModules detects globals and file names and adds dependencies", () => {
  assert.deepEqual(optionalModules(""), []);
  assert.deepEqual(optionalModules('<script type="module" src="./codegraph.js"></script> CracktroSimulator mysim.js'), []);
  assert.deepEqual(optionalModules(`CracktroDeck.lazyEngine("graph", {})`), ["graph"]);
  assert.deepEqual(optionalModules(`CracktroDeck.lazyEngine( 'uas', {})`), ["sim", "uas"]);
  assert.deepEqual(optionalModules('<script type="module" src="./sim.js"></script>'), ["sim"]);
  assert.deepEqual(optionalModules("CracktroSim.pde1d({})"), ["sim", "pde1d"]);
  assert.deepEqual(optionalModules("CracktroSim.variational({})"), ["sim", "variational"]);
  assert.deepEqual(optionalModules("CracktroSim.pipeline({})"), ["sim", "pipeline"]);
  for (const [helper, name] of [["agents", "agents"], ["dynamics", "dynamics"], ["monteCarlo", "monte-carlo"], ...statistics.map(name => [name, name])]) {
    assert.deepEqual(optionalModules(`CracktroSim.${helper}({})`), ["sim", name]);
    assert.deepEqual(optionalModules(`model: "./${name}.js"`), ["sim", name]);
  }
  assert.deepEqual(optionalModules('model: "./pde1d.js"'), ["sim", "pde1d"]);
  assert.deepEqual(optionalModules('new URL("../physics2d.js", base)'), ["sim", "physics2d"]);
  assert.deepEqual(optionalModules("window.CracktroPhysics2D"), ["sim", "physics2d"]);
  assert.deepEqual(optionalModules("window.CracktroTreemap"), ["treemap"]);
  assert.deepEqual(engineFiles("window.CracktroDiagram.create(scene)"), [...CORE_ENGINE, "diagram.js"]);
  assert.deepEqual(optionalModules("graph: { diagram: [{ host, scene }] }"), ["diagram"]);
  assert.deepEqual(optionalModules("graph: { diagram, signals }"), ["diagram"]);
  assert.deepEqual(optionalModules("<html><title>What's next?</title></html>\ngraph: { signals, diagram, stillMs: 900 }"), ["diagram"]);
  assert.deepEqual(optionalModules(`"graph": { signals: { lift: 500 }, "diagram": [{ host, scene }] }`), ["diagram"]);
  assert.deepEqual(optionalModules("graph: { signals: { lift: 500 }, /* native */ diagram }"), ["diagram"]);
  assert.deepEqual(optionalModules("const graph = { signals, diagram, stillMs: 900 }; return { graph };"), ["diagram"]);
  assert.deepEqual(optionalModules("graph: { signals }, options: { diagram: svg }"), []);
  assert.deepEqual(optionalModules("graph: { signals: { diagram: 500 } }, options: { svg, diagram }"), []);
  assert.deepEqual(optionalModules("// cracktro-diagram: generated by graph/diagram.mjs\nh('div', {}, diagram, caption)"), []);
  assert.deepEqual(optionalModules('CracktroDeck.lazyEngine("3d", options)'), ["3d"]);
  assert.deepEqual(optionalModules("CracktroDeck.scene3D(el, scene)"), ["3d"]);
  for (const source of ["graph: { scene3D: { cad: { parts } } }", "graph: { scene3D: { cad, host } }", 'CracktroDeck.lazyEngine("cad", options)', "CracktroCAD.compile(spec)"])
    assert.deepEqual(optionalModules(source), ["3d", "cad"], source);
  for (const file of ["shader-graph.js", "shader-presets.js", "sketch-annotations.js", "sketch-geometry.js", "sketch-value.js"])
    assert.ok(engineFiles("graph: { scene3D: { cad: { parts } } }").includes(file), `cad ships ${file}`);
  assert.deepEqual(optionalModules('h("p", {}, "cad: a drawing")'), []);
  assert.deepEqual(optionalModules("graph: { signals: { lift: 500 } }"), []);
  assert.deepEqual(optionalModules('graph: { shader: "flow", scene3D: scene, sim: lab }'), ["sim", "3d", "shaders"]);
  assert.deepEqual(optionalModules("graph: { sim, shader }"), ["sim", "shaders"]);
  assert.ok(!engineFiles("").includes("cracktro3d.js"));
  assert.ok(!engineFiles("").includes("shader-program.js"));
  const layers = engineFiles("CracktroDeck.shader(el, effect)");
  assert.ok(!layers.includes("cracktro3d.js"));
  assert.ok(!layers.includes("assets/shaders/land.frag"));
  for (const file of ["shaders.js", "shader-program.js", "shader-graph.js", "shader-presets.js"]) {
    assert.ok(layers.includes(file));
    assert.equal(engineFiles("CracktroDeck.shader(el, effect); CracktroDeck.scene3D(el, scene)").filter(x => x === file).length, 1);
  }
  assert.deepEqual(optionalModules("CracktroPlot.linear([0, 16])"), ["plot"]);
  assert.deepEqual(optionalModules("CracktroScenes.create([])"), ["scenes"]);
  assert.deepEqual(engineFiles('<script type="module" src="./scenes.js"></script>'), [...CORE_ENGINE, "scenes.js"]);
  assert.deepEqual(engineFiles("window.CracktroMeasurements"), [...CORE_ENGINE, "measurements.js"]);
  assert.deepEqual(optionalModules('<script type="module" src="./measurements.js"></script>'), ["measurements"]);
  assert.deepEqual(optionalModules("CracktroRepotown.slide({})"), ["avatars", "repotown", "room"]);
  assert.deepEqual(optionalModules('<title>RepoTown</title> h("div", {}, "Welcome to RepoTown. Start here.")'), []);
  for (const source of ["RepoTown.mount(el)", "window.RepoTown", "RepoTown['games']", "RepoTown?.mount(el)"]) {
    assert.deepEqual(optionalModules(source), ["avatars", "repotown", "room"]);
  }
  assert.deepEqual(optionalModules('<script type="module" src="./room.js"></script> CracktroRoom.on(update)'), ["avatars", "room"]);
  assert.deepEqual(optionalModules("CracktroQuiz.slide({})"), ["avatars", "room", "quiz"]);
  for (const source of ["aw.developer({ id: 'd', x: 0, y: 0 })", "CracktroDeck.aw.crew({ groups })", "aw.who(p, 0)", '{ id: "m", mascot: "mona" }', "history({ events: [{ who: p }] })"])
    assert.deepEqual(engineFiles(source), [...CORE_ENGINE, ...["mona", "ducky", "waypoint", "tusk", "pip", "patch", "beacon", "howl"].map(m => `assets/avatars/${m}.jpg`)], source);
  assert.deepEqual(optionalModules("aw.agent({ engine: 'copilot' }) aw.avatarClip('c')"), []);
  assert.deepEqual(optionalModules("CracktroDeck.skins.github.slideTemplates.floatingMona({ title })"), ["github-skin"]);
  assert.deepEqual(optionalModules('fetch("assets/uas/synthetic-fan-out.jsonl")'), ["sim", "uas", "uas-demo"]);
  assert.deepEqual(optionalModules("", ["graph-demo"]), ["graph", "graph-demo"]);
  assert.deepEqual(engineFiles("", ["sim-demo"]), engineFiles("", ["pipeline"]));
  assert.throws(() => optionalModules("", ["nope"]), /unknown optional module nope/);
  assert.deepEqual(engineFiles(""), CORE_ENGINE);
  const layouts = CracktroViz.engines.map(name => `viz-${name}`);
  assert.deepEqual(new Set(ENGINE), new Set([...CORE_ENGINE, ...engineFiles("", ["sim", "pipeline", "agents", "dynamics", "monte-carlo", ...statistics, "pde1d", "variational", "physics2d", "kinetic", "3d", "cad", "voxels", "art-direction", "plot", "phase", ...layouts, "d3", "scenes", "shaders", "treemap", "diagram", "sketch", "measurements", "repotown", "graph", "ontology", "checkpoint", "room", "quiz", "avatars", "github-skin", "uas", "graph-demo", "uas-demo", "shader-demo", "relief-demo", "sim-demo"])]));
});

class TestElement extends EventTarget {
  constructor(tag, attrs = {}, children = []) {
    super();
    this.tag = tag;
    this.attrs = { ...attrs };
    this.dataset = {};
    this.style = {};
    this.children = children.flat(Infinity).filter(child => child != null);
    const classes = new Set((attrs.class || "").split(/\s+/).filter(Boolean));
    this.classList = {
      add: name => classes.add(name),
      contains: name => classes.has(name),
      toggle: (name, enabled) => (enabled ? classes.add(name) : classes.delete(name)),
    };
  }
  setAttribute(name, value) {
    this.attrs[name] = String(value);
  }
  getAttribute(name) {
    return this.attrs[name] === undefined ? undefined : String(this.attrs[name]);
  }
  append(...children) {
    this.children.push(...children);
  }
  descendants() {
    return this.children.flatMap(child => (child instanceof TestElement ? [child, ...child.descendants()] : []));
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  querySelectorAll(selector) {
    if (selector.startsWith(".")) return this.descendants().filter(child => child.classList.contains(selector.slice(1)));
    if (/^\w+$/.test(selector)) return this.descendants().filter(child => child.tag === selector);
    const equal = /^\[([\w-]+)="([^"]*)"\]$/.exec(selector);
    if (equal) return this.descendants().filter(child => child.getAttribute(equal[1]) === equal[2]);
    const attr = { "[data-step]": "data-step", "[data-lit]": "data-lit" }[selector];
    assert.ok(attr, selector);
    return this.descendants().filter(child => child.getAttribute(attr) !== undefined);
  }
  get textContent() {
    return this.children.map(child => (child instanceof TestElement ? child.textContent : String(child))).join("");
  }
  set textContent(value) {
    this.children = [String(value)];
  }
}

const reveal = runInNewContext(`${runtimeSource.slice(runtimeSource.indexOf("  const reveal ="), runtimeSource.indexOf("  // Show evidence:"))}\nreveal`);
const slideParts = new Function("h", `${runtimeSource.slice(runtimeSource.indexOf("  // Slide parts:"), runtimeSource.indexOf("  /** @param {HTMLElement} el @param {number} [n]"))} return { kbd, keys, head, card };`);

const starterWarnings = [];
function loadStarter(reducedMotion = false, testSound = {}) {
  let config;
  const node = options => Object.assign(new TestElement("g"), { options });
  const aw = { icons: { github: ["M0 0Z"] }, agent: node, developer: node, maintainer: node, box: node, crew: () => ({ el: new TestElement("div"), reset() {}, tick() {} }) };
  const evidence = cfg => Object.assign(new TestElement("button", { class: "cr-evb" }), { cfg });
  const api = { skins: BUILTIN_SKINS, synth: () => testSound, create: value => (config = value), reducedMotion: () => reducedMotion, aw, evidence,
    lazyEngine: () => ({ enter() {}, leave() {} }) };
  const modules = [];
  api.image = id => new TestElement("img", { id });
  api.slide = mod => modules.push(mod);
  const context = { window: { CracktroDeck: api, CracktroMeasurements }, CracktroDeck: api, CracktroPlot, document: {
    documentElement: new TestElement("html"), createElementNS: (_namespace, tag) => new TestElement(tag),
    querySelector: selector => selector === 'script[src$="/runtime.js"]' ? { src: "https://example.test/shared/runtime.js" } : null,
  }, URL, location: { href: "https://example.test/deck/" },
    AbortController, console: { warn: (...args) => starterWarnings.push(args) } };
  for (const [, source] of starterSlideFiles()) runInNewContext(source, context);
  runInNewContext(starterDeck("Test"), context);
  const h = (tag, attrs, ...children) => new TestElement(tag, attrs, children);
  const compare = (el, { sides, extra = [], onStep }) => reveal(el, sides.length + extra.length - 1, { onStep });
  const splitSlide = (content, visual) => h("section", { class: "slide" }, content, visual);
  const hbib = (ref, label = ref) => h("a", { "data-bibliography-refs": ref }, label);
  const services = { h, hbib, s: h, letters: text => text, resetIndex: () => {}, reveal, compare, splitSlide, preview: (el, role) => {
    el.setAttribute("data-cr-preview", role);
    return el;
  }, ...slideParts(h) };
  const kit = { ...services, ...config.kit(services) };
  return modules.map(mod => mod.build(kit));
}

test("the title preserves its snapshot and current reveal when live stars arrive or clear", () => {
  const title = loadStarter().find(slide => slide.id === "title");
  const metric = name => title.el.descendants().find(el => el.classList.contains(`ct-title-stars-${name}`));
  const snapshot = metric("snapshot"), stars = metric("live");
  const bundled = snapshot.textContent;
  assert.match(bundled, /^Snapshot: \d+ stars · \d{4}-\d{2}-\d{2} UTC$/);
  const asOf = "2026-12-17T01:00:00Z";
  title.onNext();
  title.liveData.render({ repo: "githubnext/other", count: 99 }, asOf);
  assert.equal(stars.textContent, "");
  title.liveData.render({ repo: "githubnext/cracktro", count: 1234 }, asOf);
  assert.equal(stars.textContent, "Live: 1,234 stars · 2026-12-17 UTC");
  assert.equal(snapshot.textContent, bundled);
  assert.equal(title.steps()[0], 1);
  title.liveData.reset();
  assert.equal(stars.textContent, "");
  assert.equal(snapshot.textContent, bundled);
});

test("new starter skins use non-grid patterns and keep text readable", () => {
  let config;
  runInNewContext(starterDeck("Themes"), {
    window: { CracktroDeck: { skins: BUILTIN_SKINS, synth: () => ({}), create: value => (config = value) } },
  });
  const rgb = hex => hex.match(/\w\w/g).map(value => parseInt(value, 16));
  const luminance = color => {
    const [r, g, b] = color.map(value => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (text, background) => (luminance(rgb(text)) + 0.05) / (luminance(background) + 0.05);
  const patterns = new Set();
  for (const name of ["blueprint", "ember", "hatch", "terminal", "studio", "graphite"]) {
    const skin = config.skins[name];
    assert.ok(skin?.title && skin.summary, `${name}: theme picker metadata`);
    assert.ok(["cross", "dots", "lines", "none"].includes(skin.dark.pattern), `${name}: supported non-grid pattern`);
    if (name !== "graphite") patterns.add(`${skin.dark.pattern}:${skin.dark.ang || 0}`);
    assert.equal(skin.band, undefined, `${name}: do not override light bands`);
    assert.equal(skin.light, undefined, `${name}: do not override light bands`);
    for (const theme of Object.values(config.themes)) {
      const dark = { ...theme, ...skin.dark };
      const palette = dark.pal.map(rgb);
      // Conservative upper bound: all four glow centres plus a major pattern mark.
      const alpha = dark.pattern === "none" ? 0 : dark.grid[4] * (dark.pattern === "dots" || dark.pattern === "cross" ? 2.5 : 1);
      const peak = dark.base.map((value, i) => Math.min(255,
        value + palette.reduce((sum, color) => sum + color[i] * 0.1 * dark.glow, 0) + dark.grid[i] * alpha));
      for (const background of [dark.base, ...(dark.glow ? palette : []), peak]) {
        assert.ok(contrast("e6edf3", background) >= 7, `${name}: body text >= 7:1 on ${background}`);
        assert.ok(contrast("8b949e", background) >= 4.5, `${name}: muted text >= 4.5:1 on ${background}`);
      }
    }
  }
  assert.equal(patterns.size, 5, "each new skin has a different pattern or orientation");
  const graphite = config.skins.graphite.dark;
  assert.ok(graphite.base.every(channel => channel === graphite.base[0]), "graphite uses a neutral grey canvas");
  assert.ok(contrast("8b949e", graphite.base) >= 4.5 && contrast("8b949e", graphite.base) < 4.6,
    "graphite stays close to the muted-text contrast threshold");
  assert.equal(graphite.glow, 0, "glows must not brighten the near-limit canvas");
  assert.ok(graphite.grid.slice(0, 3).every(channel => channel <= graphite.base[0]),
    "the pattern must not brighten the near-limit canvas");
});

test("aurora skin keeps text readable over its animated rainbow and stills under reduced motion", () => {
  let config;
  runInNewContext(starterDeck("Themes"), {
    window: { CracktroDeck: { skins: BUILTIN_SKINS, synth: () => ({}), create: value => (config = value) } },
  });
  const skin = config.skins.aurora;
  assert.ok(skin?.title && skin.summary, "theme picker metadata");
  assert.equal(skin.band.pattern, "none");
  const rgb = hex => hex.match(/\w\w/g).map(value => parseInt(value, 16));
  const luminance = color => {
    const [r, g, b] = color.map(value => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const block = selector => skin.css.match(new RegExp(`(?:^|\\n)\\s*${selector} \\{([^}]*)\\}`))[1];
  // The band canvas (flat base, no pattern or glow) sits over the gradient at --au-scrim opacity, so every visible
  // colour lies between a palette colour and the base: checking each pure palette colour bounds them all.
  for (const [selector, base, body, muted] of [["body", skin.dark.base, "e6edf3", "8b949e"], ["body\\.light", skin.light.base, "1f2328", "59636e"]]) {
    const vars = block(selector);
    const scrim = Number(vars.match(/--au-scrim: ([\d.]+)/)[1]);
    const palette = [...vars.matchAll(/--au-\d: #(\w{6})/g)].map(m => rgb(m[1]));
    assert.equal(palette.length, 8, `${selector}: eight rainbow stops`);
    for (const color of palette) {
      const seen = color.map((value, i) => value * (1 - scrim) + base[i] * scrim);
      assert.ok(contrast(rgb(body), seen) >= 7, `${selector}: body text >= 7:1 on ${seen}`);
      assert.ok(contrast(rgb(muted), seen) >= 4.5, `${selector}: muted text >= 4.5:1 on ${seen}`);
    }
  }
  assert.doesNotMatch(skin.css, /mix-blend-mode|saturate|brightness/, "blend modes and filters could push colours past the checked bounds");
  assert.match(skin.css, /@media \(prefers-reduced-motion: reduce\) \{ body::before, body::after \{ animation: none; \} \}/);
});

test("theme tutorial keeps the code sample compact as the skin catalogue grows", () => {
  const slide = loadStarter().find(slide => slide.id === "design-a-theme");
  const nodes = slide.el.descendants();
  const code = nodes.find(node => node.classList.contains("ct-th-code"));
  assert.ok(code.textContent.includes("projector"));
  assert.ok(code.children.length <= 12, "leave room for the theme picker beneath the code sample");
  const picker = nodes.find(node => node.classList.contains("ct-th-try"));
  for (const title of ["Blueprint", "Ember", "Hatch", "Terminal", "Studio", "Graphite"]) assert.ok(picker.textContent.includes(title), title);
});

test("starter captions are a two-host conversation, not a reading of the slide", () => {
  const slides = parseSlides(starterSlides("Test"));
  const norm = text => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (const slide of slides) {
    const said = slide.captions.map(norm);
    assert.ok(!said.includes(norm(slide.heading)), `${slide.id} reads its heading aloud`);
    for (const sentence of slide.summary.split(/(?<=[.!?])\s+/)) assert.ok(!said.includes(norm(sentence)), `${slide.id} reads its summary aloud`);
    assert.doesNotMatch(slide.captions.join(" "), /\b(?:Mona|Ducky)\b/, `${slide.id} names a mascot`);
    // the Builder (even turns) answers; a question belongs on a Host turn
    slide.captions.forEach((turn, i) => i % 2 && assert.ok(!turn.trim().endsWith("?"), `${slide.id} turn ${i + 1}: the Builder asks instead of answering`));
    const band = /^Band header \(([^)]+)\):/.exec(slide.summary)?.[1];
    if (band) assert.ok(slide.captions[0].startsWith(`Up next, the ${band} section.`), slide.id);
  }
  assert.equal(slides.at(-1).captions.at(-1), "Thanks for joining us, and happy building!");
});

test("starter omits scrolling wavy text and moving bars", () => {
  const slides = loadStarter();
  for (const slide of slides) {
    assert.ok(!slide.el.descendants().some(node => node.classList.contains("ct-scroll")), slide.id);
    assert.ok(!slide.el.descendants().some(node => node.classList.contains("ct-bars")), slide.id);
  }
  assert.doesNotMatch([starterDeck("Test"), ...starterSlideFiles().map(([, source]) => source)].join("\n"), /ct-scroll|ct-marq|ct-wave|ct-bars/);
});

test("show-evidence pins each flow node's evidence and steps from corner button to node, panel and Esc", () => {
  const slides = loadStarter();
  const slide = slides.find(item => item.id === "show-evidence");
  assert.equal(slide.evidence, undefined, "the slide-level evidence field is deprecated");
  const svg = slide.el.descendants().find(child => child.tag === "svg");
  const drawn = svg.descendants().map(node => node.options).filter(Boolean);
  assert.equal(drawn.length, 3);
  const pin = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/[0-9a-f]{40}\/[^#?\s]+\?plain=1#L(\d+)-L(\d+)$/;
  for (const { evidence: ev } of drawn) {
    assert.ok(ev, "every node carries evidence");
    const [, a, b] = pin.exec(ev.href) || [];
    assert.deepEqual([Number(a), Number(b)], [ev.first, ev.first + ev.lines.length - 1], ev.title);
    assert.ok(ev.lines.length >= 3 && ev.lines.length <= 10, ev.title);
    assert.ok(ev.mark.length && ev.mark.every(n => n >= ev.first && n < ev.first + ev.lines.length), ev.title);
  }
  // the peak's panel replica shows the agent's own excerpt, marked lines included
  const agent = drawn[1].evidence;
  const marks = slide.el.descendants().filter(child => child.tag === "mark").map(child => child.textContent);
  assert.deepEqual(marks, Array.from(agent.mark, n => `${n}▶${agent.lines[n - agent.first]}`));
  assert.deepEqual(Array.from(slide.steps()), [0, 3]);
  const board = slide.el.descendants().find(node => node.classList.contains("ct-ev"));
  assert.match(board.getAttribute("aria-label"), /Three claims/);
  slide.onNext();
  assert.match(board.getAttribute("aria-label"), /proof moves onto the agent/);
  slide.still();
  assert.match(board.getAttribute("aria-label"), /Esc closes the panel/);
  slide.onPrev();
  assert.match(board.getAttribute("aria-label"), /Lines 9, 10, 11 are highlighted/);
});

function entrance(slide) {
  const { graph, tracks, stillMs } = graphDocuments(slide.graph);
  return {
    stillMs,
    at(ms) {
      const { slots, values } = evaluateAt(graph, tracks, ms / 1000);
      return Object.fromEntries(slots.map(({ prop, slot }) => [prop, values[slot]]));
    },
  };
}

test("both citation examples link the paper separately from the inline code marker", () => {
  const slides = loadStarter();
  for (const id of ["citation-research", "citation-software"]) {
    const nodes = slides.find(slide => slide.id === id).el.descendants();
    const links = nodes.filter(node => node.tag === "a");
    assert.deepEqual(links.map(link => link.attrs["data-bibliography-refs"]), ["alce"]);
  }
});

test("citation entrance traces the fields in order and exports the complete prompt", () => {
  const { at, stillMs } = entrance(loadStarter().find(slide => slide.id === "citation-research"));
  assert.equal(stillMs, 2650);
  const mid = at(1325);
  assert.equal(mid["--ct-rise"], 1);
  assert.equal(mid["--citation-stat"], 1);
  assert.equal(mid["--citation-field"], 1);
  assert.ok(mid["--citation-scope"] > .5 && mid["--citation-scope"] < 1);
  assert.equal(mid["--citation-page"], 0);
  assert.equal(mid["--citation-prompt"], 0);
  assert.ok(Object.values(at(stillMs)).every(value => value === 1));
  assert.deepEqual(at(1325), mid);
});

test("animation graph example drives multiple host properties and reproduces its still frame", () => {
  const slide = loadStarter().find(item => item.id === "feature-animation-graph");
  const { graph, tracks, stillMs } = graphDocuments(slide.graph);
  const at = ms => {
    const { slots, values } = evaluateAt(graph, tracks, ms / 1000);
    assert.ok(slots.every(slot => slot.id === 0));
    return Object.fromEntries(slots.map(({ prop, slot }) => [prop, values[slot]]));
  };
  assert.deepEqual(at(250), { "--angle": 22.5, "--width": 54, "--range": 62, "--pulse": .5 });
  assert.deepEqual(at(slide.graph.cycleMs), { "--angle": 360, "--width": 36, "--range": 48, "--pulse": 1 });
  assert.deepEqual(at(stillMs), { "--angle": 45, "--width": 72, "--range": 76, "--pulse": 1 });
});

test("orbital loom routes match the live graph and its diagram and sculpture share a score", () => {
  const slide = loadStarter().find(item => item.id === "feature-orbital-loom");
  assert.equal(slide.graph.soundtrack.sphere.bind.gain.source, "--form");
  assert.equal(slide.graph.soundtrack.galaxy.bind.gain.source, "--form");
  const { graph, tracks, stillMs } = graphDocuments(slide.graph);
  const spec = JSON.parse(readFileSync(new URL("./graph/feature-orbital-loom.json", import.meta.url)));
  const edges = Object.entries(graph.operators).flatMap(([id, node]) =>
    Array.from(node.inputs?.layers ?? [], child => [child, id]));
  assert.deepEqual(spec.edges, edges);
  assert.deepEqual(spec.nodes.map(n => n.id).sort(), Object.keys(graph.operators).sort());
  const sample = ms => {
    const { slots, values } = evaluateAt(graph, tracks, ms / 1000);
    const host = Object.fromEntries(slots.filter(s => s.id === 0).map(s => [s.prop, values[s.slot]]));
    const points = slots.filter(s => s.prop === "--x").map(s => values[s.slot]);
    return { host, points };
  };
  const start = sample(0), burst = sample(3250), knot = sample(stillMs), galaxy = sample(9000);
  assert.equal(start.points.length, 544);
  assert.equal(start.host["--form"], 0);
  assert.equal(burst.host["--flow"], .25);
  assert.equal(burst.host["--beat"], .5);
  assert.ok(burst.host["--burst"] > 0);
  assert.equal(knot.host["--form"], 1);
  assert.equal(galaxy.host["--form"], 2);
  assert.notDeepEqual(knot.points, galaxy.points);
});

test("Cracktro3D separates 27 cubes in lockstep with the accessible description", () => {
  const slide = loadStarter(true).find(item => item.id === "feature-cracktro3d");
  const { graph, tracks } = graphDocuments(slide.graph);
  const { options, ...spec } = slide.graph.scene3D;
  const scene = new Scene(spec);
  const figure = slide.el.descendants().find(node => node.attrs.role === "img");
  const sample = () => {
    const { slots, values } = evaluateAt(graph, tracks, slide.graph.stepMs / 1000, { steps: Array(slide.steps()[0]).fill(0) });
    scene.sample(16 / 9, { values: Object.fromEntries(slots.map(s => [s.prop, values[s.slot]])) }, undefined, options.update);
    return [0, 1, 2].map(i => scene.nodes.get(`cube${i}-4`).world[13]);
  };
  assert.equal([...scene.nodes].filter(([id, node]) => id.startsWith("cube") && node.geometry).length, 27);
  assert.equal(new Set(sample()).size, 1);
  slide.onNext();
  const tilted = sample();
  assert.ok(tilted[0] < tilted[1] && tilted[1] < tilted[2]);
  slide.onNext();
  const separated = sample();
  assert.ok(separated[0] > tilted[0] && separated[2] < tilted[2]);
  assert.match(figure.attrs["aria-label"], /27 cubes/);
  slide.onPrev();
  assert.deepEqual(sample(), tilted);
  assert.match(figure.attrs["aria-label"], /Tilt/);
  slide.still();
  assert.deepEqual(sample(), separated);
});

test("chart bars share a staggered entrance with the heading without advancing the story", () => {
  const slide = loadStarter().find(item => item.id === "feature-data-story");
  const { at, stillMs } = entrance(slide);
  slide.enter(1);
  const mid = at(325);
  assert.ok(mid["--ct-rise"] > 0);
  assert.ok(mid["--bar-0"] > .5 && mid["--bar-0"] < 1);
  assert.ok(mid["--bar-0"] > mid["--bar-1"]);
  assert.equal(mid["--bar-7"], 0);
  assert.equal(stillMs, 1035);
  assert.equal(at(stillMs)["--bar-7"], 1);
  assert.equal(slide.steps()[0], 0);
});

test("reduced motion shows citation and data-story content without a worker entrance", () => {
  const slides = loadStarter(true);
  for (const id of ["citation-research", "feature-data-story"]) {
    const slide = slides.find(item => item.id === id);
    assert.equal(slide.graph, undefined);
    assert.equal(slide.el.classList.contains("ct-heading-loop"), false);
  }
});

test("starter chart builds an honest, accessible data story", () => {
  const slide = loadStarter().find(item => item.id === "feature-data-story");
  const nodes = slide.el.descendants();
  const chart = nodes.find(node => node.classList.contains("ct-chart"));
  const bars = nodes.filter(node => node.classList.contains("ct-chart-bar"));
  assert.ok(chart.getAttribute("data-cr-chart") !== undefined);
  assert.deepEqual(
    chart.descendants().filter(node => node.getAttribute("data-cr-chart-mark") !== undefined),
    bars.map(bar => bar.querySelector("i"))
  );
  const lines = nodes.filter(node => node.classList.contains("ct-chart-line"));
  assert.deepEqual(lines.map(line => line.attrs.style.bottom), ["50%", "34.375%"]);
  assert.equal(bars.at(-1).attrs["--h"], "87.5%");
  const metrics = nodes.filter(node => node.classList.contains("ct-data-metric"));
  const states = () => metrics.map(node =>
    ["future", "current", "previous"].filter(state => node.classList.contains(`cr-reveal-${state}`)));
  assert.deepEqual(
    bars.map(bar => Number(bar.textContent)),
    [3, 4, 5, 5, 6, 7, 8, 14]
  );
  slide.enter(1);
  assert.match(chart.getAttribute("aria-label"), /Illustrative.*zero to 16/);
  assert.ok(lines.every(line => line.classList.contains("cr-reveal-future")));
  assert.deepEqual(states(), [["current"], ["future"], ["future"], ["future"]]);
  slide.onNext();
  assert.match(chart.getAttribute("aria-label"), /fictional reference is 8 minutes/);
  assert.ok(lines[0].classList.contains("cr-reveal-current"));
  assert.deepEqual(states(), [["previous"], ["current"], ["future"], ["future"]]);
  slide.onNext();
  assert.match(chart.getAttribute("aria-label"), /median is 5\.5 minutes/);
  slide.onNext();
  assert.match(chart.getAttribute("aria-label"), /14 minutes, 6 above/);
  assert.ok(bars[7].classList.contains("focus"));
  assert.equal(slide.onNext(), false);
  slide.onPrev();
  assert.ok(!bars[7].classList.contains("focus"));
  assert.deepEqual(states(), [["previous"], ["previous"], ["current"], ["future"]]);
  slide.enter(1);
  assert.deepEqual(states(), [["current"], ["future"], ["future"], ["future"]]);

});

test("starter slides keep their in-slide steps under reduced motion", () => {
  const ids = ["anatomy-of-a-slide", "data-driven-augmentation", "design-a-theme", "feature-data-story", "feature-shaders", "feature-sound-and-skins", "feature-stage", "feature-tooltips", "feature-visual-concepts", "how-the-voice-works", "prompt-a-data-story", "prompt-the-skill", "runtime-slide-parts", "show-evidence", "sound-is-data"];
  const stepped = loadStarter(true).filter(slide => ids.includes(slide.id));
  assert.equal(stepped.length, ids.length);
  for (const slide of stepped) {
    slide.enter(1);
    const [, last] = slide.steps();
    assert.deepEqual(Array.from(slide.steps()), [0, last], `${slide.id} enters forward at its first step`);
    slide.enter(-1);
    assert.deepEqual(Array.from(slide.steps()), [last, last], `${slide.id} enters backward at its last step`);
  }
});

test("starter factory burst refuses six runs on one factory, accepts all nine when split, and keeps its SVG fallback", async () => {
  starterWarnings.length = 0;
  const slide = loadStarter(true).find(item => item.id === "feature-shaders");
  const nodes = slide.el.descendants();
  const tiles = nodes.filter(node => node.getAttribute("class") === "ct-sh-unit");
  const lanes = nodes.find(node => node.getAttribute("class") === "ct-sh-lanes");
  const labels = nodes.filter(node => node.tag === "small");
  const row = r => tiles.slice(r * 9, r * 9 + 9).map(tile => tile.dataset.state);
  const ready = Array(9).fill("ready");
  slide.enter(1);
  assert.deepEqual([row(0), row(1)], [ready, ready]);
  assert.match(lanes.getAttribute("aria-label"), /none sent yet/);
  // Reduced motion: each press shows that lane's drained board.
  assert.equal(slide.onNext(), true);
  assert.deepEqual(row(0), [...Array(3).fill("finished"), ...Array(6).fill("refused")]);
  assert.deepEqual(row(1), ready);
  assert.equal(labels[0].textContent, "3 finished in 12 h · 6 refused");
  assert.equal(slide.onNext(), true);
  assert.deepEqual(row(1), Array(9).fill("finished"));
  assert.equal(labels[1].textContent, "9 finished in 12 h · 0 refused");
  assert.match(lanes.getAttribute("aria-label"), /all 9 accepted/);
  assert.equal(slide.onPrev(), true);
  assert.deepEqual(row(1), ready);
  await slide.still();
  assert.deepEqual([row(0).filter(state => state === "refused").length, row(1).filter(state => state === "finished").length], [6, 9]);
  // Without a shader module (as without WebGL) the slide only warns; the SVG board stays complete.
  slide.leave();
  assert.ok(starterWarnings.every(([message]) => /Factory burst shader unavailable/.test(message)));
});

test("starter layered checks add one layer per step before the packet and still frame", () => {
  const slide = loadStarter().find(item => item.id === "feature-stage");
  const svg = slide.el.descendants().find(node => node.getAttribute("class") === "ct-ly-svg");
  slide.enter(1);
  const seen = [svg.getAttribute("aria-label")];
  while (slide.onNext()) seen.push(svg.getAttribute("aria-label"));
  assert.equal(seen.length, 6);
  ["Input checks", "token limit", "Output review", "each of the three layers lights", "motion off"].forEach((text, i) => {
    assert.doesNotMatch(seen[i], new RegExp(text));
    assert.match(seen[i + 1], new RegExp(text));
  });
  const packet = svg.descendants().find(node => node.getAttribute("data-step") === "4").children[0];
  assert.equal(packet.tag, "circle");
  assert.ok(packet.classList.contains("packet"));
  assert.equal(parseSlides(starterSlides("Talk")).find(item => item.id === "feature-stage").visualization.status, "classified");
});

test("starter agent loop takes two laps before the answer and keeps its beats under reduced motion", () => {
  const slide = loadStarter().find(item => item.id === "feature-interaction");
  const svg = slide.el.descendants().find(node => node.getAttribute("class")?.startsWith("ct-il-svg"));
  slide.enter(1);
  assert.ok(svg.classList.contains("snap"), "entering does not replay the lap marker");
  const seen = [svg.getAttribute("aria-label")];
  while (slide.onNext()) seen.push(svg.getAttribute("aria-label"));
  assert.equal(seen.length, 6);
  assert.ok(!svg.classList.contains("snap"), "stepping animates the lap marker");
  assert.match(seen[0], /Laps: 0/);
  assert.match(seen[1], /Lap 1/);
  assert.match(seen[2], /goes round the loop again instead of answering/);
  assert.match(seen[3], /Lap 2/);
  assert.match(seen[4], /after two laps the agent leaves the loop/);
  assert.ok(slide.onPrev());
  assert.equal(svg.getAttribute("aria-label"), seen[4]);
  assert.equal(parseSlides(starterSlides("Talk")).find(item => item.id === "feature-interaction").visualization.status, "classified");
  const still = loadStarter(true).find(item => item.id === "feature-interaction");
  still.enter(1);
  assert.equal(still.el.dataset.step, "0");
});

test("starter visualization demo morphs one dataset through three recorded concepts", () => {
  const slide = loadStarter().find(item => item.id === "feature-visual-concepts");
  const nodes = slide.el.descendants();
  const view = nodes.find(node => node.classList.contains("ct-vz"));
  const units = nodes.filter(node => node.classList.contains("ct-vz-u"));
  assert.equal(units.at(-1).attrs["--dx"], "801.5px");
  assert.equal(nodes.find(node => node.classList.contains("rule")).attrs.style.left, "355.625px");
  assert.equal(nodes.find(node => node.classList.contains("gap")).attrs.style.width, "286.5px");
  assert.equal(units.length, 52, "one unit per minute of the eight runs");
  assert.equal(units.filter(node => node.classList.contains("hot")).length, 14);
  slide.enter(1);
  const seen = [[view.getAttribute("data-view"), view.getAttribute("aria-label")]];
  while (slide.onNext()) seen.push([view.getAttribute("data-view"), view.getAttribute("aria-label")]);
  assert.deepEqual(
    seen.map(([v]) => v),
    ["bar", "dot", "unit", "unit"]
  );
  assert.match(seen[1][1], /strip plot.*six minutes past the next/);
  assert.match(seen[2][1], /52 squares.*27% of all run time/);
  const record = parseSlides(starterSlides("Talk")).find(item => item.id === "feature-visual-concepts").visualization;
  assert.equal(record.status, "classified");
  assert.deepEqual(record.techniques, ["bar-chart", "strip-plot", "unit-chart"]);
  for (const technique of record.techniques) assert.match(slide.el.textContent, new RegExp(technique));
});

test("starter data slide redraws only the edited row's card and holds a measured row until it has provenance", () => {
  const slide = loadStarter().find(item => item.id === "data-driven-augmentation");
  const nodes = slide.el.descendants();
  const slots = nodes.filter(node => node.classList.contains("ct-dd-slot"));
  const drawn = () => slots.map(slot => slot.classList.contains("drawn"));
  const shown = text => nodes.some(node => node.classList.contains("ct-dd-x") && node.classList.contains("cr-reveal-lit") && node.textContent.includes(text));
  slide.enter(1);
  assert.deepEqual(drawn(), [false, false, false, false]);
  slide.onNext();
  assert.deepEqual(drawn(), [true, true, true, false]);
  slide.onNext();
  assert.deepEqual(
    slots.map(slot => slot.classList.contains("dim")),
    [true, false, true, true]
  );
  assert.ok(shown("redrawn") && shown("auto-advance; Esc stops"));
  slide.onNext();
  assert.ok(!slots[3].classList.contains("gone") && !slots[3].classList.contains("drawn"));
  assert.ok(shown("held by check") && shown("refresh guide"));
  slide.onNext();
  assert.deepEqual(drawn(), [true, true, true, true]);
  assert.ok(shown("gh run list") && !shown("held by check"));
  slide.onPrev();
  assert.ok(!slots[3].classList.contains("drawn"));
});

test("the median slider keeps range keys local without trapping focus or cancelling native input", () => {
  const slide = loadStarter().find(item => item.id === "data-driven-augmentation");
  const slider = slide.el.querySelector("input");
  for (const key of ["End", "Home", "ArrowRight", "Tab", "Escape"]) {
    const event = Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { key });
    slider.dispatchEvent(event);
    assert.equal(event.cancelBubble, key !== "Tab" && key !== "Escape", key);
    assert.equal(event.defaultPrevented, false, key);
  }
});

test("starter anatomy slide lights each half, then renames it in both while the id stays lit", () => {
  const slide = loadStarter().find(item => item.id === "anatomy-of-a-slide");
  const nodes = slide.el.descendants();
  const lit = () => nodes.filter(node => node.classList.contains("cr-reveal-lit")).map(node => node.textContent);
  slide.enter(1);
  assert.deepEqual(lit(), []);
  slide.onNext();
  assert.ok(lit().some(text => text.includes('group: "build"')));
  assert.ok(!lit().some(text => text.includes("#### Summary") || text.includes("One sentence")));
  slide.onNext();
  assert.ok(lit().some(text => text.includes("One sentence")));
  assert.ok(!lit().some(text => text.includes("group:")));
  slide.onNext();
  assert.equal(slide.el.dataset.step, "3");
  assert.ok(lit().some(text => text.includes('id: "anatomy-of-a-slide"')));
  assert.ok(lit().some(text => text === "{#anatomy-of-a-slide}"));
  assert.ok(lit().some(text => text.startsWith("talk/#anatomy-of-a-slide")));
  slide.onPrev();
  assert.ok(!lit().some(text => text.includes("id:")));
  while (slide.onNext());
  assert.equal(slide.el.dataset.step, "4");
  assert.deepEqual(lit(), []);
});

test("sound demo reopens its cue window before playing a reveal", () => {
  const calls = [];
  const sound = {
    muted: false,
    touch: () => calls.push("touch"),
    chime: () => calls.push("chime"),
    chord: () => calls.push("chord"),
    sweep: () => calls.push("sweep"),
  };
  const slide = loadStarter(false, sound).find(item => item.id === "sound-is-data");
  slide.enter(1);
  assert.equal(slide.onNext(), true);
  assert.deepEqual(calls, ["touch", "chime"]);
});

test("--modular splits minimal and light skeletons into deck/<id>.js modules", t => {
  for (const [name, flags, expectedScheme] of [
    ["minimal", ["--minimal", "--modular"], "auto"],
    ["light", ["--scheme", "light", "--modular"], "light"],
  ]) {
    const dir = fixture(t);
    const out = spawnSync("node", [SCAFFOLD, "--dir", "talk", "--title", `Modular ${name}`, ...flags], { cwd: dir, encoding: "utf8" });
    assert.equal(out.status, 0, out.stderr);
    assert.equal(out.stderr, "");
    const files = readdirSync(join(dir, "talk/deck")).sort();
    assert.deepEqual(files, ["first-idea.js", "next-step.js", "title.js"]);
    const html = readFileSync(join(dir, "talk/index.html"), "utf8");
    const slideSrcs = [...html.matchAll(/<script type="module" src="(\.\/deck\/[^"]+)"><\/script>/g)].map(m => m[1]);
    assert.deepEqual(slideSrcs, ["./deck/title.js", "./deck/first-idea.js", "./deck/next-step.js"]);
    assert.deepEqual(unloadedSlides(html, ["title", "first-idea", "next-step"]), []);

    let config;
    const modules = [];
    const context = {
      window: {
        CracktroDeck: {
          skins: BUILTIN_SKINS,
          slide: mod => modules.push(mod),
          create: value => (config = value),
        },
      },
    };
    for (const file of ["title.js", "first-idea.js", "next-step.js"]) {
      runInNewContext(readFileSync(join(dir, "talk/deck", file), "utf8"), context);
    }
    runInNewContext(readFileSync(join(dir, "talk/deck.js"), "utf8"), context);
    assert.equal(config.scheme, expectedScheme);
    assert.equal(config.slides, undefined);
    const h = (tag, attrs, ...children) => new TestElement(tag, attrs, children);
    const kit = { h, ...config.kit({ h }) };
    const built = modules.map(mod => ({ id: mod.id, scope: mod.scope, ...mod.build(kit) }));
    assert.deepEqual(built.map(s => s.id), ["title", "first-idea", "next-step"]);
    assert.ok(built.every(s => s.scope === true));
    assert.equal(built[0].el.textContent, `Modular ${name}Your audience. Your story.`);
  }
  assert.equal(modularStarterSlideFiles().length, 3);
  assert.equal(modularStarterDeck("Tutorial", false, "auto"), starterDeck("Tutorial", false, "auto"));
});

test("ontology staging and preview use the pinned local graph assets", async t => {
  const root = fixture(t), dir = join(root, "talk"), url = "https://example.org/talk/";
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), `---\ndeck: talk\nontology: on\nurl: ${url}\n---\n`);
  execFileSync(process.execPath, [SCAFFOLD, "--minimal", "--title", "Concepts"], { cwd: root });
  assert.ok(!existsSync(join(dir, "graph.js")));
  const approved = { reviewed: true, publish: true };
  writeFileSync(join(root, ".github/cracktro-ontology.json"), JSON.stringify({
    ...approved, version: 1, nodes: [{ ...approved, id: "x", label: "Example", type: "Case" }], edges: [],
  }));
  assert.equal(ontologyPin.version, MSAGL_VERSION);
  const { stagedDeck, html } = await stageDeck({ root, dir, slidesFile: join(dir, "slides.md"), stageDir: "out", pageUrl: url });
  for (const asset of ["ontology.js", "graph.js", "msagl.js", "msagl-LICENSE.txt"])
    assert.deepEqual(readFileSync(join(stagedDeck, asset)), readFileSync(join(ENGINE_DIR, asset)));
  assert.match(html, /<template id="cracktro-ontology">/);
  assert.doesNotMatch(readFileSync(join(dir, "index.html"), "utf8"), /cracktro-ontology/);
  assert.ok(!existsSync(join(stagedDeck, "cracktro-ontology.json")));
  execFileSync(process.execPath, [SCAFFOLD, "--reading"], { cwd: root, stdio: "pipe" });
  assert.match(readFileSync(join(dir, "index.html"), "utf8"), /<template id="cracktro-ontology">/);
  checkOntologyAssets(dir);
  writeFileSync(join(stagedDeck, "msagl.js"), "modified");
  assert.throws(() => checkOntologyAssets(stagedDeck), /unexpected MSAGL pin/);
});

test("checkpoints: on ships the room client and lazy quiz; off removes the generated page tags", async t => {
  const root = fixture(t), dir = join(root, "talk"), url = "https://example.org/talk/";
  mkdirSync(join(root, ".github"));
  const layout = mode => writeFileSync(join(root, LAYOUT), `---\ndeck: talk\nontology: on\ncheckpoints: ${mode}\nurl: ${url}\n---\n`);
  layout("on");
  execFileSync(process.execPath, [SCAFFOLD, "--minimal", "--title", "Concepts"], { cwd: root });
  const source = readFileSync(join(dir, "index.html"), "utf8");
  assert.match(source, /<meta name="cracktro-checkpoints" content="on">/);
  assert.match(source, /runtime\.js"><\/script>\s*<script type="module" data-cracktro-checkpoint-room src="\.\/room\.js">/);
  assert.doesNotMatch(source, /<script[^>]+src="\.\/quiz\.js"/);
  assert.deepEqual(readFileSync(join(dir, "checkpoint.js")), readFileSync(join(ENGINE_DIR, "checkpoint.js")));
  const { stagedDeck, html } = await stageDeck({ root, dir, slidesFile: join(dir, "slides.md"), stageDir: "out" });
  assert.match(html, /<meta name="cracktro-checkpoints" content="on">/);
  for (const file of ["checkpoint.js", "quiz.js", "room.js"]) assert.ok(existsSync(join(stagedDeck, file)), file);
  layout("off");
  execFileSync(process.execPath, [SCAFFOLD], { cwd: root });
  assert.doesNotMatch(readFileSync(join(dir, "index.html"), "utf8"), /cracktro-checkpoints|data-cracktro-checkpoint-room/);
  assert.ok(optionalModules('<meta name="cracktro-checkpoints" content="on">').includes("checkpoint"));
  assert.ok(!optionalModules('<meta name="cracktro-checkpoints" content="off">').includes("checkpoint"));
});

test("--stage publishes cited records without the authoring registry, provenance or agent-only Markdown", async t => {
  const root = fixture(t);
  const dir = join(root, "talk");
  const url = "https://example.org/talk/";
  mkdirSync(join(root, ".github"), { recursive: true });
  writeFileSync(join(root, LAYOUT), `---\ndeck: talk\nserve: .\nurl: ${url}\n---\n`);
  execFileSync(process.execPath, [SCAFFOLD, "--title", "Sources"], { cwd: root });
  const slidesFile = join(dir, "slides.md");
  const source = join(dir, "slides/citation-research.md");
  writeFileSync(source, readFileSync(source, "utf8") + "\n#### Evidence\n\ndocs: local-review.md\n");
  mkdirSync(join(dir, "references-provenance"));
  writeFileSync(join(dir, "references-provenance/alce.json"), "{}");
  const { stagedDeck } = await stageDeck({ root, dir, slidesFile, stageDir: "out", pageUrl: url });
  for (const file of ["slides.md", "slides/citation-research.md", "references", "references-provenance"])
    assert.equal(existsSync(join(stagedDeck, file)), false, file);
  const captions = readFileSync(join(stagedDeck, "captions.js"), "utf8");
  assert.doesNotMatch(captions, /local-review/);
  assert.match(captions, /10\.18653/);
  assert.equal(JSON.parse(readFileSync(join(stagedDeck, "bibliography.csl.json"), "utf8")).length, 2);
});

test("--stage --offline builds a standalone cited deck with fragment links and no source edits", t => {
  const root = fixture(t), dir = join(root, "talk");
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), "---\ndeck: talk\nserve: .\nstories: talk/research/sample.json\n---\n");
  execFileSync(process.execPath, [SCAFFOLD, "--minimal", "--title", "Local"], { cwd: root });
  mkdirSync(join(dir, "references"));
  writeFileSync(join(dir, "references/paper.json"), JSON.stringify({
    id: "paper", type: "article", title: "Study", URL: "https://example.org/paper",
  }));
  const slide = join(dir, "slides/first-idea.md");
  writeFileSync(slide, readFileSync(slide, "utf8") + "\n#### Bibliography\n\n- ref: paper\n  role: supporting\n  locator: Table IV\n");
  mkdirSync(join(dir, "stories"));
  writeFileSync(join(dir, "stories/deck.json"), "{}");
  mkdirSync(join(dir, "research"));
  writeFileSync(join(dir, "research/sample.json"), "{}");
  writeFileSync(join(dir, "research/deck.json"), "{}");
  writeFileSync(join(dir, "research/figure.svg"), "<svg/>");
  writeFileSync(join(dir, "slides/old.md"), "Unlisted retired slide with unpublished evidence and rank data.");
  writeFileSync(join(dir, "slides/diagram.svg"), "<svg/>");
  writeFileSync(join(dir, "captions.js"), "// stale");
  const index = readFileSync(join(dir, "index.html"), "utf8");
  const stage = (...args) => spawnSync(process.execPath, [SCAFFOLD, "--stage", "out", ...args], { cwd: root, encoding: "utf8" });
  assert.match(stage().stderr, /provide an absolute HTTP/);
  const result = stage("--offline");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`staged ${join("out", "talk")}/`));
  const out = join(root, "out/talk");
  const html = readFileSync(join(out, "index.html"), "utf8");
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld.url, "");
  assert.deepEqual(ld.hasPart.map(part => part.url), loadSlides(join(dir, "slides.md")).map(slide => `#${slide.id}`));
  assert.doesNotMatch(html, /rel="canonical"/);
  assert.match(readFileSync(join(out, "captions.js"), "utf8"), /Table IV/);
  assert.equal(JSON.parse(readFileSync(join(out, "bibliography.csl.json"), "utf8"))[0].id, "paper");
  for (const file of ["runtime.js", "worker/runtime.js", "fonts/MonaSansVF.woff2", "deck/first-idea.js"])
    assert.ok(existsSync(join(out, file)), file);
  for (const file of ["stories", "slides.md", "slides/first-idea.md", "references"])
    assert.ok(!existsSync(join(out, file)), file);
  for (const file of ["slides/old.md", "research/sample.json", "research/deck.json"])
    assert.ok(!existsSync(join(out, file)), file);
  for (const file of ["slides/diagram.svg", "research/figure.svg"])
    assert.ok(existsSync(join(out, file)), file);
  assert.ok(existsSync(join(out, "README.md")), "unrelated deck Markdown is retained");
  assert.equal(readFileSync(join(dir, "index.html"), "utf8"), index);
  assert.equal(readFileSync(join(dir, "captions.js"), "utf8"), "// stale");
  assert.match(stage("--offline").stderr, /staging path already exists/);
});

test("--offline requires a fresh in-root stage and rejects hosted URLs and invalid hooks", t => {
  const root = fixture(t);
  const run = (...args) => spawnSync(process.execPath, [SCAFFOLD, "--dir", "talk", ...args], { cwd: root, encoding: "utf8" });
  const created = run("--minimal", "--title", "Local");
  assert.equal(created.status, 0, created.stderr);
  const reject = (args, error) => {
    const result = run("--offline", ...args);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, error);
    assert.ok(!existsSync(join(root, "out")));
  };
  const url = "https://example.org/talk/";
  reject([], /requires --stage/);
  reject(["--stage", join(tmpdir(), "outside-deck")], /inside the repository/);
  reject(["--stage", "talk/out"], /outside the source deck/);
  const stage = ["--stage", "out"];
  for (const flag of ["--site", "--page-url", "--base"]) reject([...stage, flag, url], /offline.*URL/);
  const file = join(root, "talk/index.html");
  const index = readFileSync(file, "utf8");
  writeFileSync(file, index.replace("@slide-index-begin", ""));
  reject(stage, /@slide-index-begin/);
  writeFileSync(file, index.replace(/"url":\s*""/, `"url":"${url}"`));
  reject(stage, /JSON-LD url.*does not match/);
  writeFileSync(file, index.replace("</head>", `<link href="${url}" rel="canonical"></head>`));
  reject(stage, /canonical URL/);
  writeFileSync(file, index);
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, LAYOUT), `---\ndeck: talk\nserve: .\nurl: ${url}\n---\n`);
  reject(stage, /offline.*URL/);
});

test("--stage leaves the output path available for retry after missing index hooks", t => {
  const dir = fixture(t);
  const url = "https://example.org/talk/";
  execFileSync("node", [SCAFFOLD, "--dir", "talk", "--minimal"], { cwd: dir });
  const index = join(dir, "talk/index.html");
  const stage = () => spawnSync("node", [SCAFFOLD, "--dir", "talk", "--page-url", url, "--stage", "dist"], { cwd: dir, encoding: "utf8" });
  writeFileSync(index, "<html><head></head></html>");
  const failed = stage();
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /exactly one PresentationDigitalDocument/);
  assert.equal(existsSync(join(dir, "dist")), false);

  writeFileSync(index, `<script type="application/ld+json">{"@type":"PresentationDigitalDocument","url":"${url}"}</script>
<!--
@slide-index-begin
@slide-index-end
-->`);
  const retry = stage();
  assert.equal(retry.status, 0, retry.stderr);
  assert.match(readFileSync(join(dir, "dist/talk/index.html"), "utf8"), /"hasPart"/);
});

test("--stage publishes a deck whose layout serve is the deck itself at the staging root", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"), { recursive: true });
  const url = "https://example.github.io/project/";
  writeFileSync(join(dir, LAYOUT), `---\ndeck: cracktro\nserve: cracktro\nurl: ${url}\n---\n`);
  execFileSync("node", [SCAFFOLD, "--minimal", "--title", "Root Talk"], { cwd: dir, encoding: "utf8" });

  const res = spawnSync("node", [SCAFFOLD, "--stage", "_site"], { cwd: dir, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /staged _site\//);
  const html = readFileSync(join(dir, "_site/index.html"), "utf8");
  assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).url, url);
  assert.ok(existsSync(join(dir, "_site/runtime.js")));
  assert.ok(existsSync(join(dir, "_site/captions.js")));
  assert.ok(!existsSync(join(dir, "_site/cracktro")));
});

test("@browser --stage --thumbnails enriches standalone reading and captions without editing sources", async t => {
  const { preflightBrowser } = await import("./verify/preflight.mjs");
  const browser = await preflightBrowser();
  if (!browser.ok) return t.skip(browser.error);
  const root = fixture(t);
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--dir", "talk", ...args], { cwd: root });
  run("--minimal", "--title", "Staged visuals");
  const index = join(root, "talk/index.html");
  writeFileSync(index, readFileSync(index, "utf8").replace('src="./captions.js"', 'src="./reading.js"'));
  run("--stage", "site", "--page", "/", "--offline", "--thumbnails");
  const data = name => JSON.parse(readFileSync(join(root, "site", name), "utf8").match(/= (\{[\s\S]*\});/)[1]);
  const reading = data("reading.js");
  const { preview } = reading.title;
  assert.deepEqual(preview.thumbnail, data("captions.js").reading.title.preview.thumbnail);
  assert.ok(existsSync(join(root, "site", preview.thumbnail[0].src)));
  assert.match(reading["first-idea"].search.body, /Replace this with the first point/);
  assert.match(reading["first-idea"].search.notes, /What: Your first idea\./);
  assert.ok(!existsSync(join(root, "talk/thumbnails")));
});

test("scaffold syncs a changed layout URL into existing talk-page JSON-LD before publishing", async t => {
  const root = fixture(t), dir = join(root, "talk");
  const localUrl = "http://localhost:8000/cracktro/";
  const pagesUrl = "https://example.github.io/project/cracktro/";
  mkdirSync(join(root, ".github"), { recursive: true });
  const layout = url => writeFileSync(join(root, LAYOUT), `---\ndeck: talk\nserve: .\nurl: ${url}\n---\n`);
  layout(localUrl);
  execFileSync(process.execPath, [SCAFFOLD, "--minimal", "--title", "Published Talk"], { cwd: root });

  const index = join(dir, "index.html");
  const pageUrl = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).url;
  assert.equal(pageUrl(readFileSync(index, "utf8")), localUrl);

  layout(pagesUrl);
  const validation = spawnSync(process.execPath, [SCAFFOLD, "--validate-sources"], { cwd: root, encoding: "utf8" });
  assert.equal(validation.status, 0, validation.stdout + validation.stderr);
  assert.equal(pageUrl(readFileSync(index, "utf8")), localUrl, "--validate-sources remains read-only");

  const scaffold = spawnSync(process.execPath, [SCAFFOLD], { cwd: root, encoding: "utf8" });
  assert.equal(scaffold.status, 0, scaffold.stdout + scaffold.stderr);
  assert.equal(pageUrl(readFileSync(index, "utf8")), pagesUrl);

  await stageDeck({
    root, dir, slidesFile: join(dir, "slides.md"), stageDir: "out",
    layout: { deck: "talk", serve: ".", url: pagesUrl }, pageUrl: pagesUrl,
  });
  assert.equal(pageUrl(readFileSync(join(root, "out/talk/index.html"), "utf8")), pagesUrl);
});

test("--sync-scripts reports the physical citation line and how to keep compound evidence", t => {
  const root = fixture(t);
  const args = [SCAFFOLD, "--dir", "talk"];
  execFileSync(process.execPath, [...args, "--minimal", "--title", "Citations"], { cwd: root });
  const file = join(root, "talk/slides/first-idea.md");
  const source = readFileSync(file, "utf8").trimEnd() + "\n\n#### Bibliography\n\n- ref: study\n  role: supporting\n";
  const sync = () => spawnSync(process.execPath, [...args, "--sync-scripts"], { cwd: root, encoding: "utf8" });
  writeFileSync(file, source + "  locator: PDF p. 8, Table IV, row 2\n");
  const result = sync();
  assert.notEqual(result.status, 0);
  assert.ok(result.stderr.includes(`${file}:${source.split("\n").length}: invalid source locator`), result.stderr);
  assert.match(result.stderr, /#first-idea.*study.*Table IV.*note:/);
  writeFileSync(file, source + "  locator: Table IV\n  note: PDF p. 8, row 2.\n");
  assert.equal(sync().status, 0, "script ordering does not require the registry yet");
  assert.throws(() => loadSlides(join(root, "talk/slides.md")), /unresolved citation study/);
});

test("--sync-scripts rewrites slide script tags in slides.md order and combines with --reading", t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, LAYOUT), "---\ndeck: talk\nserve: .\nurl: https://example.org/talk/\n---\n");
  execFileSync("node", [SCAFFOLD, "--title", "Sync", "--minimal", "--modular"], { cwd: dir, encoding: "utf8" });
  writeFileSync(join(dir, "talk/deck/middle-point.js"), 'window.CracktroDeck.slide({ id: "middle-point", build: ({ h }) => ({ group: "story", el: h("section") }) });\n');
  const unused = join(dir, "talk/deck/first-idea.js");
  const starter = readFileSync(unused);
  const slidesPath = join(dir, "talk/slides.md");
  const original = readSlidesMarkdown(slidesPath);
  writeSlidesMarkdown(slidesPath, original.replace("{#first-idea}", "{#middle-point}").replace("Replace this with the first point", "Updated middle caption"), original);
  const indexPath = join(dir, "talk/index.html");
  writeFileSync(indexPath, readFileSync(indexPath, "utf8").replace('    <script type="module" src="./deck/first-idea.js"></script>',
    '$&\n    <script type="module" src="./deck/stale.js"></script>'));

  const staged = spawnSync(process.execPath, [SCAFFOLD, "--stage", "out", "--sync-scripts", "--with", "measurements"], { cwd: dir, encoding: "utf8" });
  assert.equal(staged.status, 0, staged.stderr);
  assert.doesNotMatch(readFileSync(join(dir, "out/talk/index.html"), "utf8"), /deck\/first-idea\.js/);
  assert.match(readFileSync(indexPath, "utf8"), /deck\/first-idea\.js[\s\S]*deck\/stale\.js/);
  assert.ok(!existsSync(join(dir, "talk/measurements.js")));

  const res = spawnSync("node", [SCAFFOLD, "--sync-scripts", "--reading"], { cwd: dir, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  const html = readFileSync(indexPath, "utf8");
  const scripts = [...html.matchAll(/<script type="module" src="(\.\/deck\/[^"]+)"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["./deck/title.js", "./deck/middle-point.js", "./deck/next-step.js"]);
  assert.match(res.stderr, /first-idea\.js.*starter/);
  assert.deepEqual(readFileSync(unused), starter);
  assert.deepEqual(unloadedSlides(html, ["title", "middle-point", "next-step"]), []);
  assert.match(readFileSync(join(dir, "talk/captions.json"), "utf8"), /middle-point/);
  assert.equal(syncSlideScripts(html, ["title", "middle-point", "next-step"]), html, "idempotent");
});

test("--sync-scripts fills missing page dependencies without refreshing existing files or dropping authored extras", t => {
  const root = fixture(t);
  const run = (...args) => execFileSync(process.execPath, [SCAFFOLD, "--dir", "talk", ...args], { cwd: root });
  run("--minimal", "--title", "Sync");
  const dir = join(root, "talk");
  const list = join(dir, "slides.md");
  const markdown = readSlidesMarkdown(list);
  writeSlidesMarkdown(list, markdown.replace("{#first-idea}", "{#replacement}"), markdown);
  const authored = "// local changes\n" + readFileSync(join(dir, "deck/first-idea.js"), "utf8");
  writeFileSync(join(dir, "deck/first-idea.js"), authored);
  writeFileSync(join(dir, "deck/helper.js"), "window.helper = {};");
  writeFileSync(join(dir, "deck/replacement.js"), "CracktroMeasurements.format({ value: 42 }); CracktroSim.knobs();");
  writeFileSync(join(dir, "runtime.js"), "// pinned runtime");
  writeFileSync(join(dir, "sim.js"), "// existing module");
  run("--reading");
  assert.ok(!existsSync(join(dir, "measurements.js")));
  run("--sync-scripts", "--reading");
  const html = readFileSync(join(dir, "index.html"), "utf8");
  assert.match(html, /measurements\.js[\s\S]*deck\/replacement\.js/);
  for (const file of ["measurements.js", "knobs.js"]) {
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(ENGINE_DIR, file)));
  }
  assert.equal(readFileSync(join(dir, "runtime.js"), "utf8"), "// pinned runtime");
  assert.equal(readFileSync(join(dir, "sim.js"), "utf8"), "// existing module");
  assert.equal(readFileSync(join(dir, "deck/first-idea.js"), "utf8"), authored);
  assert.match(html, /deck\/first-idea\.js/);
  assert.match(html, /deck\/helper\.js/);
  assert.ok(!existsSync(join(dir, "plot.js")));
});

test("--sync-scripts copies explicitly loaded engine modules and dependencies without claiming authored scenes.js", t => {
  const root = fixture(t);
  execFileSync(process.execPath, [SCAFFOLD, "--dir", "talk", "--minimal", "--title", "Explicit engine"], { cwd: root });
  const dir = join(root, "talk");
  const index = join(dir, "index.html");
  writeFileSync(index, readFileSync(index, "utf8").replaceAll('type="module" src=', 'defer src=').replace(
    "</head>",
    '  <script type="text/javascript" src="./kinetic.js"></script>\n  <script type="module" src="./scenes.js"></script>\n  <script src="./graph.js"></script>\n</head>',
  ));
  const authoredScenes = "// authored scenes module\n";
  writeFileSync(join(dir, "scenes.js"), authoredScenes);

  const result = spawnSync(process.execPath, [SCAFFOLD, "--dir", "talk", "--sync-scripts", "--with", "kinetic,scenes,graph"], {
    cwd: root, encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const synced = readFileSync(index, "utf8");
  assert.doesNotMatch(synced, /<script(?! type="module")[^>]*\ssrc=/);
  assert.match(synced, /<script type="module" src="\.\/kinetic\.js">/);
  assert.deepEqual(readFileSync(join(dir, "kinetic.js")), readFileSync(join(ENGINE_DIR, "kinetic.js")));
  for (const file of ["graph.js", "msagl.js", "msagl-LICENSE.txt"]) {
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(ENGINE_DIR, file)), file);
  }
  assert.equal(readFileSync(join(dir, "scenes.js"), "utf8"), authoredScenes);
});

test("--stage validates, refreshes engine/meta, and builds into an isolated staging directory without mutating source files", async t => {
  const dir = fixture(t);
  mkdirSync(join(dir, ".github"), { recursive: true });
  const url = "https://example.github.io/project/cracktro/";
  writeFileSync(join(dir, LAYOUT), `---\ndeck: website/static/cracktro\nslides: website/static/cracktro/slides.md\nserve: website/static\nurl: ${url}\npeople: github\n---\n`);
  execFileSync("node", [SCAFFOLD, "--minimal", "--modular", "--title", "Staged Talk"], { cwd: dir, encoding: "utf8" });
  const deck = join(dir, "website/static/cracktro");
  writeFileSync(join(deck, "slides.pdf"), "%PDF-1.7");
  writeFileSync(join(deck, "runtime.js"), "// outdated engine\n");
  writeFileSync(join(deck, "captions.js"), "// stale captions\n");
  const fragment = "precision mediump float; void main() { gl_FragColor = vec4(1.0); }\n";
  mkdirSync(join(deck, "shaders"));
  writeFileSync(join(deck, "shaders/backdrop.frag"), fragment);
  const titleSlide = join(deck, "deck/title.js");
  writeFileSync(titleSlide, `${readFileSync(titleSlide, "utf8")}\nconst loadShaders = () => import("../shaders.js");\n`);
  const rawHtml = readFileSync(join(deck, "index.html"), "utf8").replace('content="github"', 'content="mascots"');
  writeFileSync(join(deck, "index.html"), rawHtml);

  const res = spawnSync("node", [SCAFFOLD, "--stage", "_cracktro-site", "--with", "measurements"], { cwd: dir, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /staged _cracktro-site\/cracktro\//);

  // Source tree stays untouched.
  assert.equal(readFileSync(join(deck, "runtime.js"), "utf8"), "// outdated engine\n");
  assert.equal(readFileSync(join(deck, "captions.js"), "utf8"), "// stale captions\n");
  assert.equal(readFileSync(join(deck, "index.html"), "utf8"), rawHtml);
  assert.equal(existsSync(join(deck, "shaders.js")), false);

  // Staged output has refreshed runtime, people meta, captions, and JSON-LD slide metadata.
  const published = join(dir, "_cracktro-site/cracktro");
  assert.deepEqual(readdirSync(join(dir, "_cracktro-site")), ["cracktro"]);
  assert.equal(readFileSync(join(published, "runtime.js"), "utf8"), readFileSync(join(ENGINE_DIR, "runtime.js"), "utf8"));
  assert.equal(readFileSync(join(published, "shaders.js"), "utf8"), readFileSync(join(ENGINE_DIR, "shaders.js"), "utf8"));
  assert.equal(readFileSync(join(published, "shaders/backdrop.frag"), "utf8"), fragment);
  assert.doesNotMatch(readFileSync(join(published, "captions.js"), "utf8"), /stale captions/);
  const publishedHtml = readFileSync(join(published, "index.html"), "utf8");
  assert.match(publishedHtml, /href="\.\/slides\.pdf"/);
  assert.ok(existsSync(join(published, "slides.pdf")));
  assert.match(publishedHtml, /<meta name="cracktro-people" content="github">/);
  assert.match(publishedHtml, /runtime\.js[\s\S]*measurements\.js[\s\S]*deck\/title\.js[\s\S]*deck\.js/);
  assert.equal(readFileSync(join(published, "measurements.js"), "utf8"), readFileSync(join(ENGINE_DIR, "measurements.js"), "utf8"));
  const ld = JSON.parse(publishedHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld.url, url);
  assert.ok(ld.hasPart.length >= 4);

  // Refuses a pre-existing staging path.
  const duplicate = spawnSync("node", [SCAFFOLD, "--stage", "_cracktro-site"], { cwd: dir, encoding: "utf8" });
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /Cracktro staging path already exists/);
  await assert.rejects(
    stageDeck({ root: dir, dir: deck, slidesFile: join(deck, "slides.md"), stageDir: "_cracktro-site", layout: { url } }),
    /Cracktro staging path already exists/,
  );
});
