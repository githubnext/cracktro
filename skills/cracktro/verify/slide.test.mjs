import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { readSlidesMarkdown } from "../build/slides.js";
import { findChrome } from "../perf/perf.mjs";
import { loadPlaywright } from "./shoot.mjs";
import { briefLines, parseCLI, verifySlide } from "./slide.mjs";

const CLI = fileURLToPath(new URL("./slide.mjs", import.meta.url));
const SCAFFOLD = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));

test("slide CLI parses optional URL, slide ids, and theme defaults without a browser", () => {
  const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /single Chromium browser launch/);

  const autoServe = parseCLI(["title,close", "--signals"]);
  assert.equal(autoServe.url, null);
  assert.deepEqual(autoServe.ids, ["title", "close"]);
  assert.deepEqual(autoServe.themes, ["light"]);
  assert.equal(autoServe.signals, true);

  const withUrlAndOut = parseCLI(["http://127.0.0.1:4329/cracktro/", "title", "--out", "shots"]);
  assert.equal(withUrlAndOut.url, "http://127.0.0.1:4329/cracktro/");
  assert.deepEqual(withUrlAndOut.ids, ["title"]);
  assert.deepEqual(withUrlAndOut.themes, ["light", "dark"]);

  assert.equal(parseCLI(["title", "--json"]).json, true);
  assert.deepEqual(parseCLI(["--json", "title"]).ids, ["title"]);
  assert.equal(parseCLI(["--json", "report.json"]).jsonFile, join(process.cwd(), "report.json"));
  assert.throws(() => parseCLI(["title", "--brief", "--json"]), /--json <file>/);
  assert.throws(() => parseCLI(["title", "--sheet"]), /requires --out/);

  assert.equal(parseCLI(["--watch", "title"]).brief, true);
  assert.throws(() => parseCLI(["--watch", "title", "--json"]), /--json <file>/);
  for (const args of [[], ["title,close"], ["https://example.org/", "title"], ["../title"]]) {
    assert.throws(() => parseCLI(["--watch", ...args]), /one local slide id/);
  }
});

