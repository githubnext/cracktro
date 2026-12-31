// Dependency-free static linter for Cracktro decks, canonical slides, and consuming deck tests.
// Never imports or evaluates deck or test code.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { findLayoutRoot, LAYOUT, loadLayout } from "./layout.js";
import { loadSlides } from "./slides.js";
import { inspectDeck } from "./deck.js";
import { parseLegacyData } from "./data.js";

const IDENT = /^[A-Za-z_$][\w$]*$/;
const DOM_PROPS = new Set(["innerHTML", "outerHTML"]);
const TIMERS = new Set(["setTimeout", "setInterval", "setImmediate"]);
const DOM_BUILDERS = new Set(["h", "s", "evidence"]);
const AW_DOM_BUILDERS = new Set(["svg", "arrows", "box", "wire", "agent", "badge", "edges", "lanes", "who", "crew"]);
const SVG_DEF_TAGS = new Set(["marker", "clipPath", "linearGradient", "radialGradient", "pattern", "filter", "mask", "symbol"]);
const GLOBAL_ONLY_CLASSES = new Set(["slide", "active", "still", "light", "kiosk", "pdf", "motion-off"]);
// Runtime chrome classes (mechanics-styling.md#reserved-runtime-css-classes): an authored rule whose
// subject is one of these restyles the runtime itself, e.g. `.stage{display:grid}` breaks every slide.
const RESERVED_RUNTIME_CLASSES = new Set([
  "proto", "xbadge", "stage", "wash", "notes", "cc", "skt", "lby", "evd",
  "progress", "dots", "drow", "arrows", "stp", "vnb", "tourp",
  "snd", "fzb", "smb", "mrb", "mrm", "ksb", "ccb", "vcb", "pwb", "wzb", "tmb", "drb", "ink-pad", "cr-toolbar", "cr-dock-action",
]);
// generated band headers position `.bh-row`, `.bh-q`, `.bh-map`, ... absolutely
const RESERVED_RUNTIME_PREFIXES = ["bh-"];
const GLOBAL_DATA_ATTRS = new Set(["data-step", "data-band", "data-skin", "data-mode", "data-theme"]);
const ENGINE_SCRIPTS = new Set([
  "runtime.js", "reactive.js", "captions.js", "reading.js", "voice.js", "diagnose.js", "debug.js",
  "graph.js", "msagl.js", "ontology.js", "kinetic.js", "plot.js", "sim.js", "room.js", "quiz.js", "repotown.js", "treemap.js", "diagram.js",
  "measurements.js", "cracktro3d.js", "cracktrocad.js", "art-direction.js", "voxels.js",
  "viz.js", "sketch.js", "sketch-prediction.js", "knobs.js", "cracktro-d3.js",
  "dynamics.js", "phase.js", "shaders.js", "uas.js", "uas-explorer.js", "localization.js", "pdf.js",
]);
const CRACKTRO3D_VEC_PROPS = new Set(["position", "rotation", "scale", "target"]);
const CRACKTRO3D_CAMERA_PROPS = new Set(["position", "target"]);
const CRACKTRO3D_NODE_PROPS = new Set(["position", "rotation", "scale"]);
const TYPED_ARRAY_CTORS = new Set([
  "Float32Array", "Float64Array", "Int8Array", "Uint8Array", "Uint8ClampedArray",
  "Int16Array", "Uint16Array", "Int32Array", "Uint32Array", "BigInt64Array", "BigUint64Array",
]);
const MISPLACED_CREATE_AUDIO_KEYS = ["soundtrack", "sounds", "music"];
const FORMATTER_HINT = "format displayed numbers with CracktroMeasurements.format({ value, unit, digits }) from measurements.js (data-stories.md); for dates use Intl.DateTimeFormat or toLocaleDateString()";
const ALLOWED_AT_TOKENS = new Set([
  "media", "keyframes", "supports", "layer", "container", "property", "font-face", "page", "scope",
  "starting-style", "import", "charset", "namespace", "type", "context", "id", "slide-index",
  "slide-index-end", "param", "returns", "typedef", "property", "example",
]);

function lineStarts(source) {
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}

function lineAt(starts, offset) {
  let lo = 0, hi = starts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  return hi + 1;
}

function readQuoted(source, start) {
  const quote = source[start];
  let i = start + 1;
  let value = "";
  let staticText = "";
  let dynamic = false;
  const expressions = [];
  while (i < source.length && source[i] !== quote) {
    if (quote === "`" && source.startsWith("${", i)) {
      dynamic = true;
      staticText += "ck_dyn";
      const exprStart = i + 2;
      i += 2;
      let depth = 1;
      while (i < source.length && depth > 0) {
        if (source[i] === '"' || source[i] === "'" || source[i] === "`") i = readQuoted(source, i).end;
        else if (source.startsWith("//", i)) {
          const nl = source.indexOf("\n", i + 2);
          i = nl < 0 ? source.length : nl + 1;
        } else if (source.startsWith("/*", i)) {
          const end = source.indexOf("*/", i + 2);
          i = end < 0 ? source.length : end + 2;
        } else {
          if (source[i] === "{") depth++;
          else if (source[i] === "}") depth--;
          i++;
        }
      }
      expressions.push({ offset: exprStart, source: source.slice(exprStart, Math.max(exprStart, i - 1)) });
    } else if (source[i] === "\\") {
      const esc = source[++i] ?? "";
      const decoded = ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0", "\n": "" })[esc] ?? esc;
      value += decoded;
      staticText += decoded;
      i++;
    } else {
      value += source[i];
      staticText += source[i];
      i++;
    }
  }
  return {
    end: Math.min(i + 1, source.length),
    value: dynamic ? null : value,
    staticText,
    dynamic,
    expressions,
  };
}

/** Tokenize JS source with 1-based line numbers and template-expression slices. */
export function tokenizeJS(source) {
  const starts = lineStarts(source);
  const out = [];
  for (let i = 0; i < source.length;) {
    const c = source[i];
    if (/\s/.test(c)) { i++; continue; }
    if (source.startsWith("//", i)) {
      const nl = source.indexOf("\n", i + 2);
      i = nl < 0 ? source.length : nl + 1;
    } else if (source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      i = end < 0 ? source.length : end + 2;
    } else if (c === '"' || c === "'" || c === "`") {
      const q = readQuoted(source, i);
      out.push({
        text: source.slice(i, q.end),
        value: q.value,
        staticText: q.staticText,
        dynamic: q.dynamic,
        expressions: q.expressions,
        string: true,
        offset: i,
        line: lineAt(starts, i),
      });
      i = q.end;
    } else if (c === "/" && (!out.length || ["=", "(", "[", "{", ",", ":", "!", "?", ";", "return", "throw", "case", "=>", "&&", "||", "??", "+"].includes(out.at(-1).text))) {
      const start = i++;
      let bracket = false;
      while (i < source.length) {
        const ch = source[i++];
        if (ch === "\\") i++;
        else if (ch === "[") bracket = true;
        else if (ch === "]") bracket = false;
        else if (ch === "/" && !bracket) break;
      }
      while (i < source.length && /[a-z]/i.test(source[i])) i++;
      out.push({ text: source.slice(start, i), regex: true, offset: start, line: lineAt(starts, start) });
    } else {
      const multi = ["===", "!==", ">>>", "<<=", ">>=", "**=", "&&=", "||=", "??=", "=>", "+=", "-=", "*=", "/=", "%=", "==", "!=", "<=", ">=", "&&", "||", "??", "?.", "++", "--", "**", "<<", ">>", "..."]
        .find(op => source.startsWith(op, i));
      if (multi) {
        out.push({ text: multi, offset: i, line: lineAt(starts, i) });
        i += multi.length;
        continue;
      }
      const word = /^[\w$]+/.exec(source.slice(i))?.[0] ?? c;
      out.push({ text: word, offset: i, line: lineAt(starts, i) });
      i += word.length;
    }
  }
  return out;
}

function addFinding(findings, { rule, severity = "error", file, line = 1, slideId, message }) {
  findings.push({ rule, severity, file, line, ...(slideId ? { slideId } : {}), message });
}

export function formatFinding(f) {
  const prefix = f.slideId ? `[${f.rule} #${f.slideId}]` : `[${f.rule}]`;
  return `${f.file}:${f.line}: ${f.severity}: ${prefix} ${f.message}`;
}

function matchingClose(list, openIndex) {
  const open = list[openIndex]?.text;
  const close = open === "(" ? ")" : open === "{" ? "}" : open === "[" ? "]" : "";
  if (!close) return -1;
  let depth = 1;
  for (let i = openIndex + 1; i < list.length; i++) {
    if (list[i].text === open) depth++;
    else if (list[i].text === close && --depth === 0) return i;
  }
  return -1;
}

function isNewDateCallEndingAt(list, closeIndex) {
  if (list[closeIndex]?.text !== ")") return false;
  let depth = 0;
  for (let i = closeIndex; i >= 0; i--) {
    if (list[i].text === ")") depth++;
    else if (list[i].text === "(" && --depth === 0) return list[i - 1]?.text === "Date" && list[i - 2]?.text === "new";
  }
  return false;
}

function isDomCallAt(list, i) {
  const t0 = list[i], t1 = list[i + 1], t2 = list[i + 2], t3 = list[i + 3];
  if (!t0) return null;
  if (DOM_BUILDERS.has(t0.text) && t1?.text === "(" && list[i - 1]?.text !== "." && list[i - 1]?.text !== "?.") {
    return { name: `${t0.text}()`, end: matchingClose(list, i + 1) };
  }
  if (t0.text === "aw" && t1?.text === "." && AW_DOM_BUILDERS.has(t2?.text) && t3?.text === "(") {
    return { name: `aw.${t2.text}()`, end: matchingClose(list, i + 3) };
  }
  if (t0.text === "CracktroDeck" && t1?.text === "." && t2?.text === "aw" && t3?.text === "." && AW_DOM_BUILDERS.has(list[i + 4]?.text) && list[i + 5]?.text === "(") {
    return { name: `CracktroDeck.aw.${list[i + 4].text}()`, end: matchingClose(list, i + 5) };
  }
  return null;
}

// Inspect the hook itself: a slide can declare a graph and still run a second clock.
function usesLegacyTick(list, i) {
  let start = i + 1;
  if (list[start]?.text === ":") {
    start++;
    if (list[start]?.text === "function") start++;
    if (list[start + 1]?.text === "=>") return true;
  }
  if (list[start]?.text !== "(") return false;
  const end = matchingClose(list, start);
  if (end < 0) return false;
  let body = end + 1;
  const arrow = list[body]?.text === "=>";
  if (arrow) body++;
  if (!arrow && list[body]?.text !== "{") return false;
  if (list[start + 2]?.text !== "," || start + 3 >= end) return true;
  const clock = list[start + 1].text, frame = list[start + 3].text;
  let limit = body;
  if (list[body]?.text === "{") limit = matchingClose(list, body);
  else {
    while (limit < list.length && ![",", "}", ";"].includes(list[limit].text)) {
      limit = Math.max(limit, matchingClose(list, limit)) + 1;
    }
  }
  let sampled = frame === "{";
  function readsClock(tokens) {
    return tokens.some((token, j) => {
      if (token.expressions?.some(e => readsClock(tokenizeJS(e.source)))) return true;
      if ([".", "?."].includes(tokens[j - 1]?.text)) return false;
      if (token.text === frame) sampled = true;
      // Renderer adapters forward both arguments unchanged to the engine.
      return token.text === clock && !(tokens[j + 1]?.text === "," && tokens[j + 2]?.text === frame && tokens[j + 3]?.text === ")");
    });
  }
  return readsClock(list.slice(body, limit)) || !sampled;
}

function animationDriver(list, i) {
  const name = list[i].text;
  const member = [".", "?."].includes(list[i - 1]?.text);
  if (name === "tick" && !member && usesLegacyTick(list, i)) return "tick";
  if (list[i + 1]?.text !== "(") return;
  if (["requestAnimationFrame", "setInterval", "setTimeout"].includes(name)) return name;
  if (!member) return;
  if (name === "animate") return name;
  const owner = list[i - 2]?.text;
  if (name === "now" && ["performance", "Date", "CracktroDeck"].includes(owner)) return `${owner}.now`;
}

