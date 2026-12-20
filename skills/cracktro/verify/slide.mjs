#!/usr/bin/env node
import createDebug from "../debug.mjs";
import { isMain } from "../is-main.mjs";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { deckSource, findLayoutRoot, LAYOUT, loadLayout } from "../build/layout.js";
import { formatFinding, runLint } from "../build/lint.js";
import { parseSlides } from "../build/slides.js";
import { startPreview } from "../serve.mjs";
import { extractURL, signals as computeSignals } from "../story/rank.mjs";
import { run as runDiagnose } from "./diagnose.mjs";
import { verifyOverflow } from "./overflow.mjs";
import { launchBrowser, loadPlaywright, shoot } from "./shoot.mjs";
import { smoke } from "./smoke.mjs";

const dbg = createDebug("cracktro:verify");

export const HELP = `Usage: node <skill-dir>/verify/slide.mjs [url] [ids...] [options]

Verify one or more slides end-to-end in a single Chromium browser launch:
  1. Static deck/CSS/slides.md lint (scoped to [ids...] + deck-wide rules)
  2. Hash smoke, SVG namespace, DOM-string leak, and stepped-slide contract
  3. Overflow, text overlap, and box-bleed across every consumed step
  4. Optional step-by-step screenshots (--out) across themes
  5. Optional animation/accessibility and text-surface scans in both themes (--diagnose)
  6. Optional story-rank signals & deterministic flags (--signals)

If [url] is omitted (first positional is not http:/https:/file:), starts an
ephemeral loopback server from the nearest .github/cracktro.md layout.

  --root <dir>         Repository root for static lint & auto-serve (default: cwd)
  --out <dir>          Capture PNG frames per slide/step (into <dir>/<theme> if >1 theme)
  --themes <list>      Comma-separated themes: light, dark, or light,dark
                       (default: light,dark when --out is set, else light)
  --tolerance <px>     Allowed stage overflow in px (default: 1)
  --diagnose           Also run verify/diagnose.mjs scan on target slides
  --signals            Also extract full-motion story signals & flags
  --no-lint            Skip static build/lint checks
  --strict             Fail on lint or diagnose warnings too
  --json               Print structured JSON summary to stdout
  --timeout <ms>       Load and settle timeout (default: 10000)
  --help               Show help without requiring a browser

Exit 0: clean; 1: verification findings; 2: usage, server or browser error.
`;

function isDeckUrl(value) {
  return /^(?:https?|file):\/\//i.test(String(value || ""));
}

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      root: { type: "string" },
      out: { type: "string" },
      themes: { type: "string" },
      tolerance: { type: "string", default: "1" },
      diagnose: { type: "boolean" },
      signals: { type: "boolean" },
      "no-lint": { type: "boolean" },
      strict: { type: "boolean" },
      json: { type: "boolean" },
      timeout: { type: "string", default: "10000" },
    },
  });
  if (values.help) return { help: true };
  let url = null;
  let rawIds = positionals;
  if (positionals.length && isDeckUrl(positionals[0])) {
    const parsed = new URL(positionals[0]);
    if (!["http:", "https:", "file:"].includes(parsed.protocol)) {
      throw new Error("Deck URL must use http:, https: or file:.");
    }
    url = parsed.href;
    rawIds = positionals.slice(1);
  }
  const ids = [...new Set(rawIds.flatMap(s => s.split(",")).map(s => s.trim()).filter(Boolean))];
  const defaultThemes = values.out ? "light,dark" : "light";
  const themes = [...new Set((values.themes ?? defaultThemes).split(",").map(s => s.trim()).filter(Boolean))];
  if (!themes.length || themes.some(t => t !== "light" && t !== "dark")) {
    throw new Error("--themes must be a comma-separated list of light and/or dark.");
  }
  const timeout = Number(values.timeout);
  const tolerance = Number(values.tolerance);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  if (!values.tolerance.trim() || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new Error("--tolerance must be a finite nonnegative number.");
  }
  return {
    url,
    ids,
    root: resolve(values.root ?? process.cwd()),
    outDir: values.out ? resolve(values.out) : null,
    themes,
    tolerance,
    diagnose: !!values.diagnose,
    signals: !!values.signals,
    lint: !values["no-lint"],
    strict: !!values.strict,
    json: !!values.json,
    timeout,
  };
}

