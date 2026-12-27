#!/usr/bin/env node
import createDebug from "../debug.mjs";
import { isMain } from "../is-main.mjs";
import { existsSync, readdirSync, readFileSync, statSync, watch } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { deckSource, findLayoutRoot, findWorkspace, LAYOUT, loadLayout } from "../build/layout.js";
import { checkImages } from "../build/images.js";
import { formatFinding, runLint } from "../build/lint.js";
import { loadSlides } from "../build/slides.js";
import { slideSections } from "../edit/reorder.mjs";
import { startPreview } from "../serve.mjs";
import { workspace } from "../workspace.mjs";
import { chartFailure, extractURL, signals as computeSignals } from "../story/rank.mjs";
import { run as runDiagnose } from "./diagnose.mjs";
import { checkOverflow, verifyOverflow } from "./overflow.mjs";
import { launchBrowser, loadPlaywright, shoot, withDeckPage, writeSheets } from "./shoot.mjs";
import { checkSlides } from "./smoke.mjs";

const dbg = createDebug("cracktro:verify");

export const HELP = `Usage: node <skill-dir>/verify/slide.mjs [url] [ids...] [options]

Verify one or more slides end-to-end in a single Chromium browser launch:
  1. Static deck/CSS/slides.md lint (scoped to [ids...] + deck-wide rules)
  2. Hash smoke, SVG namespace, DOM-string leak, and stepped-slide contract
  3. Overflow, text overlap, box-bleed and registered image checks at every step
  4. Optional step-by-step screenshots (--out) across browser color preferences
  5. Optional animation/accessibility and text-surface scans in both preferences (--diagnose)
  6. Optional story-rank signals & deterministic flags (--signals)

If [url] is omitted (first positional is not http:/https:/file:), starts an
ephemeral loopback server from the nearest layout. One-shot workspace checks
preview the assembled member with its shared runtime.

  --root <dir>         Repository root for static lint & auto-serve (default: cwd)
  --out <dir>          Capture PNG frames per slide/step (into <dir>/<theme> if >1 theme)
  --sheet              Also write <dir>/<id>.sheet.png with labelled steps and themes
  --themes <list>      Emulate browser color preferences: light, dark, or light,dark
                       (default: light,dark when --out is set, else light)
  --tolerance <px>     Allowed stage overflow in px (default: 1)
  --diagnose           Also run verify/diagnose.mjs scan on target slides
  --signals            Also extract full-motion story signals & flags
  --no-lint            Skip static build/lint checks
  --strict             Fail on lint or diagnose warnings too
  --brief              Print one line per slide and browser color preference with the first failure
  --watch              Recheck one local slide on JS, CSS or Markdown edits
                       (implies --brief; no URL; Ctrl+C to stop)
  --json [file]        Save full JSON to a file, or print it to stdout if bare
                       (use --json=file for ambiguous names; --brief and --watch need a file)
  --timeout <ms>       Load and settle timeout (default: 10000)
  --help               Show help without requiring a browser

Exit 0: clean; 1: verification findings; 2: usage, server or browser error.
`;

function isDeckUrl(value) {
  return /^(?:https?|file):\/\//i.test(String(value || ""));
}

export function parseCLI(args) {
  // parseArgs has no optional values. Preserve `--json <slide-id>` and `--json <url>`.
  const end = args.indexOf("--");
  const jsonArgs = args.map((arg, i) => {
    if (arg !== "--json" || (end >= 0 && i > end)) return arg;
    const next = args[i + 1];
    const file = next && !next.startsWith("-") && !isDeckUrl(next)
      && (args.includes("--brief") || /[/\\]|\.json$/i.test(next));
    return file ? arg : "--json=";
  });
  const { values, positionals } = parseArgs({
    args: jsonArgs,
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      root: { type: "string" },
      out: { type: "string" },
      sheet: { type: "boolean" },
      themes: { type: "string" },
      tolerance: { type: "string", default: "1" },
      diagnose: { type: "boolean" },
      signals: { type: "boolean" },
      "no-lint": { type: "boolean" },
      strict: { type: "boolean" },
      brief: { type: "boolean" },
      watch: { type: "boolean" },
      json: { type: "string" },
      timeout: { type: "string", default: "10000" },
    },
  });
  if (values.help) return { help: true };
  if (values.sheet && !values.out) throw new Error("--sheet requires --out <dir>.");
  if ((values.brief || values.watch) && values.json === "") {
    throw new Error(`Use ${values.watch ? "--watch" : "--brief"} --json <file> to keep JSON off stdout.`);
  }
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
  if (values.watch && (url || ids.length !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ids[0]))) {
    throw new Error("--watch requires one local slide id and no URL.");
  }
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
    sheet: !!values.sheet,
    themes,
    tolerance,
    diagnose: !!values.diagnose,
    signals: !!values.signals,
    lint: !values["no-lint"],
    strict: !!values.strict,
    brief: !!(values.brief || values.watch),
    watch: !!values.watch,
    json: values.json === "",
    jsonFile: values.json ? resolve(values.json) : null,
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