function scanJsSafety(source, file, findings, { slideId, lineOffset = 0, isTest = false, animations, deckLightScheme = false, svgDefIds, arrowPrefixes } = {}) {
  const list = tokenizeJS(source);
  const domRule = isTest ? "test/no-unsafe-dom" : "deck/no-unsafe-dom";
  const evalRule = isTest ? "test/no-eval" : "deck/no-eval";

  let hasSetInterval = false, hasClearInterval = false;
  let hasRaf = false, hasCancelRaf = false;
  const localFns = new Map();
  if (!isTest) {
    for (let k = 0; k < list.length; k++) {
      const t = list[k].text;
      if (t === "function" && IDENT.test(list[k + 1]?.text ?? "") && list[k + 2]?.text === "(") {
        const paramClose = matchingClose(list, k + 2);
        const bodyClose = paramClose > 0 && list[paramClose + 1]?.text === "{" ? matchingClose(list, paramClose + 1) : -1;
        if (bodyClose > 0) localFns.set(list[k + 1].text, list.slice(k, bodyClose + 1));
      } else if ((t === "const" || t === "let" || t === "var") && IDENT.test(list[k + 1]?.text ?? "") && list[k + 2]?.text === "=") {
        let end = k + 3;
        while (end < list.length && list[end].text !== ";" && list[end].text !== ",") {
          const sub = matchingClose(list, end);
          end = sub > 0 ? sub + 1 : end + 1;
        }
        if (end > k + 3) localFns.set(list[k + 1].text, list.slice(k + 3, end));
      }
    }
  }

  const cracktro3dCtx = !isTest ? collectCracktro3dVecContext(list, localFns) : null;

  for (let i = 0; i < list.length; i++) {
    const tok = list[i];
    const line = tok.line + lineOffset;
    const prev = list[i - 1];
    const next = list[i + 1];

    // Recurse into template expressions so interpolated code cannot hide violations.
    if (tok.string && tok.expressions?.length) {
      const exprStarts = lineStarts(source);
      for (const expr of tok.expressions) {
        const exprLine = lineAt(exprStarts, expr.offset) - 1 + lineOffset;
        scanJsSafety(expr.source, file, findings, { slideId, lineOffset: exprLine, isTest, animations, deckLightScheme, svgDefIds, arrowPrefixes });
        if (!isTest) {
          const exprTokens = tokenizeJS(expr.source);
          const domCall = isDomCallAt(exprTokens, 0);
          if (domCall && domCall.end === exprTokens.length - 1) {
            addFinding(findings, {
              rule: "deck/no-dom-stringification",
              file,
              line: exprLine + 1,
              slideId,
              message: `template literal interpolates DOM node helper ${domCall.name}, producing "[object ...Element]"; append nodes directly instead`,
            });
          }
        }
      }
    }

    // 1. Forbidden DOM markup sinks: .innerHTML, .outerHTML (except = ""), insertAdjacentHTML, document.write(ln)
    const propName = (tok.text === "." || tok.text === "?.") && IDENT.test(next?.text ?? "") ? next.text
      : tok.text === "[" && typeof next?.value === "string" && list[i + 2]?.text === "]" ? next.value
      : null;
    const propEnd = (tok.text === "." || tok.text === "?.") ? i + 1 : i + 2;
    if (propName && DOM_PROPS.has(propName)) {
      const assignOp = list[propEnd + 1]?.text;
      const rhs = list[propEnd + 2];
      const emptyClear = assignOp === "=" && rhs?.string && rhs.value === "" && ![".", "+", "?"].includes(list[propEnd + 3]?.text);
      if (!emptyClear) {
        addFinding(findings, {
          rule: domRule,
          file,
          line,
          slideId,
          message: `use DOM/SVG node builders instead of ${propName} (only clearing with = "" is allowed)`,
        });
      }
    }
    if (propName === "insertAdjacentHTML") {
      addFinding(findings, {
        rule: domRule,
        file,
        line,
        slideId,
        message: "use DOM node operations instead of insertAdjacentHTML()",
      });
    }
    if (tok.text === "document" && next?.text === "." && (list[i + 2]?.text === "write" || list[i + 2]?.text === "writeln") && list[i + 3]?.text === "(") {
      addFinding(findings, {
        rule: domRule,
        file,
        line,
        slideId,
        message: `do not call document.${list[i + 2].text}()`,
      });
    }

    // 2. Dynamic code evaluation: eval, Function, string timers, node:vm, non-literal import(), Blob/data: Worker
    if (tok.text === "eval" && next?.text === "(" && prev?.text !== ":") {
      addFinding(findings, { rule: evalRule, file, line, slideId, message: "do not evaluate code with eval()" });
    }
    if (tok.text === "Function" && (prev?.text === "new" || next?.text === "(") && prev?.text !== ":") {
      addFinding(findings, { rule: evalRule, file, line, slideId, message: "do not construct dynamic code with Function()" });
    }
    if (TIMERS.has(tok.text) && next?.text === "(" && list[i + 2]?.string) {
      addFinding(findings, { rule: evalRule, file, line, slideId, message: `do not pass source strings to ${tok.text}()` });
    }
    if (tok.string && /^(?:node:)?vm$/.test(tok.value ?? "")) {
      addFinding(findings, { rule: evalRule, file, line, slideId, message: "do not load node:vm in decks or tests" });
    }
    if (tok.text === "import" && next?.text === "(" && prev?.text !== ".") {
      const arg = list[i + 2];
      if (!arg?.string || arg.dynamic || !["", ")"].includes(list[i + 3]?.text ?? "")) {
        addFinding(findings, {
          rule: evalRule,
          file,
          line,
          slideId,
          message: "dynamic import() must use a static file string literal, never runtime data",
        });
      }
    }
    if (tok.text === "new") {
      let calleeIdx = i + 1;
      while (list[calleeIdx + 1]?.text === "." && IDENT.test(list[calleeIdx + 2]?.text ?? "")) calleeIdx += 2;
      if (list[calleeIdx]?.text === "Worker" && list[calleeIdx + 1]?.text === "(") {
        const close = matchingClose(list, calleeIdx + 1);
        const argSlice = list.slice(calleeIdx + 2, close > 0 ? close : calleeIdx + 8);
        const badWorker = argSlice.some(t =>
          t.text === "createObjectURL" || t.text === "Blob" ||
          (t.string && /^(?:blob:|data:)/i.test(t.staticText ?? "")));
        if (badWorker) {
          addFinding(findings, {
            rule: evalRule,
            file,
            line,
            slideId,
            message: "start Workers from engine source files, never from a Blob, createObjectURL(), or data: URL",
          });
        }
      }
    }

    if (isTest) {
      // Browser-driver string evaluation in tests: page.evaluate("..."), addInitScript("...")
      if ((tok.text === "." || tok.text === "?.") && ["evaluate", "evaluateHandle", "$eval", "$$eval", "addInitScript"].includes(next?.text ?? "") && list[i + 2]?.text === "(" && list[i + 3]?.string) {
        addFinding(findings, {
          rule: "test/no-eval",
          file,
          line,
          message: `pass a function to .${next.text}(), never a string of source text`,
        });
      }
      if ((tok.text === "." || tok.text === "?.") && next?.text === "waitForTimeout" && list[i + 2]?.text === "(") {
        addFinding(findings, {
          rule: "test/no-wall-clock-waits",
          severity: "warning",
          file,
          line,
          message: "avoid wall-clock waitForTimeout() in deck tests; await CracktroDeck.deck().whenSettled(), reducedMotion, or page.clock instead",
        });
      }
      continue;
    }

    // 3. Removed aw.esc() and DOM-node string concatenation (m += aw.box(...), "" + h(...))
    if (tok.text === "aw" && next?.text === "." && list[i + 2]?.text === "esc" && list[i + 3]?.text === "(") {
      addFinding(findings, {
        rule: "deck/no-dom-stringification",
        file,
        line,
        slideId,
        message: "aw.esc() does not exist on runtime aw helpers; pass plain strings directly to DOM/SVG builders h() and s()",
      });
    }
    const domCall = isDomCallAt(list, i);
    if (domCall) {
      const beforeOp = prev?.text;
      const afterOp = domCall.end > 0 ? list[domCall.end + 1]?.text : "";
      if (beforeOp === "+=" || (beforeOp === "+" && list[i - 2]?.string) || (afterOp === "+" && list[domCall.end + 2]?.string)) {
        addFinding(findings, {
          rule: "deck/no-dom-stringification",
          file,
          line,
          slideId,
          message: `${domCall.name} returns a DOM/SVG Node, not markup text; concatenating it with "${beforeOp === "+=" ? "+=" : "+"}" produces "[object ...Element]"`,
        });
      }
    }

    // 4. Displayed numbers share one formatter instead of per-slide Intl/toLocaleString helpers
    if (tok.text === "Intl" && prev?.text !== "." && prev?.text !== "?." && next?.text === "." && list[i + 2]?.text === "NumberFormat") {
      addFinding(findings, { rule: "deck/use-cracktro-formatter", file, line, slideId, message: `do not create Intl.NumberFormat in deck code; ${FORMATTER_HINT}` });
    }
    if ((tok.text === "." || tok.text === "?.") && next?.text === "toLocaleString" && list[i + 2]?.text === "(" && !isNewDateCallEndingAt(list, i - 1)) {
      addFinding(findings, { rule: "deck/use-cracktro-formatter", file, line, slideId, message: `do not call toLocaleString() in deck code; ${FORMATTER_HINT}` });
    }

    // 5. Track timers/rAF inside slide modules and pale inline .style.color in light-scheme decks
    if (deckLightScheme && tok.text === "style" && next?.text === "." && list[i + 2]?.text === "color" && list[i + 3]?.text === "=" && typeof list[i + 4]?.value === "string") {
      const hex = /^#[0-9a-fA-F]{3,8}$/.exec(list[i + 4].value.trim())?.[0];
      const lum = hex ? hexLuminance(hex) : null;
      if (lum !== null && lum > 0.72) {
        addFinding(findings, {
          rule: "css/light-scheme-contrast",
          file,
          line: list[i + 4].line + lineOffset,
          slideId,
          message: `inline style.color = "${hex}" (${(lum * 100).toFixed(0)}% luminance) is pale in a scheme: "light" deck and is not mirrored by runtime CSS`,
        });
      }
    }
    if (tok.text === "setInterval" && next?.text === "(") hasSetInterval = true;
    if (tok.text === "clearInterval" && next?.text === "(") hasClearInterval = true;
    if (tok.text === "requestAnimationFrame" && next?.text === "(") hasRaf = true;
    if (tok.text === "cancelAnimationFrame" && next?.text === "(") hasCancelRaf = true;
    const driver = animations && animationDriver(list, i);
    if (driver) {
      addFinding(findings, {
        rule: "deck/animation-clock", severity: "warning", file, line, slideId,
        message: `${driver}() can bypass graph timing; declare graph signals and draw from render(frame) using frame.t or frame.values`,
      });
    }

    // 6. Collect SVG <defs> element IDs and aw.arrows(prefix) across the deck
    if (svgDefIds && tok.text === "s" && next?.text === "(" && typeof list[i + 2]?.value === "string" && SVG_DEF_TAGS.has(list[i + 2].value) && list[i + 3]?.text === "," && list[i + 4]?.text === "{") {
      const close = matchingClose(list, i + 4);
      for (let j = i + 5; j > 0 && j < close; j++) {
        const k = list[j].string ? list[j].value : list[j].text;
        if (k === "id" && list[j + 1]?.text === ":" && typeof list[j + 2]?.value === "string") {
          const defId = list[j + 2].value;
          const prevDef = svgDefIds.get(defId);
          if (prevDef && prevDef.file !== file) {
            addFinding(findings, {
              rule: "deck/unique-dom-ids",
              file,
              line: list[j + 2].line + lineOffset,
              slideId,
              message: `SVG <${list[i + 2].value} id="${defId}"> collides with ${prevDef.file}:${prevDef.line}; co-mounted slides share one document so url(#${defId}) will resolve to the first slide`,
            });
          } else if (!prevDef) {
            svgDefIds.set(defId, { file, line: list[j + 2].line + lineOffset });
          }
          break;
        }
      }
    }
    if (arrowPrefixes && tok.text === "aw" && next?.text === "." && list[i + 2]?.text === "arrows" && list[i + 3]?.text === "(" && typeof list[i + 4]?.value === "string") {
      const prefix = list[i + 4].value;
      const prevArrow = arrowPrefixes.get(prefix);
      if (prevArrow && prevArrow.file !== file) {
        addFinding(findings, {
          rule: "deck/unique-dom-ids",
          file,
          line: list[i + 4].line + lineOffset,
          slideId,
          message: `aw.arrows("${prefix}") reuses marker prefix "${prefix}" from ${prevArrow.file}:${prevArrow.line}; give each slide a distinct prefix`,
        });
      } else if (!prevArrow) {
        arrowPrefixes.set(prefix, { file, line: list[i + 4].line + lineOffset });
      }
    }
    // Flag <radialGradient> on SVG definitions in slides (flat brand discs, no 3D sphere shading)
    if (tok.text === "s" && next?.text === "(" && list[i + 2]?.value === "radialGradient") {
      addFinding(findings, {
        rule: "css/no-3d-sphere-gradients",
        severity: "warning",
        file,
        line,
        slideId,
        message: 'avoid SVG <radialGradient> shading on slide nodes/avatars; use flat fills and strokes per Cracktro brand rules',
      });
    }

    // 7. Three-argument .position/.rotation/.scale/.target.set(x, y, z) on known Cracktro3D / TypedArray vectors
    if ((tok.text === "." || tok.text === "?.") && CRACKTRO3D_VEC_PROPS.has(next?.text ?? "") &&
        (list[i + 2]?.text === "." || list[i + 2]?.text === "?.") && list[i + 3]?.text === "set" && list[i + 4]?.text === "(" &&
        isCracktro3dVecReceiver(list, i, next.text, cracktro3dCtx)) {
      const args = splitCallArgs(list, i + 4);
      if (args && args.length >= 3 && !args.some(a => a[0]?.text === "...")) {
        addFinding(findings, {
          rule: "deck/cracktro3d-vector-set",
          file,
          line: list[i + 3].line + lineOffset,
          slideId,
          message: `.${next.text}.set() passed ${args.length} arguments; Cracktro3D ${next.text} is a Float32Array(3), so pass an array (.${next.text}.set([x, y, z])) or assign indices [0], [1], [2]`,
        });
      }
    }

    // 8. Unconditional stopPropagation() in "keydown" listeners on slide controls
    if ((tok.text === "." || tok.text === "?.") && next?.text === "addEventListener" && list[i + 2]?.text === "(") {
      const args = splitCallArgs(list, i + 2);
      if (args && args[0]?.length === 1 && args[0][0].string && args[0][0].value === "keydown" && args[1]?.length) {
        const handlerTokens = args[1].length === 1 && localFns.has(args[1][0].text) ? localFns.get(args[1][0].text) : args[1];
        if (hasUnconditionalStopPropagation(handlerTokens)) {
          addFinding(findings, {
            rule: "deck/keydown-stop-propagation",
            severity: "warning",
            file,
            line: next.line + lineOffset,
            slideId,
            message: 'unconditional stopPropagation() in a "keydown" listener traps ArrowLeft/ArrowRight, Escape, and deck shortcuts; use CracktroDeck.rangeInput() or guard only keys the control consumes',
          });
        }
      }
    } else if ((tok.text === "." || tok.text === "?.") && next?.text === "onkeydown" && list[i + 2]?.text === "=") {
      let end = i + 3;
      while (end < list.length && list[end].text !== ";" && list[end].text !== ",") {
        const sub = matchingClose(list, end);
        end = sub > 0 ? sub + 1 : end + 1;
      }
      const rhs = list.slice(i + 3, end);
      const handlerTokens = rhs.length === 1 && localFns.has(rhs[0].text) ? localFns.get(rhs[0].text) : rhs;
      if (hasUnconditionalStopPropagation(handlerTokens)) {
        addFinding(findings, {
          rule: "deck/keydown-stop-propagation",
          severity: "warning",
          file,
          line: next.line + lineOffset,
          slideId,
          message: 'unconditional stopPropagation() in an onkeydown handler traps ArrowLeft/ArrowRight, Escape, and deck shortcuts; use CracktroDeck.rangeInput() or guard only keys the control consumes',
        });
      }
    }
  }

  if (!isTest && slideId) {
    if (hasSetInterval && !hasClearInterval) {
      addFinding(findings, {
        rule: "deck/no-unmanaged-timers",
        severity: "warning",
        file,
        line: 1,
        slideId,
        message: "setInterval() in a slide without clearInterval() leaks across navigation; prefer a slide graph",
      });
    }
    if (hasRaf && !hasCancelRaf) {
      addFinding(findings, {
        rule: "deck/no-unmanaged-timers",
        severity: "warning",
        file,
        line: 1,
        slideId,
        message: "requestAnimationFrame() without cancelAnimationFrame() runs continuously; prefer a slide graph or cancel pending frames",
      });
    }
  }
}

/** Find the matching opening delimiter index for `)`, `]`, or `}` at `closeIdx`. */
function matchingOpen(list, closeIdx) {
  const close = list[closeIdx]?.text;
  const open = close === ")" ? "(" : close === "]" ? "[" : close === "}" ? "{" : null;
  if (!open) return -1;
  let depth = 0;
  for (let i = closeIdx; i >= 0; i--) {
    if (list[i].text === close) depth++;
    else if (list[i].text === open && --depth === 0) return i;
  }
  return -1;
}