function filterLintForSlides(report, ids) {
  if (!ids.length) return report;
  const wanted = new Set(ids);
  const findings = report.findings.filter(f => !f.slideId || wanted.has(f.slideId));
  return {
    ...report,
    findings,
    errors: findings.filter(f => f.severity === "error"),
    warnings: findings.filter(f => f.severity === "warning"),
  };
}

function diagnoseTargetUrl(rawUrl) {
  const u = new URL(rawUrl);
  u.searchParams.set("diagnose", "");
  return u.href.replace(/diagnose=(?=&|#|$)/, "diagnose");
}

export async function verifySlide(options, { chromium, browser: externalBrowser, log = console.log } = {}) {
  const {
    ids = [],
    root = process.cwd(),
    outDir = null,
    themes = outDir ? ["light", "dark"] : ["light"],
    tolerance = 1,
    diagnose = false,
    signals = false,
    lint = true,
    strict = false,
    timeout = 10000,
  } = options;
  const layoutRoot = findLayoutRoot(root);
  const hasLayout = !!(layoutRoot && existsSync(join(layoutRoot, LAYOUT)));
  dbg("verify root=%s layoutRoot=%s hasLayout=%s ids=%s themes=%s", root, layoutRoot, hasLayout, ids.length ? ids.join(",") : "(all)", themes.join(","));
  dbg("options tolerance=%s timeout=%s lint=%s strict=%s diagnose=%s signals=%s out=%s url=%s", tolerance, timeout, lint, strict, diagnose, signals, outDir, options.url || "(auto-serve)");
  const summary = {
    ok: true,
    ids,
    lint: null,
    smoke: null,
    overflow: {},
    screenshots: {},
    diagnose: null,
    signals: null,
  };

  if (lint && hasLayout) {
    const rawLint = runLint({ root: layoutRoot });
    const filtered = filterLintForSlides(rawLint, ids);
    summary.lint = {
      errors: filtered.errors.length,
      warnings: filtered.warnings.length,
      findings: filtered.findings,
    };
    dbg("lint errors=%d warnings=%d (raw %d findings)", filtered.errors.length, filtered.warnings.length, rawLint.findings.length);
    if (filtered.errors.length || (strict && filtered.warnings.length)) summary.ok = false;
  } else {
    dbg("lint skipped: %s", !lint ? "--no-lint" : "no layout");
  }

  let preview = null;
  let browser = externalBrowser || null;
  const ownBrowser = !browser;
  try {
    let url = options.url;
    if (!url) {
      preview = await startPreview({ cwd: layoutRoot || root, port: 0 });
      url = preview.url;
      dbg("preview started at %s", url);
    }
    summary.url = url;
    if (ownBrowser) {
      chromium ||= await loadPlaywright();
      browser = await launchBrowser(chromium);
      dbg("launched own browser");
    } else {
      dbg("using external browser");
    }

    const smokeStart = Date.now();
    summary.smoke = await smoke({ url, ids, timeout, browser, log: () => {} });
    dbg("smoke slides=%s in %dms", summary.smoke?.slides, Date.now() - smokeStart);

    for (const theme of themes) {
      const overflowStart = Date.now();
      const ov = await verifyOverflow({ url, ids, timeout, tolerance, theme, browser, log: () => {} });
      summary.overflow[theme] = ov;
      dbg("overflow theme=%s frames=%s findings=%d overlaps=%d bleeds=%d in %dms", theme, ov.frames, ov.findings.length, ov.overlaps.length, ov.bleeds.length, Date.now() - overflowStart);
      if (ov.findings.length || ov.overlaps.length || ov.bleeds.length) summary.ok = false;
      if (outDir) {
        const themeOut = themes.length > 1 ? join(outDir, theme) : outDir;
        const shootStart = Date.now();
        summary.screenshots[theme] = await shoot({ url, ids, outDir: themeOut, timeout, theme, browser, log: () => {} });
        dbg("screenshots theme=%s dir=%s frames=%s in %dms", theme, themeOut, summary.screenshots[theme]?.frames, Date.now() - shootStart);
      }
    }

    if (diagnose) {
      const diagStart = Date.now();
      const themes = {};
      for (const theme of ["light", "dark"]) {
        const diag = await runDiagnose({
          url: diagnoseTargetUrl(url),
          command: "scan",
          args: ids,
          samples: 1,
          limit: 40,
          errorsOnly: !strict,
          strict,
          theme,
          timeout: Math.max(timeout, 15000),
        }, { browser });
        themes[theme] = diag.output;
        dbg("diagnose theme=%s exitCode=%s", theme, diag.exitCode);
        if (diag.exitCode !== 0) summary.ok = false;
      }
      const light = themes.light;
      summary.diagnose = {
        ...light,
        errors: Object.values(themes).reduce((total, result) => total + (result.errors ?? 0), 0),
        warnings: Object.values(themes).reduce((total, result) => total + (result.warnings ?? 0), 0),
        themes,
      };
      dbg("diagnose completed both themes in %dms", Date.now() - diagStart);
    }

    if (signals) {
      const signalsStart = Date.now();
      const extract = await extractURL({ url, ids, timeout, browser });
      dbg("signals extracted records=%d in %dms; layout=%s", extract?.length, Date.now() - signalsStart, hasLayout);
      if (hasLayout) {
        const layout = loadLayout(layoutRoot);
        const slides = parseSlides(readFileSync(layout.slides, "utf8"), layout.slides);
        const deck = deckSource(layout.deck);
        summary.signals = computeSignals(extract, slides, deck, { ids });
      } else {
        summary.signals = { records: extract, missing: [] };
      }
    }
  } catch (error) {
    dbg("verification aborted: %s", error?.message);
    throw error;
  } finally {
    dbg("cleanup ownBrowser=%s preview=%s", ownBrowser, !!preview);
    if (ownBrowser && browser) await browser.close();
    if (preview) await new Promise(res => preview.server.close(res));
  }

  dbg("result ok=%s json=%s", summary.ok, !!options.json);
  if (!options.json) {
    if (summary.lint) {
      for (const f of summary.lint.findings) log(`lint: ${formatFinding(f)}`);
    }
    log(`smoke: ${summary.smoke.slides} slide(s) resolved cleanly`);
    for (const [theme, ov] of Object.entries(summary.overflow)) {
      const count = ov.findings.length + ov.overlaps.length + ov.bleeds.length;
      log(`overflow (${theme}): ${count === 0 ? "PASS" : `FAIL (${ov.findings.length} overflow, ${ov.overlaps.length} overlap, ${ov.bleeds.length} bleed)`} across ${ov.frames} frame(s)`);
      for (const f of ov.findings) log(`  OVERFLOW ${f.slide} step ${f.step}: ${f.selector}`);
      for (const o of ov.overlaps) log(`  OVERLAP ${o.slide} step ${o.step}: ${o.selector} vs ${o.otherSelector}`);
      for (const b of ov.bleeds) log(`  BLEED ${b.slide} step ${b.step}: ${b.selector} -> ${b.boxSelector}`);
    }
    for (const [theme, sc] of Object.entries(summary.screenshots)) {
      log(`screenshots (${theme}): ${sc.frames} frame(s) from ${sc.slides} slide(s)`);
    }
    if (summary.diagnose) {
      for (const [theme, result] of Object.entries(summary.diagnose.themes)) {
        log(`diagnose (${theme}): ${result.errors ?? 0} error(s), ${result.warnings ?? 0} warning(s)`);
        const findings = result.findings ?? result.slides?.flatMap(slide => slide.findings ?? []) ?? [];
        for (const f of findings.filter(finding => finding.rule === "see-through-text")) {
          log(`  SEE-THROUGH-TEXT (${theme}): ${f.selector} at ${f.firstSeen} (step ${f.step})`);
        }
      }
    }
    if (summary.signals) {
      const flagged = summary.signals.records.filter(r => r.flags?.length);
      log(`signals: ${summary.signals.records.length} record(s)${flagged.length ? `; flagged: ${flagged.map(r => `${r.id}[${r.flags.join(",")}]`).join(", ")}` : "; 0 flags"}`);
    }
    log(`${summary.ok ? "PASS" : "FAIL"}: slide verification ${summary.ok ? "clean" : "found issues"}`);
  } else {
    log(JSON.stringify(summary, null, 2));
  }

  return summary;
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) {
      console.log(HELP);
    } else {
      const summary = await verifySlide(options);
      process.exitCode = summary.ok ? 0 : 1;
    }
  } catch (error) {
    console.error(`cracktro slide: ${error.message}`);
    process.exitCode = 2;
  }
}