function slideFindings(summary, id, theme) {
  const ov = summary.overflow[theme];
  const overflow = [];
  for (const [kind, findings] of [["overflow", ov?.findings], ["overlap", ov?.overlaps], ["bleed", ov?.bleeds], ["image", ov?.images]]) {
    for (const f of findings ?? []) if (f.slide === id) overflow.push({ ...f, kind });
  }
  const scan = summary.diagnose?.themes[theme];
  const diagnose = scan && (scan.slides ?? [scan]).find(s => s.slide === id);
  return { overflow, diagnose };
}

export function briefLines(summary, ids, strict) {
  const themes = new Set([...Object.keys(summary.overflow), ...Object.keys(summary.diagnose?.themes ?? {})]);
  const lines = [];
  for (const id of ids) {
    const lint = summary.lint?.findings.filter(f => !f.slideId || f.slideId === id);
    const rules = lint && [...new Set(lint.map(f => f.rule))];
    const failure = lint?.find(f => f.severity === "error" || strict);
    const record = summary.signals?.records.find(r => r.id === id);
    // liveness fails on the same reason: surface it on every edit, not only at the deck gate
    const chart = record?.chartMotion || record?.visualization ? chartFailure(record) : null;
    for (const theme of themes) {
      const { overflow, diagnose } = slideFindings(summary, id, theme);
      const ov = overflow.sort((a, b) => a.step - b.step)[0];
      const diag = diagnose?.findings.find(f => f.severity === "error" || strict);
      let first = "-";
      if (failure) first = formatFinding(failure);
      else if (ov) first = `${ov.kind} step ${ov.step}: ${ov.selector}`;
      else if (diag) first = `${diag.rule ?? diag.kind} at ${diag.firstSeen}: ${diag.selector ?? diag.element ?? diag.message ?? ""}`;
      else if (chart) first = `chart: ${chart}`;
      const failed = failure || ov || diagnose?.errors || (strict && diagnose?.warnings) || chart;
      const fields = [
        id, `pref=${theme}`, failed ? "FAIL" : "ok",
        `lint=${rules ? rules.join(",") || "-" : "skip"}`,
        `overflow=${summary.overflow[theme] ? overflow.length : "skip"}`,
        `diagnose=${diagnose ? `${diagnose.errors}/${diagnose.warnings}` : "skip"}`,
        `flags=${record?.flags ? record.flags.join(",") || "-" : "skip"}`,
      ];
      if (record) fields.push(`captionOverlap=${record.captionOverlap ?? "-"}`, `final=${record.final}`);
      lines.push([...fields, `first=${first}`].join(" ").replace(/\s+/g, " ").trim());
    }
  }
  return lines;
}

function markFrames(summary, slides, themes) {
  for (const [id, frames] of slides) {
    for (const theme of themes) {
      const { overflow, diagnose } = slideFindings(summary, id, theme);
      const steps = new Set(overflow.map(f => f.step));
      // Scan coalesces recurring findings, and some kinds only carry sub-step addresses.
      const spans = (diagnose?.findings ?? []).map(f => {
        const first = f.step ?? Number(f.firstSeen?.match(/@(\d+)/)?.[1]);
        const last = f.lastSeen ? Number(f.lastSeen.match(/@(\d+)/)?.[1]) : first;
        return { first, last };
      });
      for (const frame of frames) {
        if (frame.theme !== theme) continue;
        frame.marked = steps.has(frame.step) || spans.some(({ first, last }) => frame.step >= first && frame.step <= last);
      }
    }
  }
}