/** Collect bindings known to be Cracktro3D scenes, cameras, node maps, nodes, or TypedArray vector properties. */
function collectCracktro3dVecContext(list, localFns) {
  const typedArrayProps = new Map();
  const sceneCtors = new Set();
  const scenes = new Set();
  const cameras = new Set();
  const nodeMaps = new Set();
  const nodes = new Set();
  const recordTypedProp = (owner, prop) => {
    if (!IDENT.test(owner) || !CRACKTRO3D_VEC_PROPS.has(prop)) return;
    let set = typedArrayProps.get(owner);
    if (!set) { set = new Set(); typedArrayProps.set(owner, set); }
    set.add(prop);
  };
  const isTypedArrayInit = (tokens, idx) =>
    tokens[idx]?.text === "new" && TYPED_ARRAY_CTORS.has(tokens[idx + 1]?.text ?? "") && tokens[idx + 2]?.text === "(";

  let hasCracktro3d = false;
  for (let i = 0; i < list.length; i++) {
    const t = list[i].text;
    if (t === "Cracktro3D" || t === "scene3D" || t === "CracktroCAD" || t === "CracktroVoxels") {
      hasCracktro3d = true;
    } else if (list[i].string && /(?:^|\/)(?:cracktro3d|cracktrocad|voxels)(?:\.js)?$/i.test(list[i].value ?? "")) {
      hasCracktro3d = true;
    }
    // import { Scene, Scene as S } from "...cracktro3d..."
    if (t === "import" && list[i + 1]?.text === "{") {
      const close = matchingClose(list, i + 1);
      if (close > 0 && list[close + 1]?.text === "from" && list[close + 2]?.string &&
          /(?:^|\/)cracktro3d(?:\.js)?$/i.test(list[close + 2].value ?? "")) {
        for (let j = i + 2; j < close; j++) {
          if (list[j].text === "Scene") {
            const alias = list[j + 1]?.text === "as" && IDENT.test(list[j + 2]?.text ?? "") ? list[j + 2].text : "Scene";
            sceneCtors.add(alias);
          }
        }
      }
    }
    // const { Scene } = Cracktro3D  /  const S = Cracktro3D.Scene
    if ((t === "const" || t === "let" || t === "var") && list[i + 1]?.text === "{") {
      const obj = objectProperties(list, i + 1);
      const after = obj && list[obj.close + 1]?.text === "=" ? obj.close + 2 : -1;
      if (after > 0) {
        let rhs = after;
        if (DECK_GLOBAL_ROOTS.has(list[rhs]?.text) && list[rhs + 1]?.text === ".") rhs += 2;
        if (list[rhs]?.text === "Cracktro3D" && list[rhs + 1]?.text !== ".") {
          const sp = obj.props.get("Scene");
          if (sp) {
            const local = sp.kind === "shorthand" ? "Scene" : sp.tokens?.[0]?.text;
            if (IDENT.test(local ?? "")) sceneCtors.add(local);
          }
        }
      }
    } else if ((t === "const" || t === "let" || t === "var") && IDENT.test(list[i + 1]?.text ?? "") && list[i + 2]?.text === "=") {
      let rhs = i + 3;
      if (DECK_GLOBAL_ROOTS.has(list[rhs]?.text) && list[rhs + 1]?.text === ".") rhs += 2;
      if (list[rhs]?.text === "Cracktro3D" && list[rhs + 1]?.text === "." && list[rhs + 2]?.text === "Scene") {
        sceneCtors.add(list[i + 1].text);
      }
    }
  }

  const recordFirstParam = (tokens, paramStart, paramEnd) => {
    if (paramStart >= paramEnd) return;
    if (tokens[paramStart]?.text === "{") {
      const destr = objectProperties(tokens, paramStart);
      if (!destr) return;
      const cam = destr.props.get("camera");
      if (cam) {
        const name = cam.kind === "shorthand" ? "camera" : cam.tokens?.[0]?.text;
        if (IDENT.test(name ?? "")) cameras.add(name);
      }
      const nds = destr.props.get("nodes");
      if (nds) {
        const name = nds.kind === "shorthand" ? "nodes" : nds.tokens?.[0]?.text;
        if (IDENT.test(name ?? "")) nodeMaps.add(name);
      }
    } else if (IDENT.test(tokens[paramStart]?.text ?? "") && (paramStart + 1 === paramEnd || tokens[paramStart + 1]?.text === "," || tokens[paramStart + 1]?.text === "=")) {
      scenes.add(tokens[paramStart].text);
    }
  };

  const inspectFnFirstParam = fnTokens => {
    if (!fnTokens?.length) return;
    if (fnTokens[0].text === "function") {
      let p = 1;
      if (IDENT.test(fnTokens[p]?.text ?? "")) p++;
      if (fnTokens[p]?.text === "(") {
        const close = matchingClose(fnTokens, p);
        if (close > p) recordFirstParam(fnTokens, p + 1, close);
      }
    } else if (fnTokens[0].text === "(") {
      const close = matchingClose(fnTokens, 0);
      if (close > 0 && fnTokens[close + 1]?.text === "=>") recordFirstParam(fnTokens, 1, close);
    } else if (IDENT.test(fnTokens[0].text) && fnTokens[1]?.text === "=>") {
      recordFirstParam(fnTokens, 0, 1);
    }
  };

  for (let i = 0; i < list.length; i++) {
    const t = list[i].text;
    // Direct TypedArray properties on object literals: const crate = { position: new Float32Array(3) }
    if ((t === "const" || t === "let" || t === "var") && IDENT.test(list[i + 1]?.text ?? "") && list[i + 2]?.text === "=") {
      const name = list[i + 1].text;
      if (list[i + 3]?.text === "{") {
        const obj = objectProperties(list, i + 3);
        if (obj) {
          for (const [k, info] of obj.props) {
            if (CRACKTRO3D_VEC_PROPS.has(k) && info.kind === "prop" && isTypedArrayInit(info.tokens, 0)) {
              recordTypedProp(name, k);
            }
          }
        }
      } else if (list[i + 3]?.text === "new") {
        let ctor = i + 4;
        if (DECK_GLOBAL_ROOTS.has(list[ctor]?.text) && list[ctor + 1]?.text === ".") ctor += 2;
        const isSceneNew =
          (list[ctor]?.text === "Cracktro3D" && list[ctor + 1]?.text === "." && list[ctor + 2]?.text === "Scene" && list[ctor + 3]?.text === "(") ||
          (sceneCtors.has(list[ctor]?.text ?? "") && list[ctor + 1]?.text === "(");
        if (isSceneNew) scenes.add(name);
      }
    }
    // Direct TypedArray property assignment: crate.position = new Float32Array(3)
    if (IDENT.test(t) && list[i - 1]?.text !== "." && list[i - 1]?.text !== "?." &&
        list[i + 1]?.text === "." && CRACKTRO3D_VEC_PROPS.has(list[i + 2]?.text ?? "") &&
        list[i + 3]?.text === "=" && isTypedArrayInit(list, i + 4)) {
      recordTypedProp(t, list[i + 2].text);
    }
    if (!hasCracktro3d) continue;
    // Object literal `update` callback in a Cracktro3D file
    if (t === "update" && (list[i - 1]?.text === "{" || list[i - 1]?.text === ",")) {
      if (list[i + 1]?.text === "(") {
        const close = matchingClose(list, i + 1);
        if (close > 0 && list[close + 1]?.text === "{") recordFirstParam(list, i + 2, close);
      } else if (list[i + 1]?.text === ":") {
        const next = list[i + 2];
        if (next && IDENT.test(next.text) && (list[i + 3]?.text === "," || list[i + 3]?.text === "}") && localFns.has(next.text)) {
          inspectFnFirstParam(localFns.get(next.text));
        } else {
          let end = i + 2;
          while (end < list.length && list[end].text !== "," && list[end].text !== "}") {
            const sub = matchingClose(list, end);
            end = sub > 0 ? sub + 1 : end + 1;
          }
          inspectFnFirstParam(list.slice(i + 2, end));
        }
      } else if ((list[i + 1]?.text === "," || list[i + 1]?.text === "}") && localFns.has("update")) {
        inspectFnFirstParam(localFns.get("update"));
      }
    }
    // Any function in a Cracktro3D file destructuring both `{ camera, nodes }` (e.g. helper called from `update`)
    if (t === "(" && list[i + 1]?.text === "{") {
      const close = matchingClose(list, i);
      const isFnParam = close > i && (list[close + 1]?.text === "=>" || list[close + 1]?.text === "{");
      if (isFnParam) {
        const destr = objectProperties(list, i + 1);
        if (destr?.props.has("camera") && destr.props.has("nodes")) {
          recordFirstParam(list, i + 1, close);
        }
      }
    }
  }

  // Second pass: propagate scene.camera, scene.nodes, and nodes.get(...) bindings
  for (let i = 0; i < list.length; i++) {
    const t = list[i].text;
    if (t !== "const" && t !== "let" && t !== "var") continue;
    if (list[i + 1]?.text === "{") {
      const obj = objectProperties(list, i + 1);
      if (obj && list[obj.close + 1]?.text === "=" && scenes.has(list[obj.close + 2]?.text ?? "") && list[obj.close + 3]?.text !== ".") {
        const cam = obj.props.get("camera");
        if (cam) {
          const name = cam.kind === "shorthand" ? "camera" : cam.tokens?.[0]?.text;
          if (IDENT.test(name ?? "")) cameras.add(name);
        }
        const nds = obj.props.get("nodes");
        if (nds) {
          const name = nds.kind === "shorthand" ? "nodes" : nds.tokens?.[0]?.text;
          if (IDENT.test(name ?? "")) nodeMaps.add(name);
        }
      }
      continue;
    }
    if (!IDENT.test(list[i + 1]?.text ?? "") || list[i + 2]?.text !== "=") continue;
    const lhs = list[i + 1].text;
    const rhs = list[i + 3]?.text;
    const dot = list[i + 4]?.text;
    const prop = list[i + 5]?.text;
    if ((dot === "." || dot === "?.") && scenes.has(rhs ?? "")) {
      if (prop === "camera" && list[i + 6]?.text !== "." && list[i + 6]?.text !== "?.") cameras.add(lhs);
      else if (prop === "nodes" && list[i + 6]?.text !== "." && list[i + 6]?.text !== "?.") nodeMaps.add(lhs);
      else if (prop === "nodes" && (list[i + 6]?.text === "." || list[i + 6]?.text === "?.") && list[i + 7]?.text === "get" && list[i + 8]?.text === "(") {
        nodes.add(lhs);
      }
    } else if ((dot === "." || dot === "?.") && nodeMaps.has(rhs ?? "") && prop === "get" && list[i + 6]?.text === "(") {
      nodes.add(lhs);
    }
  }

  return { typedArrayProps, scenes, cameras, nodeMaps, nodes };
}

function isCracktro3dVecReceiver(list, dotIdx, prop, ctx) {
  if (!ctx) return false;
  const prev = list[dotIdx - 1];
  if (!prev) return false;
  if (IDENT.test(prev.text)) {
    const before = list[dotIdx - 2]?.text;
    if (before !== "." && before !== "?.") {
      if (ctx.typedArrayProps.get(prev.text)?.has(prop)) return true;
      if (CRACKTRO3D_CAMERA_PROPS.has(prop) && ctx.cameras.has(prev.text)) return true;
      if (CRACKTRO3D_NODE_PROPS.has(prop) && ctx.nodes.has(prev.text)) return true;
      return false;
    }
    if (prev.text === "camera" && CRACKTRO3D_CAMERA_PROPS.has(prop)) {
      const owner = list[dotIdx - 3]?.text;
      if (ctx.scenes.has(owner ?? "") && list[dotIdx - 4]?.text !== "." && list[dotIdx - 4]?.text !== "?.") return true;
    }
    return false;
  }
  if (prev.text === ")" && CRACKTRO3D_NODE_PROPS.has(prop)) {
    const open = matchingOpen(list, dotIdx - 1);
    if (open > 2 && list[open - 1]?.text === "get" && (list[open - 2]?.text === "." || list[open - 2]?.text === "?.")) {
      const mapTok = list[open - 3]?.text;
      const beforeMap = list[open - 4]?.text;
      if (beforeMap !== "." && beforeMap !== "?." && ctx.nodeMaps.has(mapTok ?? "")) return true;
      if (mapTok === "nodes" && (beforeMap === "." || beforeMap === "?.") &&
          ctx.scenes.has(list[open - 5]?.text ?? "") && list[open - 6]?.text !== "." && list[open - 6]?.text !== "?.") {
        return true;
      }
    }
  }
  return false;
}

/** Split top-level comma-separated argument token slices for a call starting at `(` token `openParen`. */
function splitCallArgs(list, openParen) {
  const close = matchingClose(list, openParen);
  if (close < 0) return null;
  const args = [];
  let start = openParen + 1, j = start;
  while (j < close) {
    if (list[j].text === ",") {
      args.push(list.slice(start, j));
      start = j + 1;
      j++;
      continue;
    }
    const sub = matchingClose(list, j);
    j = sub > 0 ? sub + 1 : j + 1;
  }
  if (start < close) args.push(list.slice(start, close));
  return args;
}

const STMT_PREV_CONT = new Set([
  "=", ".", "?.", ",", ":", "?", "+", "-", "*", "/", "%", "**", "&&", "||", "??",
  "==", "===", "!=", "!==", "<", "<=", ">", ">=", "&", "|", "^", "<<", ">>", ">>>",
  "+=", "-=", "*=", "/=", "%=", "**=", "&&=", "||=", "??=", "=>", "new", "typeof",
  "void", "delete", "await", "yield", "in", "instanceof", "const", "let", "var", "!", "~",
]);
const STMT_NEXT_CONT = new Set([
  ".", "?.", "?", ":", "&&", "||", "??", ",", "==", "===", "!=", "!==",
  "<", "<=", ">", ">=", "+", "-", "*", "/", "%", "**", "=", "+=", "-=", "*=", "/=",
  "instanceof", "in", ")", "]", "}",
]);

function skipNestedFnAt(tokens, idx, end) {
  const t = tokens[idx]?.text;
  if (t === "function") {
    let p = idx + 1;
    if (tokens[p]?.text === "*") p++;
    if (IDENT.test(tokens[p]?.text ?? "")) p++;
    const pc = tokens[p]?.text === "(" ? matchingClose(tokens, p) : -1;
    const bc = pc > 0 && tokens[pc + 1]?.text === "{" ? matchingClose(tokens, pc + 1) : -1;
    return bc > 0 && bc < end ? bc : -1;
  }
  if (t === "async" && tokens[idx + 1]?.text === "function") return skipNestedFnAt(tokens, idx + 1, end);
  // Arrow function: (params) => ... or ident => ...
  let arrowIdx = -1;
  if (t === "async" && (tokens[idx + 1]?.text === "(" || IDENT.test(tokens[idx + 1]?.text ?? ""))) {
    return skipNestedFnAt(tokens, idx + 1, end);
  }
  if (t === "(") {
    const close = matchingClose(tokens, idx);
    if (close > idx && close < end && tokens[close + 1]?.text === "=>") arrowIdx = close + 1;
  } else if (IDENT.test(t ?? "") && tokens[idx + 1]?.text === "=>") {
    arrowIdx = idx + 1;
  }
  if (arrowIdx < 0) return -1;
  if (tokens[arrowIdx + 1]?.text === "{") {
    const bc = matchingClose(tokens, arrowIdx + 1);
    return bc > 0 && bc < end ? bc : end - 1;
  }
  let j = arrowIdx + 1;
  while (j < end && tokens[j].text !== "," && tokens[j].text !== ";" && tokens[j].text !== ")" && tokens[j].text !== "]" && tokens[j].text !== "}") {
    const sub = matchingClose(tokens, j);
    j = sub > 0 ? sub + 1 : j + 1;
  }
  return j - 1;
}

/** Return true if evaluating expression tokens[start..end) unconditionally calls stopPropagation()/stopImmediatePropagation(). */
function exprAlwaysStops(tokens, start, end) {
  if (start >= end) return false;
  // 1. Split on top-level comma operator
  const parts = [];
  let partStart = start;
  for (let i = start; i < end; i++) {
    const fnEnd = skipNestedFnAt(tokens, i, end);
    if (fnEnd >= i) { i = fnEnd; continue; }
    if (tokens[i].text === ",") {
      parts.push([partStart, i]);
      partStart = i + 1;
      continue;
    }
    const sub = matchingClose(tokens, i);
    if (sub > i && sub < end) i = sub;
  }
  if (parts.length) {
    parts.push([partStart, end]);
    return parts.some(([a, b]) => exprAlwaysStops(tokens, a, b));
  }

  // 2. Check for top-level ternary `cond ? thenExpr : elseExpr`
  let qIdx = -1;
  let colonIdx = -1;
  let qDepth = 0;
  for (let i = start; i < end; i++) {
    const fnEnd = skipNestedFnAt(tokens, i, end);
    if (fnEnd >= i) { i = fnEnd; continue; }
    const t = tokens[i].text;
    if (t === "?") {
      if (qDepth === 0 && qIdx < 0) qIdx = i;
      qDepth++;
    } else if (t === ":" && qDepth > 0) {
      qDepth--;
      if (qDepth === 0 && qIdx >= 0 && colonIdx < 0) { colonIdx = i; break; }
    } else {
      const sub = matchingClose(tokens, i);
      if (sub > i && sub < end) i = sub;
    }
  }
  if (qIdx >= 0 && colonIdx > qIdx) {
    if (exprAlwaysStops(tokens, start, qIdx)) return true;
    return exprAlwaysStops(tokens, qIdx + 1, colonIdx) && exprAlwaysStops(tokens, colonIdx + 1, end);
  }

  // 3. Stop before first top-level short-circuit operator (&&, ||, ??) since RHS may not evaluate
  let limit = end;
  for (let i = start; i < end; i++) {
    const fnEnd = skipNestedFnAt(tokens, i, end);
    if (fnEnd >= i) { i = fnEnd; continue; }
    const t = tokens[i].text;
    if (t === "&&" || t === "||" || t === "??") { limit = i; break; }
    const sub = matchingClose(tokens, i);
    if (sub > i && sub < end) i = sub;
  }

  // 4. Scan unconditional portion [start, limit) for direct stopPropagation() or nested guaranteed sub-expressions
  for (let i = start; i < limit; i++) {
    const fnEnd = skipNestedFnAt(tokens, i, limit);
    if (fnEnd >= i) { i = fnEnd; continue; }
    const t = tokens[i].text;
    if ((t === "." || t === "?.") &&
        (tokens[i + 1]?.text === "stopPropagation" || tokens[i + 1]?.text === "stopImmediatePropagation") &&
        tokens[i + 2]?.text === "(") {
      return true;
    }
    if (t === "(" || t === "[") {
      const close = matchingClose(tokens, i);
      if (close > i && close < limit) {
        const optionalCall = tokens[i - 1]?.text === "?.";
        if (!optionalCall && exprAlwaysStops(tokens, i + 1, close)) return true;
        i = close;
      }
    } else if (t === "{") {
      const close = matchingClose(tokens, i);
      if (close > i && close < limit) {
        const obj = objectProperties(tokens, i);
        if (obj) {
          for (const info of obj.props.values()) {
            if (info.kind === "prop" && info.tokens.length && exprAlwaysStops(info.tokens, 0, info.tokens.length)) return true;
          }
        }
        i = close;
      }
    }
  }
  return false;
}

/** Advance past one simple expression/declaration statement starting at `pos` (handling ASI) and return { stmtEnd, nextPos }. */
function readSimpleStmt(tokens, pos, end) {
  let j = pos;
  while (j < end) {
    const t = tokens[j].text;
    if (t === ";") return { stmtEnd: j, nextPos: j + 1 };
    if (j > pos && tokens[j].line > tokens[j - 1].line &&
        !STMT_PREV_CONT.has(tokens[j - 1].text) && !STMT_NEXT_CONT.has(t)) {
      return { stmtEnd: j, nextPos: j };
    }
    const sub = matchingClose(tokens, j);
    j = sub > j && sub < end ? sub + 1 : j + 1;
  }
  return { stmtEnd: end, nextPos: end };
}

