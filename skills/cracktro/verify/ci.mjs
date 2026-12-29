#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  findLayoutRoot,
  checkBibliography,
  formatFinding,
  injectSlideMetadata,
  inspectDeck,
  loadLayout,
  loadSlides,
  renderCaptions,
  runLint,
} from "../build/index.js";
import { bindPageUrl } from "../build/slides.js";
import createDebug from "../debug.mjs";
import { validateDeckSources } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { formatOverflowDetail, verifyOverflow } from "./overflow.mjs";
import { launchBrowser, loadPlaywright } from "./shoot.mjs";
import { smoke } from "./smoke.mjs";

const dbg = createDebug("cracktro:ci");

export const HELP = `Usage: node <skill-dir>/verify/ci.mjs [options]

Run Cracktro's deterministic consumer-deck CI gate from .github/cracktro.md:
  1. Source layout & symlink hygiene (scaffold --validate-sources)
  2. Canonical slides.md + index.html metadata + deck parity check
  3. Static JS, CSS, slides.md hygiene/step-sync, and test-suite linter
  4. Recorded voice sync check when <voice>/index.js is present
  5. Optional single-browser headless smoke + overflow gate (--serve or --url)

Replaces hand-rolled engine re-tests in consumer Playwright suites.

  --root <dir>         Repository root (default: nearest .github/cracktro.md above cwd)
  --tests <path>       Lint, not run, consumer tests (repeatable; each path must match files)
  --serve              Start an ephemeral loopback preview and run browser smoke + overflow
  --url <url>          Run browser smoke + overflow against an already-running deck URL
  --no-overflow        Skip stage overflow check when --serve or --url is used
  --tolerance <px>     Allowed stage overflow in px (default: 1)
  --strict             Fail on lint or deck-parity warnings too
  --json               Print structured JSON report to stdout
  --timeout <ms>       Browser load/settle timeout (default: 10000)
  --help               Show help without requiring a browser

Coverage: this gate runs source/build/lint/voice checks and optional smoke/overflow.
It does not run Story Rank, story/check, or favicon checks.

Exit 0: clean; 1: validation, lint, voice, smoke or overflow failure; 2: usage or setup error.
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      root: { type: "string" },
      tests: { type: "string", multiple: true },
      serve: { type: "boolean" },
      url: { type: "string" },
      "no-overflow": { type: "boolean" },
      tolerance: { type: "string", default: "1" },
      strict: { type: "boolean" },
      json: { type: "boolean" },
      timeout: { type: "string", default: "10000" },
    },
  });
  if (values.help) return { help: true };
  if (positionals.length) throw new Error("Unexpected positional argument. Use --help for usage.");
  if (values.tests?.some(path => !path.trim())) throw new Error("--tests needs a nonempty test file or directory path.");
  if (values.serve && values.url) throw new Error("Pass either --serve or --url, not both.");
  let url = null;
  if (values.url) {
    const parsed = new URL(values.url);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("--url must use http: or https:.");
    url = parsed.href;
  }
  const timeout = Number(values.timeout);
  const tolerance = Number(values.tolerance);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  if (!values.tolerance.trim() || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new Error("--tolerance must be a finite nonnegative number.");
  }
  return {
    root: resolve(values.root ?? (findLayoutRoot(process.cwd()) || process.cwd())),
    tests: values.tests ?? [],
    serve: !!values.serve,
    url,
    overflow: !values["no-overflow"],
    tolerance,
    strict: !!values.strict,
    json: !!values.json,
    timeout,
  };
}

export function formatOverflowDetails(report, tolerance) {
  const lines = [];
  for (const [kind, rows] of [["OVERFLOW", report.findings], ["OVERLAP", report.overlaps], ["BLEED", report.bleeds], ["IMAGE", report.images]]) {
    const bySlide = new Map();
    for (const row of rows) {
      if (!bySlide.has(row.slide)) bySlide.set(row.slide, new Map());
      const details = bySlide.get(row.slide);
      const detail = formatOverflowDetail(kind, row, tolerance);
      if (!details.has(detail)) details.set(detail, new Set());
      details.get(detail).add(row.step);
    }
    for (const [slide, details] of bySlide) {
      for (const [detail, steps] of [...details].slice(0, 5)) {
        const list = [...steps].slice(0, 10).join(",");
        lines.push(`${kind} ${slide} step${steps.size > 1 ? "s" : ""} ${list}${steps.size > 10 ? ",…" : ""}: ${detail}`);
      }
      if (details.size > 5) lines.push(`${slide}: ${details.size - 5} more ${kind} details (use --json for all findings)`);
    }
  }
  return lines;
}

export async function runCiGate(options, { chromium, browser: externalBrowser, log = console.log } = {}) {
  const {
    root = resolve(findLayoutRoot(process.cwd()) || process.cwd()),
    tests = [],
    serve = false,
    url: explicitUrl = null,
    overflow = true,
    tolerance = 1,
    strict = false,
    timeout = 10000,
  } = options;

  const layoutRoot = findLayoutRoot(root) || root;
  const layout = loadLayout(layoutRoot);
  dbg("gate root=%s layout=%s deck=%s slides=%s", root, layoutRoot, layout.deck, layout.slides);
  dbg("options strict=%s overflow=%s tolerance=%s timeout=%s tests=%d serve=%s url=%s", strict, overflow, tolerance, timeout, tests.length, serve, explicitUrl);
  const report = {
    ok: true,
    root: layoutRoot,
    sources: null,
    build: null,
    lint: null,
    voice: null,
    smoke: null,
    overflow: null,
    errors: [],
  };

  // 1. Source hygiene & layout validation
  validateDeckSources(layoutRoot, relative(layoutRoot, layout.deck), relative(layoutRoot, layout.slides));
  report.sources = {
    deck: relative(layoutRoot, layout.deck),
    slides: relative(layoutRoot, layout.slides),
  };

  // 2. Build metadata & deck inspection
  const slides = loadSlides(layout.slides);
  const indexHtml = await readFile(join(layout.deck, "index.html"), "utf8");
  const pageUrl = layout.url || "https://cracktro.local/deck/";
  const html = layout.url ? indexHtml : bindPageUrl(indexHtml, pageUrl);
  injectSlideMetadata(html, slides, pageUrl, layout.shortUrl);
  renderCaptions(slides);
  if (slides.some(slide => slide.bibliography || slide.bibliographyIndex)) {
    const legacy = indexHtml.includes('src="./reading.js"');
    const name = legacy ? "reading.json" : "captions.json";
    const metadata = await readFile(join(layout.deck, existsSync(join(layout.deck, name)) ? name : legacy ? "reading.js" : "captions.js"), "utf8");
    checkBibliography(slides, metadata);
  }
  const deckDiagnostics = inspectDeck(layout.deck, slides, layout.slides);
  report.build = {
    slides: slides.length,
    bands: deckDiagnostics.order.length,
    warnings: deckDiagnostics.warnings,
  };
  dbg("build slides=%d bands=%d warnings=%d", slides.length, deckDiagnostics.order.length, deckDiagnostics.warnings.length);
  if (strict && deckDiagnostics.warnings.length) {
    report.ok = false;
    for (const w of deckDiagnostics.warnings) report.errors.push(`build warning: ${w}`);
  }

  // 3. Static deck + test linter
  const lintReport = runLint({ root: layoutRoot, tests });
  report.lint = {
    slides: lintReport.slides.length,
    testFiles: lintReport.testFiles.length,
    errors: lintReport.errors.length,
    warnings: lintReport.warnings.length,
    findings: lintReport.findings,
  };
  dbg("lint errors=%d warnings=%d testFiles=%d", lintReport.errors.length, lintReport.warnings.length, lintReport.testFiles.length);
  if (lintReport.errors.length || (strict && lintReport.warnings.length)) {
    report.ok = false;
  }

  // 4. Recorded voice sync check when a voice index exists
  const voiceIndex = join(layout.voice, "index.json");
  if (existsSync(voiceIndex) || existsSync(join(layout.voice, "index.js"))) {
    const voiceScript = fileURLToPath(new URL("../tts/voice.mjs", import.meta.url));
    dbg("voice check spawn %s (index %s)", voiceScript, voiceIndex);
    const voiceStart = Date.now();
    const res = spawnSync(process.execPath, [voiceScript, "check"], { cwd: layoutRoot, encoding: "utf8" });
    dbg("voice check status=%s signal=%s in %dms", res.status, res.signal, Date.now() - voiceStart);
    report.voice = {
      checked: true,
      ok: res.status === 0,
      output: (res.stdout || res.stderr || "").trim(),
    };
    if (res.status !== 0) {
      report.ok = false;
      report.errors.push(`voice check failed: ${report.voice.output}`);
    }
  } else {
    dbg("voice check skipped: no %s", voiceIndex);
    report.voice = { checked: false, ok: true };
  }

  // 5. Optional single-browser runtime gate (--serve or --url)
  if (serve || explicitUrl) {
    let preview = null;
    let browser = externalBrowser || null;
    const ownBrowser = !browser;
    try {
      let targetUrl = explicitUrl;
      if (serve) {
        preview = await startPreview({ cwd: layoutRoot, port: 0 });
        targetUrl = preview.url;
        dbg("preview started at %s", targetUrl);
      }
      dbg("browser gate target=%s externalBrowser=%s", targetUrl, !ownBrowser);
      if (ownBrowser) {
        chromium ||= await loadPlaywright();
        browser = await launchBrowser(chromium);
      }
      try {
        const smokeStart = Date.now();
        report.smoke = await smoke({ url: targetUrl, timeout, browser, log: () => {} });
        dbg("smoke slides=%s in %dms", report.smoke?.slides, Date.now() - smokeStart);
      } catch (err) {
        dbg("smoke failed: %s", err.message);
        report.smoke = { ok: false, error: err.message };
        report.ok = false;
        report.errors.push(`smoke: ${err.message}`);
      }
      if (overflow && report.smoke?.slides) {
        const overflowStart = Date.now();
        const ov = await verifyOverflow({ url: targetUrl, timeout, tolerance, browser, log: () => {} });
        dbg("overflow frames=%s findings=%d overlaps=%d bleeds=%d in %dms", ov.frames, ov.findings.length, ov.overlaps.length, ov.bleeds.length, Date.now() - overflowStart);
        report.overflow = {
          slides: ov.slides,
          frames: ov.frames,
          findings: ov.findings,
          overlaps: ov.overlaps,
          bleeds: ov.bleeds,
          images: ov.images,
        };
        if (ov.findings.length || ov.overlaps.length || ov.bleeds.length || ov.images.length) {
          report.ok = false;
          report.errors.push(`overflow: ${ov.findings.length} overflow, ${ov.overlaps.length} overlap, ${ov.bleeds.length} bleed`);
          for (const f of ov.images) report.errors.push(`image: ${f.slide} step ${f.step}: ${f.id} — ${f.message}`);
        }
      }
    } finally {
      dbg("browser gate cleanup ownBrowser=%s preview=%s", ownBrowser, !!preview);
      if (ownBrowser && browser) await browser.close();
      if (preview) await new Promise(res => preview.server.close(res));
    }
  }

  dbg("result ok=%s errors=%d", report.ok, report.errors.length);
  if (!options.json) {
    log(`sources: ${report.sources.deck} + ${report.sources.slides}`);
    log(`build: ${report.build.slides} slide(s) across ${report.build.bands} band(s)${report.build.warnings.length ? ` (${report.build.warnings.length} warning(s))` : ""}`);
    for (const w of report.build.warnings) log(`  warning: ${w}`);
    for (const f of report.lint.findings) log(`lint: ${formatFinding(f)}`);
    log(`lint: ${report.lint.errors} error(s), ${report.lint.warnings} warning(s)${report.lint.testFiles ? ` across ${report.lint.testFiles} test file(s)` : ""}`);
    if (report.voice.checked) log(`voice: ${report.voice.ok ? "in sync" : "STALE"}`);
    if (report.smoke) {
      log(`smoke: ${report.smoke.slides ? `${report.smoke.slides} slide(s) resolved` : `FAIL (${report.smoke.error})`}`);
    }
    if (report.overflow) {
      const totalIssues = report.overflow.findings.length + report.overflow.overlaps.length + report.overflow.bleeds.length + report.overflow.images.length;
      log(`overflow: ${totalIssues === 0 ? "PASS" : `FAIL (${totalIssues} finding(s))`} across ${report.overflow.frames} frame(s)`);
      for (const line of formatOverflowDetails(report.overflow, tolerance)) log(`  ${line}`);
    }
    log(`${report.ok ? "PASS" : "FAIL"}: cracktro CI gate`);
    log("Coverage: lint, build, source/voice checks, and smoke/overflow when requested.");
    log("Not covered: Story Rank, story/check, favicon.");
  } else {
    log(JSON.stringify(report, null, 2));
  }

  return report;
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) {
      console.log(HELP);
    } else {
      const report = await runCiGate(options);
      process.exitCode = report.ok ? 0 : 1;
    }
  } catch (error) {
    console.error(`cracktro ci: ${error.message}`);
    process.exitCode = 2;
  }
}
