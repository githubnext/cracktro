#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import createDebug from "../debug.mjs";
// Agent-facing presentation diagnostics: drives engine/diagnose.js (CracktroDeck.deck().diagnose()) in headless
// Chromium and prints compact JSON. See ../diagnose.md for the address format, finding kinds and limitations.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, findWorkspace } from "../build/layout.js";
import { startPreview } from "../serve.mjs";
import { workspace } from "../workspace.mjs";
import { launchBrowser, loadPlaywright } from "./shoot.mjs";

const log = createDebug("cracktro:diagnose");

export const HELP = `Usage: node <skill-dir>/verify/diagnose.mjs (<url> | --serve [--root <dir>]) <command> [args] [options]

Structured, deterministic rendering diagnostics at any slide, step or animation sub-step.
Addresses: <slide> | <slide>@<step> | <slide>@<step>.<substep> | <slide>@<step>+<ms>
  step 0 is the entrance; substep j is the j-th animation boundary (0 = trigger); +ms is time after the trigger.

Commands:
  list                          slides with ids, step counts and source files
  timeline <slide>              every step and sub-step with the animations behind each boundary
  snapshot <address>            salient elements (box, visibility, opacity, z, transform, animation) and findings
  inspect <address> <element>   one element: styles, parents, animations, visibility reasons, source
  explain <address> <element>   why an element is (in)visible, clipped or covered, with source references
  diff <address> <address>      what appeared, disappeared, moved or broke between two positions
  scan [slide...]               every step, sub-step and sample of each slide (default: all); each defect once,
                                with the sub-step it first appears at and its cause
  describe [slide...]           time-aware accessibility: per sub-step text changes, each step's live
                                announcement, and changes with no textual equivalent
  shoot <address>               PNG screenshot at exactly that diagnostic position (--out)
  city [address] [query] [key=value...]
                                repository city game state: every live city, the cities on a slide at an
                                address, or a read-only query (state, npcs, npc <id>, entities, entity <ref>,
                                events, errors, economy) filtered by kind=, state=, script=, type=, match=, city=
  city <address> screenshot     PNG of the city map and labels only (city=<id> selects a viewer)

<element> is an id from snapshot output, a CSS selector, or text=<visible words>.

Options:
  --serve            start an ephemeral local preview server using .github/cracktro.md
  --root <dir>       layout root or deck directory for --serve (default: process.cwd())
  --brief            print a one-line summary per slide instead of full element/timeline JSON
  --json <file>      write full JSON output to <file> (compatible with --brief)
  --filter <regex>   keep elements/findings whose id, text, kind or rule match
  --limit <n>        maximum elements in snapshot and items in a city query (default 40)
  --all              snapshot every element, not only salient ones
  --samples <n>      extra samples between animation boundaries for scan/describe (default 1)
  --errors           scan/describe: report errors only
  --strict           exit 1 on warnings too
  --axe <file>       inject axe-core from a local file for full accessibility rules at settled positions
  --out <file>       shoot or city screenshot output (default: <address>.png)
  --wall <seconds>   city: freeze at mount, then advance wall time before the query (0-3600)
  --game <seconds>   city: advance simulation even if paused, instead of --wall (0-3600)
  --pretty           indent JSON
  --timeout <ms>     timeout for load, setup and each diagnostic call (default 15000)
  --help             show help

Exit: 0 clean, 1 errors found (or warnings with --strict), 2 usage or browser failure.
Uses an existing Playwright install and CHROME_PATH like shoot.mjs; no dependency is installed.
`;

const COMMANDS = { list: [0, 0], timeline: [1, 1], snapshot: [1, 1], inspect: [2, 2], explain: [2, 2], diff: [2, 2], scan: [0, Infinity], describe: [0, Infinity], shoot: [1, 1], city: [0, Infinity] };

