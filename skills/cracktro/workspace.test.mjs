import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";
import { loadLayout, WORKSPACE } from "./build/layout.js";
import { runtimeRelease } from "./release.mjs";
import { copyRuntime, scaffoldMember, stageDeck } from "./scaffold.mjs";
import { updateRuntime } from "./update.mjs";
import { workspace } from "./workspace.mjs";

function consumer(t) {
  const root = mkdtempSync(join(tmpdir(), "cracktro workspace "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = name => join(root, name);
  const write = (name, text) => {
    mkdirSync(dirname(path(name)), { recursive: true });
    writeFileSync(path(name), text);
  };
  const read = name => readFileSync(path(name), "utf8");
  const invoke = (tag, ...args) => workspace(["--root", root, ...args], { tag });
  const run = (...args) => invoke("v1.2.3", ...args);
  const site = name => read(`.cracktro-output/site/${name}`);
  return { root, path, write, read, site, run, invoke };
}

test("marker-only discovery stops at boundaries; one pin, workflow and job survive rescaffolding", async t => {
  const { path, write, read, run, invoke, site } = consumer(t);
  await run("init");
  await run("init");
  for (const dir of ["node_modules/n", "out", "dist", ".agents", "vendor", "other/src", "nested", "talks/red/inner"]) {
    write(`${dir}/Cracktro.md`, "# Not a talk");
  }
  write("other/package.json", "{}");
  write(`nested/${WORKSPACE}`, "{}");
  write("talks/red/Cracktro.md", "# Red & blue");
  assert.deepEqual((await run("list")).talks.map(t => t.id), ["talks/red"]);
  await assert.rejects(run("add", "other/new"), /Nested project/);
  await assert.rejects(invoke("v2.0.0", "build"), /requires v1.2.3/);
  await run("build");
  assert.match(site("index.html"), /Red &amp; blue/);
  assert.ok(!existsSync(path("talks/red/public")));
  assert.deepEqual((await run("build")).rebuilt, []);
  await run("add", "talks/green");
  assert.ok(!existsSync(path("talks/red/public")));
  await run("scaffold", "talks/red");
  const file = "talks/red/public/deck.js";
  const authored = read(file) + "\n// my talk\n";
  write(file, authored);
  await run("scaffold");
  await run("scaffold");
  assert.equal(read(file), authored);
  const layout = loadLayout(path("talks/red"));
  assert.equal(layout.deck, path("talks/red/public"));
  assert.equal(layout.release, "v1.2.3");
  assert.equal(layout.runtime, path(".cracktro-output/site/runtime"));
  assert.throws(() => updateRuntime(layout.deck), /workspace\.mjs upgrade/);
  assert.ok(!existsSync(path("talks/red/public/runtime.js")));
  assert.deepEqual(readdirSync(path(".github/workflows")), ["cracktro-pages.yml"]);
  const yaml = read(".github/workflows/cracktro-pages.yml");
  assert.deepEqual([...yaml.split("jobs:\n")[1].matchAll(/^  ([\w-]+):/gm)].map(m => m[1]), ["publish"]);
  assert.match(yaml, /\.release .*cracktro\.workspace\.json/);
  assert.match(yaml, /workspace\.mjs build[\s\S]*upload-pages-artifact@[\s\S]*deploy-pages@/);
  write("talks/red/Cracktro.md", "---\nrelease: v1.2.3\n---\n");
  await assert.rejects(run("validate"), /belong to the workspace/);
});

test("consumer workspaces cannot publish using the engine checkout instead of a release", async t => {
  const { write, run, invoke } = consumer(t);
  write(WORKSPACE, JSON.stringify({ source: "skills/cracktro" }));
  await assert.rejects(run("build"), /Only the Cracktro source checkout/);
  await assert.rejects(invoke(null, "build"), /Only the Cracktro source checkout/);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3" }));
  await assert.rejects(invoke(null, "build", "--source"), /requires v1.2.3/);
});

test("pages: off removes a cached member from Pages but keeps its local preview", async t => {
  const { path, write, run, site } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3" }));
  write("draft/Cracktro.md", "# Draft");
  await run("build");
  assert.match(site("index.html"), /href="\.\/draft\/"/);
  write("draft/Cracktro.md", "---\npages: off\n---\n# Draft");
  await run("build");
  assert.doesNotMatch(site("index.html"), /Draft/);
  assert.ok(!existsSync(path(".cracktro-output/site/draft")));
  await run("build", "--thumbnails");
  await run("thumbnails", "--check");
  const preview = await run("preview", "draft", "--port", "0");
  try {
    assert.equal(new URL(preview.url).pathname, "/draft/");
    assert.match(await (await fetch(preview.url)).text(), /Draft/);
  } finally {
    await new Promise(resolve => preview.server.close(resolve));
  }
});

test("@browser spatial thumbnails publish matching PNGs and survive incremental builds only when requested", async t => {
  const { preflightBrowser } = await import("./verify/preflight.mjs");
  const browser = await preflightBrowser();
  if (!browser.ok) return t.skip(browser.error);
  const { path, write, run, site } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3" }));
  write("talks/one/Cracktro.md", "# One");
  const captions = () => JSON.parse(site("talks/one/captions.js").split("window.CracktroCaptions = ")[1].trim().slice(0, -1));
  await run("build");
  assert.ok(!captions().reading.title.preview.thumbnail);
  await run("build", "--thumbnails");
  const { reading } = captions();
  for (const { preview } of Object.values(reading)) {
    assert.deepEqual(preview.thumbnail.map(t => t.width), [320, 640, 960]);
    for (const { src, width } of preview.thumbnail) {
      assert.match(src, /^\.\/thumbnails\/\d+-\d+\.png$/);
      const png = readFileSync(path(`.cracktro-output/site/talks/one/${src}`));
      assert.equal(png.readUInt32BE(16), width);
    }
  }
  assert.deepEqual((await run("build", "--thumbnails")).rebuilt, []);
  assert.deepEqual(captions().reading, reading);
  assert.match((await run("thumbnails", "--check")).message, /up to date/);
  write(".cracktro-output/site/talks/one/thumbnails/1-320.png", "damaged");
  await assert.rejects(run("thumbnails", "--check"), /outdated thumbnails: talks\/one/);
  assert.equal(site("talks/one/thumbnails/1-320.png"), "damaged", "checking does not rebuild");
  assert.deepEqual((await run("thumbnails")).rebuilt, ["talks/one"]);
  assert.deepEqual(captions().reading.title.preview.thumbnail, reading.title.preview.thumbnail);
  assert.deepEqual((await run("build", "--thumbnails")).rebuilt, []);
  await assert.rejects(run("thumbnails", "talks/one"), /Usage:/);
  write("talks/one/Cracktro.md", "# Revised");
  await assert.rejects(run("thumbnails", "--check"), /outdated thumbnails: talks\/one/);
  assert.deepEqual((await run("build", "--thumbnails")).rebuilt, ["talks/one"]);
  await run("thumbnails", "--check");
  await run("build");
  assert.ok(!existsSync(path(".cracktro-output/site/talks/one/thumbnails")));
  assert.ok(!captions().reading.title.preview.thumbnail);
});

test("marker-only talks under narrowed roots retain ontology and shared checkpoints in staging", async t => {
  const { path, write, run, site } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3", roots: ["talks"] }));
  write("talks/one/Cracktro.md", "---\nontology: on\ncheckpoints: on\n---\n# Concepts");
  const ok = { reviewed: true, publish: true };
  write("talks/one/.github/cracktro-ontology.json", JSON.stringify({
    ...ok, version: 1, nodes: [{ ...ok, id: "idea", label: "An idea", type: "Concept", slides: ["first-idea"] }], edges: [],
  }));
  await run("build");
  const html = site("talks/one/index.html");
  assert.match(html, /<template id="cracktro-ontology">.*"first-idea"/);
  assert.match(html, /<meta name="cracktro-checkpoints" content="on">/);
  assert.match(html, /data-cracktro-checkpoint-room src="\.\.\/\.\.\/runtime\/room\.js"/);
  for (const file of ["room.js", "checkpoint.js", "quiz.js"]) assert.ok(existsSync(path(`.cracktro-output/site/runtime/${file}`)), file);
  assert.ok(!existsSync(path("talks/one/public")));
});

test("incremental deployment reuses complete pages, honors overrides and removes deleted talks", async t => {
  const { path, read, write, run, site } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3", resources: ["theme.css", "kit.js"] }));
  write("cracktro-shared/theme.css", "body { color: red }");
  write("cracktro-shared/kit.js", "window.kit = {};");
  write("a/Cracktro.md", "---\ntitle: <A>\npage: talks/a\ntags: first, test\n---\n");
  write("b/Cracktro.md", "---\ngallery: off\n---\n# Private listing");
  write("b/public/resources/theme.css", "body { color: blue }");
  const build = () => run("build", "--url", "https://org.github.io/project");
  assert.deepEqual((await build()).rebuilt, ["a", "b"]);
  assert.match(site("index.html"), /href="\.\/talks\/a\/"[\s\S]*&lt;A&gt;[\s\S]*<span>test/);
  assert.match(site("index.html"), /id="gallery-search"/);
  assert.match(site("index.html"), /data-filter-all[^>]*aria-pressed="true"/);
  assert.match(site("index.html"), /class="gallery-filter"[^>]*data-tag="test"/);
  assert.doesNotMatch(site("index.html"), /Private listing/);
  assert.match(site("talks/a/index.html"), /https:\/\/org\.github\.io\/project\/talks\/a\//);
  assert.match(site("talks/a/index.html"), /\.\.\/\.\.\/runtime\/runtime.js[\s\S]*\.\.\/\.\.\/shared\/theme.css[\s\S]*shared\/kit.js[\s\S]*\.\/deck\.js/);
  assert.match(site("b/index.html"), /href="\.\/resources\/theme.css"/);
  const sticker = site("talks/a/sticker.svg");
  assert.notEqual(sticker, site("b/sticker.svg"));
  assert.deepEqual((await build()).rebuilt, []);
  write("cracktro-shared/theme.css", "body { color: pink }");
  assert.deepEqual((await build()).rebuilt, ["a"]);
  assert.equal(site("talks/a/sticker.svg"), sticker);
  assert.match(site("b/resources/theme.css"), /blue/);
  write("b/Cracktro.md", read("b/Cracktro.md") + "\nEdited\n");
  assert.deepEqual((await build()).rebuilt, ["b"]);
  write(".cracktro-output/site/b/deck.js", "truncated");
  assert.deepEqual((await build()).rebuilt, ["b"]);
  rmSync(path("a/Cracktro.md"));
  write("c/Cracktro.md", "# C");
  assert.deepEqual((await build()).rebuilt, ["c"]);
  assert.ok(!existsSync(path(".cracktro-output/site/talks")));
  assert.match(site("b/deck.js"), /CracktroDeck.create/);
  assert.match(site("index.html"), /href="\.\/c\/"/);
  write("c/Cracktro.md", "---\npage: b\n---\n");
  await assert.rejects(build(), /Overlapping page/);
  assert.match(site("index.html"), /href="\.\/c\/"/);
});

test("a root talk keeps its URL, nested gallery and single custom publisher across upgrades", async t => {
  const { path, write, read, site, run, invoke } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3", roots: ["talks"], gallery: { page: "talks/gallery" }, workflow: "pages.yml" }));
  const publisher = "jobs:\n  publish:\n    steps:\n      - uses: actions/deploy-pages@v4\n";
  write(".github/workflows/pages.yml", publisher);
  write("Cracktro.md", "---\npage: /\n---\n# Welcome");
  write("talks/one/Cracktro.md", "# One");
  await run("init");
  await assert.rejects(run("add", "talks/gallery"), /overlapping page/);
  assert.ok(!existsSync(path("talks/gallery")));
  await run("scaffold");
  const original = read("public/index.html");
  assert.match(site("talks/gallery/index.html"), /<base href="\.\.\/\.\.\/">[\s\S]*href="\.\/"[\s\S]*href="\.\/talks\/one\/"/);
  assert.match(site("index.html"), /src="\.\/runtime\/runtime.js"/);
  rmSync(path("talks/one/Cracktro.md"));
  assert.deepEqual((await run("build")).rebuilt, []);
  assert.ok(!existsSync(path(".cracktro-output/site/talks/one")));
  const preview = await run("preview", "--port", "0");
  try {
    assert.equal(new URL(preview.url).pathname, "/talks/gallery/");
    assert.match(await (await fetch(preview.url)).text(), /Welcome/);
  } finally {
    await new Promise(resolve => preview.server.close(resolve));
  }
  await invoke("v2.0.0", "upgrade");
  assert.equal(read("public/index.html"), original);
  assert.deepEqual(readdirSync(path(".github/workflows")), ["pages.yml"]);
  assert.equal(read(".github/workflows/pages.yml"), publisher);
  write(".github/workflows/cracktro-pages.yml", "# Managed by Cracktro workspace.mjs\n" + publisher);
  await assert.rejects(invoke("v2.0.0", "init"), /Existing Pages publisher/);
});

test("a fresh verification preview does not read or replace cached workspace output", async t => {
  const { root, write, read } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3" }));
  write("one/Cracktro.md", "---\npage: talks/first\n---\n# One");
  write(".cracktro-output/manifest.json", "incomplete cached manifest");
  const preview = await workspace(["preview", "one", "--root", root, "--port", "0"],
    { tag: "v1.2.3" }, { freshPreview: true });
  try {
    assert.equal(new URL(preview.url).pathname, "/talks/first/");
    assert.match(await (await fetch(preview.url)).text(), /\.\.\/\.\.\/runtime\/runtime\.js/);
    const runtime = await fetch(new URL("/runtime/runtime.js", preview.url));
    assert.equal(runtimeRelease(await runtime.text()).tag, "v1.2.3");
  } finally {
    await new Promise(resolve => preview.server.close(resolve));
  }
  assert.equal(read(".cracktro-output/manifest.json"), "incomplete cached manifest");
  assert.ok(!readdirSync(root).some(name => name.startsWith(".cracktro-stage-")));
});

test("the three-talk example previews one or all with the same shared skin, kit and extension", async t => {
  const { root, invoke } = consumer(t);
  cpSync(new URL("./workspace/fixtures/observatory/", import.meta.url), root, { recursive: true });
  const { release } = JSON.parse(readFileSync(join(root, WORKSPACE), "utf8"));
  for (const member of [[], ["eclipse"]]) {
    const preview = await invoke(release, "preview", "--port", "0", ...member);
    try {
      const get = async name => {
        const response = await fetch(new URL(name, preview.url));
        assert.equal(response.status, 200, name);
        return response.text();
      };
      if (!member.length) assert.equal((await get("./")).match(/<article>/g).length, 3);
      for (const name of member.length ? member : ["aurora", "eclipse", "galaxies"]) {
        assert.match(await get(`/${name}/`), /night\.css[\s\S]*instrument\.js[\s\S]*gallery\.js/);
        assert.equal((await fetch(new URL(`/${name}/runtime.js`, preview.url))).status, 404);
      }
      assert.match(await get("/shared/gallery.js"), /registerToolbarButton/);
      assert.equal(runtimeRelease(await get("/runtime/runtime.js")).tag, release);
      if (member.length) assert.equal((await fetch(new URL("/aurora/", preview.url))).status, 404);
    } finally {
      await new Promise(resolve => preview.server.close(resolve));
    }
  }
});

test("failed builds and upgrades leave the previous site and pin intact; upgrades validate all talks", async t => {
  const { run, invoke, write, site, read } = consumer(t);
  await run("init");
  for (const id of ["first", "last"]) write(`${id}/Cracktro.md`, `# ${id}`);
  await run("scaffold");
  const before = site("index.html");
  const original = read("last/public/deck.js");
  write("first/Cracktro.md", "# changed");
  write("last/public/deck.js", "if (");
  await assert.rejects(run("build"), /last:.*--check/);
  await assert.rejects(invoke("v2.0.0", "upgrade"), /last:.*--check/);
  assert.equal(JSON.parse(read(WORKSPACE)).release, "v1.2.3");
  assert.equal(site("index.html"), before);
  assert.equal(runtimeRelease(site("runtime/runtime.js")).tag, "v1.2.3");
  write("last/public/deck.js", original);
  assert.deepEqual((await invoke("v2.0.0", "upgrade")).rebuilt, ["first", "last"]);
  assert.equal(JSON.parse(read(WORKSPACE)).release, "v2.0.0");
  assert.equal(runtimeRelease(site("runtime/runtime.js")).tag, "v2.0.0");
  assert.match(site("index.html"), /changed/);
});

test("workspace validation and upgrade reject the shipped ESM Brand Grid in a classic script tag", async t => {
  const { path, read, write, run, invoke } = consumer(t);
  await run("init");
  write("talk/Cracktro.md", "# Talk");
  await run("scaffold");
  write("talk/public/brand-grid.js", readFileSync(new URL("./engine/brand-grid.js", import.meta.url)));
  const index = "talk/public/index.html";
  write(index, read(index).replace(
    '<script type="module" src="./deck.js">',
    '<script defer src="./brand-grid.js"></script>\n    <script type="module" src="./deck.js">',
  ));

  await assert.rejects(run("validate"), /talk\/public\/index\.html:.*brand-grid\.js.*type="module"/);
  await assert.rejects(invoke("v2.0.0", "upgrade"), /talk\/public\/index\.html:.*brand-grid\.js.*type="module"/);
  assert.equal(JSON.parse(read("cracktro.workspace.json")).release, "v1.2.3");
  assert.match(read(index), /<script defer src="\.\/brand-grid\.js"><\/script>/);
});

test("validation checks local sidecar scripts and only publishes visible evidence files", async t => {
  const { path, run, read, write, site } = consumer(t);
  await run("init");
  await run("add", "talk");
  write("talk/Cracktro.md", "---\npublish: slides, chart.js\n---\n# Chart");
  const index = "talk/public/index.html";
  write(index, read(index).replace('<script type="module" src="./deck.js">', '<script type="module" src="./chart.js"></script>$&'));
  write("talk/public/chart.js", "const incomplete =");
  await assert.rejects(run("validate"), /talk:.*--check.*chart\.js/);
  write("talk/public/chart.js", "window.chart = {};");
  write("talk/public/sticker.png", "Deck logo");
  write("talk/public/slides/notes.md", "Published");
  write("talk/public/slides/.draft", "Private");
  write("talk/public/slides/node_modules/pkg/index.js", "Dependency");
  await run("build");
  assert.equal(site("talk/slides/notes.md"), "Published");
  assert.equal(site("talk/sticker.png"), "Deck logo");
  assert.match(site("talk/index.html"), /name="cracktro-sticker" content="png"/);
  assert.deepEqual(readdirSync(path(".cracktro-output/site/talk/slides")), ["notes.md"]);
});

test("standalone staging still works; migration preserves layout URLs, consolidates publishers and runtime", async t => {
  const { root, read, site, run, write, path } = consumer(t);
  const layout = { deck: "web/talk", serve: "web", url: "https://example.org/repo/talk/" };
  write(".github/cracktro.md", "---\ndeck: web/talk\nserve: web\nrelease: v1.0.0\nurl: https://example.org/repo/talk/\n---\n# Story\n");
  const { dir, modules } = await scaffoldMember(root, layout, "Story", []);
  copyRuntime(dir, modules);
  const staged = await stageDeck({ root, layout, dir, slidesFile: join(dir, "slides.md"), stageDir: path("out") });
  assert.ok(existsSync(join(staged.stagedDeck, "runtime.js")));
  write(".github/workflows/old.yml", "uses: actions/deploy-pages@v4\n");
  await assert.rejects(run("migrate"), /Existing Pages publisher/);
  assert.ok(!existsSync(path(WORKSPACE)));
  await run("migrate", "--retire", "old.yml");
  await run("migrate");
  assert.equal(read(".github/cracktro/retired/old.yml"), "uses: actions/deploy-pages@v4\n");
  assert.deepEqual(readdirSync(path(".github/workflows")), ["cracktro-pages.yml"]);
  assert.doesNotMatch(read(".github/cracktro.md"), /^release:/m);
  assert.ok(!existsSync(join(dir, "runtime.js")));
  assert.match(site("talk/index.html"), /src="\.\.\/runtime\/runtime\.js"/);
  assert.match(site("index.html"), /href="\.\/talk\/"/);
});

test("discovery rejects traversal, nested public output and symlinks", { skip: process.platform === "win32" }, async t => {
  const { path, run, write } = consumer(t);
  await run("init");
  write("bad/Cracktro.md", "---\ndeck: ../outside\n---");
  await assert.rejects(run("build"), /outside/);
  write("bad/Cracktro.md", "---\npage: runtime\n---");
  await assert.rejects(run("build"), /Reserved page/);
  write("bad/Cracktro.md", "# Bad");
  symlinkSync(path("bad/Cracktro.md"), path("cracktro-shared"));
  await assert.rejects(run("build"), /symbolic links/);
});

test("gallery renders search, deduplicated labels/tags filters and overflow controls", async t => {
  const { run, write, site } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3" }));
  write("a/Cracktro.md", [
    "---",
    "title: Alpha",
    "description: First deck",
    "tags: AI, systems, ai, t1, t2, t3, t4, t5, t6, t7",
    "labels: Systems, t8, t9, t10, t11",
    "---",
  ].join("\n"));
  write("b/Cracktro.md", [
    "---",
    "title: Beta",
    "description: Second deck",
    "labels: ai, performance",
    "---",
  ].join("\n"));
  await run("build");
  const html = site("index.html");
  assert.match(html, /id="gallery-search"/);
  // Deduplicated case-insensitively across tags + labels; "AI" appears on both decks so it ranks first with count 2.
  const filters = [...html.matchAll(/class="gallery-filter" data-tag="([^"]+)"([^>]*)>([\s\S]*?)<\/button>/g)];
  assert.equal(filters[0][1], "ai");
  assert.match(filters[0][3], /AI <small aria-hidden="true">2<\/small>/);
  assert.equal(filters.filter(([ , key]) => key === "ai").length, 1);
  assert.equal(filters.filter(([ , key]) => key === "systems").length, 1);
  // More than 12 unique labels puts overflow pills behind a toggle button.
  assert.ok(filters.length > 12);
  assert.match(html, /data-more-tags aria-expanded="false">\+\d+ more<\/button>/);
  // Card buttons match the deduplicated labels without nesting buttons inside links.
  for (const [, inner] of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
    assert.doesNotMatch(inner, /<button\b/);
  }
});

test("gallery renders validated external presentations alongside local talks", async t => {
  const { run, write, site } = consumer(t);
  write("cracktro-shared/ext-cover.png", "png");
  write("a/Cracktro.md", "---\ntitle: Local Deck\ndescription: Hosted here\ntags: AI, systems\n---\n");
  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: {
      title: "Mixed Gallery",
      external: [
        {
          title: "The factory mindset",
          url: "https://githubnext.github.io/the-factory-mindset/",
          repo: "githubnext/the-factory-mindset",
          category: "Keynote",
          description: "Engineer processes that create trusted features.",
          tags: ["AI", "agentic workflows"],
        },
        {
          title: "GitHub Agentic Workflows",
          url: "https://github.github.com/gh-aw/cracktro/",
          repo: "github/gh-aw",
          description: "Interactive talk about gh-aw.",
          thumbnail: "ext-cover.png",
          labels: "automation, AI",
        },
      ],
    },
  }));
  await run("build");
  const html = site("index.html");
  assert.equal(html.match(/<article>/g).length, 3);
  assert.match(html, /data-external="true" href="https:\/\/githubnext\.github\.io\/the-factory-mindset\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /class="gallery-media gallery-media-cover"[\s\S]*githubnext\/the-factory-mindset/);
  assert.match(html, /class="gallery-card-repo" href="https:\/\/github\.com\/githubnext\/the-factory-mindset"/);
  assert.match(html, /src="\.\/shared\/ext-cover\.png"/);
  assert.match(html, /class="gallery-filter" data-tag="ai"[^>]*>AI <small aria-hidden="true">3<\/small>/);
  for (const [, inner] of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
    assert.doesNotMatch(inner, /<button\b|<a\b/);
  }

  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: { external: [{ title: "Bad URL", url: "javascript:alert(1)" }] },
  }));
  await assert.rejects(run("build"), /only http\(s\) URLs are allowed/);

  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: { external: [{ title: "Missing thumb", url: "https://example.com/", thumbnail: "missing.png" }] },
  }));
  await assert.rejects(run("build"), /missing shared thumbnail/);

  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: { external: [{ title: "Bad repo", url: "https://example.com/", repo: "javascript:alert(1)" }] },
  }));
  await assert.rejects(run("build"), /only http\(s\) URLs are allowed/);

  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: { external: [{ title: "Traversal repo", url: "https://example.com/", repo: "../evil" }] },
  }));
  await assert.rejects(run("build"), /Invalid gallery external repo/);

  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: { external: [{ title: "Bad tags", url: "https://example.com/", tags: [null] }] },
  }));
  await assert.rejects(run("build"), /gallery\.external\[0\]\.tags must be a string or an array of strings/);
});

