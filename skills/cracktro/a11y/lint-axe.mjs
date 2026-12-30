#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findLayoutRoot, findWorkspace } from "../build/layout.js";
import createDebug from "../debug.mjs";
import { startPreview } from "../serve.mjs";
import { walkSlides, withDeckPage } from "../verify/shoot.mjs";
import { workspace } from "../workspace.mjs";
import { resolveAxePath } from "./axe-path.mjs";

const log = createDebug("cracktro:axe");

export const HELP = `Usage: node <skill-dir>/a11y/lint-axe.mjs (<deck-url> | --serve [--root <dir>]) [--aaa] [--best-practice] [--json]

Run axe-core on the whole page, every slide and each in-slide step, the search,
slide map, share and accessibility dialogs, and the reading view. Also Tab
through the deck chrome at three window widths and flag focus that jumps
backwards against the visible layout (rule cracktro-focus-order).

  --serve          Start an ephemeral local preview server using .github/cracktro.md
  --root <dir>     Layout root or deck directory for --serve (default: process.cwd())
  --aaa            Also check WCAG AAA rules (default: WCAG 2.0-2.2 A and AA)
  --best-practice  Also check axe best-practice rules
  --json           Print the full JSON report
  --timeout <ms>   Load/settle timeout (default: 10000)

color-contrast is left to a11y/lint-contrast.mjs, which checks both color
schemes and settled reveals. Exit 1 for violations, 2 if the lint cannot
complete. Incomplete results need manual review and do not fail the lint.
Requires axe-core and Playwright (see a11y.md for locked setup).`;

async function startLocalPreview(root = process.cwd()) {
  const resolved = resolve(root);
  const layoutRoot = findLayoutRoot(resolved);
  const host = layoutRoot && findWorkspace(layoutRoot);
  return host
    ? workspace(["preview", relative(host, layoutRoot) || ".", "--root", host, "--port", "0"])
    : startPreview(layoutRoot ? { cwd: layoutRoot, port: 0 } : { cwd: resolved, dir: resolved, port: 0 });
}

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, options: {
      serve: { type: "boolean" }, root: { type: "string" },
      aaa: { type: "boolean" }, "best-practice": { type: "boolean" }, json: { type: "boolean" },
      timeout: { type: "string", default: "10000" }, help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return { help: true };
  let url;
  if (values.serve) {
    if (positionals.length > 0) throw new Error("Provide either a deck URL or --serve, not both.");
  } else {
    if (values.root !== undefined) throw new Error("--root requires --serve.");
    if (positionals.length !== 1) throw new Error("Provide one deck URL (or pass --serve). Use --help for usage.");
    url = new URL(positionals[0]);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Serve the deck over HTTP(S) before linting.");
  }
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  return {
    ...(values.serve ? { serve: true } : { url }),
    ...(values.root !== undefined ? { root: resolve(values.root) } : {}),
    aaa: !!values.aaa, bestPractice: !!values["best-practice"], json: !!values.json, timeout,
  };
}

export const DIALOGS = [
  ["search", "Search slides (/)", "Search slides"],
  ["slide-map", "Slide map", "Slide map"],
  ["share", "More tools", "Share a link"],
  ["accessibility", "Accessibility settings", "Accessibility settings"],
];

export const FOCUS_WIDTHS = [1280, 800, 600];

export function axeTags({ aaa = false, bestPractice = false } = {}) {
  const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  if (aaa) tags.push("wcag2aaa", "wcag21aaa", "wcag22aaa");
  if (bestPractice) tags.push("best-practice");
  return tags;
}

// Collapse axe results across the frames of one state: each rule keeps its first occurrence per target.
export function mergeRules(into, rules, step) {
  for (const { id, impact, tags = [], help, helpUrl, nodes } of rules) {
    let rule = into.find(r => r.id === id);
    if (!rule) {
      rule = { id, impact, criteria: tags.filter(tag => /^wcag\d{3,}$/.test(tag)), help, helpUrl, nodes: [] };
      into.push(rule);
    }
    for (const { target, failureSummary } of nodes) {
      const key = JSON.stringify(target);
      if (rule.nodes.some(node => JSON.stringify(node.target) === key)) continue;
      rule.nodes.push({ target, ...(step != null && { step }), failureSummary });
    }
  }
  return into;
}

