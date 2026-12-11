#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const HELP = `Usage: node <skill-dir>/verify/arrows.mjs <file-or-dir>... [options]

Statically lint hand-drawn SVG arrowheads in slide sources (.js, .mjs, .html,
.svg). An arrowhead is a three-point chevron subpath "M wing L apex L wing"
(optionally closed with Z). Its shaft is any other subpath in the same file
that starts or ends at the apex. The head must point along the shaft's tangent
at that end, and a head near a shaft end must touch it.

  --max-skew <deg>  Allowed angle between the wings' bisector and the
                    shaft's end tangent (default: 8)
  --join <px>       Allowed gap between the apex and the shaft end (default: 6)
  --max-head <px>   Longest wing still treated as an arrowhead (default: 64)
  --json            Print findings as JSON
  --help            Show help

Exit 0: no broken arrows; 1: broken arrows found; 2: tool error.
Paths with template placeholders (\${...}) or a transform are skipped; check
generated arrows with lintArrows() or prefer marker-end with orient="auto".
Arc (A) shaft ends are skipped. Mark an intentional exception with
data-cracktro-arrow="ignore" on the head's <path>.
`;

const NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

// Parse a path into subpaths of segments with absolute points and end tangents.
export function parsePath(d) {
  const tokens = String(d).match(/[a-df-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) || [];
  const subpaths = [];
  let cur = null, x = 0, y = 0, sx = 0, sy = 0, cmd = "", i = 0, lastCtrl = null, lastCmd = "";
  const num = () => {
    if (i >= tokens.length || !NUM.test(tokens[i])) throw new Error(`Malformed path data: ${d}`);
    return Number(tokens[i++]);
  };
  const seg = (type, pts, start) => cur.segs.push({ type, start, pts, end: pts.at(-1) });
  while (i < tokens.length) {
    if (/^[a-z]$/i.test(tokens[i])) cmd = tokens[i++];
    else if (!cmd) throw new Error(`Malformed path data: ${d}`);
    const lc = cmd.toLowerCase(), rel = cmd !== cmd.toUpperCase() && lc !== "z";
    const ox = rel ? x : 0, oy = rel ? y : 0;
    const start = [x, y];
    if (lc === "z") {
      if (cur) { cur.closed = true; if (x !== sx || y !== sy) seg("L", [[sx, sy]], start); }
      x = sx; y = sy; cmd = ""; lastCtrl = null; lastCmd = "z";
      continue;
    }
    if (lc === "m") {
      x = ox + num(); y = oy + num(); sx = x; sy = y;
      cur = { start: [x, y], segs: [], closed: false };
      subpaths.push(cur);
      cmd = rel ? "l" : "L"; lastCtrl = null; lastCmd = "m";
      continue;
    }
    if (!cur) throw new Error(`Path must start with M: ${d}`);
    if (lc === "l") { x = ox + num(); y = oy + num(); seg("L", [[x, y]], start); }
    else if (lc === "h") { x = (rel ? x : 0) + num(); seg("L", [[x, y]], start); }
    else if (lc === "v") { y = (rel ? y : 0) + num(); seg("L", [[x, y]], start); }
    else if (lc === "c") {
      const p = [[ox + num(), oy + num()], [ox + num(), oy + num()], [ox + num(), oy + num()]];
      seg("C", p, start); lastCtrl = p[1]; [x, y] = p[2];
    } else if (lc === "s") {
      const c1 = /[cs]/.test(lastCmd) && lastCtrl ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y];
      const p = [c1, [ox + num(), oy + num()], [ox + num(), oy + num()]];
      seg("C", p, start); lastCtrl = p[1]; [x, y] = p[2];
    } else if (lc === "q") {
      const p = [[ox + num(), oy + num()], [ox + num(), oy + num()]];
      seg("Q", p, start); lastCtrl = p[0]; [x, y] = p[1];
    } else if (lc === "t") {
      const c = /[qt]/.test(lastCmd) && lastCtrl ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y];
      const p = [c, [ox + num(), oy + num()]];
      seg("Q", p, start); lastCtrl = c; [x, y] = p[1];
    } else if (lc === "a") {
      for (let k = 0; k < 5; k++) num();
      x = ox + num(); y = oy + num(); seg("A", [[x, y]], start);
    } else throw new Error(`Unsupported path command ${cmd}: ${d}`);
    if (!/[cs]/.test(lc) && !/[qt]/.test(lc)) lastCtrl = null;
    lastCmd = lc;
  }
  return subpaths;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = v => Math.hypot(v[0], v[1]);
const same = (a, b) => len(sub(a, b)) < 1e-9;
const deg = r => (r * 180) / Math.PI;
const signed = (from, to) => deg(Math.atan2(from[0] * to[1] - from[1] * to[0], from[0] * to[0] + from[1] * to[1]));

// Direction of travel at the segment's end (null for arcs or zero-length).
function endTangent(s) {
  if (s.type === "A") return null;
  const ctrl = s.type === "L" ? [s.start] : s.type === "Q" ? [s.pts[0], s.start] : [s.pts[1], s.pts[0], s.start];
  const from = ctrl.find(p => !same(p, s.end));
  return from ? sub(s.end, from) : null;
}
// Direction pointing out of the segment's start, away from the curve.
function startTangent(s) {
  if (s.type === "A") return null;
  const ctrl = s.type === "L" ? [s.end] : s.type === "Q" ? [s.pts[0], s.end] : [s.pts[0], s.pts[1], s.end];
  const to = ctrl.find(p => !same(p, s.start));
  return to ? sub(s.start, to) : null;
}

function asHead(sp, maxHead) {
  const lines = sp.segs.filter(s => !(sp.closed && s === sp.segs.at(-1) && sp.segs.length === 3));
  if (lines.length !== 2 || lines.some(s => s.type !== "L")) return null;
  const [w1, apex, w2] = [sp.start, lines[0].end, lines[1].end];
  const a = len(sub(w1, apex)), b = len(sub(w2, apex));
  if (!a || !b || Math.max(a, b) > maxHead || Math.min(a, b) / Math.max(a, b) < 0.4) return null;
  const spread = Math.abs(signed(sub(w1, apex), sub(w2, apex)));
  if (spread < 20 || spread > 160) return null;
  return { apex, wings: [w1, w2], size: Math.max(a, b) };
}

/**
 * Lint arrowheads among SVG path data strings that share one coordinate space.
 * paths: [{ d, line?, ignore? }]; wings longer than maxHead are not heads. Returns findings with { line, apex, problem, message }.
 */
export function lintArrows(paths, { maxSkew = 8, join = 6, maxHead = 64 } = {}) {
  const heads = [], ends = [];
  for (const p of paths) {
    let subs;
    try { subs = parsePath(p.d); } catch (error) { ends.push({ error, p }); continue; }
    for (const sp of subs) {
      const head = asHead(sp, maxHead);
      if (head) { if (!p.ignore) heads.push({ ...head, p, sp }); continue; }
      if (!sp.segs.length) continue;
      ends.push({ at: sp.segs.at(-1).end, dir: endTangent(sp.segs.at(-1)), p, sp });
      ends.push({ at: sp.start, dir: startTangent(sp.segs[0]), p, sp });
    }
  }
  const findings = [];
  for (const e of ends) if (e.error) findings.push({ line: e.p.line, problem: "parse", message: e.error.message, d: e.p.d });
  for (const head of heads) {
    let best = null;
    for (const e of ends) {
      if (e.error || e.sp === head.sp) continue;
      const gap = len(sub(e.at, head.apex));
      if (!best || gap < best.gap) best = { ...e, gap };
    }
    if (!best || best.gap > Math.max(head.size * 1.5, join)) continue;
    const where = { line: head.p.line, apex: head.apex, d: head.p.d };
    if (best.gap > join) {
      if (!best.dir) continue;
      const u = [best.dir[0] / len(best.dir), best.dir[1] / len(best.dir)], gap = sub(head.apex, best.at);
      const aim = sub(head.apex, [(head.wings[0][0] + head.wings[1][0]) / 2, (head.wings[0][1] + head.wings[1][1]) / 2]);
      if (Math.abs(gap[0] * u[1] - gap[1] * u[0]) > join || Math.abs(signed(u, aim)) > 30) continue;
      findings.push({ ...where, problem: "detached", message: `arrowhead at ${fmt(head.apex)} is ${best.gap.toFixed(1)}px from its shaft end ${fmt(best.at)} (allowed ${join}px)` });
      continue;
    }
    if (!best.dir) continue;
    const back = [-best.dir[0], -best.dir[1]];
    const t1 = signed(back, sub(head.wings[0], head.apex)), t2 = signed(back, sub(head.wings[1], head.apex));
    const skew = Math.abs((t1 + t2) / 2);
    if (t1 * t2 >= 0 || skew > maxSkew) {
      const fix = suggest(head, best.dir);
      findings.push({ ...where, problem: "skewed", skew: Math.round(skew * 10) / 10, suggestion: fix,
        message: `arrowhead at ${fmt(head.apex)} is ${t1 * t2 >= 0 ? "not straddling" : `${skew.toFixed(1)}° off`} its shaft's end tangent; try d="${fix}"` });
    }
  }
  return findings;
}