function diagnoseUrl(rawUrl, advance) {
  const url = new URL(rawUrl);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw new Error("Deck URL must use http:, https: or file:.");
  url.searchParams.set("diagnose", "");
  if (advance) url.searchParams.set("cityTime", "");
  return url.href.replace(/diagnose=(?=&|#|$)/, "diagnose");
}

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
    args, allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" }, serve: { type: "boolean" }, root: { type: "string" },
      brief: { type: "boolean" }, json: { type: "string" },
      filter: { type: "string" }, limit: { type: "string", default: "40" }, all: { type: "boolean" },
      samples: { type: "string", default: "1" }, errors: { type: "boolean" }, strict: { type: "boolean" }, axe: { type: "string" },
      out: { type: "string" }, pretty: { type: "boolean" }, timeout: { type: "string", default: "15000" },
      wall: { type: "string" }, game: { type: "string" },
    },
  });
  if (values.help) return { help: true };
  let rawUrl = null, command, rest;
  if (values.serve) {
    if (positionals[0] && /^[a-z][a-z0-9+.-]*:\/\//i.test(positionals[0])) {
      throw new Error("Provide either a deck URL or --serve, not both.");
    }
    [command, ...rest] = positionals;
    if (!command) throw new Error("A command is required with --serve. Use --help for usage.");
  } else {
    if (values.root !== undefined) throw new Error("--root requires --serve.");
    [rawUrl, command, ...rest] = positionals;
    if (!rawUrl || !command) throw new Error("A deck URL and a command are required (or pass --serve <command>). Use --help for usage.");
  }
  if (values.json !== undefined && !values.json.trim()) throw new Error("--json requires a file path.");
  const arity = COMMANDS[command];
  if (!arity) throw new Error(`Unknown command "${command}" (expected ${Object.keys(COMMANDS).join(", ")}).`);
  if (rest.length < arity[0] || rest.length > arity[1]) throw new Error(`${command} takes ${arity[0] === arity[1] ? arity[0] : `${arity[0]}+`} argument(s).`);
  const limit = Number(values.limit), samples = Number(values.samples), timeout = Number(values.timeout);
  if (!Number.isSafeInteger(limit) || limit <= 0 || !Number.isSafeInteger(samples) || samples < 0 || !Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--limit and --timeout must be positive integers and --samples a non-negative integer.");
  if (values.filter) new RegExp(values.filter, "i");
  if (command === "city") cityQuery(rest, limit);
  log("command %s: %d args, limit %d, samples %d, timeout %dms, axe %s, strict %s", command, rest.length, limit, samples, timeout, !!values.axe, !!values.strict);
  let advance;
  if (values.wall != null || values.game != null) {
    if (command !== "city" || !rest[1] || (values.wall != null && values.game != null))
      throw new Error("Use either --wall or --game with city <address> <query>.");
    const raw = values.wall ?? values.game, seconds = Number(raw);
    if (!raw.trim() || !Number.isFinite(seconds) || seconds < 0 || seconds > 3600)
      throw new Error("City seconds must be between 0 and 3600.");
    advance = values.wall != null ? { wall: seconds } : { game: seconds };
    log("city time advance: %s %ds", values.wall != null ? "wall" : "game", seconds);
  }
  const url = values.serve ? undefined : diagnoseUrl(rawUrl, advance);
  return {
    advance,
    url,
    ...(values.serve ? { serve: true } : {}),
    ...(values.root !== undefined ? { root: resolve(values.root) } : {}),
    ...(values.brief ? { brief: true } : {}),
    ...(values.json !== undefined ? { jsonFile: resolve(values.json) } : {}),
    command, args: rest, filter: values.filter, limit, all: !!values.all, samples,
    errorsOnly: !!values.errors, strict: !!values.strict, axe: values.axe && resolve(values.axe), out: values.out && resolve(values.out), pretty: !!values.pretty, timeout,
  };
}

const CITY_KEYS = ["kind", "state", "script", "type", "match", "city", "ref"];
/** city [address] [what] [ref] [key=value...] -> { target, query }: a RepoTown.query() object, or null for a summary. */
export function cityQuery(args, limit) {
  const [target = null, what, ...rest] = args;
  if (what == null) return { target, query: null };
  if (what.includes("=")) throw new Error(`city: name the query (state, npcs, npc, entities, entity, events, errors, economy, screenshot) before ${what}.`);
  const query = { what, limit };
  for (const arg of rest) {
    const eq = arg.indexOf("=");
    if (eq < 0) { if (query.ref != null) throw new Error(`city: unexpected argument "${arg}".`); query.ref = arg; continue; }
    const key = arg.slice(0, eq);
    if (!CITY_KEYS.includes(key)) throw new Error(`city: unknown filter ${key}= (expected ${CITY_KEYS.join(", ")}).`);
    query[key] = arg.slice(eq + 1);
  }
  return { target, query };
}

/** JSON without null/undefined members: compact output for agents. */
export function compact(value, pretty = false) {
  return JSON.stringify(value, (_, v) => (v === null || v === undefined ? undefined : v), pretty ? 2 : 0);
}