const sameRow = (a, b) => a.top < b.bottom && b.top < a.bottom;

// stops: the Tab sequence as { label, inStage, top, bottom, left }. Slide content may legitimately flow in columns,
// so only the deck chrome (outside the stage) must read top to bottom and, within a row, left to right.
export function focusOrderFindings(stops, width) {
  const chrome = stops.filter(stop => !stop.inStage && stop.bottom > stop.top);
  const nodes = [];
  for (let i = 1; i < chrome.length; i++) {
    const a = chrome[i - 1], b = chrome[i];
    const backwards = sameRow(a, b) ? b.left < a.left : b.bottom <= a.top;
    if (backwards) nodes.push({
      target: [a.label, b.label],
      failureSummary: `At ${width}px wide, Tab moves from "${a.label}" back to "${b.label}", ${sameRow(a, b) ? "to its left" : "above it"}.`,
    });
  }
  return nodes;
}

async function tabStops(page, limit = 400) {
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.getSelection()?.removeAllRanges();
  });
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const label = el.getAttribute("aria-label") || el.textContent.trim().replace(/\s+/g, " ").slice(0, 60) || el.tagName.toLowerCase();
      return { label, inStage: !!el.closest(".stage"), top: r.top, bottom: r.bottom, left: r.left, key: `${label}@${r.left},${r.top}` };
    });
    if (!stop || stops[0]?.key === stop.key) {
      log("tab sequence ended after %d stop(s): %s", stops.length, !stop ? "focus left the page" : "focus wrapped");
      break;
    }
    stops.push(stop);
    if (i === limit - 1) log("tab sequence hit the %d stop limit without wrapping", limit);
  }
  return stops;
}

export async function lintAxe(page, slides, { axePath, tags, timeout = 10000, maxSteps = 1000 }) {
  await page.evaluate(timeout => window.CracktroDeck.deck().whenSettled({ timeout }), timeout);
  log("injecting axe-core from %s, %d tag(s), maxSteps %d", axePath, tags.length, maxSteps);
  await page.addScriptTag({ path: axePath });
  const run = async (context, rules) => {
    const started = Date.now();
    const results = await runAxe(context, rules);
    log(() => ["axe run %s: %d violation(s) [%s], %d incomplete in %dms", context || "page",
      results.violations.length, results.violations.map(v => v.id).join(","), results.incomplete.length, Date.now() - started]);
    return results;
  };
  const runAxe = (context, rules) => page.evaluate(async ({ context, tags, rules }) => {
    const root = context ? document.querySelector(context) : document;
    const { violations, incomplete } = await window.axe.run(root, {
      runOnly: { type: "tag", values: tags },
      rules: { "color-contrast": { enabled: false }, "color-contrast-enhanced": { enabled: false }, ...rules },
      resultTypes: ["violations", "incomplete"],
    });
    return { violations, incomplete };
  }, { context, tags, rules });
  const states = [];
  const record = (state, results, step) => {
    let entry = states.find(s => s.state === state);
    if (!entry) states.push(entry = { state, violations: [], incomplete: [] });
    mergeRules(entry.violations, results.violations, step);
    mergeRules(entry.incomplete, results.incomplete, step);
  };

  record("page", await run(null));

  await walkSlides(page, slides, { timeout, maxSteps, async visit({ slide, step }) {
    const context = `[data-cracktro-lint="${slide.index}"]`;
    await page.evaluate(({ index, context }) => {
      document.querySelector(context)?.removeAttribute("data-cracktro-lint");
      window.CracktroDeck.deck().slides[index].el.setAttribute("data-cracktro-lint", String(index));
    }, { index: slide.index, context });
    record(`slide:${slide.id}`, await run(context), step);
  } });
  await page.evaluate(() => document.querySelector("[data-cracktro-lint]")?.removeAttribute("data-cracktro-lint"));
  await page.evaluate(timeout => {
    const deck = window.CracktroDeck.deck();
    deck.go(0, { restart: true });
    return deck.whenSettled({ timeout });
  }, timeout);

  for (const [state, buttonName, dialogName] of DIALOGS) {
    const button = page.getByRole("button", { name: buttonName, exact: true });
    if (state !== "share" && !await button.count()) {
      log("skipping %s dialog: no %s button", state, buttonName);
      continue;
    }
    log("checking %s dialog", state);
    // The accessibility launcher is a skip-link style control, shown only while focused.
    await button.evaluate(el => el.click());
    if (state === "share") {
      await page.getByRole("menuitem", { name: dialogName, exact: true }).click({ timeout });
    }
    const panel = page.getByRole("dialog", { name: dialogName, exact: true });
    await panel.waitFor();
    await panel.evaluate(el => el.setAttribute("data-cracktro-lint", "dialog"));
    record(state, await run('[data-cracktro-lint="dialog"]'));
    await panel.evaluate(el => {
      el.removeAttribute("data-cracktro-lint");
      el.close();
    });
  }

  if (await page.evaluate(() => window.CracktroDeck.deck().setView?.("reading") === "reading")) {
    log("checking reading view");
    record("reading", await run("main.cracktro-reader"));
    await page.evaluate(() => window.CracktroDeck.deck().setView("stage"));
  } else log("skipping reading view: it is unavailable");

  const viewport = page.viewportSize();
  for (const width of FOCUS_WIDTHS) {
    log("focus-order check at %dpx", width);
    await page.setViewportSize({ width, height: 720 });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const nodes = focusOrderFindings(await tabStops(page), width);
    log("focus-order at %dpx: %d backwards jump(s)", width, nodes.length);
    if (nodes.length) record("focus-order", { violations: [{
      id: "cracktro-focus-order", impact: "moderate", tags: ["wcag2a", "wcag243"],
      help: "Tab order through the deck controls should follow their visible layout", nodes,
    }], incomplete: [] });
  }
  if (viewport) await page.setViewportSize(viewport);

  return { axe: await page.evaluate(() => window.axe.version), tags, states: states.filter(s => s.violations.length || s.incomplete.length) };
}

