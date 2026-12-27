import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { findChrome } from "../perf/perf.mjs";
import { startPreview } from "../serve.mjs";
import { loadPlaywright } from "./shoot.mjs";
import { inspectSpread, parseCLI, spatial, summarize } from "./spatial.mjs";

test("spatial CLI validates arguments and reports the pane quality metric", () => {
  const help = spawnSync(process.execPath, [new URL("./spatial.mjs", import.meta.url).pathname, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /percentage of panes/);
  assert.equal(new URL(parseCLI(["https://example.test/talk?layout=grid"]).url).searchParams.get("layout"), "spatial");
  for (const args of [[], ["file:///talk"], ["https://example.test", "--timeout", "0"], ["https://example.test", "extra"]])
    assert.throws(() => parseCLI(args));
  const report = summarize([
    { id: "good", title: true, graphic: true, characters: 120, textBlocks: 4 },
    { id: "dense", title: true, graphic: true, characters: 121, textBlocks: 1 },
    { id: "missing", title: false, graphic: false, characters: 0, textBlocks: 5 },
  ]);
  assert.equal(report.percent, 33.3);
  assert.deepEqual(report.panes.map(p => p.findings), [[], ["dense-visual"], ["missing-title", "missing-graphic", "dense-visual"]]);
  assert.throws(() => summarize([]), /No spatial panes/);
});

test("@browser spatial verifier inspects selected parts and walks every real spread", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); } catch (error) {
    return t.skip(`Browser prerequisite unavailable: ${error.message}`);
  }
  const chrome = findChrome() || chromium.executablePath();
  if (!existsSync(chrome)) return t.skip(`Browser prerequisite unavailable: no Chromium at ${chrome}.`);
  const driver = chromium;
  chromium = { launch: options => driver.launch({ ...options, executablePath: chrome }) };
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<div class="stage">
    <section data-cr-frame="good"><h2 data-cr-part="title">Title</h2><svg data-cr-part="visual" width="100" height="100"><circle r="20" cx="30" cy="30"></circle></svg></section>
    <section data-cr-frame="dense"><h2 data-cr-part="title">Title</h2><div data-cr-part="visual"><svg width="100" height="50"><rect width="20" height="20"></rect></svg><p>${"word ".repeat(30)}</p></div></section>
    <section data-cr-frame="svg-group"><h2 data-cr-part="title">Title</h2><svg width="100" height="50"><g data-cr-part="visual"><circle r="10" cx="20" cy="20"></circle></g></svg></section>
    <section data-cr-frame="multiple"><h2 data-cr-part="title">Title</h2><div data-cr-part="visual"><svg width="20" height="20"><rect width="10" height="10"></rect></svg>${"a".repeat(60)}</div><div data-cr-part="visual">${"b".repeat(60)}</div></section>
    <section data-cr-frame="missing"><h2 data-cr-part="title" style="display:none">Title</h2><div data-cr-part="visual"><svg role="img" width="100" height="50"></svg><p>Only text</p><p hidden>${"hidden ".repeat(30)}</p></div></section>
  </div>`);
  const report = summarize(await inspectSpread(page));
  assert.deepEqual(report.panes.map(p => p.findings), [[], ["dense-visual"], [], ["dense-visual"], ["missing-title", "missing-graphic"]]);
  assert.equal(report.panes[3].characters, 121);
  await page.close();

  const root = mkdtempSync(join(tmpdir(), "cracktro-spatial-verify-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync(process.execPath, [new URL("../scaffold.mjs", import.meta.url).pathname, "--root", root, "--dir", "talk", "--title", "Test"], { stdio: "pipe" });
  const dir = join(root, "talk");
  const { server, url } = await startPreview({ dir, serve: dir, port: 0 });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const result = await spatial({ url, browser, log() {} });
  assert.ok(result.total > 12, "walks multiple spreads");
  assert.equal(new Set(result.panes.map(p => p.id)).size, result.total);
  const command = promisify(execFile);
  const args = [new URL("./spatial.mjs", import.meta.url).pathname, `${url}#${result.panes.at(-1).id}`, "--json"];
  const output = await command(process.execPath, args, { env: { ...process.env, CHROME_PATH: chrome } })
    .then(({ stdout }) => ({ stdout, code: 0 }), error => {
      if (error.code !== 1) throw error;
      return { stdout: error.stdout, code: error.code };
    });
  const cli = JSON.parse(output.stdout);
  assert.equal(cli.total, result.total, "a deep link still walks the entire deck");
  assert.equal(output.code, cli.passed === cli.total ? 0 : 1);
});