test("brief output isolates slides and themes and reports only a failing first cause", () => {
  const summary = {
    lint: { findings: [{ slideId: "a", rule: "notes", severity: "warning", message: "missing\ncue", file: "a.js", line: 3 }] },
    overflow: {
      light: { findings: [], overlaps: [{ slide: "a", step: 1, selector: ".label" }], bleeds: [] },
      dark: { findings: [], overlaps: [], bleeds: [] },
    },
    diagnose: { themes: { dark: { slides: [
      { slide: "a", errors: 0, warnings: 0, findings: [] },
      { slide: "b", errors: 1, warnings: 1, findings: [
        { severity: "warning", rule: "contrast", element: "p", firstSeen: "b@0.0" },
        { severity: "error", kind: "clipped", element: "h1", firstSeen: "b@1+52" },
      ] },
    ] } } },
    signals: { records: [{ id: "a", flags: ["topic-title"], captionOverlap: 0, final: "still" }] },
  };
  assert.deepEqual(briefLines(summary, ["a", "b"], false), [
    "a pref=light FAIL lint=notes overflow=1 diagnose=skip flags=topic-title captionOverlap=0 final=still first=overlap step 1: .label",
    "a pref=dark ok lint=notes overflow=0 diagnose=0/0 flags=topic-title captionOverlap=0 final=still first=-",
    "b pref=light ok lint=- overflow=0 diagnose=skip flags=skip first=-",
    "b pref=dark FAIL lint=- overflow=0 diagnose=1/1 flags=skip first=clipped at b@1+52: h1",
  ]);
  assert.match(briefLines(summary, ["a"], true)[1], /dark FAIL .*first=a.js:3: warning: \[notes #a\] missing cue$/);
  summary.signals.records.push({ id: "b", flags: [], final: "steps", chartMotion: { total: 1, animated: 0 } });
  assert.match(briefLines(summary, ["b"], false)[0], /^b pref=light FAIL .*first=chart: 0\/1 charts have qualifying inner motion; animate/);
});

async function fixture(t, flags = []) {
  let baseChromium;
  try {
    baseChromium = await loadPlaywright();
  } catch (err) {
    t.skip(`Browser prerequisite unavailable: ${err.message}`);
    return;
  }
  const chrome = findChrome() || baseChromium.executablePath();
  if (!existsSync(chrome)) {
    t.skip(`Browser prerequisite unavailable: no Chromium at ${chrome}`);
    return;
  }
  const root = mkdtempSync(join(realpathSync(tmpdir()), "cracktro-slide-verify-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"), { recursive: true });
  writeFileSync(join(root, ".github/cracktro.md"), "---\ndeck: public/cracktro\nslides: slides.md\n---\n");
  const res = spawnSync(process.execPath, [SCAFFOLD, "--minimal", ...flags], { cwd: root, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  return { baseChromium, chrome, root };
}

test("@browser a fixed-light deck labels dark as a browser preference, not rendered coverage", async t => {
  const setup = await fixture(t, ["--scheme", "light"]);
  if (!setup) return;
  const { root, chrome } = setup;
  const res = spawnSync(process.execPath, [
    CLI, "title", "--no-lint", "--diagnose", "--themes", "light,dark", "--strict", "--brief", "--json=report.json",
  ], { cwd: root, encoding: "utf8", env: { ...process.env, CHROME_PATH: chrome } });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /^title pref=light ok .*diagnose=0\/0/m);
  assert.match(res.stdout, /^title pref=dark ok .*diagnose=0\/0/m);
  const { diagnose } = JSON.parse(readFileSync(join(root, "report.json"), "utf8"));
  assert.deepEqual(Object.keys(diagnose.themes), ["light", "dark"]);
});

test("@browser watch reloads one local slide once per save, including atomic replacements, CSS and both Markdown formats", async t => {
  const setup = await fixture(t);
  if (!setup) return;
  const { root, chrome } = setup;
  const deck = join(root, "public/cracktro");
  const js = join(deck, "deck/title.js");
  const original = readFileSync(js, "utf8");
  const slides = join(root, "slides.md");
  const part = join(root, "slides/title.md");
  const child = spawn(process.execPath, [CLI, "--watch", "title", "--json", "report.json"], {
    cwd: root, env: { ...process.env, CHROME_PATH: chrome, DEBUG: "" }, timeout: 30000,
  });
  const closed = once(child, "close");
  t.after(async () => { child.kill(); await closed; });
  let stderr = "";
  child.stderr.on("data", chunk => { stderr += chunk; });
  const output = createInterface({ input: child.stdout });
  const lines = [];
  output.on("line", line => lines.push(line));
  const results = output[Symbol.asyncIterator]();
  const next = async expected => {
    const { value } = await results.next();
    assert.match(value ?? "", expected, `${stderr}\n${lines.join("\n")}`);
    return JSON.parse(readFileSync(join(root, "report.json"), "utf8"));
  };
  const clean = /^title pref=light ok /;
  const first = await next(clean);
  writeFileSync(`${js}.tmp`, original.replace("scope: true,", 'scope: true, css: `.minimal h1 { position: absolute; left: 2000px; }`,'));
  renameSync(`${js}.tmp`, js);
  const edited = await next(/^title pref=light FAIL .*overflow=[1-9]/);
  assert.equal(edited.url, first.url);
  assert.equal(edited.overflow.light.findings[0].slide, "title");
  writeFileSync(js, original);
  assert.equal((await next(clean)).url, first.url);
  writeFileSync(join(deck, "deck/title.css"), ".slide { color: black; }");
  await next(clean);
  const body = readFileSync(part, "utf8");
  writeFileSync(part, body.replace("#### Summary", "#### Invalid"));
  await once(child.stderr, "data", { signal: AbortSignal.timeout(10000) });
  assert.match(stderr, /title ERROR .*Invalid/);
  writeFileSync(part, body);
  await next(clean);
  const inline = readSlidesMarkdown(slides);
  writeFileSync(slides, inline);
  await next(clean);
  const revised = inline.replace("{#title}", "revised {#title}");
  writeFileSync(slides, revised);
  await next(clean);
  writeFileSync(slides, revised.replace("{#your-story}", "another {#your-story}"));
  writeFileSync(join(deck, "deck/your-story.js"), "// unrelated edit");
  await delay(800);
  child.kill();
  await closed;
  assert.equal(lines.length, 7, lines.join("\n"));
  assert.equal(stderr.match(/title ERROR/g)?.length, 1, stderr);
});

test("@browser verifySlide runs lint, smoke, light/dark overflow & screenshots, diagnose, and signals in one browser launch", async t => {
  const setup = await fixture(t);
  if (!setup) return;
  const { root, baseChromium, chrome } = setup;
  let launches = 0;
  const chromium = {
    launch: options => {
      launches++;
      return baseChromium.launch({ ...options, executablePath: chrome });
    },
  };
  const output = [];
  const outDir = join(root, "shots");
  const summary = await verifySlide(
    {
      root,
      ids: ["title"],
      outDir,
      themes: ["light", "dark"],
      diagnose: true,
      signals: true,
      timeout: 10000,
      json: true,
    },
    { chromium, log: line => output.push(line) }
  );

  assert.equal(summary.ok, true, JSON.stringify(summary));
  assert.equal(output.length, 1);
  assert.deepEqual(JSON.parse(output[0]), JSON.parse(JSON.stringify(summary)));
  assert.equal(launches, 1, "smoke, light/dark overflow, light/dark screenshots, diagnose, and signals must share one Chromium launch");
  assert.deepEqual(Object.keys(summary.diagnose.themes), ["light", "dark"]);
  assert.equal(summary.smoke.slides, 1);
  assert.equal(readdirSync(join(outDir, "light")).some(f => f.endsWith(".png")), true);
  assert.equal(readdirSync(join(outDir, "dark")).some(f => f.endsWith(".png")), true);
  assert.equal(summary.signals.records.length, 1);
  assert.equal(summary.signals.records[0].id, "title");
});

test("@browser brief CLI saves full JSON and a labelled 3x2 sheet marking overflow and non-strict diagnose warnings", async t => {
  const setup = await fixture(t);
  if (!setup) return;
  const { root, baseChromium, chrome } = setup;
  writeFileSync(join(root, "public/cracktro/deck/title.js"), `
    window.CracktroDeck.slide({
      id: "title",
      build({ h, stepper }) {
        const label = h("p", {}, "Example");
        const el = h("section", { class: "slide" }, label);
        const dark = matchMedia("(prefers-color-scheme: dark)").matches;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        label.style.cssText = "position:absolute;top:300px;font:32px sans-serif;white-space:nowrap";
        return { group: "title", el, ...stepper(2, { onStep(step) {
          label.style.left = reduced && !dark && step === 1 ? "1900px" : "200px";
          label.style.background = "white";
          label.style.color = dark && step === 2 ? "#aaa" : "black";
        } }) };
      },
    });`);
  const args = ["title", "--no-lint", "--diagnose", "--out", "shots", "--sheet", "--brief", "--json", "reports/out.json"];
  const res = spawnSync(process.execPath, [CLI, ...args], { cwd: root, encoding: "utf8", env: { ...process.env, CHROME_PATH: chrome } });
  assert.equal(res.status, 1, res.stderr || res.stdout);
  const lines = res.stdout.trim().split("\n");
  assert.equal(lines.length, 2, res.stdout);
  assert.match(lines[0], /^title pref=light FAIL lint=skip overflow=[1-9]\d* .*first=overflow step 1: /);
  assert.match(lines[1], /^title pref=dark ok lint=skip overflow=0 diagnose=0\/1 .*first=-$/);
  const summary = JSON.parse(readFileSync(join(root, "reports/out.json"), "utf8"));
  assert.equal(summary.ok, false);
  assert.equal(summary.diagnose.themes.light.errors, 0);
  assert.deepEqual(summary.diagnose.themes.light.findings, []);
  assert.equal(summary.diagnose.themes.dark.findings[0].rule, "contrast");
  assert.deepEqual(summary.sheets, [join(root, "shots/title.sheet.png")]);
  for (const theme of ["light", "dark"]) assert.equal(readdirSync(join(root, "shots", theme)).length, 3);

  const browser = await baseChromium.launch({ executablePath: chrome });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const cells = await page.evaluate(async png => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    return Array.from({ length: 6 }, (_, i) => {
      const x = Math.round(i % 3 * image.width / 3), y = Math.floor(i / 3) * image.height / 2;
      const [r, g] = ctx.getImageData(x + 1, y + 100, 1, 1).data;
      const label = ctx.getImageData(x + 4, y, 100, 25).data;
      const labelled = label.some((value, j) => j % 4 === 1 && value > 230);
      return { marked: r > g, labelled };
    });
  }, readFileSync(summary.sheets[0], "base64"));
  assert.ok(cells.every(cell => cell.labelled));
  assert.deepEqual(cells.map(cell => cell.marked), [false, true, false, false, false, true]);

  const output = [];
  const warningsOnly = await verifySlide(
    { root, ids: ["title"], lint: false, themes: ["dark"], diagnose: true },
    { browser, log: line => output.push(line) }
  );
  assert.equal(warningsOnly.ok, true, output.join("\n"));
  assert.match(output.join("\n"), /CONTRAST warning \(pref=dark\): .* at title@2.*:1, need 3:1/);
});