/** Analyze one statement starting at `pos` in `tokens[..end)`. Returns { fallthrough, escaped, nextPos }. */
function analyzeStopStmt(tokens, pos, end) {
  if (pos >= end) return { fallthrough: true, escaped: false, nextPos: end };
  const t = tokens[pos].text;
  if (t === ";") return { fallthrough: true, escaped: false, nextPos: pos + 1 };
  if (t === "{") {
    const close = matchingClose(tokens, pos);
    if (close < 0 || close >= end) return { fallthrough: true, escaped: false, nextPos: end };
    const inner = analyzeStopBlock(tokens, pos + 1, close);
    return { ...inner, nextPos: close + 1 };
  }
  if (t === "return" || t === "throw") {
    const next = tokens[pos + 1];
    if (!next || pos + 1 >= end || next.text === ";" || (t === "return" && next.line > tokens[pos].line)) {
      return { fallthrough: false, escaped: true, nextPos: next?.text === ";" ? pos + 2 : pos + 1 };
    }
    const { stmtEnd, nextPos } = readSimpleStmt(tokens, pos + 1, end);
    const stops = exprAlwaysStops(tokens, pos + 1, stmtEnd);
    return { fallthrough: false, escaped: !stops, nextPos };
  }
  if (t === "if" && tokens[pos + 1]?.text === "(") {
    const condClose = matchingClose(tokens, pos + 1);
    if (condClose < 0 || condClose >= end) return { fallthrough: true, escaped: false, nextPos: end };
    const condStops = exprAlwaysStops(tokens, pos + 2, condClose);
    const thenRes = analyzeStopStmt(tokens, condClose + 1, end);
    let nextPos = thenRes.nextPos;
    let elseRes = null;
    if (tokens[nextPos]?.text === "else") {
      elseRes = analyzeStopStmt(tokens, nextPos + 1, end);
      nextPos = elseRes.nextPos;
    }
    if (condStops) return { fallthrough: false, escaped: false, nextPos };
    if (elseRes) {
      return {
        fallthrough: thenRes.fallthrough || elseRes.fallthrough,
        escaped: thenRes.escaped || elseRes.escaped,
        nextPos,
      };
    }
    return { fallthrough: true, escaped: thenRes.escaped, nextPos };
  }
  if (t === "switch" && tokens[pos + 1]?.text === "(") {
    const exprClose = matchingClose(tokens, pos + 1);
    const bodyClose = exprClose > 0 && tokens[exprClose + 1]?.text === "{" ? matchingClose(tokens, exprClose + 1) : -1;
    if (bodyClose < 0 || bodyClose >= end) return { fallthrough: true, escaped: false, nextPos: end };
    if (exprAlwaysStops(tokens, pos + 2, exprClose)) return { fallthrough: false, escaped: false, nextPos: bodyClose + 1 };
    // Conservatively treat a switch containing return/throw (outside nested functions) as able to escape without stopping
    let canEscape = false;
    for (let i = exprClose + 2; i < bodyClose; i++) {
      const fnEnd = skipNestedFnAt(tokens, i, bodyClose);
      if (fnEnd >= i) { i = fnEnd; continue; }
      if (tokens[i].text === "return" || tokens[i].text === "throw") { canEscape = true; break; }
    }
    return { fallthrough: true, escaped: canEscape, nextPos: bodyClose + 1 };
  }
  if ((t === "for" || t === "while") && tokens[pos + 1]?.text === "(") {
    const hdrClose = matchingClose(tokens, pos + 1);
    if (hdrClose < 0 || hdrClose >= end) return { fallthrough: true, escaped: false, nextPos: end };
    const bodyRes = analyzeStopStmt(tokens, hdrClose + 1, end);
    if (t === "while" && exprAlwaysStops(tokens, pos + 2, hdrClose)) {
      return { fallthrough: false, escaped: false, nextPos: bodyRes.nextPos };
    }
    return { fallthrough: true, escaped: bodyRes.escaped, nextPos: bodyRes.nextPos };
  }
  if (t === "do") {
    const bodyRes = analyzeStopStmt(tokens, pos + 1, end);
    let nextPos = bodyRes.nextPos;
    let condStops = false;
    if (tokens[nextPos]?.text === "while" && tokens[nextPos + 1]?.text === "(") {
      const condClose = matchingClose(tokens, nextPos + 1);
      if (condClose > 0 && condClose < end) {
        condStops = exprAlwaysStops(tokens, nextPos + 2, condClose);
        nextPos = tokens[condClose + 1]?.text === ";" ? condClose + 2 : condClose + 1;
      }
    }
    return { fallthrough: bodyRes.fallthrough && !condStops, escaped: bodyRes.escaped, nextPos };
  }
  if (t === "try" && tokens[pos + 1]?.text === "{") {
    const tryClose = matchingClose(tokens, pos + 1);
    if (tryClose < 0 || tryClose >= end) return { fallthrough: true, escaped: false, nextPos: end };
    const tryRes = analyzeStopBlock(tokens, pos + 2, tryClose);
    let nextPos = tryClose + 1;
    let catchRes = null;
    if (tokens[nextPos]?.text === "catch") {
      let c = nextPos + 1;
      if (tokens[c]?.text === "(") {
        const pc = matchingClose(tokens, c);
        if (pc > 0) c = pc + 1;
      }
      if (tokens[c]?.text === "{") {
        const cc = matchingClose(tokens, c);
        if (cc > 0 && cc < end) {
          catchRes = analyzeStopBlock(tokens, c + 1, cc);
          nextPos = cc + 1;
        }
      }
    }
    let finRes = null;
    if (tokens[nextPos]?.text === "finally" && tokens[nextPos + 1]?.text === "{") {
      const fc = matchingClose(tokens, nextPos + 1);
      if (fc > 0 && fc < end) {
        finRes = analyzeStopBlock(tokens, nextPos + 2, fc);
        nextPos = fc + 1;
      }
    }
    if (finRes && !finRes.fallthrough && !finRes.escaped) return { fallthrough: false, escaped: false, nextPos };
    return {
      fallthrough: tryRes.fallthrough || (catchRes?.fallthrough ?? false),
      escaped: tryRes.escaped || (catchRes?.escaped ?? false) || (finRes?.escaped ?? false),
      nextPos,
    };
  }
  if (t === "function" || (t === "async" && tokens[pos + 1]?.text === "function")) {
    const fnEnd = skipNestedFnAt(tokens, pos, end);
    if (fnEnd >= pos) return { fallthrough: true, escaped: false, nextPos: fnEnd + 1 };
  }
  const { stmtEnd, nextPos } = readSimpleStmt(tokens, pos, end);
  const stops = exprAlwaysStops(tokens, pos, stmtEnd);
  return { fallthrough: !stops, escaped: false, nextPos };
}

function analyzeStopBlock(tokens, start, end) {
  let alive = true;
  let escaped = false;
  let pos = start;
  while (pos < end) {
    const res = analyzeStopStmt(tokens, pos, end);
    if (alive) {
      if (res.escaped) escaped = true;
      alive = res.fallthrough;
    }
    pos = res.nextPos > pos ? res.nextPos : pos + 1;
  }
  return { fallthrough: alive, escaped };
}

/** Return true if no normal execution path through a function expression/arrow handler can bypass stopPropagation(). */
function hasUnconditionalStopPropagation(tokens) {
  if (!tokens?.length) return false;
  let idx = tokens[0]?.text === "async" ? 1 : 0;
  if (tokens[idx]?.text === "function") {
    let p = idx + 1;
    if (IDENT.test(tokens[p]?.text ?? "")) p++;
    if (tokens[p]?.text !== "(") return false;
    const paramClose = matchingClose(tokens, p);
    if (paramClose < 0 || tokens[paramClose + 1]?.text !== "{") return false;
    const bodyClose = matchingClose(tokens, paramClose + 1);
    if (bodyClose < 0) return false;
    const res = analyzeStopBlock(tokens, paramClose + 2, bodyClose);
    return !res.fallthrough && !res.escaped;
  }
  let arrowIdx = -1;
  for (let i = idx; i < tokens.length; i++) {
    if (tokens[i].text === "=>") { arrowIdx = i; break; }
    const sub = matchingClose(tokens, i);
    if (sub > 0) i = sub;
  }
  if (arrowIdx < 0) return false;
  if (tokens[arrowIdx + 1]?.text === "{") {
    const bodyClose = matchingClose(tokens, arrowIdx + 1);
    if (bodyClose < 0) return false;
    const res = analyzeStopBlock(tokens, arrowIdx + 2, bodyClose);
    return !res.fallthrough && !res.escaped;
  }
  return exprAlwaysStops(tokens, arrowIdx + 1, tokens.length);
}

/** Extract top-level property map from an object literal starting at `{` token index `openBrace`. */
function objectProperties(list, openBrace) {
  const close = matchingClose(list, openBrace);
  if (close < 0) return null;
  const props = new Map();
  let hasSpread = false;
  let i = openBrace + 1;
  while (i < close) {
    if (list[i].text === ",") { i++; continue; }
    if (list[i].text === "...") {
      hasSpread = true;
      i++;
      while (i < close && list[i].text !== ",") {
        const sub = matchingClose(list, i);
        i = sub > 0 ? sub + 1 : i + 1;
      }
      continue;
    }
    const keyTok = list[i];
    const key = keyTok.string ? keyTok.value : IDENT.test(keyTok.text) ? keyTok.text : null;
    if (!key) {
      while (i < close && list[i].text !== ",") {
        const sub = matchingClose(list, i);
        i = sub > 0 ? sub + 1 : i + 1;
      }
      continue;
    }
    if (list[i + 1]?.text === "(") {
      // Method shorthand: onNext(a) { ... }
      const paramClose = matchingClose(list, i + 1);
      const bodyClose = paramClose > 0 && list[paramClose + 1]?.text === "{" ? matchingClose(list, paramClose + 1) : -1;
      const params = paramClose > i + 1 ? list.slice(i + 2, paramClose).filter(t => IDENT.test(t.text)) : [];
      props.set(key, { kind: "method", line: keyTok.line, params, start: i + 1, end: bodyClose > 0 ? bodyClose : paramClose });
      i = (bodyClose > 0 ? bodyClose : Math.max(paramClose, i)) + 1;
      continue;
    }
    if (list[i + 1]?.text === ":" ) {
      const valStart = i + 2;
      let j = valStart;
      while (j < close && list[j].text !== ",") {
        const sub = matchingClose(list, j);
        j = sub > 0 ? sub + 1 : j + 1;
      }
      props.set(key, { kind: "prop", line: keyTok.line, tokens: list.slice(valStart, j) });
      i = j + 1;
      continue;
    }
    // Shorthand property: { id, el, enter }
    if (list[i + 1]?.text === "," || i + 1 === close) {
      props.set(key, { kind: "shorthand", line: keyTok.line, tokens: [keyTok] });
      i += 2;
      continue;
    }
    while (i < close && list[i].text !== ",") {
      const sub = matchingClose(list, i);
      i = sub > 0 ? sub + 1 : i + 1;
    }
  }
  return { props, close, hasSpread };
}

/** Unwrap `{ ... }` or `({ ... })` when it is the complete object literal expression. */
function unwrapParenObject(list, idx) {
  let open = idx;
  let outerClose = -1;
  let expectedClose = -1;
  while (list[open]?.text === "(") {
    const close = matchingClose(list, open);
    if (close < 0) return null;
    if (expectedClose >= 0 && close !== expectedClose) return null;
    if (outerClose < 0) outerClose = close;
    open++;
    expectedClose = close - 1;
  }
  if (list[open]?.text !== "{") return null;
  const obj = objectProperties(list, open);
  if (!obj) return null;
  if (expectedClose >= 0 && obj.close !== expectedClose) return null;
  const close = outerClose >= 0 ? outerClose : obj.close;
  if ([".", "?.", "[", "("].includes(list[close + 1]?.text)) return null;
  return { obj, close };
}

function staticStringFromTokens(tokens) {
  if (!tokens?.length) return null;
  if (tokens.length === 1 && tokens[0].string && !tokens[0].dynamic) return tokens[0].value;
  // Concatenated string literals: "What: ...\n" + "Why: ..."
  let out = "";
  for (let i = 0; i < tokens.length; i++) {
    if (i % 2 === 1) {
      if (tokens[i].text !== "+") return null;
      continue;
    }
    if (!tokens[i].string || tokens[i].dynamic) return null;
    out += tokens[i].value ?? "";
  }
  return out;
}

function extractStepTotalFromSource(source, list) {
  const constInts = new Map();
  for (let i = 0; i < list.length - 3; i++) {
    if (["const", "let", "var"].includes(list[i].text) && IDENT.test(list[i + 1]?.text ?? "") && list[i + 2]?.text === "=" && /^\d+$/.test(list[i + 3]?.text ?? "")) {
      constInts.set(list[i + 1].text, Number(list[i + 3].text));
    }
  }
  const intValue = tok => {
    if (!tok) return null;
    if (/^\d+$/.test(tok.text)) return Number(tok.text);
    return constInts.has(tok.text) ? constInts.get(tok.text) : null;
  };
  // Pattern 1a: stepper(N) or CracktroDeck.stepper(N)
  for (let i = 0; i < list.length; i++) {
    const isCracktroMember = list[i - 1]?.text === "." && list[i - 2]?.text === "CracktroDeck";
    if (list[i].text === "stepper" && list[i + 1]?.text === "(" && (list[i - 1]?.text !== "." || isCracktroMember)) {
      const n = intValue(list[i + 2]);
      if (n !== null && [",", ")"].includes(list[i + 3]?.text ?? "")) return n;
    }
  }
  // Pattern 1b: steps(el, N) or reveal(el, N) or CracktroDeck.reveal(el, N)
  for (let i = 0; i < list.length; i++) {
    const isCracktroMember = list[i - 1]?.text === "." && list[i - 2]?.text === "CracktroDeck";
    if ((list[i].text === "steps" || list[i].text === "reveal") && list[i + 1]?.text === "(" && (list[i - 1]?.text !== "." || isCracktroMember)) {
      const close = matchingClose(list, i + 1);
      if (close > 0) {
        // Find second top-level argument
        let arg = 0, j = i + 2;
        while (j < close) {
          if (list[j].text === ",") {
            arg++;
            const n = arg === 1 ? intValue(list[j + 1]) : null;
            if (n !== null && [",", ")"].includes(list[j + 2]?.text ?? "")) return n;
          }
          const sub = matchingClose(list, j);
          j = sub > 0 ? sub + 1 : j + 1;
        }
      }
    }
  }
  // Pattern 2: steps: () => [..., N] where N is an integer literal or const IDENT = N
  const match = /\bsteps\s*:\s*\([^)]*\)\s*=>\s*\[\s*[^,\]]+\s*,\s*([A-Za-z_$][\w$]*|\d+)\s*\]/.exec(source);
  if (match) {
    if (/^\d+$/.test(match[1])) return Number(match[1]);
    if (constInts.has(match[1])) return constInts.get(match[1]);
  }
  return null;
}

/** Parse CSS text into lightweight blocks without regex backtracking. */
export function parseCssBlocks(cssText) {
  // Strip CSS comments preserving newlines for line numbers.
  let clean = "";
  for (let i = 0; i < cssText.length;) {
    if (cssText.startsWith("/*", i)) {
      const end = cssText.indexOf("*/", i + 2);
      const slice = cssText.slice(i, end < 0 ? cssText.length : end + 2);
      for (let k = 0; k < slice.length; k++) if (slice[k] === "\n") clean += "\n";
      i = end < 0 ? cssText.length : end + 2;
    } else {
      clean += cssText[i++];
    }
  }
  const starts = lineStarts(clean);
  const rules = [];
  const keyframes = [];
  let reducedMotionCss = "";

  function walk(text, baseOffset, mediaContext = "") {
    let i = 0;
    while (i < text.length) {
      while (i < text.length && /\s/.test(text[i])) i++;
      if (i >= text.length) break;
      const headerStart = i;
      let depth = 0;
      while (i < text.length && !(text[i] === "{" && depth === 0) && !(text[i] === ";" && depth === 0)) {
        if (text[i] === "(" || text[i] === "[") depth++;
        else if (text[i] === ")" || text[i] === "]") depth = Math.max(0, depth - 1);
        i++;
      }
      if (i >= text.length || text[i] === ";") { i++; continue; }
      const selector = text.slice(headerStart, i).trim();
      const bodyStart = ++i;
      let brace = 1;
      while (i < text.length && brace > 0) {
        if (text[i] === "{") brace++;
        else if (text[i] === "}") brace--;
        i++;
      }
      const body = text.slice(bodyStart, Math.max(bodyStart, i - 1));
      const line = lineAt(starts, baseOffset + headerStart);
      if (/^@keyframes\b/i.test(selector)) {
        const name = /^@(?:-webkit-)?keyframes\s+([\w-]+)/i.exec(selector)?.[1];
        if (name) keyframes.push({ name, line });
      } else if (/^@media\b/i.test(selector)) {
        if (/prefers-reduced-motion\s*:\s*reduce/i.test(selector)) reducedMotionCss += `\n${body}`;
        walk(body, baseOffset + bodyStart, selector);
      } else if (/^@(?:supports|layer|container|scope)\b/i.test(selector)) {
        walk(body, baseOffset + bodyStart, mediaContext);
      } else if (!selector.startsWith("@")) {
        rules.push({ selector, body, line, media: mediaContext });
      }
    }
  }
  walk(clean, 0);
  return { rules, keyframes, reducedMotionCss };
}