test("gallery decodes HTML entities in meta description fallback and scopes skip link when nested", async t => {
  const { run, write, read, site } = consumer(t);
  write(WORKSPACE, JSON.stringify({ release: "v1.2.3", gallery: { page: "gallery" } }));
  write("a/Cracktro.md", "---\ntitle: Root Deck\npage: /\n---\n");
  await run("scaffold");
  const index = read("a/public/index.html")
    .replace(/"description"\s*:\s*"[^"]*",?\s*/g, "")
    .replace(/<meta name="description"[^>]*>/g, "")
    .replace("</head>", '<meta name="description" content="Fast &amp; &quot;clean&quot; deck&#39;s summary"></head>');
  write("a/public/index.html", index);
  await run("build");
  const html = site("gallery/index.html");
  assert.match(html, /<p>Fast &amp; &quot;clean&quot; deck's summary<\/p>/);
  assert.doesNotMatch(html, /&amp;amp;|&amp;quot;|&amp;#39;/);
  assert.match(html, /<base href="\.\.\/">/);
  assert.match(html, /<a class="gallery-skip" href="\.\/gallery\/#presentations">/);
});

test("gallery script round-trips tags containing commas and keeps skip link synced with filters", async t => {
  const { run, write, site } = consumer(t);
  write("a/Cracktro.md", "---\ntitle: Local Split\ndescription: Separate tags\ntags: AI, ML\n---\n");
  write(WORKSPACE, JSON.stringify({
    release: "v1.2.3",
    gallery: {
      page: "talks/gallery",
      external: [{
        title: "Factory Mindset",
        url: "https://example.com/factory/",
        description: "Single tag with comma",
        tags: ["AI, ML"],
      }],
    },
  }));
  await run("build");
  const html = site("talks/gallery/index.html");
  assert.match(html, /<base href="\.\.\/\.\.\/">/);
  assert.match(html, /<a class="gallery-skip" href="\.\/talks\/gallery\/#presentations">/);
  const script = html.match(/<script type="module">\n([\s\S]*?)\n<\/script>/)?.[1];
  assert.ok(script);

  const makeEl = (attrs = {}) => {
    const listeners = new Map();
    const map = new Map(Object.entries(attrs));
    return {
      hidden: false,
      value: "",
      textContent: "",
      dataset: {},
      classList: { add() {} },
      setAttribute(name, value) { map.set(name, String(value)); },
      getAttribute(name) { return map.get(name) ?? null; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      dispatch(type, event = {}) {
        for (const fn of listeners.get(type) || []) fn(event);
      },
      focus() {},
    };
  };

  const runGallery = urlString => {
    const current = new URL(urlString, "https://example.org");
    const location = {
      get pathname() { return current.pathname; },
      get search() { return current.search; },
      get hash() { return current.hash; },
    };
    const history = {
      replaceState(_state, _title, next) {
        const resolved = new URL(next, current);
        current.pathname = resolved.pathname;
        current.search = resolved.search;
        current.hash = resolved.hash;
      },
    };
    const skipHref = html.match(/<a class="gallery-skip" href="([^"]+)">/)?.[1];
    const backdropStyles = new Map();
    const backdrop = { ...makeEl(), style: { setProperty(k, v) { backdropStyles.set(k, String(v)); } } };
    const skipLink = makeEl({ href: skipHref });
    const controls = makeEl();
    const search = makeEl();
    const clearSearch = makeEl();
    const status = makeEl();
    const empty = makeEl();
    const allButton = makeEl();
    const statusReset = makeEl();
    const filterButtons = [...html.matchAll(/class="gallery-filter" data-tag="([^"]+)"/g)].map(([, tag]) => {
      const btn = makeEl({ "aria-pressed": "false" });
      btn.dataset.tag = tag;
      return btn;
    });
    const cardButtons = [];
    const articles = [...html.matchAll(/<article>([\s\S]*?)<\/article>/g)].map(([, body]) => {
      const el = makeEl();
      const title = body.match(/<h2>([\s\S]*?)<\/h2>/)?.[1] || "";
      const desc = body.match(/<p>([\s\S]*?)<\/p>/)?.[1] || "";
      const btns = [...body.matchAll(/class="gallery-tag" data-tag="([^"]+)"/g)].map(([, tag]) => {
        const btn = makeEl({ "aria-pressed": "false" });
        btn.dataset.tag = tag;
        cardButtons.push(btn);
        return btn;
      });
      el.title = title;
      el.querySelector = sel => sel === "h2" ? { textContent: title } : sel === "p" ? { textContent: desc } : null;
      el.querySelectorAll = sel => sel === ".gallery-tag[data-tag]" ? btns : [];
      return el;
    });
    const documentElement = { ...makeEl(), scrollHeight: 2000 };
    const document = {
      documentElement,
      activeElement: null,
      addEventListener() {},
      querySelector(sel) {
        return {
          ".gallery-backdrop": backdrop,
          ".gallery-skip": skipLink,
          ".gallery-controls": controls,
          "#gallery-search": search,
          ".gallery-search-clear": clearSearch,
          ".gallery-status": status,
          ".gallery-empty": empty,
          "[data-filter-all]": allButton,
          ".gallery-status-row .gallery-reset": statusReset,
        }[sel] ?? null;
      },
      querySelectorAll(sel) {
        return {
          ".gallery-reset": [statusReset],
          ".gallery-filter[data-tag]": filterButtons,
          ".gallery-tag[data-tag]": cardButtons,
          "section[aria-label='Presentations'] > article": articles,
          ".gallery-media-cover img": [],
        }[sel] ?? [];
      },
    };
    const windowListeners = new Map();
    const window = {
      innerHeight: 1000,
      scrollY: 0,
      matchMedia: () => ({ matches: false }),
      addEventListener(type, fn) {
        if (!windowListeners.has(type)) windowListeners.set(type, []);
        windowListeners.get(type).push(fn);
      },
      dispatch(type) {
        for (const fn of windowListeners.get(type) || []) fn();
      },
    };
    const requestAnimationFrame = fn => { fn(); return 0; };
    runInNewContext(script, { document, window, location, history, URLSearchParams, requestAnimationFrame });
    return {
      current,
      backdropStyles,
      window,
      skipLink,
      search,
      statusReset,
      filterButtons: new Map(filterButtons.map(b => [b.dataset.tag, b])),
      visibleTitles: () => articles.filter(a => !a.hidden).map(a => a.title),
    };
  };

  // Exact known tag containing a comma round-trips without splitting into separate "ai" and "ml" tags.
  const first = runGallery("/talks/gallery/");
  assert.equal(first.skipLink.getAttribute("href"), "/talks/gallery/#presentations");
  first.filterButtons.get("ai, ml").dispatch("click");
  assert.equal(first.current.pathname + first.current.search, "/talks/gallery/?tag=ai%2C+ml");
  assert.equal(first.skipLink.getAttribute("href"), "/talks/gallery/?tag=ai%2C+ml#presentations");
  assert.deepEqual(first.visibleTitles(), ["Factory Mindset"]);

  const reloaded = runGallery(first.current.pathname + first.current.search);
  assert.equal(reloaded.filterButtons.get("ai, ml").getAttribute("aria-pressed"), "true");
  assert.equal(reloaded.filterButtons.get("ai").getAttribute("aria-pressed"), "false");
  assert.equal(reloaded.filterButtons.get("ml").getAttribute("aria-pressed"), "false");
  assert.deepEqual(reloaded.visibleTitles(), ["Factory Mindset"]);
  assert.equal(reloaded.skipLink.getAttribute("href"), "/talks/gallery/?tag=ai%2C+ml#presentations");

  // Comma-separated query values that are not an exact known tag still split into individual known tags.
  const split = runGallery("/talks/gallery/?tag=ai,ml");
  assert.equal(split.filterButtons.get("ai").getAttribute("aria-pressed"), "true");
  assert.equal(split.filterButtons.get("ml").getAttribute("aria-pressed"), "true");
  assert.equal(split.filterButtons.get("ai, ml").getAttribute("aria-pressed"), "false");
  assert.deepEqual(split.visibleTitles(), ["Local Split"]);

  // Skip link preserves initial query params and updates after search, tag toggle, and reset.
  const filtered = runGallery("/talks/gallery/?q=factory&tag=ai%2C+ml");
  assert.equal(filtered.skipLink.getAttribute("href"), "/talks/gallery/?q=factory&tag=ai%2C+ml#presentations");
  filtered.search.value = "mindset";
  filtered.search.dispatch("input");
  assert.equal(filtered.skipLink.getAttribute("href"), "/talks/gallery/?q=mindset&tag=ai%2C+ml#presentations");
  filtered.filterButtons.get("ai, ml").dispatch("click");
  assert.equal(filtered.skipLink.getAttribute("href"), "/talks/gallery/?q=mindset#presentations");
  filtered.statusReset.dispatch("click");
  assert.equal(filtered.skipLink.getAttribute("href"), "/talks/gallery/#presentations");

  // Backdrop scroll progress updates continuously as the user scrolls down.
  assert.equal(filtered.backdropStyles.get("--scroll"), "0.0000");
  filtered.window.scrollY = 500;
  filtered.window.dispatch("scroll");
  assert.equal(filtered.backdropStyles.get("--scroll"), "0.5000");
  filtered.window.scrollY = 1200;
  filtered.window.dispatch("scroll");
  assert.equal(filtered.backdropStyles.get("--scroll"), "1.0000");
});