export async function verifySlide(options, { chromium, browser: externalBrowser, log = console.log } = {}) {
  const {
    ids = [],
    root = process.cwd(),
    outDir = null,
    sheet = false,
    themes = outDir ? ["light", "dark"] : ["light"],
    tolerance = 1,
    diagnose = false,
    signals = false,
    lint = true,
    strict = false,
    timeout = 10000,
  } = options;
  if (sheet && !outDir) throw new Error("--sheet requires --out <dir>.");
  const layoutRoot = findLayoutRoot(root);
  const layout = layoutRoot && (lint || signals) ? loadLayout(layoutRoot) : null;
  dbg("verify root=%s layoutRoot=%s hasLayout=%s ids=%s themes=%s", root, layoutRoot, !!layoutRoot, ids.length ? ids.join(",") : "(all)", themes.join(","));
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

  if (lint && layout) {
    const rawLint = runLint(layout);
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
    // a silent skip hid slides/step-count-sync until ci in a paper draft trial
    if (lint) summary.lintSkipped = `no layout at or above ${root}; pass --root <layout root> to lint Steps counts and CSS`;
  }

  let preview = null;
  const frames = new Map();
  let verifiedIds;
  let browser = externalBrowser || null;
  const ownBrowser = !browser;
  try {
    let url = options.url;
    if (!url) {
      const host = layoutRoot && findWorkspace(layoutRoot);
      preview = host
        ? await workspace(["preview", relative(host, layoutRoot) || ".", "--root", host, "--port", "0"])
        : await startPreview({ cwd: layoutRoot || root, port: 0 });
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

    const overflow = async (theme, page, selected) => {
      const start = Date.now();
      const settings = { timeout, tolerance, log: () => {} };
      const ov = page
        ? await checkOverflow(page, selected, settings)
        : await verifyOverflow({ url, ids, theme, browser, ...settings });
      dbg("overflow theme=%s frames=%s findings=%d overlaps=%d bleeds=%d in %dms", theme, ov.frames, ov.findings.length, ov.overlaps.length, ov.bleeds.length, Date.now() - start);
      return ov;
    };
    const smokeStart = Date.now();
    summary.smoke = await withDeckPage({ url, ids, timeout, browser }, async (page, selected, allSlides) => {
      verifiedIds = selected.map(slide => slide.id);
      if (sheet) for (const id of verifiedIds) frames.set(id, []);
      const smoke = await checkSlides(page, selected, { timeout, allSlides });
      dbg("smoke slides=%s in %dms", smoke.slides, Date.now() - smokeStart);
      // The light overflow walk restarts the slide, so watch can reuse this fresh reduced-motion page.
      if (options.watch && themes[0] === "light") {
        summary.overflow.light = await overflow("light", page, selected);
      }
      return smoke;
    });

    for (const theme of themes) {
      const ov = summary.overflow[theme] ??= await overflow(theme);
      if (ov.findings.length || ov.overlaps.length || ov.bleeds.length || ov.images.length) summary.ok = false;
      if (outDir) {
        const themeOut = themes.length > 1 ? join(outDir, theme) : outDir;
        const shootStart = Date.now();
        summary.screenshots[theme] = await shoot({
          url, ids, outDir: themeOut, timeout, theme, browser, log: () => {},
          onFrame: sheet ? frame => frames.get(frame.id).push({ ...frame, theme }) : undefined,
        });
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

    if (sheet) {
      markFrames(summary, frames, themes);
      summary.sheets = await writeSheets(browser, outDir, frames, themes);
    }

    if (signals) {
      const signalsStart = Date.now();
      const extract = await extractURL({ url, ids, timeout, browser });
      dbg("signals extracted records=%d in %dms; layout=%s", extract?.length, Date.now() - signalsStart, !!layout);
      if (layout) {
        const slides = loadSlides(layout.slides);
        const deck = deckSource(layout.deck);
        summary.signals = computeSignals(extract, slides, deck, { ids, assets: checkImages(layout.deck)?.assets });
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
  if (options.jsonFile) {
    await mkdir(dirname(options.jsonFile), { recursive: true });
    await writeFile(options.jsonFile, JSON.stringify(summary, null, 2) + "\n");
  }
  if (summary.lintSkipped && !options.json) log(`lint: skipped, ${summary.lintSkipped}`);
  if (options.brief) {
    for (const line of briefLines(summary, verifiedIds, strict)) log(line);
  } else if (!options.json) {
    if (summary.lint) {
      for (const f of summary.lint.findings) log(`lint: ${formatFinding(f)}`);
    }
    log(`smoke: ${summary.smoke.slides} slide(s) resolved cleanly`);
    for (const [theme, ov] of Object.entries(summary.overflow)) {
      const count = ov.findings.length + ov.overlaps.length + ov.bleeds.length + ov.images.length;
      log(`overflow (pref=${theme}): ${count === 0 ? "PASS" : `FAIL (${ov.findings.length} overflow, ${ov.overlaps.length} overlap, ${ov.bleeds.length} bleed, ${ov.images.length} image)`} across ${ov.frames} frame(s)`);
      for (const f of ov.images) log(`  IMAGE ${f.slide} step ${f.step}: ${f.id} — ${f.message}`);
      for (const f of ov.findings) log(`  OVERFLOW ${f.slide} step ${f.step}: ${f.selector}`);
      for (const o of ov.overlaps) log(`  OVERLAP ${o.slide} step ${o.step}: ${o.selector} vs ${o.otherSelector}`);
      for (const b of ov.bleeds) log(`  BLEED ${b.slide} step ${b.step}: ${b.selector} -> ${b.boxSelector}`);
    }
    for (const [theme, sc] of Object.entries(summary.screenshots)) {
      log(`screenshots (pref=${theme}): ${sc.frames} frame(s) from ${sc.slides} slide(s)`);
    }
    for (const path of summary.sheets ?? []) log(`sheet: ${path}`);
    if (summary.diagnose) {
      for (const [theme, result] of Object.entries(summary.diagnose.themes)) {
        log(`diagnose (pref=${theme}): ${result.errors ?? 0} error(s), ${result.warnings ?? 0} warning(s)`);
        const findings = result.findings ?? result.slides?.flatMap(slide => slide.findings ?? []) ?? [];
        for (const f of findings) {
          if (f.rule === "see-through-text") log(`  SEE-THROUGH-TEXT (pref=${theme}): ${f.selector} at ${f.firstSeen} (step ${f.step})`);
          if (f.rule === "contrast") log(`  CONTRAST ${f.severity} (pref=${theme}): ${f.element} at ${f.firstSeen} (${f.contrast}:1, need ${f.need}:1)`);
          if (f.kind === "svg-chart-clipped") log(`  SVG-CHART-CLIPPED (pref=${theme}): ${f.element} by ${f.by} at ${f.firstSeen}`);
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

// Watch directories rather than inodes: editors often save by replacing the file.
// Compare inputs so duplicate notifications, unrelated slides and our own outputs are ignored.
function slideVersion({ deck, slides }, id) {
  const markdown = existsSync(slides) ? readFileSync(slides, "utf8") : "";
  const { sections } = slideSections(markdown);
  const files = [
    join(deck, "deck.js"),
    join(deck, "deck", `${id}.js`),
    join(deck, "deck", `${id}.css`),
    ...readdirSync(deck).filter(name => name.endsWith(".css")).sort().map(name => join(deck, name)),
  ];
  if (!sections.length) files.push(join(dirname(slides), "slides", `${id}.md`));
  const versions = files.map(file => {
    const stat = statSync(file, { throwIfNoEntry: false });
    return [file, stat?.ino, stat?.mtimeMs, stat?.size];
  });
  return JSON.stringify([versions, sections.length ? sections.filter(s => s.id === id) : markdown]);
}

async function watchSlide(options) {
  const root = findLayoutRoot(options.root);
  if (!root) throw new Error(`--watch requires a local ${LAYOUT} layout.`);
  const layout = loadLayout(root);
  const dirs = new Set([layout.deck, join(layout.deck, "deck"), dirname(layout.slides), join(dirname(layout.slides), "slides")]);
  const controller = new AbortController();
  let changed = Promise.withResolvers();
  let timer, browser, failure;
  const stop = () => {
    controller.abort();
    clearTimeout(timer);
    changed.resolve();
  };
  const fail = error => {
    if (controller.signal.aborted) return;
    failure = error;
    stop();
  };
  const preview = await startPreview({ cwd: root, port: 0 });
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    browser = await launchBrowser(await loadPlaywright());
    browser.once("disconnected", () => fail(new Error("Chromium disconnected.")));
    for (const dir of dirs) {
      if (!existsSync(dir)) continue;
      watch(dir, { signal: controller.signal }, (_, name) => {
        if (name && !/\.(js|css|md)$/.test(name) && join(dir, name) !== layout.slides) return;
        clearTimeout(timer);
        timer = setTimeout(() => changed.resolve(), 50);
      }).on("error", fail);
    }
    let previous;
    while (!controller.signal.aborted) {
      const version = slideVersion(layout, options.ids[0]);
      if (version !== previous) {
        previous = version;
        try {
          await verifySlide({ ...options, url: preview.url }, { browser });
        } catch (error) {
          if (!controller.signal.aborted) console.error(`${options.ids[0]} ERROR ${error.message.replace(/\s+/g, " ")}`);
        }
      }
      await changed.promise;
      changed = Promise.withResolvers();
    }
    if (failure) throw failure;
  } finally {
    stop();
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
    await Promise.all([browser?.close(), new Promise(res => preview.server.close(res))]);
  }
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) {
      console.log(HELP);
    } else if (options.watch) {
      await watchSlide(options);
    } else {
      const summary = await verifySlide(options);
      process.exitCode = summary.ok ? 0 : 1;
    }
  } catch (error) {
    console.error(`cracktro slide: ${error.message}`);
    process.exitCode = 2;
  }
}