/** One-line-per-slide summary for scan/describe (and compact summaries for other commands). */
export function formatBrief(command, output, { strict = false } = {}) {
  if (command === "scan" || command === "describe") {
    const slides = Array.isArray(output?.slides) ? output.slides : (output ? [output] : []);
    const lines = [];
    let totalErrors = 0, totalWarnings = 0;
    for (const s of slides) {
      const findings = s.findings ?? [];
      const errors = s.errors ?? findings.filter(f => f.severity === "error").length;
      const warnings = s.warnings ?? findings.filter(f => f.severity !== "error").length;
      totalErrors += errors;
      totalWarnings += warnings;
      const failed = errors > 0 || (strict && warnings > 0);
      const rules = [...new Set(findings.map(f => f.rule || f.kind || f.severity).filter(Boolean))].join(",") || "-";
      const f0 = findings.find(f => f.severity === "error") ?? findings[0];
      let first = "-";
      if (f0) {
        const at = f0.firstSeen ?? f0.address ?? (f0.step != null ? `${s.slide}@${f0.step}` : s.slide);
        const rule = f0.rule ?? f0.kind ?? f0.severity ?? "finding";
        const target = String(f0.element ?? f0.selector ?? f0.id ?? f0.message ?? "").replace(/\s+/g, " ").trim();
        first = target ? `${at}:${rule}:${target}` : `${at}:${rule}`;
      }
      lines.push(`${s.slide} ${failed ? "FAIL" : "ok"} errors=${errors} warnings=${warnings} rules=${rules} first=${first}`);
    }
    lines.push(`total: ${slides.length} slide(s), ${totalErrors} error(s), ${totalWarnings} warning(s)`);
    return lines.join("\n");
  }
  if (command === "list" && Array.isArray(output)) {
    const lines = output.map(s => `${s.id} steps=${s.steps ?? 0}${s.source ? ` source=${s.source}` : ""}`);
    lines.push(`total: ${output.length} slide(s)`);
    return lines.join("\n");
  }
  if (command === "snapshot" && output) {
    return `${output.address} elements=${output.elements?.length ?? 0} findings=${output.findings?.length ?? 0}`;
  }
  if (command === "diff" && output) {
    return `${output.from}->${output.to} changes=${output.changes?.length ?? 0} newFindings=${output.newFindings?.length ?? 0} fixedFindings=${output.fixedFindings?.length ?? 0}`;
  }
  return compact(output, false);
}

const keep = (filter, item) => !filter || new RegExp(filter, "i").test([item.element, item.id, item.text, item.kind, item.rule, item.other, item.message].filter(Boolean).join(" "));
const slim = (findings, o) => findings.filter(f => (!o.errorsOnly || f.severity === "error") && keep(o.filter, f));

/** Opens the deck with ?diagnose, waits for it to settle and passes `call(method, ...args)` into diagnose.js. */
export async function withDiagnostics({ url, timeout = 15000, axe, theme = "light", chromium, browser, viewport = { width: 1280, height: 720 } }, visit) {
  const ownBrowser = !browser;
  log(() => ["opening %s%s (%s browser, theme %s, timeout %dms)", new URL(url).host, new URL(url).pathname, ownBrowser ? "own" : "external", theme, timeout]);
  if (ownBrowser) {
    chromium ||= await loadPlaywright();
    browser = await launchBrowser(chromium);
  }
  let page;
  try {
    page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    await page.emulateMedia({ colorScheme: theme });
    page.setDefaultTimeout(timeout);
    const started = Date.now();
    const response = await page.goto(url, { waitUntil: "load", timeout });
    log("loaded in %dms: response ok %s", Date.now() - started, response ? response.ok() : "n/a");
    if (response && !response.ok()) throw new Error(`Page returned HTTP ${response.status()}.`);
    if (axe) {
      await page.addScriptTag({ content: await readFile(axe, "utf8") });
      log("injected axe-core from %s", axe);
    }
    await page.waitForFunction(() => window.CracktroDeck?.deck?.(), null, { timeout });
    log("deck ready after %dms", Date.now() - started);
    const bounded = async (label, run) => {
      let timer;
      const began = Date.now();
      try {
        return await Promise.race([
          run(),
          new Promise((_, reject) => {
            timer = setTimeout(() => {
              log("diagnostic %s timed out after %dms", label.split(" ")[0], timeout);
              reject(new Error(`Diagnostic ${label} timed out after ${timeout} ms.`));
            }, timeout);
          }),
        ]);
      } finally {
        clearTimeout(timer);
        log("diagnostic %s took %dms", label.split(" ")[0], Date.now() - began);
      }
    };
    await page.evaluate(async timeout => {
      const deck = window.CracktroDeck.deck();
      if (!deck.diagnose) throw new Error("Update the deck's Cracktro runtime: deck().diagnose() is required (copy engine/runtime.js and engine/diagnose.js).");
      deck.kiosk?.(false);
      deck.tour?.(null);
      deck.setView?.("stage");
      await deck.whenSettled({ timeout }).catch(() => {});
    }, timeout);
    await bounded("setup", () => page.evaluate(() => window.CracktroDeck.deck().diagnose().then(() => {})));
    const call = (method, ...args) => bounded(
      [method, ...args.filter(arg => typeof arg === "string")].join(" "),
      () => page.evaluate(async ([method, args]) => (await window.CracktroDeck.deck().diagnose())[method](...args), [method, args]),
    );
    return await visit({ page, call });
  } catch (error) {
    log("diagnostics failed: %s", error.name);
    throw error;
  } finally {
    log("closing %s browser", ownBrowser ? "own" : "external");
    if (ownBrowser) await browser.close();
    else await page?.close?.();
  }
}