function splitSelectors(selectorText) {
  const out = [];
  let depth = 0, start = 0;
  for (let i = 0; i < selectorText.length; i++) {
    const c = selectorText[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) {
      if (selectorText.slice(start, i).trim()) out.push(selectorText.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (selectorText.slice(start).trim()) out.push(selectorText.slice(start).trim());
  return out;
}

function hasScopedClassOrId(sel) {
  if (sel.includes("ck_dyn")) return true;
  const classes = [...sel.matchAll(/\.([A-Za-z_-][\w-]*)/g)].map(m => m[1]);
  if (classes.some(cls => !GLOBAL_ONLY_CLASSES.has(cls))) return true;
  const ids = [...sel.matchAll(/#([A-Za-z_-][\w-]*)/g)].map(m => m[1]);
  if (ids.length > 0) return true;
  const dataAttrs = [...sel.matchAll(/\[\s*(data-[A-Za-z_-][\w-]*)/g)].map(m => m[1].toLowerCase());
  return dataAttrs.some(attr => !GLOBAL_DATA_ATTRS.has(attr));
}

function hexLuminance(hex) {
  const raw = hex.slice(1);
  let r, g, b;
  if (raw.length === 3 || raw.length === 4) {
    r = parseInt(raw[0] + raw[0], 16);
    g = parseInt(raw[1] + raw[1], 16);
    b = parseInt(raw[2] + raw[2], 16);
  } else if (raw.length === 6 || raw.length === 8) {
    r = parseInt(raw.slice(0, 2), 16);
    g = parseInt(raw.slice(2, 4), 16);
    b = parseInt(raw.slice(4, 6), 16);
  } else return null;
  const lin = c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function parseDeclarations(body) {
  const map = new Map();
  for (const part of body.split(";")) {
    const colon = part.indexOf(":");
    if (colon < 0) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (prop && val) map.set(prop, val);
  }
  return map;
}

function subjectCompound(sel) {
  let depth = 0, start = 0;
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth = Math.max(0, depth - 1);
    else if (depth === 0 && /[\s>+~]/.test(c)) start = i + 1;
  }
  return sel.slice(start).replace(/\([^)]*\)|\[[^\]]*\]/g, "");
}

function expandCustomProperties(value, customProps) {
  if (!customProps?.size || !value.includes("var(")) return value;
  let out = value;
  for (let hop = 0; hop < 3 && out.includes("var("); hop++) {
    const next = out.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g, (_m, name, fallback = "") =>
      customProps.get(name) ?? fallback);
    if (next === out) break;
    out = next;
  }
  return out;
}

function hasDarkSurface(decls, customProps) {
  if (/dark/i.test(decls.get("color-scheme") ?? "")) return true;
  const rawBg = `${decls.get("background") ?? ""} ${decls.get("background-color") ?? ""} ${decls.get("fill") ?? ""}`;
  const bg = expandCustomProperties(rawBg, customProps);
  for (const m of bg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    const lum = hexLuminance(m[0]);
    if (lum !== null && lum < 0.25) return true;
  }
  return false;
}

function hasLightSurface(decls, customProps) {
  const rawBg = (decls.get("background-color") ?? decls.get("background") ?? "").trim();
  if (!rawBg || /^(?:none|transparent|inherit|initial|unset)$/i.test(rawBg)) return false;
  const bg = expandCustomProperties(rawBg, customProps);
  const hexes = [...bg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => hexLuminance(m[0])).filter(l => l !== null);
  return hexes.length > 0 && hexes.every(l => l >= 0.55);
}

const DOM_REF_KEYWORDS = new Set([
  "true", "false", "null", "undefined", "this", "super", "new", "typeof", "void", "delete",
  "in", "instanceof", "return", "throw", "if", "else", "for", "while", "do", "switch", "case",
  "default", "break", "continue", "try", "catch", "finally", "const", "let", "var", "function",
  "class", "async", "await", "yield", "import", "export", "from", "of", "h", "s",
]);

function extractStaticClasses(tok) {
  if (!tok?.string) return [];
  const raw = tok.value ?? tok.staticText ?? "";
  return raw.trim().split(/\s+/).filter(c => c && !c.includes("ck_dyn") && /^[A-Za-z_-][\w-]*$/.test(c));
}

/** Find classes statically proven by h() DOM construction to render exclusively on or inside a known dark surface. */
function collectDomDarkClasses(tokenLists, darkSurfaceClasses, lightSurfaceClasses) {
  if (!tokenLists?.length || !darkSurfaceClasses.size) return new Set();
  const seenDark = new Set();
  const seenLight = new Set();

  for (const tokens of tokenLists) {
    if (!tokens?.length) continue;
    const allNodes = [];
    const bindings = new Map();
    const rootNodes = [];

    const parseHCall = (list, hIdx) => {
      if (list[hIdx]?.text !== "h" || list[hIdx - 1]?.text === "." || list[hIdx - 1]?.text === "?." || list[hIdx + 1]?.text !== "(") return null;
      const close = matchingClose(list, hIdx + 1);
      if (close < 0) return null;
      const args = splitCallArgs(list, hIdx + 1);
      if (!args || args.length < 2 || !args[0]?.length || !args[0][0].string) return null;
      const classes = [];
      if (args[1][0]?.text === "{") {
        const props = objectProperties(args[1], 0);
        const clsProp = props?.props.get("class") ?? props?.props.get("className");
        if (clsProp?.tokens?.length === 1 && clsProp.tokens[0].string) {
          classes.push(...extractStaticClasses(clsProp.tokens[0]));
        }
      }
      const node = { id: allNodes.length, classes, childNodes: [], childRefs: new Set() };
      allNodes.push(node);
      for (let a = 2; a < args.length; a++) {
        const sub = scanExpr(args[a], 0, args[a].length);
        node.childNodes.push(...sub.nodes);
        for (const r of sub.refs) node.childRefs.add(r);
      }
      return { node, close };
    };

    const scanExpr = (list, start, end) => {
      const nodes = [];
      const refs = new Set();
      for (let i = start; i < end; i++) {
        const parsed = parseHCall(list, i);
        if (parsed) {
          nodes.push(parsed.node);
          i = parsed.close;
          continue;
        }
        const t = list[i].text;
        if (IDENT.test(t) && !DOM_REF_KEYWORDS.has(t)) {
          const prev = list[i - 1]?.text;
          const next = list[i + 1]?.text;
          if (prev !== "." && prev !== "?." && next !== "." && next !== "?." && next !== ":") {
            refs.add(t);
          }
        }
      }
      return { nodes, refs };
    };

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i].text;
      if ((t === "." || t === "?.") && tokens[i + 1]?.text === "classList" &&
          (tokens[i + 2]?.text === "." || tokens[i + 2]?.text === "?.") &&
          (tokens[i + 3]?.text === "add" || tokens[i + 3]?.text === "toggle") && tokens[i + 4]?.text === "(") {
        for (const arg of splitCallArgs(tokens, i + 4) ?? []) {
          if (arg.length === 1 && arg[0].string) {
            for (const c of extractStaticClasses(arg[0])) seenLight.add(c);
          }
        }
      } else if ((t === "." || t === "?.") && tokens[i + 1]?.text === "className" &&
          (tokens[i + 2]?.text === "=" || tokens[i + 2]?.text === "+=") && tokens[i + 3]?.string) {
        for (const c of extractStaticClasses(tokens[i + 3])) seenLight.add(c);
      }

      if (t === "const" || t === "let" || t === "var") {
        let j = i + 1;
        while (j < tokens.length) {
          if (IDENT.test(tokens[j]?.text ?? "") && tokens[j + 1]?.text === "=") {
            const name = tokens[j].text;
            let k = j + 2;
            while (k < tokens.length && tokens[k].text !== ";" && tokens[k].text !== "," && tokens[k].text !== "}") {
              if (k > j + 2 && tokens[k].line > tokens[k - 1].line &&
                  !STMT_PREV_CONT.has(tokens[k - 1].text) && !STMT_NEXT_CONT.has(tokens[k].text)) break;
              const sub = matchingClose(tokens, k);
              k = sub > 0 ? sub + 1 : k + 1;
            }
            const res = scanExpr(tokens, j + 2, k);
            if (res.nodes.length || res.refs.size) {
              const prevB = bindings.get(name);
              if (prevB) {
                prevB.nodes.push(...res.nodes);
                for (const r of res.refs) prevB.refs.add(r);
              } else {
                bindings.set(name, res);
              }
            }
            j = k;
            if (tokens[j]?.text === ",") { j++; continue; }
            break;
          }
          const sub = matchingClose(tokens, j);
          if (sub > 0) { j = sub + 1; continue; }
          if (tokens[j]?.text === ";" || tokens[j]?.text === "}") break;
          j++;
        }
        i = j;
        continue;
      }

      const parsed = parseHCall(tokens, i);
      if (parsed) {
        rootNodes.push(parsed.node);
        i = parsed.close;
      }
    }

    const hasDom = new Map();
    const bindingHasDom = (name, visiting = new Set()) => {
      if (hasDom.has(name)) return hasDom.get(name);
      if (visiting.has(name)) return false;
      const b = bindings.get(name);
      if (!b) return false;
      if (b.nodes.length > 0) { hasDom.set(name, true); return true; }
      visiting.add(name);
      let found = false;
      for (const r of b.refs) {
        if (bindingHasDom(r, visiting)) { found = true; break; }
      }
      hasDom.set(name, found);
      return found;
    };
    for (const name of bindings.keys()) bindingHasDom(name);

    const referenced = new Set();
    for (const n of allNodes) {
      for (const r of n.childRefs) if (hasDom.get(r)) referenced.add(r);
    }
    for (const [name, b] of bindings) {
      if (!hasDom.get(name)) continue;
      for (const r of b.refs) if (hasDom.get(r) && r !== name) referenced.add(r);
    }

    const visitedNode = [new Set(), new Set()];
    const visitedBind = [new Set(), new Set()];
    const visitNode = (node, inDark) => {
      const nodeDark = node.classes.some(c => darkSurfaceClasses.has(c));
      const nodeLight = !nodeDark && node.classes.some(c => lightSurfaceClasses.has(c));
      const nextDark = nodeDark ? true : nodeLight ? false : inDark;
      const state = nextDark ? 1 : 0;
      if (visitedNode[state].has(node.id)) return;
      visitedNode[state].add(node.id);
      for (const c of node.classes) {
        if (nextDark) seenDark.add(c);
        else seenLight.add(c);
      }
      for (const child of node.childNodes) visitNode(child, nextDark);
      for (const r of node.childRefs) if (hasDom.get(r)) visitBind(r, nextDark);
    };
    const visitBind = (name, inDark) => {
      const state = inDark ? 1 : 0;
      if (visitedBind[state].has(name)) return;
      visitedBind[state].add(name);
      const b = bindings.get(name);
      if (!b) return;
      for (const n of b.nodes) visitNode(n, inDark);
      for (const r of b.refs) if (hasDom.get(r)) visitBind(r, inDark);
    };

    for (const n of rootNodes) visitNode(n, false);
    for (const name of bindings.keys()) {
      if (hasDom.get(name) && !referenced.has(name)) visitBind(name, false);
    }
    for (const name of bindings.keys()) {
      if (hasDom.get(name) && !visitedBind[0].has(name) && !visitedBind[1].has(name)) visitBind(name, false);
    }
  }

  const domDarkClasses = new Set();
  for (const c of seenDark) {
    if (!seenLight.has(c)) domDarkClasses.add(c);
  }
  return domDarkClasses;
}

function lintCssBlock(cssText, {
  file,
  animations,
  lineOffset = 0,
  slideId,
  isPerSlide = false,
  autoScoped = false,
  deckLightScheme = false,
  sharedReducedMotion = "",
  sharedCustomProps,
  keyframeRegistry,
  domTokens = null,
  findings,
}) {
  const { rules, keyframes, reducedMotionCss } = parseCssBlocks(cssText);
  const combinedReduced = `${sharedReducedMotion}\n${reducedMotionCss}`;
  const hasReducedBlock = /animation\s*:\s*none/i.test(combinedReduced);

  if (keyframeRegistry) {
    for (const kf of keyframes) {
      const effectiveName = autoScoped && slideId ? `cr-${slideId}-${kf.name}` : kf.name;
      const prev = keyframeRegistry.get(effectiveName);
      if (prev && prev.file !== file) {
        addFinding(findings, {
          rule: "css/scoped-selectors",
          file,
          line: kf.line + lineOffset,
          slideId,
          message: `@keyframes "${kf.name}" collides with ${prev.file}:${prev.line}; prefix slide keyframes with the slide's CSS namespace`,
        });
      } else if (!prev) {
        keyframeRegistry.set(effectiveName, { file, line: kf.line + lineOffset });
      }
    }
  }

  // Track CSS custom properties and dark surface classes so descendant/variant rules in light mode don't false-positive.
  const customProps = new Map(sharedCustomProps);
  for (const rule of rules) {
    const decls = parseDeclarations(rule.body);
    for (const [prop, val] of decls) {
      if (prop.startsWith("--")) {
        customProps.set(prop, val);
        if (!isPerSlide && sharedCustomProps) sharedCustomProps.set(prop, val);
      }
    }
  }

  const darkSurfaceClasses = new Set();
  const lightSurfaceClasses = new Set();
  const stillTransitionRules = [];
  const activeTransitionRules = [];

  for (const rule of rules) {
    const decls = parseDeclarations(rule.body);
    if (hasDarkSurface(decls, customProps)) {
      for (const sel of splitSelectors(rule.selector)) {
        for (const m of subjectCompound(sel).matchAll(/\.([A-Za-z_-][\w-]*)/g)) {
          if (m[1] === "slide") continue;
          darkSurfaceClasses.add(m[1]);
        }
      }
    } else if (hasLightSurface(decls, customProps)) {
      for (const sel of splitSelectors(rule.selector)) {
        if (/[\[:]/.test(sel.slice(sel.lastIndexOf(".")))) continue;
        for (const m of subjectCompound(sel).matchAll(/\.([A-Za-z_-][\w-]*)/g)) {
          if (m[1] === "slide") continue;
          lightSurfaceClasses.add(m[1]);
        }
      }
    }
  }
  const domDarkClasses = collectDomDarkClasses(domTokens, darkSurfaceClasses, lightSurfaceClasses);

  for (const rule of rules) {
    const line = rule.line + lineOffset;
    const decls = parseDeclarations(rule.body);
    const selectors = splitSelectors(rule.selector);

    for (const sel of selectors) {
      const subject = subjectCompound(sel);
      const hit = [...subject.matchAll(/\.([A-Za-z_-][\w-]*)/g)].map(m => m[1])
        .find(c => RESERVED_RUNTIME_CLASSES.has(c) ||
          // theming the generated header under `.bh` is intended; an authored `.bh-row` elsewhere collides
          (RESERVED_RUNTIME_PREFIXES.some(p => c.startsWith(p)) && !/\.bh(?![\w-])/.test(sel)));
      if (hit) {
        addFinding(findings, {
          rule: "css/reserved-runtime-class",
          file,
          line,
          slideId,
          message: `selector "${sel}" styles the runtime's .${hit}; rename your class with a deck or slide prefix (mechanics-styling.md#reserved-runtime-css-classes)`,
        });
      }
    }
    // 1. Scoped per-slide selectors (satisfied automatically when CracktroDeck.slide sets scope: true)
    if (isPerSlide && !autoScoped && !selectors.every(hasScopedClassOrId)) {
      const bare = selectors.find(s => !hasScopedClassOrId(s));
      addFinding(findings, {
        rule: "css/scoped-selectors",
        file,
        line,
        slideId,
        message: `selector "${bare}" in slide CSS is not scoped to a slide class or id and will bleed into other slides`,
      });
    }

    // 2. Infinite animations require prefers-reduced-motion handling
    const anim = decls.get("animation") ?? "";
    if (isPerSlide && /\binfinite\b/i.test(anim) && !rule.media.includes("prefers-reduced-motion")) {
      const classes = [...rule.selector.matchAll(/\.([A-Za-z_-][\w-]*)/g)].map(m => m[1]).filter(c => !GLOBAL_ONLY_CLASSES.has(c));
      const covered = hasReducedBlock && (classes.length === 0 || classes.some(c => combinedReduced.includes(`.${c}`)));
      if (!covered) {
        addFinding(findings, {
          rule: "css/reduced-motion",
          severity: "warning",
          file,
          line,
          slideId,
          message: `infinite CSS animation "${anim}" has no matching @media (prefers-reduced-motion: reduce) override`,
        });
      }
    }

    // 3. Collect .still transition-disabling rules vs transitioned selectors in the same slide
    const trans = decls.get("transition") ?? decls.get("transition-duration") ?? "";
    if (animations) for (const prop of ["animation", "animation-name", "animation-duration", "transition", "transition-duration"]) {
      const value = decls.get(prop)?.replace(/\s*!important\s*$/i, "");
      if (!value || /^(none|initial|unset|revert|inherit)$/i.test(value)) continue;
      // A paused keyframe effect has no advancing clock. Check every item in a list.
      if (prop === "animation" && !decls.has("animation-play-state") &&
          splitSelectors(value).every(item => /(?:^|\s)paused$/i.test(item))) continue;
      const times = value.match(/(?:\d*\.)?\d+m?s\b/gi);
      if (times?.every(time => parseFloat(time) === 0) || value === "0") continue;
      addFinding(findings, {
        rule: "deck/animation-clock", severity: "warning", file, line, slideId,
        message: `CSS ${prop} on "${rule.selector}" runs outside graph timing; bind styles to graph signals or StepRise values instead`,
      });
    }
    if (isPerSlide && !rule.media.includes("prefers-reduced-motion")) {
      if (/\.(?:still|pdf)\b/.test(rule.selector) && /\bnone\b|^0s?$/.test((decls.get("transition") ?? "").trim())) {
        stillTransitionRules.push(rule.selector);
      } else if (trans && !/^(?:none|0s?)$/i.test(trans.trim()) && /[1-9]/.test(trans)) {
        activeTransitionRules.push({ selector: rule.selector, line, trans });
      }
    }

    // 4. Light-scheme / explicit .light / reversed light-dark() pale-on-light contrast guard
    const fg = decls.get("color") ?? "";
    const ruleHasDarkSurface = hasDarkSurface(decls, customProps);
    const lightDarkFirst = !ruleHasDarkSurface ? /light-dark\(\s*(#[0-9a-fA-F]{3,8})\b/i.exec(fg)?.[1] : null;
    if (lightDarkFirst) {
      const lum = hexLuminance(lightDarkFirst);
      if (lum !== null && lum > 0.72) {
        addFinding(findings, {
          rule: "css/light-scheme-contrast",
          file,
          line,
          slideId,
          message: `light-dark() first argument "${lightDarkFirst}" is the light-mode value (${(lum * 100).toFixed(0)}% luminance); put dark ink first: light-dark(<light>, <dark>)`,
        });
      }
    }
    const isExplicitLightRule = /(?:^|[\s>+~:(])(?:body)?\.light\b/.test(rule.selector);
    if ((deckLightScheme || isExplicitLightRule) && !ruleHasDarkSurface) {
      const inDarkAncestor = selectors.every(sel =>
        [...sel.matchAll(/\.([A-Za-z_-][\w-]*)/g)].some(m => darkSurfaceClasses.has(m[1]) || domDarkClasses.has(m[1]))
      );
      if (!inDarkAncestor && fg && !/light-dark\(|var\(/i.test(fg)) {
        const hex = /^#[0-9a-fA-F]{3,8}$/.exec(fg.trim())?.[0];
        const lum = hex ? hexLuminance(hex) : null;
        if (lum !== null && lum > 0.72) {
          addFinding(findings, {
            rule: "css/light-scheme-contrast",
            file,
            line,
            slideId,
            message: `pale foreground color "${fg}" (${(lum * 100).toFixed(0)}% luminance) on a light canvas without a dark surface background; use dark ink or light-dark()`,
          });
        }
      }
    }

    // 5. Minimum stage font size (ignore sr-only 1px/0 rules and non-text greeking bars)
    const srOnly = decls.get("clip-path")?.includes("inset") || (decls.get("width") === "1px" && decls.get("height") === "1px") || decls.has("--gw");
    if (!srOnly) {
      const fontSpec = decls.get("font-size") ?? decls.get("font") ?? "";
      const pxMatch = /(?:^|\s)(\d+(?:\.\d+)?)px(?:\s|\/|$)/.exec(fontSpec);
      if (pxMatch) {
        const px = Number(pxMatch[1]);
        if (px > 0 && px < 12) {
          addFinding(findings, {
            rule: "css/min-stage-font-size",
            severity: "warning",
            file,
            line,
            slideId,
            message: `stage font-size ${px}px is below 12px on the 1920x1080 canvas and will be illegible in embeds and rooms`,
          });
        }
      }
    }

    // 6. 3D radial-gradient sphere badges (border-radius: 50% + radial-gradient)
    const radius = decls.get("border-radius") ?? "";
    const bg = `${decls.get("background") ?? ""} ${decls.get("background-image") ?? ""}`;
    if (/(?:50%|999px)/.test(radius) && /radial-gradient\(/i.test(bg)) {
      addFinding(findings, {
        rule: "css/no-3d-sphere-gradients",
        severity: "warning",
        file,
        line,
        slideId,
        message: "avoid radial-gradient() on circular badges/avatars; use flat fills and strokes per Cracktro brand rules",
      });
    }
  }

  // Check incomplete .still transition suppression (e.g. cao-evidence-not-run-success.js)
  if (isPerSlide && stillTransitionRules.length > 0 && activeTransitionRules.length > 0) {
    const wildcardRoot = stillTransitionRules.some(sel => {
      for (const part of splitSelectors(sel)) {
        const trimmed = part.trim();
        // e.g. `.ens.still *` or `.ens.still, .ens.still *` where `.still` is followed only by ` *`
        if (/\.still\s+\*$/.test(trimmed) && !/\.still\s+\.[A-Za-z_-]/.test(trimmed)) return true;
      }
      return false;
    });
    if (!wildcardRoot) {
      const coveredClasses = new Set();
      for (const sel of stillTransitionRules) {
        for (const m of sel.matchAll(/\.([A-Za-z_-][\w-]*)/g)) {
          if (m[1] !== "still" && m[1] !== "pdf") coveredClasses.add(m[1]);
        }
      }
      for (const active of activeTransitionRules) {
        const classes = [...active.selector.matchAll(/\.([A-Za-z_-][\w-]*)/g)]
          .map(m => m[1])
          .filter(c => !GLOBAL_ONLY_CLASSES.has(c));
        const leaf = classes.at(-1);
        if (leaf && !coveredClasses.has(leaf)) {
          addFinding(findings, {
            rule: "css/still-transitions",
            file,
            line: active.line,
            slideId,
            message: `selector "${active.selector}" declares transition "${active.trans}" but is omitted from this slide's .still transition-reset rule, risking blank/mid-transition PDF snapshots`,
          });
        }
      }
    }
  }

  return { reducedMotionCss };
}

function inspectSlideObject(props, list, { file, slideId, hasSpread = false, findings, slideRecords }) {
  const idProp = props.get("id");
  const resolvedId = slideId || staticStringFromTokens(idProp?.tokens);
  if (!resolvedId) return;

  const record = slideRecords.get(resolvedId) ?? { id: resolvedId, file, line: idProp?.line ?? 1 };
  const isSlideShape = props.has("el") || props.has("group") || props.has("notes") || props.has("onNext") || props.has("onPrev") || props.has("steps") || hasSpread;
  if (isSlideShape) {
    record.inspectedSlideObject = true;
    if (hasSpread || props.has("onNext") || props.has("onPrev") || props.has("steps")) {
      record.hasStepHooks = true;
    }
  }
  const notesProp = props.get("notes");
  if (notesProp?.kind === "prop") {
    const notes = staticStringFromTokens(notesProp.tokens);
    if (typeof notes === "string") {
      record.notes = notes;
      record.notesLine = notesProp.line;
      const whatIdx = notes.indexOf("What:");
      const whyIdx = notes.indexOf("Why:");
      const whenIdx = notes.indexOf("When:");
      if (whatIdx < 0 || whyIdx < 0 || whenIdx < 0 || !(whatIdx < whyIdx && whyIdx < whenIdx)) {
        addFinding(findings, {
          rule: "slides/speaker-notes-cues",
          file,
          line: notesProp.line,
          slideId: resolvedId,
          message: 'speaker notes must include "What:", "Why:", and "When:" cues in order (speaker-notes.md)',
        });
      } else {
        const parts = [
          notes.slice(whatIdx + 5, whyIdx).trim(),
          notes.slice(whyIdx + 4, whenIdx).trim(),
          notes.slice(whenIdx + 5).trim(),
        ];
        if (parts.some(p => !p)) {
          addFinding(findings, {
            rule: "slides/speaker-notes-cues",
            file,
            line: notesProp.line,
            slideId: resolvedId,
            message: 'speaker notes "What:", "Why:", and "When:" cues must each be non-empty',
          });
        }
      }
    }
  }

  // Stepped slide lifecycle completeness: onNext / onPrev require steps + enter + both directions (unless spread supplies them)
  const hasOnNext = props.has("onNext");
  const hasOnPrev = props.has("onPrev");
  if ((hasOnNext || hasOnPrev) && !hasSpread) {
    const missing = ["onNext", "onPrev", "steps", "enter"].filter(k => !props.has(k));
    if (missing.length) {
      const anchor = props.get("onNext") ?? props.get("onPrev");
      addFinding(findings, {
        rule: "deck/stepped-slide-contract",
        file,
        line: anchor.line,
        slideId: resolvedId,
        message: `stepped slide defines ${hasOnNext ? "onNext" : "onPrev"} without ${missing.join(", ")}; implement enter(dir), steps(), onNext(), and onPrev() together`,
      });
    } else {
      const enterProp = props.get("enter");
      // Warn if inline enter() takes 0 args AND resets step state to 0 unconditionally (backward entry dir < 0 won't land at final step).
      const zeroArgMethod = enterProp.kind === "method" && enterProp.params.length === 0;
      const zeroArgArrow = enterProp.kind === "prop" && enterProp.tokens[0]?.text === "(" && enterProp.tokens[1]?.text === ")" && enterProp.tokens[2]?.text === "=>";
      if (zeroArgMethod || zeroArgArrow) {
        const bodyTokens = enterProp.kind === "method"
          ? list.slice(enterProp.start, enterProp.end + 1)
          : enterProp.tokens.slice(3);
        const resetsZero = bodyTokens.some((t, idx) => t.text === "=" && bodyTokens[idx + 1]?.text === "0") &&
          !bodyTokens.some(t => t.text === "arguments");
        if (resetsZero) {
          addFinding(findings, {
            rule: "deck/stepped-slide-contract",
            severity: "warning",
            file,
            line: enterProp.line,
            slideId: resolvedId,
            message: "stepped slide's enter() resets step to 0 while ignoring `dir`; handle `dir < 0` so navigating backward lands on the final step",
          });
        }
      }
    }
  }

  slideRecords.set(resolvedId, record);
}

const DECK_GLOBAL_ROOTS = new Set(["window", "globalThis", "self", "root"]);

function readApiTargetAt(list, idx, aliases) {
  let cur = idx;
  if (DECK_GLOBAL_ROOTS.has(list[cur]?.text) && list[cur + 1]?.text === ".") cur += 2;
  const name = list[cur]?.text;
  if (!name || !aliases.has(name)) return null;
  if (list[cur + 1]?.text === ".") return null;
  return aliases.get(name);
}

function resolveDeckApiAliases(list) {
  const aliases = new Map([
    ["CracktroDeck", "CracktroDeck"],
    ["CracktroKinetic", "CracktroKinetic"],
    ["CracktroQuiz", "CracktroQuiz"],
  ]);
  const fnAliases = new Map();
  const constStrings = new Map();
  const objectDefs = new Map();
  let depth = 0;

  for (let i = 0; i < list.length; i++) {
    const t = list[i].text;
    if (t === "{" || t === "(" || t === "[") { depth++; continue; }
    if (t === "}" || t === ")" || t === "]") { depth = Math.max(0, depth - 1); continue; }

    if (t === "const" || t === "let" || t === "var") {
      const lhs = list[i + 1];
      if (!lhs) continue;
      if (lhs.text === "{") {
        const destructured = objectProperties(list, i + 1);
        if (destructured && list[destructured.close + 1]?.text === "=") {
          const api = readApiTargetAt(list, destructured.close + 2, aliases);
          if (api) {
            for (const [propName, info] of destructured.props) {
              const localName = info.kind === "shorthand" ? propName : info.tokens[0]?.text;
              if (localName && /^[\w$]+$/.test(localName)) fnAliases.set(localName, { api, method: propName });
            }
          }
        }
        continue;
      }
      if (/^[\w$]+$/.test(lhs.text) && list[i + 2]?.text === "=") {
        const api = readApiTargetAt(list, i + 3, aliases);
        if (api) {
          aliases.set(lhs.text, api);
          continue;
        }
        if (depth === 0 && t === "const") {
          if (list[i + 3]?.string && list[i + 3].staticText !== null) {
            const after = list[i + 4]?.text;
            if (!after || after === ";" || after === ",") constStrings.set(lhs.text, list[i + 3].staticText);
          } else if (list[i + 3]?.text === "{") {
            const obj = objectProperties(list, i + 3);
            if (obj) objectDefs.set(lhs.text, obj);
          }
        }
      }
    }
  }
  return { aliases, fnAliases, constStrings, objectDefs };
}

function matchDeckApiCall(list, i, apiCtx) {
  const tok = list[i];
  if (!tok) return null;
  if (apiCtx.aliases.has(tok.text) && list[i + 1]?.text === "." && list[i + 3]?.text === "(") {
    const prev = list[i - 1]?.text;
    if (prev === "." && (!DECK_GLOBAL_ROOTS.has(list[i - 2]?.text) || list[i - 3]?.text === ".")) return null;
    return {
      api: apiCtx.aliases.get(tok.text),
      method: list[i + 2].text,
      line: tok.line,
      argOpen: i + 3,
    };
  }
  if (apiCtx.fnAliases.has(tok.text) && list[i + 1]?.text === "(" && list[i - 1]?.text !== "." && list[i - 1]?.text !== "function") {
    const { api, method } = apiCtx.fnAliases.get(tok.text);
    return { api, method, line: tok.line, argOpen: i + 1 };
  }
  return null;
}

function isSlideRegistrationCall(call) {
  if (!call) return false;
  if (call.api === "CracktroDeck" && call.method === "slide") return true;
  if (call.api === "CracktroKinetic" && call.method === "slide") return true;
  if (call.api === "CracktroQuiz" && (call.method === "slide" || call.method === "vote" || call.method === "leaderboard")) return true;
  return false;
}

function resolveSlideIdToken(idProp, constStrings) {
  if (!idProp) return undefined;
  const direct = staticStringFromTokens(idProp.tokens);
  if (direct !== null && direct !== undefined) return direct;
  if (idProp.tokens?.length === 1 && constStrings.has(idProp.tokens[0].text)) {
    return constStrings.get(idProp.tokens[0].text);
  }
  return undefined;
}

function scanDeckJsFile(source, file, {
  findings,
  animations,
  isSlideModule = false,
  deckLightScheme = false,
  sharedReducedMotion = "",
  sharedCustomProps,
  keyframeRegistry,
  svgDefIds,
  arrowPrefixes,
  slideRecords,
}) {
  const list = tokenizeJS(source);
  const apiCtx = resolveDeckApiAliases(list);
  let moduleSlideId;
  const createSlidesLines = [];
  const registrations = [];
  const inlineSlides = [];

  // Detect slide registrations, CracktroDeck.create({ slides }), and inline slide objects
  for (let i = 0; i < list.length; i++) {
    const call = matchDeckApiCall(list, i, apiCtx);

    if (!isSlideModule && call?.api === "CracktroDeck" && call.method === "create") {
      const firstArg = list[call.argOpen + 1];
      const createObj = firstArg?.text === "{"
        ? objectProperties(list, call.argOpen + 1)
        : (firstArg && apiCtx.objectDefs.get(firstArg.text)) ?? null;
      const slidesProp = createObj?.props.get("slides");
      if (slidesProp) createSlidesLines.push(slidesProp.line);
      for (const audioKey of MISPLACED_CREATE_AUDIO_KEYS) {
        const badProp = createObj?.props.get(audioKey);
        if (badProp) {
          addFinding(findings, {
            rule: "deck/create-sound-config",
            file,
            line: badProp.line,
            message: `CracktroDeck.create() ignores top-level "${audioKey}"; pass sound: CracktroDeck.synth({ soundtrack, sounds })`,
          });
        }
      }
    }

    if (isSlideRegistrationCall(call)) {
      const firstArg = list[call.argOpen + 1];
      const spec = firstArg?.text === "{" ? objectProperties(list, call.argOpen + 1) : null;
      const idProp = spec?.props.get("id");
      let slideId = resolveSlideIdToken(idProp, apiCtx.constStrings);
      let hasStaticId = Boolean(slideId);
      if (!slideId && call.api === "CracktroQuiz" && call.method === "leaderboard" && (firstArg?.text === ")" || (spec && !idProp))) {
        slideId = "leaderboard";
        hasStaticId = true;
      }

      registrations.push({
        id: slideId,
        line: idProp?.line ?? call.line,
        callLine: call.line,
        hasStaticId,
      });

      if (slideId) {
        if (!moduleSlideId) moduleSlideId = slideId;
        if (!slideRecords.has(slideId)) slideRecords.set(slideId, { id: slideId, file, line: idProp?.line ?? call.line });
        if (call.api !== "CracktroDeck") slideRecords.get(slideId).hasStepHooks = true;
      }

      if (spec) {
        const autoScoped = Boolean(slideId && spec.props.get("scope")?.tokens?.[0]?.text === "true");
        const cssTok = spec.props.get("css")?.tokens?.[0];
        if (cssTok?.string) {
          lintCssBlock(cssTok.staticText, {
            file,
            animations,
            lineOffset: cssTok.line - 1,
            slideId,
            isPerSlide: true,
            autoScoped,
            deckLightScheme,
            sharedReducedMotion,
            sharedCustomProps,
            keyframeRegistry,
            domTokens: [list],
            findings,
          });
        }
        // Inspect returned slide object(s) at build()'s own function depth (ignoring nested callbacks)
        const buildProp = spec.props.get("build");
        if (buildProp) {
          const start = buildProp.kind === "method" ? buildProp.start : list.indexOf(buildProp.tokens[0]);
          const end = buildProp.kind === "method" ? buildProp.end : list.indexOf(buildProp.tokens.at(-1)) + 1;
          let bodyOpen = -1;
          if (buildProp.kind === "method") {
            const paramsClose = list[start]?.text === "(" ? matchingClose(list, start) : -1;
            if (paramsClose > 0 && list[paramsClose + 1]?.text === "{") bodyOpen = paramsClose + 1;
          } else {
            for (let j = Math.max(0, start); j < end; j++) {
              if (list[j].text === "=>") {
                if (list[j + 1]?.text === "{") bodyOpen = j + 1;
                else {
                  const unwrapped = unwrapParenObject(list, j + 1);
                  if (unwrapped) {
                    inspectSlideObject(unwrapped.obj.props, list, { file, slideId, hasSpread: unwrapped.obj.hasSpread, findings, slideRecords });
                  } else if (slideId && slideRecords.has(slideId)) {
                    slideRecords.get(slideId).hasStepHooks = true;
                  }
                }
                break;
              }
              if (list[j].text === "function") {
                let p = j + 1;
                if (list[p]?.text && list[p].text !== "(") p++;
                const paramsClose = list[p]?.text === "(" ? matchingClose(list, p) : -1;
                if (paramsClose > 0 && list[paramsClose + 1]?.text === "{") bodyOpen = paramsClose + 1;
                break;
              }
            }
          }
          if (bodyOpen >= 0) {
            const bodyClose = matchingClose(list, bodyOpen);
            const stop = bodyClose > bodyOpen ? bodyClose : end;
            for (let j = bodyOpen + 1; j < stop; j++) {
              const t = list[j].text;
              if (t === "=>") {
                if (list[j + 1]?.text === "{") {
                  const fnClose = matchingClose(list, j + 1);
                  if (fnClose > j + 1) { j = fnClose; continue; }
                } else if (list[j + 1]?.text === "(") {
                  const exprClose = matchingClose(list, j + 1);
                  if (exprClose > j + 1) { j = exprClose; continue; }
                }
              }
              if (t === "function") {
                let p = j + 1;
                if (list[p]?.text === "*") p++;
                if (list[p]?.text && list[p].text !== "(") p++;
                const paramsClose = list[p]?.text === "(" ? matchingClose(list, p) : -1;
                if (paramsClose > 0 && list[paramsClose + 1]?.text === "{") {
                  const fnClose = matchingClose(list, paramsClose + 1);
                  if (fnClose > paramsClose + 1) { j = fnClose; continue; }
                }
              }
              if (t === "return") {
                const unwrapped = unwrapParenObject(list, j + 1);
                if (unwrapped) {
                  inspectSlideObject(unwrapped.obj.props, list, { file, slideId, hasSpread: unwrapped.obj.hasSpread, findings, slideRecords });
                  j = unwrapped.close;
                  continue;
                }
                if (list[j + 1]?.text && list[j + 1].line === list[j].line && list[j + 1].text !== ";" && list[j + 1].text !== "}" && slideId && slideRecords.has(slideId)) {
                  slideRecords.get(slideId).hasStepHooks = true;
                }
              }
              if (t === "{") {
                const prevText = list[j - 1]?.text;
                if (prevText && /^(?:=|:|\(|,|\[|\?|&&|\|\||\?\?)$/.test(prevText)) {
                  const objClose = matchingClose(list, j);
                  if (objClose > j) { j = objClose; continue; }
                }
              }
            }
          }
        }
      }
    }

    // Inline slide objects in single-file decks ({ id?: "...", group: "...", el: ... })
    if (!isSlideModule && list[i].text === "{") {
      const obj = objectProperties(list, i);
      if (obj && obj.props.has("el") && (obj.props.has("group") || obj.props.has("notes"))) {
        const inlineId = resolveSlideIdToken(obj.props.get("id"), apiCtx.constStrings);
        inlineSlides.push({ id: inlineId, line: obj.props.get("id")?.line ?? list[i].line });
        inspectSlideObject(obj.props, list, { file, slideId: inlineId, hasSpread: obj.hasSpread, findings, slideRecords });
      }
    }

    // Detect leftover stub({...}) placeholder slides
    if ((list[i].text === "stub" && list[i + 1]?.text === "(" && list[i + 2]?.text === "{") ||
        (list[i].string && /\bck-stub\b/.test(list[i].staticText ?? "") && isSlideModule)) {
      addFinding(findings, {
        rule: "slides/no-shipped-stubs",
        severity: "warning",
        file,
        line: list[i].line,
        slideId: moduleSlideId,
        message: "placeholder stub slide found; replace stub content before publishing",
      });
    }
  }

  if (!isSlideModule) {
    const inlineIds = [...new Set(inlineSlides.map(s => s.id).filter(Boolean))];
    const idSummary = inlineIds.length ? ` (${inlineIds.map(id => `#${id}`).join(", ")})` : "";
    for (const line of createSlidesLines) {
      addFinding(findings, {
        rule: "deck/one-file-per-slide",
        file,
        line,
        message: `monolithic deck.js passes "slides" to CracktroDeck.create${idSummary}; move each slide into its own deck/<id>.js module (run "node <skill-dir>/split-deck.mjs" or "scaffold.mjs --sync-scripts" after splitting)`,
      });
    }
    for (const reg of registrations) {
      addFinding(findings, {
        rule: "deck/one-file-per-slide",
        file,
        line: reg.callLine,
        slideId: reg.id,
        message: `slide ${reg.id ? `"#${reg.id}" ` : ""}is registered in deck.js; move each slide into its own deck/${reg.id ?? "<id>"}.js module (run "node <skill-dir>/split-deck.mjs")`,
      });
    }
    if (!createSlidesLines.length && !registrations.length) {
      for (const s of inlineSlides) {
        addFinding(findings, {
          rule: "deck/one-file-per-slide",
          file,
          line: s.line,
          slideId: s.id,
          message: `inline slide ${s.id ? `"#${s.id}" ` : ""}is defined in deck.js; move each slide into its own deck/${s.id ?? "<id>"}.js module calling CracktroDeck.slide({ id, scope: true, build })`,
        });
      }
    }
  } else {
    for (const reg of registrations) {
      if (!reg.hasStaticId) {
        addFinding(findings, {
          rule: "deck/one-file-per-slide",
          file,
          line: reg.callLine,
          message: `slide registration in ${basename(file)} must declare a static string "id"; do not generate slides dynamically in one file — create one deck/<id>.js file per slide`,
        });
      }
    }
    if (registrations.length > 1) {
      const first = registrations[0];
      const firstLabel = first.id ? `"#${first.id}"` : `line ${first.callLine}`;
      for (const reg of registrations.slice(1)) {
        addFinding(findings, {
          rule: "deck/one-file-per-slide",
          file,
          line: reg.callLine,
          slideId: reg.id,
          message: `${basename(file)} registers ${registrations.length} slides (first is ${firstLabel}); move ${reg.id ? `"#${reg.id}"` : "each additional slide"} into its own deck/${reg.id ?? "<id>"}.js file (run "node <skill-dir>/split-deck.mjs")`,
        });
      }
    }
  }

  if (moduleSlideId) {
    const rec = slideRecords.get(moduleSlideId);
    if (rec) {
      rec.stepTotal = extractStepTotalFromSource(source, list);
      rec.hasIllustrativeStage = /\billustrative\b|\bsynthetic\b|\bsimulated\b|\bfictional\b/i.test(source);
      rec.hasMeasuredBadge = /["'`]\s*MEASURED(?:\s|[·•:—-]|["'`])/.test(source);
    }
  }

  scanJsSafety(source, file, findings, { slideId: moduleSlideId, animations, deckLightScheme, svgDefIds, arrowPrefixes });
}

function scanIndexHtml(html, file, findings, animations) {
  const starts = lineStarts(html);
  // Check inline event handlers (onclick=, onload=, ...) and inline <script> blocks without src=
  for (const m of html.matchAll(/<([A-Za-z][\w:-]*)(\s[^>]*?)?>/g)) {
    const tag = m[1].toLowerCase();
    const attrs = m[2] ?? "";
    const tagLine = lineAt(starts, m.index);
    for (const attr of attrs.matchAll(/\s(on[a-z]+)\s*=/gi)) {
      addFinding(findings, {
        rule: "deck/no-eval",
        file,
        line: tagLine,
        message: `do not use inline HTML event attribute "${attr[1]}"; attach listeners in source JS files`,
      });
    }
    if (tag === "script" && !/\bsrc\s*=/i.test(attrs)) {
      const type = /\btype\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1]?.trim().toLowerCase() ?? "";
      if (!type || type === "module" || /^(?:text|application)\/(?:java|ecma)script$/.test(type)) {
        const bodyStart = m.index + m[0].length;
        const closeIdx = html.indexOf("</script>", bodyStart);
        if (closeIdx >= 0) {
          scanJsSafety(html.slice(bodyStart, closeIdx), file, findings, { animations, lineOffset: lineAt(starts, bodyStart) - 1 });
        }
      }
    }
  }
}

function lintSlidesMetadata(slides, slidesFile, { people = "mascots", slideRecords, findings }) {
  const headerIds = new Set();
  for (const slide of slides) {
    if (/^Band header \([^)]*\):/.test(slide.summary)) headerIds.add(slide.id);
    const line = slide.line ?? 1;
    const file = slide.sourceFile ?? slidesFile;

    // 1. Public-copy hygiene in Summary, Keywords, Captions (slides.md §Format & content-rules.md)
    const fields = [
      ["Summary", slide.summary],
      ["Keywords", (slide.keywords ?? []).join(", ")],
      ["Captions", (slide.captions ?? []).join(" ")],
    ];
    for (const [fieldName, text] of fields) {
      if (!text) continue;
      if (/https?:\/\//i.test(text)) {
        addFinding(findings, {
          rule: "slides/public-copy-hygiene",
          file,
          line,
          slideId: slide.id,
          message: `${fieldName} contains a raw URL; keep URLs out of Summary, Keywords, and spoken Captions`,
        });
      }
      if (/\b[0-9a-f]{40}\b/i.test(text)) {
        addFinding(findings, {
          rule: "slides/public-copy-hygiene",
          file,
          line,
          slideId: slide.id,
          message: `${fieldName} contains a 40-char commit SHA; keep full SHAs in pinned evidence links, not slide copy`,
        });
      }
      if (people === "mascots") {
        for (const m of text.matchAll(/(?:^|[\s(,"'])@([A-Za-z0-9_][A-Za-z0-9_-]{1,38})\b/g)) {
          const handle = m[1];
          if (!ALLOWED_AT_TOKENS.has(handle.toLowerCase())) {
            addFinding(findings, {
              rule: "slides/public-copy-hygiene",
              file,
              line,
              slideId: slide.id,
              message: `${fieldName} mentions "@${handle}" while layout people mode is "mascots" (content-rules.md)`,
            });
          }
        }
      }
    }

    const captionsText = (slide.captions ?? []).join(" ");
    if (/\bslide\s+#?\d+\b/i.test(captionsText)) {
      addFinding(findings, {
        rule: "slides/public-copy-hygiene",
        file,
        line,
        slideId: slide.id,
        message: "Captions refer to a slide by number; refer to ideas or stable names instead of fragile positions",
      });
    }

    // 2. Cross-check against JS slide implementation when present
    const rec = slideRecords.get(slide.id);
    if (!rec) continue;

    if (slide.illustrative) {
      if (typeof rec.notes === "string" && !/\b(illustrative|synthetic|simulated|fictional)\b/i.test(rec.notes)) {
        addFinding(findings, {
          rule: "slides/illustrative-parity",
          file: rec.file,
          line: rec.notesLine ?? rec.line,
          slideId: slide.id,
          message: 'slides.md marks this slide "illustrative", so speaker notes must include "illustrative", "synthetic", or "simulated" (content-rules.md)',
        });
      }
      if (rec.hasMeasuredBadge && !rec.hasIllustrativeStage) {
        addFinding(findings, {
          rule: "slides/illustrative-parity",
          file: rec.file,
          line: rec.line,
          slideId: slide.id,
          message: 'slides.md marks this slide "illustrative", but stage source renders a "MEASURED" label without an illustrative caveat',
        });
      }
    }

    if (Array.isArray(slide.steps)) {
      if (Number.isInteger(rec.stepTotal) && slide.steps.length !== rec.stepTotal) {
        addFinding(findings, {
          rule: "slides/step-count-sync",
          file,
          line,
          slideId: slide.id,
          message: `slides.md "#### Steps" lists ${slide.steps.length} item(s), but ${basename(rec.file)} declares ${rec.stepTotal} step(s)`,
        });
      } else if (slide.steps.length > 0 && !Number.isInteger(rec.stepTotal) && rec.inspectedSlideObject && !rec.hasStepHooks) {
        addFinding(findings, {
          rule: "slides/step-count-sync",
          file,
          line,
          slideId: slide.id,
          message: `slides.md "#### Steps" lists ${slide.steps.length} item(s), but ${basename(rec.file)} returns no step hooks (onNext/onPrev/steps or stepper())`,
        });
      }
    }
  }

  // 3. Check CracktroDeck.slide({ id }) registrations missing from slides.md
  if (slideRecords.size > 0) {
    const canonicalIds = new Set(slides.map(s => s.id));
    for (const [id, rec] of slideRecords) {
      if (!canonicalIds.has(id)) {
        addFinding(findings, {
          rule: "slides/deck-id-parity",
          severity: "warning",
          file: rec.file,
          line: rec.line,
          slideId: id,
          message: `slide "#${id}" is registered in ${basename(rec.file)} but missing from ${basename(slidesFile)}`,
        });
      }
    }
  }
}

/**
 * Statically lint a Cracktro deck directory and canonical slides list without evaluating deck code.
 * @param {string} deck Deck directory path
 * @param {import("./slides.js").Slide[]} [slides] Parsed canonical slides (loaded from slidesFile if omitted)
 * @param {{ slidesFile?: string, people?: "mascots" | "github", storyInventoryFile?: string }} [options]
 */
export function lintDeck(deck, slides, options = {}) {
  const { animations } = options;
  const deckDir = resolve(deck);
  const slidesFile = options.slidesFile ? resolve(options.slidesFile) : join(deckDir, "slides.md");
  const storyInventoryFile = options.storyInventoryFile
    ? resolve(options.storyInventoryFile)
    : join(deckDir, "stories", "deck.json");
  const resolvedSlides = slides ?? (existsSync(slidesFile) ? loadSlides(slidesFile) : []);
  const people = options.people ?? "mascots";
  const storyInventory = existsSync(storyInventoryFile)
    ? JSON.parse(readFileSync(storyInventoryFile, "utf8"))
    : null;
  const plannedBands = new Set(
    Array.isArray(storyInventory?.bands)
      ? storyInventory.bands.filter(band => band?.solo === true ||
        (typeof band?.arc === "string" && band.arc.trim())).map(band => band.id)
      : [],
  );

  const findings = [];
  for (const [file, global] of [
    [join(deckDir, "captions.js"), "CracktroCaptions"],
    [join(deckDir, "reading.js"), "CracktroReading"],
    [join(deckDir, "images.js"), "CracktroImages"],
    [join(options.voice ?? join(deckDir, "voice"), "index.js"), "CracktroVoice"],
  ]) {
    if (!existsSync(file)) continue;
    try { parseLegacyData(readFileSync(file, "utf8"), global); } catch { continue; }
    addFinding(findings, {
      rule: "data/legacy-javascript", severity: "warning", file,
      message: "data-only JavaScript needs migration to JSON; run migrate-data.mjs (see deck-files.md)",
    });
  }
  const keyframeRegistry = new Map();
  const svgDefIds = new Map();
  const arrowPrefixes = new Map();
  const slideRecords = new Map();

  const indexFile = join(deckDir, "index.html");
  const extraScripts = [];
  if (existsSync(indexFile)) {
    const html = readFileSync(indexFile, "utf8");
    scanIndexHtml(html, indexFile, findings, animations);
    for (const m of html.matchAll(/<script\b[^>]*\bsrc=["']\.\/([^"'?#]+)["']/gi)) {
      const rel = m[1];
      if (!rel.startsWith("deck/") && rel !== "deck.js" && !ENGINE_SCRIPTS.has(basename(rel))) {
        const full = join(deckDir, rel);
        if (existsSync(full)) extraScripts.push(full);
      }
    }
  }

  const slidesDir = join(deckDir, "deck");
  const slideModuleEntries = existsSync(slidesDir)
    ? readdirSync(slidesDir).filter(f => f.endsWith(".js")).sort().map(name => {
      const file = join(slidesDir, name);
      const source = readFileSync(file, "utf8");
      return { file, source, tokens: tokenizeJS(source) };
    })
    : [];

  const mainDeckFile = join(deckDir, "deck.js");
  let deckLightScheme = false;
  let inheritedDarkCanvas = false;
  let sharedReducedMotion = "";
  const sharedCustomProps = new Map();
  if (existsSync(mainDeckFile)) {
    const mainSource = readFileSync(mainDeckFile, "utf8");
    const mainTokens = tokenizeJS(mainSource);
    const deckDomTokens = [mainTokens, ...slideModuleEntries.map(entry => entry.tokens)];
    const mainApiCtx = resolveDeckApiAliases(mainTokens);
    for (let i = 0; i < mainTokens.length; i++) {
      const call = matchDeckApiCall(mainTokens, i, mainApiCtx);
      if (call?.api === "CracktroDeck" && call.method === "create") {
        const firstArg = mainTokens[call.argOpen + 1];
        const createObj = firstArg?.text === "{"
          ? objectProperties(mainTokens, call.argOpen + 1)
          : (firstArg && mainApiCtx.objectDefs.get(firstArg.text)) ?? null;
        const schemeVal = staticStringFromTokens(createObj?.props.get("scheme")?.tokens);
        if (schemeVal === "light") deckLightScheme = true;
        const skinName = staticStringFromTokens(createObj?.props.get("skin")?.tokens);
        const skins = createObj?.props.get("skins")?.tokens;
        const skinsObj = skins?.[0]?.text === "{" ? objectProperties(skins, 0) : null;
        const selected = skinsObj?.props.get(skinName)?.tokens;
        const skinObj = selected?.[0]?.text === "{" ? objectProperties(selected, 0) : null;
        const skinScheme = skinObj?.props.get("scheme")?.tokens;
        inheritedDarkCanvas = schemeVal !== "light" && skinScheme?.length === 1 &&
          skinScheme[0].text === "undefined" && !skinObj.props.has("dark");
      }
    }
    // Lint top-level shared CSS in deck.js (`const css = \`...\`` or `css: \`...\``)
    for (let i = 0; i < mainTokens.length - 2; i++) {
      if (mainTokens[i].text === "css" && (mainTokens[i + 1]?.text === "=" || mainTokens[i + 1]?.text === ":") && mainTokens[i + 2]?.string) {
        if (inheritedDarkCanvas) {
          for (const rule of parseCssBlocks(mainTokens[i + 2].staticText).rules) {
            const declarations = parseDeclarations(rule.body);
            const background = declarations.get("background") ?? declarations.get("background-color");
            if (background && splitSelectors(rule.selector).some(selector => /(?:^|[\s>+~])(?:section)?\.slide(?:\.[\w-]+)*$/.test(selector)) &&
                !/^(?:transparent|none|inherit|initial|unset)$/i.test(background)) {
              addFinding(findings, {
                rule: "css/slide-canvas-theme", severity: "warning", file: mainDeckFile,
                line: mainTokens[i + 2].line - 1 + rule.line,
                message: "slide background with an inherited dark canvas: check that the selected skin's dark theme matches the slide at non-16:9 sizes",
              });
            }
          }
        }
        const res = lintCssBlock(mainTokens[i + 2].staticText, {
          file: mainDeckFile,
          animations,
          lineOffset: mainTokens[i + 2].line - 1,
          isPerSlide: false,
          deckLightScheme,
          sharedCustomProps,
          keyframeRegistry,
          domTokens: deckDomTokens,
          findings,
        });
        sharedReducedMotion += `\n${res.reducedMotionCss}`;
      }
    }
    scanDeckJsFile(mainSource, mainDeckFile, {
      findings,
      animations,
      isSlideModule: false,
      deckLightScheme,
      sharedReducedMotion,
      sharedCustomProps,
      keyframeRegistry,
      svgDefIds,
      arrowPrefixes,
      slideRecords,
    });
  }

  for (const helperFile of extraScripts) {
    scanJsSafety(readFileSync(helperFile, "utf8"), helperFile, findings, { animations, deckLightScheme, svgDefIds, arrowPrefixes });
  }

  for (const { file, source } of slideModuleEntries) {
    scanDeckJsFile(source, file, {
      findings,
      animations,
      isSlideModule: true,
      deckLightScheme,
      sharedReducedMotion,
      sharedCustomProps,
      keyframeRegistry,
      svgDefIds,
      arrowPrefixes,
      slideRecords,
    });
  }

  if (resolvedSlides.length) {
    lintSlidesMetadata(resolvedSlides, slidesFile, { people, slideRecords, findings });
    const isShippedDeck = deckDir.endsWith(`${sep}starter`)
      || deckDir.includes(`${sep}starter${sep}`)
      || deckDir.includes(`${sep}reference${sep}`)
      || deckDir.includes(`${sep}examples${sep}`);
    if (!isShippedDeck) {
      const inspection = inspectDeck(deckDir, resolvedSlides, slidesFile);
      for (const band of inspection.order) {
        if (band.band === "(unbanded)") continue;
        const spec = inspection.metadata.bands?.[band.band];
        const runtimeSolo = inspection.metadata.solo;
        const configuredSolo = runtimeSolo && typeof runtimeSolo === "object"
          && !Array.isArray(runtimeSolo) && Object.hasOwn(runtimeSolo, band.band);
        const solo = spec?.solo === true
          || configuredSolo
          || ["title", "finale"].includes(band.band);
        const header = Array.isArray(spec) ? spec[2] : spec?.id;
        const planned = plannedBands.has(band.band) || (typeof header === "string" && plannedBands.has(header));
        if (!solo && !planned && (band.slides.length < 3 || band.slides.length > 7)) {
          addFinding(findings, {
            rule: "deck/band-size",
            severity: "warning",
            file: join(deckDir, "slides.md"),
            message: `band ${band.band} has ${band.slides.length} slide(s) without a documented arc; check its question, progression and payoff, not its length`,
          });
        }
      }
    }
  }

  const favicon = join(deckDir, "favicon.svg");
  if (existsSync(favicon)) {
    const starter = fileURLToPath(new URL("../starter/favicon.svg", import.meta.url));
    const starterRoot = resolve(fileURLToPath(new URL("../starter", import.meta.url)));
    const isStarterDeck = deckDir === starterRoot || deckDir.startsWith(`${starterRoot}${sep}`);
    if (!isStarterDeck && readFileSync(favicon).equals(readFileSync(starter))) {
      addFinding(findings, {
        rule: "deck/starter-favicon",
        severity: "warning",
        file: favicon,
        message: "favicon.svg is still the starter copy; replace it with a deck-specific favicon mined from the repository's icons and logo",
      });
    }
  }

  const errors = findings.filter(f => f.severity === "error");
  const warnings = findings.filter(f => f.severity === "warning");
  return { findings, errors, warnings };
}

function collectTestFiles(target) {
  const full = resolve(target);
  if (!existsSync(full)) return [];
  const st = statSync(full);
  if (st.isFile()) return [full];
  const out = [];
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const child = join(full, entry.name);
    if (entry.isDirectory()) out.push(...collectTestFiles(child));
    else if (/\.(?:test|spec)\.(?:m?js|ts)$/.test(entry.name)) out.push(child);
  }
  return out.sort();
}

/**
 * Statically lint consuming deck test suites for fragile positional slide hashes, dynamic code evaluation, and wall-clock sleeps.
 * @param {string | string[]} targets File or directory path(s)
 * @param {{ resolvedFrom?: string }} [options]
 */
export function lintDeckTests(targets, { resolvedFrom } = {}) {
  const findings = [];
  const suffix = resolvedFrom ? ` (resolved against ${resolvedFrom})` : "";
  const list = (Array.isArray(targets) ? targets : [targets]).flatMap(target => {
    const files = collectTestFiles(target);
    if (!files.length) addFinding(findings, {
      rule: "test/no-matching-files", file: resolve(target),
      message: `no test files found${suffix}; supply an existing file or a directory containing *.test or *.spec files (.js, .mjs, .ts)`,
    });
    return files;
  });
  for (const file of list) {
    const source = readFileSync(file, "utf8");
    scanJsSafety(source, file, findings, { isTest: true });
    const lines = source.split(/\r?\n/);
    let currentTestTitle = "";
    for (let idx = 0; idx < lines.length; idx++) {
      const lineText = lines[idx];
      const testDecl = /\b(?:test|it|describe)\s*\(\s*(['"`])((?:\\.|(?!\1).)*)\1/.exec(lineText);
      if (testDecl) currentTestTitle = testDecl[2];
      // Flag fragile positional slide links (#0, #1, #3) in goto / toHaveURL / location.hash unless testing legacy numeric redirect behavior
      const allowNumeric = /\b(?:numeric|legacy|position|redirect|rewrite|hash\s+number|index)\b/i.test(`${currentTestTitle} ${lineText}`);
      if (!allowNumeric) {
        const navPositional = /(?:\b(?:goto|toHaveURL)\s*\([^)\n]*?\/#\d+(?=[&?'"`)$\\/\s]|$)|\blocation\.hash\s*=\s*['"`]#?\d+['"`])/.exec(lineText);
        if (navPositional) {
          addFinding(findings, {
            rule: "test/no-positional-slide-hashes",
            file,
            line: idx + 1,
            message: "navigate and assert slides by stable #<id>, never by fragile positional #<number> (content-rules.md)",
          });
        }
      }
    }
  }
  const errors = findings.filter(f => f.severity === "error");
  const warnings = findings.filter(f => f.severity === "warning");
  return { files: list, findings, errors, warnings };
}

/** Resolve layout-aware deck + optional tests and lint them together. */
export function runLint({ root, deck, slides, tests, animations } = {}) {
  const explicitPaths = Boolean(deck || slides || tests?.length);
  const resolvedRoot = resolve(root ?? ((!explicitPaths && findLayoutRoot(process.cwd())) || process.cwd()));
  const layout = !explicitPaths && existsSync(join(resolvedRoot, LAYOUT)) ? loadLayout(resolvedRoot) : (root && existsSync(join(resolvedRoot, LAYOUT)) ? loadLayout(resolvedRoot) : undefined);
  const deckDir = resolve(resolvedRoot, deck ?? layout?.deck ?? "public/cracktro");
  const defaultSlides = deck ? join(deckDir, "slides.md") : (layout?.slides ?? join(deckDir, "slides.md"));
  const slidesFile = resolve(resolvedRoot, slides ?? defaultSlides);
  const parsedSlides = existsSync(slidesFile) ? loadSlides(slidesFile) : [];
  const storySource = layout?.stories && existsSync(layout.stories) ? layout.stories : join(deckDir, "stories");
  const storyInventoryFile = existsSync(storySource) && statSync(storySource).isDirectory()
    ? join(storySource, "deck.json")
    : basename(storySource) === "deck.json" ? storySource : join(dirname(storySource), "deck.json");
  const deckResult = lintDeck(deckDir, parsedSlides, {
    slidesFile,
    animations,
    people: layout?.people ?? "mascots",
    storyInventoryFile,
    voice: layout?.voice,
  });
  const testTargets = tests ? (Array.isArray(tests) ? tests : [tests]).map(t => {
    const fromRoot = resolve(resolvedRoot, t);
    if (existsSync(fromRoot)) return fromRoot;
    const fromCwd = resolve(process.cwd(), t);
    return existsSync(fromCwd) ? fromCwd : fromRoot;
  }) : [];
  const testResult = testTargets.length ? lintDeckTests(testTargets, { resolvedFrom: resolvedRoot }) : { files: [], findings: [], errors: [], warnings: [] };
  const findings = [...deckResult.findings, ...testResult.findings];
  return {
    deck: deckDir,
    slidesFile,
    slides: parsedSlides,
    testFiles: testResult.files,
    findings,
    errors: findings.filter(f => f.severity === "error"),
    warnings: findings.filter(f => f.severity === "warning"),
  };
}

const LINT_HELP = `Usage: node <build>/lint.js [options]

Statically lint Cracktro deck JS, CSS, slides.md parity, and optional tests.

  --root DIR         Layout root or repository root (default: nearest layout above cwd)
  --deck DIR         Source deck directory, relative to root
  --slides FILE      Canonical slides file, relative to root
  --tests PATH       Test file or directory to lint (repeatable)
  --lint-animations  Include warnings for animation outside the graph
  --strict           Treat warnings as non-zero exit errors
  -h, --help         Show this help
`;

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    const args = process.argv.slice(2);
    if (args.includes("--help") || args.includes("-h")) {
      console.log(LINT_HELP);
    } else {
      const options = { tests: [], animations: false };
      let strict = false;
      for (let i = 0; i < args.length; i++) {
        const flag = args[i];
        if (flag === "--lint") continue;
        if (flag === "--lint-animations" || flag === "--animations") { options.animations = true; continue; }
        if (flag === "--strict") { strict = true; continue; }
        if (flag === "--root" || flag === "--deck" || flag === "--slides" || flag === "--tests") {
          const value = args[++i];
          if (!value || value.startsWith("-")) throw new Error(`${flag} needs a value`);
          if (flag === "--tests") options.tests.push(value);
          else options[flag.slice(2)] = value;
          continue;
        }
        throw new Error(`unknown option "${flag}" (use --help)`);
      }
      const report = runLint(options);
      for (const finding of report.findings) console.error(`cracktro: ${formatFinding(finding)}`);
      const summary = `linted ${report.slides.length} slides${report.testFiles.length ? ` + ${report.testFiles.length} test file(s)` : ""}: ${report.errors.length} error(s), ${report.warnings.length} warning(s)`;
      console.log(`cracktro: ${summary}`);
      if (report.errors.length || (strict && report.warnings.length)) process.exitCode = 1;
    }
  } catch (error) {
    console.error(`cracktro: ${error.message}`);
    process.exitCode = 1;
  }
}