export function formatReport({ axe, states }) {
  const lines = [`axe-core ${axe}`];
  for (const { state, violations, incomplete } of states) {
    lines.push(`${state}: ${violations.length} violation(s), ${incomplete.length} to review`);
    for (const { id, impact, criteria, help, nodes } of violations) {
      lines.push(`  ${id} (${[impact, ...criteria].filter(Boolean).join(", ")}): ${help}`);
      for (const { target, step, failureSummary } of nodes.slice(0, 3)) {
        lines.push(`    ${step != null ? `step ${step}: ` : ""}${target.flat().join(" >> ")}${failureSummary && id === "cracktro-focus-order" ? ` — ${failureSummary}` : ""}`);
      }
      if (nodes.length > 3) lines.push(`    … ${nodes.length - 3} more`);
    }
  }
  const total = states.reduce((n, s) => n + s.violations.length, 0);
  lines.push(total ? `${total} rule violation(s).` : "No violations.");
  return lines.join("\n");
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else {
      const axePath = resolveAxePath();
      if (!axePath) throw new Error("axe-core is not installed. See a11y.md for setup or use lint-contrast.mjs for contrast only.");
      const tags = axeTags({ aaa: options.aaa, bestPractice: options.bestPractice });
      let preview = null;
      try {
        const href = options.serve ? (preview = await startLocalPreview(options.root)).url : options.url.href;
        log("linting %s timeout %dms, aaa %s, best-practice %s", href, options.timeout, options.aaa, options.bestPractice);
        const report = await withDeckPage({ url: href, timeout: options.timeout }, (page, slides) => lintAxe(page, slides, { axePath, tags, timeout: options.timeout }));
        log(() => ["axe-core %s finished: %d state(s) with findings, %d violation(s)", report.axe, report.states.length,
          report.states.reduce((n, s) => n + s.violations.length, 0)]);
        console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
        if (report.states.some(s => s.violations.length)) process.exitCode = 1;
      } finally {
        if (preview) await new Promise(res => preview.server.close(res));
      }
    }
  } catch (error) {
    log("lint failed: %s", error.stack || error.message);
    console.error(`cracktro axe: ${error.message}`);
    process.exitCode = 2;
  }
}
