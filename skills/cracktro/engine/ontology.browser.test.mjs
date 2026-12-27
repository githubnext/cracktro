import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { buildDeck } from "../build/index.js";
import { stageDeck } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("offline ontology: automatic navigation, accessible inspection, filters and bounded graph pages", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = mkdtempSync(join(tmpdir(), "cracktro-ontology-")), dir = join(root, "talk");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/cracktro.md"), "---\ndeck: talk\nurl: https://example.org/talk/\nontology: on\n---\n");
  const scaffold = (...args) => execFileSync(process.execPath, [fileURLToPath(new URL("../scaffold.mjs", import.meta.url)),
    "--root", root, ...args], { stdio: "pipe" });
  scaffold("--minimal", "--title", "Concepts");
  mkdirSync(join(dir, "references"));
  copyFileSync(new URL("../starter/references/alce.json", import.meta.url), join(dir, "references/alce.json"));
  appendFileSync(join(dir, "slides/first-idea.md"), "\n#### Bibliography\n\n- ref: alce\n  role: supporting\n");
  scaffold("--reading");
  const ok = { reviewed: true, publish: true };
  const nodes = [
    { ...ok, id: "idea", label: "Main idea", type: "Theory", topic: "Design", domain: "Research",
      summary: "A reviewed definition.", slides: ["first-idea"], refs: ["alce"] },
    { ...ok, id: "case", label: "Concrete case", type: "Example", topic: "Design", domain: "Practice" },
    { ...ok, id: "test", label: "Study", type: "Example", topic: "Evidence", domain: "Research" },
  ];
  const edges = [{ ...ok, source: "idea", target: "case", type: "explains" },
    { ...ok, source: "case", target: "test", type: "uses" }];
  const source = join(root, ".github/cracktro-ontology.json");
  const refresh = async (initial = false) => {
    if (nodes.length) writeFileSync(source, JSON.stringify({ ...ok, version: 1, nodes, edges }));
    else rmSync(source);
    if (initial) await stageDeck({ root, dir, slidesFile: join(dir, "slides.md"), stageDir: "preview" });
    else await buildDeck({ root, outDir: "preview" });
  };
  await refresh(true);
  const output = join(root, "preview/talk");
  const { server, url } = await startPreview({ dir: output, serve: output, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", colorScheme: "dark" });
  page.setDefaultTimeout(6000);
  const errors = [], requests = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const address = route.request().url();
    requests.push(address);
    return address.startsWith(url) ? route.continue() : route.abort();
  });
  await page.goto(`${url}#bibliography`);
  await page.locator(".active.cr-bib-auto").waitFor();
  assert.ok(!requests.some(path => /\/(?:ontology|graph|msagl)\.js$/.test(path)));
  await page.keyboard.press("g");
  const references = page.getByRole("dialog", { name: "Slide map" }).getByRole("region", { name: /References/ });
  await references.waitFor();
  assert.deepEqual(await references.getByRole("button").locator("span").allTextContents(), ["Bibliography", "Ontology"]);
  await references.getByText("Ontology", { exact: true }).click();
  await page.waitForURL("**#ontology");
  const explorer = page.getByRole("region", { name: "Ontology explorer" });
  const graph = explorer.getByRole("application");
  await graph.waitFor();
  await page.keyboard.press("ArrowLeft");
  await page.waitForURL("**#bibliography");
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#ontology");
  await graph.waitFor();
  assert.deepEqual(await explorer.boundingBox(), { x: 0, y: 0, ...page.viewportSize() });
  assert.deepEqual(await explorer.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).getPropertyValue("--cr-ref-bg")]),
    ["rgb(9, 24, 24)", "light-dark(rgb(9,24,24), rgb(9,24,24))"], "the explorer borrows the last authored band's base colour");
  assert.equal(await explorer.locator(".cg-a").count(), 2);
  assert.deepEqual(await explorer.locator(".cg-et").allTextContents(), ["explains", "uses"]);
  const camera = graph.locator("svg:has(.cg-n) > g");
  const start = await camera.getAttribute("transform");
  await graph.press("=");
  await camera.and(page.locator(`:not([transform="${start}"])`)).waitFor();
  const zoom = await camera.getAttribute("transform");
  await graph.press("ArrowLeft");
  await camera.and(page.locator(`:not([transform="${zoom}"])`)).waitFor();
  await graph.press("0");
  await camera.and(page.locator(`[transform="${start}"]`)).waitFor();
  await graph.press("]");
  await explorer.getByText("A reviewed definition.").waitFor();
  assert.equal(await explorer.getByRole("combobox", { name: "Inspect concept" }).inputValue(), "idea");
  assert.equal(page.url(), `${url}#ontology&concept=idea`, errors.join("\n"));
  await explorer.getByRole("button", { name: /alce/ }).click();
  await page.getByRole("dialog").locator("[data-ref=alce]").waitFor();
  await page.keyboard.press("Escape");
  await explorer.getByRole("link", { name: "One clear idea" }).click();
  await page.waitForURL("**#first-idea");
  await explorer.waitFor({ state: "hidden" });
  assert.equal(await page.locator(".cg-screen").count(), 0);
  await page.goto(`${url}?view=reading#first-idea`);
  await page.getByRole("link", { name: "Ontology: Main idea" }).click();
  await page.getByText("Main idea explains Concrete case", { exact: true }).waitFor();
  await page.goto(`${url}?slide=ontology&concept=idea`);
  await page.waitForURL("**#ontology&concept=idea");
  await explorer.getByRole("button", { name: "Leave neighborhood" }).click();
  await explorer.locator(".cg-n").nth(2).waitFor();
  await explorer.locator(".cg-n").first().click();
  await explorer.getByRole("button", { name: "Focus on neighborhood" }).click();
  await graph.waitFor();
  assert.equal(await explorer.locator(".cg-n").count(), 2);
  await graph.press("Escape");
  await explorer.getByRole("complementary").waitFor({ state: "hidden" });
  await explorer.getByRole("button", { name: "Leave neighborhood" }).click();
  await explorer.getByRole("button", { name: "Filters" }).click();
  for (const [label, value, count] of [["Topic", "Evidence", 1], ["Domain", "Research", 2],
    ["Concept type", "Example", 2], ["Relationship type", "uses", 2]]) {
    const select = explorer.getByRole("combobox", { name: label });
    await select.selectOption(value);
    await graph.waitFor();
    assert.equal(await explorer.locator(".cg-n").count(), count, label);
    await select.selectOption("");
  }
  for (let i = 0; i < 1000; i++) {
    nodes.push({ ...ok, id: `item-${i}`, label: `Item ${i}`, type: "Example" });
    edges.push({ ...ok, source: "idea", target: `item-${i}`, type: "explains" });
  }
  await refresh();
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(`${url}?large#ontology`);
  await page.locator("body.light .cr-concepts .cg").waitFor();
  assert.ok(await explorer.locator(".cg-n").count() <= 32);
  await explorer.getByRole("button", { name: "Next graph page" }).click();
  await explorer.getByText("Page 2 of 63").waitFor();
  const search = explorer.getByRole("searchbox");
  await search.fill("item-999");
  await search.press("Enter");
  await explorer.locator("aside strong").getByText("Item 999", { exact: true }).waitFor();
  await page.waitForURL("**#ontology&concept=item-999");
  assert.equal(await explorer.locator(".cg-n").count(), 2);
  assert.ok(requests.every(path => path.startsWith(url)), requests.join("\n"));
  assert.ok(requests.includes(`${url}msagl.js`));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Previous slide", exact: true }).click();
  await page.waitForURL("**#bibliography");
  await page.getByRole("button", { name: "Next slide", exact: true }).click();
  await graph.waitFor();
  assert.equal((await explorer.boundingBox()).width, 390);
  nodes.length = 0;
  await refresh();
  await page.goto(`${url}?omitted#bibliography`);
  await page.locator(".active.cr-bib-auto").waitFor();
  assert.equal(await page.locator(".cr-ontology").count(), 0);
  assert.equal(await page.getByRole("button", { name: "Next slide", exact: true }).isDisabled(), true);
  assert.deepEqual(errors, []);
});