const r1 = n => Math.round(n * 10) / 10;
const fmt = ([x, y]) => `(${r1(x)}, ${r1(y)})`;

// Symmetric head along dir, keeping the original wing length and spread.
export function arrowHead(apex, dir, size = 20, spread = 60) {
  const n = len(dir), h = (spread / 2) * (Math.PI / 180);
  const bx = -dir[0] / n, by = -dir[1] / n;
  const rot = s => [apex[0] + size * (bx * Math.cos(s) - by * Math.sin(s)), apex[1] + size * (bx * Math.sin(s) + by * Math.cos(s))];
  const [a, b] = [rot(-h), rot(h)].map(p => p.map(r1).join(" "));
  return `M${a}L${apex.map(r1).join(" ")}L${b}`;
}
function suggest(head, dir) {
  const [w1, w2] = head.wings.map(w => sub(w, head.apex));
  const spread = Math.min(120, Math.max(40, Math.abs(signed(w1, w2))));
  return arrowHead(head.apex, dir, (len(w1) + len(w2)) / 2, spread);
}

// Extract literal paths in markup and in the slide kit's SVG builder.
export function extractPaths(text) {
  const paths = [];
  for (const m of text.matchAll(/<path\b([^>]*)>/g)) {
    const attrs = m[1], d = /\sd\s*=\s*(["'])(.*?)\1/s.exec(attrs)?.[2];
    if (!d || d.includes("${") || /\stransform\s*=/.test(attrs)) continue;
    paths.push({ d, line: text.slice(0, m.index).split("\n").length, ignore: /data-cracktro-arrow\s*=\s*["']ignore["']/.test(attrs) });
  }
  for (const m of text.matchAll(/\bs\(\s*["']path["']\s*,\s*\{([^}]*?)\}\s*\)/gs)) {
    const attrs = m[1];
    const d = /(?:^|,)\s*d\s*:\s*(["'`])([^"'`]+)\1\s*(?=,|$)/.exec(attrs)?.[2];
    if (!d || d.includes("${") || /\btransform\s*:/.test(attrs)) continue;
    paths.push({ d, line: text.slice(0, m.index).split("\n").length, ignore: /["']data-cracktro-arrow["']\s*:\s*["']ignore["']/.test(attrs) });
  }
  return paths;
}

export function lintSource(text, options) {
  return lintArrows(extractPaths(text), options);
}

const EXT = new Set([".js", ".mjs", ".html", ".svg"]);
async function collect(target, out) {
  const info = await stat(target);
  if (info.isFile()) return out.push(target);
  for (const entry of await readdir(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const p = join(target, entry.name);
    if (entry.isDirectory()) await collect(p, out);
    else if (EXT.has(extname(entry.name)) && !/\.test\.mjs$/.test(entry.name)) out.push(p);
  }
}

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: "boolean" }, json: { type: "boolean" }, "max-skew": { type: "string", default: "8" }, join: { type: "string", default: "6" }, "max-head": { type: "string", default: "64" } },
  });
  if (values.help) return { help: true };
  if (!positionals.length) throw new Error("At least one file or directory is required. Use --help for usage.");
  const maxSkew = Number(values["max-skew"]), join = Number(values.join), maxHead = Number(values["max-head"]);
  if (![maxSkew, join, maxHead].every(n => Number.isFinite(n) && n >= 0)) throw new Error("--max-skew, --join and --max-head must be finite nonnegative numbers.");
  return { targets: positionals.map(p => resolve(p)), maxSkew, join, maxHead, json: !!values.json };
}

export async function run(args, log = console.log, err = console.error) {
  let options;
  try { options = parseCLI(args); } catch (error) { err(error.message); return 2; }
  if (options.help) { log(HELP); return 0; }
  const files = [], report = [];
  try {
    for (const t of options.targets) await collect(t, files);
    for (const file of files.sort()) {
      for (const f of lintSource(await readFile(file, "utf8"), options)) report.push({ file: relative(process.cwd(), file), ...f });
    }
  } catch (error) { err(error.message); return 2; }
  if (options.json) log(JSON.stringify(report, null, 2));
  else for (const f of report) log(`${f.file}:${f.line}: ${f.problem}: ${f.message}`);
  if (!options.json) log(report.length ? `${report.length} broken arrow(s) in ${files.length} file(s).` : `No broken arrows in ${files.length} file(s).`);
  return report.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = await run(process.argv.slice(2));