/** Runs one command; returns { output, exitCode }. */
export async function run(o, { chromium, browser } = {}) {
  let preview = null;
  try {
    let url = o.url;
    if (!url) {
      if (!o.serve) throw new Error("A deck URL or --serve is required.");
      preview = await startLocalPreview(o.root);
      url = diagnoseUrl(preview.url, o.advance);
      log("ephemeral preview started at %s", preview.url);
    }
    const result = await withDiagnostics({ ...o, url, chromium, browser }, async ({ page, call }) => {
      const [a, b] = o.args;
      const pngPath = () => o.out || resolve(`${a.replace(/[^\w.@+-]+/g, "-")}.png`);
      let output, bad = 0, warn = 0;
      switch (o.command) {
        case "list": output = await call("list"); break;
        case "timeline": output = await call("timeline", a, { maxSteps: 50 }); break;
        case "snapshot": {
          output = await call("snapshot", a, { all: o.all, limit: o.limit, filter: o.filter });
          output.findings = slim(output.findings, { ...o, filter: undefined });
          break;
        }
        case "inspect": output = await call("inspect", a, b); break;
        case "explain": output = await call("explain", a, b); break;
        case "diff": {
          output = await call("diff", a, b);
          if (o.filter) output.changes = output.changes.filter(c => keep(o.filter, c));
          bad = output.newFindings.filter(f => f.severity === "error").length;
          break;
        }
        case "scan":
        case "describe": {
          const ids = o.args.length ? o.args : (await call("list")).map(s => s.id);
          log("%s over %d slides (%s)", o.command, ids.length, o.args.length ? "requested" : "all");
          const slides = [];
          for (const id of ids) {
            const r = await call(o.command, id, { samples: o.samples, maxSteps: 50 });
            r.findings = slim(r.findings, o);
            const errors = r.findings.filter(f => f.severity === "error").length;
            const warnings = r.findings.filter(f => f.severity !== "error").length;
            if (o.errorsOnly || o.filter) {
              r.errors = errors;
              r.warnings = warnings;
            }
            if (o.command === "describe" && o.filter) for (const s of r.timeline) for (const sub of s.substeps) sub.changes = sub.changes.filter(c => keep(o.filter, c));
            bad += r.errors;
            warn += r.warnings;
            slides.push(r);
          }
          output = slides.length === 1 ? slides[0] : { errors: bad, warnings: warn, slides: slides.map(s => (o.command === "scan" ? s : { ...s, ...(!s.findings.length && { timeline: undefined }) })) };
          break;
        }
        case "city": {
          const { target, query } = cityQuery(o.args, o.limit);
          output = await call("city", target, query, o.advance);
          if (query?.what === "screenshot") {
            const { dataUrl, ...metadata } = output;
            const prefix = "data:image/png;base64,";
            if (!dataUrl?.startsWith(prefix)) throw new Error(output.hint || "City screenshot unavailable.");
            const file = pngPath();
            await mkdir(dirname(file), { recursive: true });
            await writeFile(file, Buffer.from(dataUrl.slice(prefix.length), "base64"));
            output = { ...metadata, file };
            log("city screenshot written to %s", file);
          }
          bad = (output.cities ?? []).reduce((n, c) => n + (c.errors || 0), 0);
          break;
        }
        case "shoot": {
          const at = await call("seek", a);
          const out = pngPath();
          await mkdir(dirname(out), { recursive: true });
          await page.screenshot({ path: out });
          output = { ...at, file: out };
          log("screenshot written to %s", out);
          break;
        }
      }
      log("%s finished: %d errors, %d warnings, strict %s", o.command, bad, warn, !!o.strict);
      return { output, exitCode: bad || (o.strict && warn) ? 1 : 0 };
    });
    if (o.jsonFile) {
      await mkdir(dirname(o.jsonFile), { recursive: true });
      await writeFile(o.jsonFile, compact(result.output, o.pretty) + "\n");
    }
    return result;
  } finally {
    if (preview) await new Promise(res => preview.server.close(res));
  }
}

if (isMain(import.meta.url)) {
  let options;
  try {
    options = parseCLI(process.argv.slice(2));
  } catch (error) {
    console.error(`cracktro diagnose: ${error.message}`);
    process.exit(2);
  }
  if (options.help) console.log(HELP);
  else {
    try {
      const { output, exitCode } = await run(options);
      console.log(options.brief ? formatBrief(options.command, output, options) : compact(output, options.pretty));
      process.exitCode = exitCode;
      log("exit code %d", exitCode);
    } catch (error) {
      console.error(`cracktro diagnose: ${error.message}`);
      log("aborted: %s", error.name);
      process.exitCode = 2;
    }
  }
}
