// Dependency-free splitter that breaks monolithic deck.js files and multi-slide deck/*.js modules
// into one file per slide (deck/<id>.js) and syncs <script> tags in index.html.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { findLayoutRoot, loadLayout } from "./layout.js";
import { loadSlides } from "./slides.js";
import { inspectBands } from "./deck.js";

const DECK_GLOBAL_ROOTS = new Set(["window", "globalThis", "self", "root"]);
const RUNTIME_SERVICES = new Set([
  "h", "s", "uid", "url", "stepper", "steps", "svg", "mascots", "engines",
  "evidence", "diagram", "chart", "code", "columns", "stage",
]);
const JS_KEYWORDS = new Set([
  "await", "break", "case", "catch", "class", "const", "continue", "debugger",
  "default", "delete", "do", "else", "export", "extends", "false", "finally",
  "for", "function", "if", "import", "in", "instanceof", "let", "new", "null",
  "of", "return", "static", "super", "switch", "this", "throw", "true", "try",
  "typeof", "undefined", "var", "void", "while", "with", "yield", "async",
]);
const REGEX_PREV = new Set([
  "(", ",", "=", ":", "[", "!", "&", "|", "?", "{", "}", ";", "+", "-", "*", "%",
  "<", ">", "^", "~", "return", "case", "throw", "typeof", "void", "delete", "in", "of", "=>",
]);

function skipQuoted(source, start) {
  const quote = source[start];
  let i = start + 1;
  while (i < source.length && source[i] !== quote) {
    if (source[i] === "\\") i += 2;
    else i++;
  }
  return i < source.length ? i + 1 : i;
}

function skipTemplateLiteral(source, start) {
  let i = start + 1;
  let dynamic = false;
  while (i < source.length && source[i] !== "`") {
    if (source[i] === "\\") {
      i += 2;
      continue;
    }
    if (source[i] === "$" && source[i + 1] === "{") {
      dynamic = true;
      i = skipBalancedExpr(source, i + 2);
      continue;
    }
    i++;
  }
  return { end: i < source.length ? i + 1 : i, dynamic };
}

function skipBalancedExpr(source, start) {
  let i = start;
  let depth = 1;
  while (i < source.length && depth > 0) {
    const c = source[i];
    if (c === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      const close = source.indexOf("*/", i + 2);
      i = close < 0 ? source.length : close + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      i = skipQuoted(source, i);
      continue;
    }
    if (c === "`") {
      i = skipTemplateLiteral(source, i).end;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    i++;
  }
  return i;
}

function unescapeSimpleString(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] !== "\\") {
      out += raw[i];
      continue;
    }
    i++;
    const esc = raw[i] ?? "";
    if (esc === "n") out += "\n";
    else if (esc === "r") out += "\r";
    else if (esc === "t") out += "\t";
    else if (esc === "\n") continue;
    else out += esc;
  }
  return out;
}

function countNewlines(text) {
  let n = 0;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

export function tokenizeWithSpans(source) {
  const out = [];
  let line = 1;
  for (let i = 0; i < source.length;) {
    const c = source[i];
    if (c === "\n") { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      const slice = end < 0 ? source.slice(i) : source.slice(i, end + 2);
      line += countNewlines(slice);
      i = end < 0 ? source.length : end + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      const startLine = line;
      const start = i;
      const end = skipQuoted(source, i);
      const raw = source.slice(start + 1, Math.max(start + 1, end - 1));
      line += countNewlines(source.slice(start, end));
      out.push({ text: source.slice(start, end), line: startLine, start, end, string: true, staticText: unescapeSimpleString(raw) });
      i = end;
      continue;
    }
    if (c === "`") {
      const startLine = line;
      const start = i;
      const { end, dynamic } = skipTemplateLiteral(source, i);
      const raw = source.slice(start + 1, Math.max(start + 1, end - 1));
      line += countNewlines(source.slice(start, end));
      out.push({
        text: source.slice(start, end),
        line: startLine,
        start,
        end,
        string: true,
        staticText: dynamic ? null : unescapeSimpleString(raw),
      });
      i = end;
      continue;
    }
    if (c === "/" && (!out.length || REGEX_PREV.has(out.at(-1).text))) {
      const startLine = line;
      const start = i;
      i++;
      let inClass = false;
      while (i < source.length && (inClass || source[i] !== "/") && source[i] !== "\n") {
        if (source[i] === "\\") { i += 2; continue; }
        if (source[i] === "[") inClass = true;
        else if (source[i] === "]") inClass = false;
        i++;
      }
      if (source[i] === "/") i++;
      while (i < source.length && /[a-z]/i.test(source[i])) i++;
      out.push({ text: source.slice(start, i), line: startLine, start, end: i, string: false, staticText: null });
      continue;
    }
    const three = source.slice(i, i + 3);
    if (three === "..." || three === "===" || three === "!==") {
      out.push({ text: three, line, start: i, end: i + 3, string: false, staticText: null });
      i += 3;
      continue;
    }
    const two = source.slice(i, i + 2);
    if (two === "=>" || two === "==" || two === "!=" || two === "<=" || two === ">=" || two === "&&" || two === "||" || two === "??" || two === "?.") {
      out.push({ text: two, line, start: i, end: i + 2, string: false, staticText: null });
      i += 2;
      continue;
    }
    const word = /^[\w$]+/.exec(source.slice(i))?.[0];
    const text = word ?? c;
    out.push({ text, line, start: i, end: i + text.length, string: false, staticText: null });
    i += text.length;
  }
  return out;
}

function matchingClose(list, openIdx) {
  const open = list[openIdx]?.text;
  const close = open === "{" ? "}" : open === "(" ? ")" : open === "[" ? "]" : "";
  if (!close) return -1;
  let depth = 0;
  for (let i = openIdx; i < list.length; i++) {
    const t = list[i].text;
    if (t === open) depth++;
    else if (t === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function parseObjectLiteral(list, braceIdx) {
  if (list[braceIdx]?.text !== "{") return null;
  const end = matchingClose(list, braceIdx);
  if (end < 0) return null;
  const props = new Map();
  const entries = [];
  let hasSpread = false;
  let i = braceIdx + 1;
  while (i < end) {
    if (list[i].text === "," || list[i].text === ";") { i++; continue; }
    if (list[i].text === "...") {
      hasSpread = true;
      i++;
      while (i < end && list[i].text !== ",") {
        const sub = matchingClose(list, i);
        i = sub > i ? sub + 1 : i + 1;
      }
      continue;
    }
    const propStartTok = i;
    if (list[i].text === "async" && i + 1 < end && list[i + 1].text !== ":" && list[i + 1].text !== "(" && list[i + 1].text !== ",") i++;
    const keyTok = list[i];
    const propName = keyTok.string ? keyTok.staticText : keyTok.text;
    if (list[i + 1]?.text === ":") {
      const valStart = i + 2;
      let j = valStart;
      while (j < end && list[j].text !== ",") {
        const sub = matchingClose(list, j);
        j = sub > j ? sub + 1 : j + 1;
      }
      const entry = {
        name: propName,
        kind: "prop",
        line: keyTok.line,
        keyStart: list[propStartTok].start,
        valueStartTok: valStart,
        valueEndTok: j - 1,
        commaTok: list[j]?.text === "," ? j : -1,
        commaStart: list[j]?.text === "," ? list[j].start : -1,
        tokens: list.slice(valStart, j),
      };
      if (propName) props.set(propName, entry);
      entries.push(entry);
      i = j + 1;
    } else if (list[i + 1]?.text === "(") {
      const pEnd = matchingClose(list, i + 1);
      const bEnd = pEnd > 0 && list[pEnd + 1]?.text === "{" ? matchingClose(list, pEnd + 1) : -1;
      if (bEnd > 0) {
        const commaTok = list[bEnd + 1]?.text === "," ? bEnd + 1 : -1;
        const entry = {
          name: propName,
          kind: "method",
          line: keyTok.line,
          keyStart: list[propStartTok].start,
          paramOpenTok: i + 1,
          paramCloseTok: pEnd,
          bodyOpenTok: pEnd + 1,
          bodyCloseTok: bEnd,
          valueStartTok: propStartTok,
          valueEndTok: bEnd,
          commaTok,
          commaStart: commaTok >= 0 ? list[commaTok].start : -1,
          tokens: list.slice(propStartTok, bEnd + 1),
        };
        if (propName) props.set(propName, entry);
        entries.push(entry);
        i = commaTok > 0 ? commaTok + 1 : bEnd + 1;
      } else {
        i++;
      }
    } else {
      let j = i + 1;
      while (j < end && list[j].text !== ",") {
        const sub = matchingClose(list, j);
        j = sub > j ? sub + 1 : j + 1;
      }
      const entry = {
        name: propName,
        kind: "shorthand",
        line: keyTok.line,
        keyStart: list[propStartTok].start,
        valueStartTok: propStartTok,
        valueEndTok: j - 1,
        commaTok: list[j]?.text === "," ? j : -1,
        commaStart: list[j]?.text === "," ? list[j].start : -1,
        tokens: [keyTok],
      };
      if (propName) props.set(propName, entry);
      entries.push(entry);
      i = j + 1;
    }
  }
  return { start: braceIdx, end, props, entries, hasSpread };
}

// Array literals and call arguments share comma and nesting rules.
export function parseListElements(list, bracketIdx) {
  if (!["[", "("].includes(list[bracketIdx]?.text)) return null;
  const end = matchingClose(list, bracketIdx);
  if (end < 0) return null;
  const elements = [];
  let i = bracketIdx + 1;
  while (i < end) {
    if (list[i].text === ",") { i++; continue; }
    const startTok = i;
    const isSpread = list[i].text === "...";
    let j = i;
    while (j < end && list[j].text !== ",") {
      const sub = matchingClose(list, j);
      j = sub > j ? sub + 1 : j + 1;
    }
    if (j > startTok) {
      elements.push({
        startTok,
        endTok: j - 1,
        startChar: list[startTok].start,
        endChar: list[j - 1].end,
        isSpread,
        tokens: list.slice(startTok, j),
      });
    }
    i = j + 1;
  }
  return { start: bracketIdx, end, elements };
}

function unwrapTopIife(list) {
  if (!list.length || list[0].text !== "(") return { wrapped: false, bodyOpenTok: -1, bodyCloseTok: list.length };
  const outerClose = matchingClose(list, 0);
  if (outerClose < 0) return { wrapped: false, bodyOpenTok: -1, bodyCloseTok: list.length };
  if (list[outerClose + 1]?.text !== "(") return { wrapped: false, bodyOpenTok: -1, bodyCloseTok: list.length };
  const invokeClose = matchingClose(list, outerClose + 1);
  if (invokeClose < 0) return { wrapped: false, bodyOpenTok: -1, bodyCloseTok: list.length };
  let after = invokeClose + 1;
  while (list[after]?.text === ";") after++;
  if (after !== list.length) return { wrapped: false, bodyOpenTok: -1, bodyCloseTok: list.length };

  // (() => { ... })() or (function name?() { ... })()
  let inner = 1;
  if (list[inner]?.text === "async") inner++;
  if (list[inner]?.text === "(") {
    const pClose = matchingClose(list, inner);
    if (pClose > 0 && list[pClose + 1]?.text === "=>" && list[pClose + 2]?.text === "{") {
      const bClose = matchingClose(list, pClose + 2);
      if (bClose === outerClose - 1) return { wrapped: true, bodyOpenTok: pClose + 2, bodyCloseTok: bClose };
    }
  } else if (list[inner]?.text === "function") {
    let cur = inner + 1;
    if (list[cur] && list[cur].text !== "(") cur++;
    if (list[cur]?.text === "(") {
      const pClose = matchingClose(list, cur);
      if (pClose > 0 && list[pClose + 1]?.text === "{") {
        const bClose = matchingClose(list, pClose + 1);
        if (bClose === outerClose - 1) return { wrapped: true, bodyOpenTok: pClose + 1, bodyCloseTok: bClose };
      }
    }
  }
  return { wrapped: false, bodyOpenTok: -1, bodyCloseTok: list.length };
}

function unwrapExpressionIife(tokens) {
  if (tokens.length < 6 || tokens[0].text !== "(") return null;
  const outerClose = matchingClose(tokens, 0);
  if (outerClose < 0 || tokens[outerClose + 1]?.text !== "(") return null;
  const invokeClose = matchingClose(tokens, outerClose + 1);
  if (invokeClose !== tokens.length - 1 || invokeClose !== outerClose + 2) return null;

  let inner = 1;
  if (tokens[inner]?.text === "async") return null;
  if (tokens[inner]?.text === "(") {
    const pClose = matchingClose(tokens, inner);
    if (pClose === inner + 1 && tokens[pClose + 1]?.text === "=>" && tokens[pClose + 2]?.text === "{") {
      const bClose = matchingClose(tokens, pClose + 2);
      if (bClose === outerClose - 1) {
        return { bodyOpenTok: pClose + 2, bodyCloseTok: bClose };
      }
    }
  } else if (tokens[inner]?.text === "function") {
    let cur = inner + 1;
    if (tokens[cur] && tokens[cur].text !== "(") cur++;
    if (tokens[cur]?.text === "(") {
      const pClose = matchingClose(tokens, cur);
      if (pClose === cur + 1 && tokens[pClose + 1]?.text === "{") {
        const bClose = matchingClose(tokens, pClose + 1);
        if (bClose === outerClose - 1) {
          return { bodyOpenTok: pClose + 1, bodyCloseTok: bClose };
        }
      }
    }
  }
  return null;
}

function readPatternBindings(list, idx) {
  const names = [];
  const tok = list[idx];
  if (!tok) return { names, endIdx: idx };
  if (tok.text === "{") {
    const obj = parseObjectLiteral(list, idx);
    if (!obj) return { names, endIdx: idx };
    for (const entry of obj.entries) {
      if (entry.kind === "shorthand" && entry.name && /^[\w$]+$/.test(entry.name)) {
        names.push(entry.name);
      } else if (entry.kind === "prop") {
        const sub = readPatternBindings(list, entry.valueStartTok);
        names.push(...sub.names);
      }
    }
    return { names, endIdx: obj.end };
  }
  if (tok.text === "[") {
    const arr = parseListElements(list, idx);
    if (!arr) return { names, endIdx: idx };
    for (const el of arr.elements) {
      const first = el.isSpread ? el.startTok + 1 : el.startTok;
      const sub = readPatternBindings(list, first);
      names.push(...sub.names);
    }
    return { names, endIdx: arr.end };
  }
  if (/^[A-Za-z_$][\w$]*$/.test(tok.text) && !JS_KEYWORDS.has(tok.text)) {
    names.push(tok.text);
  }
  return { names, endIdx: idx };
}

function readApiTargetAt(list, idx, aliases) {
  let cur = idx;
  if (DECK_GLOBAL_ROOTS.has(list[cur]?.text) && list[cur + 1]?.text === ".") cur += 2;
  const name = list[cur]?.text;
  if (!name || !aliases.has(name)) return null;
  if (list[cur + 1]?.text === ".") return null;
  return aliases.get(name);
}

function collectScopeInfo(list, fromTok, toTok) {
  const aliases = new Map([
    ["CracktroDeck", "CracktroDeck"],
    ["CracktroKinetic", "CracktroKinetic"],
    ["CracktroQuiz", "CracktroQuiz"],
  ]);
  const fnAliases = new Map();
  const constStrings = new Map();
  const varDecls = new Map();
  const runtimeDestructured = new Set();
  const orderedBindings = [];
  const seenBinding = new Set();

  const recordBinding = name => {
    if (!seenBinding.has(name)) {
      seenBinding.add(name);
      orderedBindings.push(name);
    }
  };

  let i = fromTok;
  while (i < toTok) {
    const tok = list[i];
    if (tok.text === "{" || tok.text === "(" || tok.text === "[") {
      const close = matchingClose(list, i);
      i = close > i ? close + 1 : i + 1;
      continue;
    }
    if (tok.text === "function" || tok.text === "class") {
      const nameTok = list[i + 1];
      if (nameTok && /^[A-Za-z_$][\w$]*$/.test(nameTok.text)) {
        recordBinding(nameTok.text);
        let cur = i + 2;
        if (tok.text === "function" && list[cur]?.text === "(") {
          const pClose = matchingClose(list, cur);
          const bClose = pClose > 0 && list[pClose + 1]?.text === "{" ? matchingClose(list, pClose + 1) : -1;
          if (bClose > 0) {
            varDecls.set(nameTok.text, {
              kind: "function",
              name: nameTok.text,
              declStartTok: i,
              declEndTok: bClose,
              paramOpenTok: cur,
              paramCloseTok: pClose,
              bodyOpenTok: pClose + 1,
              bodyCloseTok: bClose,
            });
            i = bClose + 1;
            continue;
          }
        }
      }
      i++;
      continue;
    }
    if (tok.text === "const" || tok.text === "let" || tok.text === "var") {
      const declStartTok = i;
      const declKind = tok.text;
      let cur = i + 1;
      while (cur < toTok) {
        const pat = readPatternBindings(list, cur);
        for (const n of pat.names) recordBinding(n);
        let eqIdx = pat.endIdx + 1;
        if (list[eqIdx]?.text === "=") {
          const rhsStart = eqIdx + 1;
          const api = readApiTargetAt(list, rhsStart, aliases);
          if (api && list[cur]?.text === "{") {
            const obj = parseObjectLiteral(list, cur);
            if (obj) {
              for (const entry of obj.entries) {
                const local = entry.kind === "shorthand" ? entry.name : entry.tokens[0]?.text;
                if (local && /^[\w$]+$/.test(local)) {
                  fnAliases.set(local, { api, method: entry.name });
                  if (api === "CracktroDeck" && RUNTIME_SERVICES.has(entry.name)) {
                    runtimeDestructured.add(local);
                  }
                }
              }
            }
          } else if (api && pat.names.length === 1 && cur === pat.endIdx) {
            aliases.set(pat.names[0], api);
          }

          let valEnd = rhsStart;
          while (valEnd < toTok && list[valEnd].text !== "," && list[valEnd].text !== ";") {
            const sub = matchingClose(list, valEnd);
            valEnd = sub > valEnd ? sub + 1 : valEnd + 1;
          }

          if (pat.names.length === 1 && cur === pat.endIdx) {
            const varName = pat.names[0];
            if (declKind === "const" && valEnd === rhsStart + 1 && list[rhsStart]?.string && list[rhsStart].staticText !== null) {
              constStrings.set(varName, list[rhsStart].staticText);
            }
            let stmtEnd = valEnd;
            if (list[stmtEnd]?.text === ";") stmtEnd++;
            varDecls.set(varName, {
              kind: declKind,
              name: varName,
              declStartTok,
              declEndTok: stmtEnd - 1,
              rhsStartTok: rhsStart,
              rhsEndTok: valEnd - 1,
            });
          }

          if (list[valEnd]?.text === ",") {
            cur = valEnd + 1;
            continue;
          }
          i = list[valEnd]?.text === ";" ? valEnd + 1 : valEnd;
          break;
        }
        i = pat.endIdx + 1;
        break;
      }
      continue;
    }
    i++;
  }

  return { aliases, fnAliases, constStrings, varDecls, runtimeDestructured, orderedBindings };
}

function matchApiCall(list, i, scopeInfo) {
  const tok = list[i];
  if (!tok) return null;
  let prefixStartTok = i;
  if (scopeInfo.aliases.has(tok.text) && list[i + 1]?.text === "." && list[i + 3]?.text === "(") {
    const prev = list[i - 1]?.text;
    if (prev === ".") {
      if (!DECK_GLOBAL_ROOTS.has(list[i - 2]?.text) || list[i - 3]?.text === ".") return null;
      prefixStartTok = i - 2;
    }
    return {
      api: scopeInfo.aliases.get(tok.text),
      method: list[i + 2].text,
      startTok: prefixStartTok,
      argOpenTok: i + 3,
      line: tok.line,
    };
  }
  if (scopeInfo.fnAliases.has(tok.text) && list[i + 1]?.text === "(" && list[i - 1]?.text !== "." && list[i - 1]?.text !== "function") {
    const { api, method } = scopeInfo.fnAliases.get(tok.text);
    return {
      api,
      method,
      startTok: i,
      argOpenTok: i + 1,
      line: tok.line,
    };
  }
  return null;
}

function isSlideRegistration(call) {
  if (!call) return false;
  if (call.api === "CracktroDeck" && call.method === "slide") return true;
  if (call.api === "CracktroKinetic" && call.method === "slide") return true;
  if (call.api === "CracktroQuiz" && (call.method === "slide" || call.method === "vote" || call.method === "leaderboard")) return true;
  return false;
}

function extractFreeIdentifiers(tokens) {
  const used = new Set();
  const nesting = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.string) {
      // Scan dynamic template expressions `${...}` inside template tokens
      if (tok.text.startsWith("`") && tok.staticText === null) {
        let k = 1;
        while (k < tok.text.length - 1) {
          if (tok.text[k] === "\\") { k += 2; continue; }
          if (tok.text[k] === "$" && tok.text[k + 1] === "{") {
            const exprEnd = skipBalancedExpr(tok.text, k + 2);
            const inner = tok.text.slice(k + 2, Math.max(k + 2, exprEnd - 1));
            for (const id of extractFreeIdentifiers(tokenizeWithSpans(inner))) used.add(id);
            k = exprEnd;
            continue;
          }
          k++;
        }
      }
      continue;
    }
    if (tok.text === "{") {
      const prev = tokens[i - 1]?.text;
      const isObj = !prev || REGEX_PREV.has(prev);
      nesting.push(isObj ? "obj" : "block");
      continue;
    }
    if (tok.text === "(") {
      nesting.push("paren");
      continue;
    }
    if (tok.text === "[") {
      nesting.push("bracket");
      continue;
    }
    if (tok.text === "}" || tok.text === ")" || tok.text === "]") {
      nesting.pop();
      continue;
    }
    if (!/^[A-Za-z_$][\w$]*$/.test(tok.text) || JS_KEYWORDS.has(tok.text)) continue;
    const prev = tokens[i - 1]?.text;
    const next = tokens[i + 1]?.text;
    if (prev === "." || prev === "?.") continue;
    if (prev === "function" || prev === "class") continue;
    if (nesting.at(-1) === "obj" && (prev === "{" || prev === ",") && (next === ":" || next === "(")) continue;
    used.add(tok.text);
  }
  return used;
}

function resolveStaticId(prop, constStrings) {
  if (!prop || !prop.tokens?.length) return null;
  if (prop.tokens.length === 1 && prop.tokens[0].string && prop.tokens[0].staticText !== null) {
    return prop.tokens[0].staticText;
  }
  if (prop.tokens.length === 1 && constStrings.has(prop.tokens[0].text)) {
    return constStrings.get(prop.tokens[0].text);
  }
  return null;
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function inferHeadingSlug(tokens) {
  for (let i = 0; i < tokens.length - 4; i++) {
    if (tokens[i].text === "h" && tokens[i + 1]?.text === "(" && tokens[i + 2]?.string) {
      const tag = tokens[i + 2].staticText;
      if (tag === "h1" || tag === "h2") {
        const close = matchingClose(tokens, i + 1);
        for (let j = i + 3; j < close; j++) {
          if (tokens[j].string && tokens[j].staticText) {
            const slug = slugify(tokens[j].staticText);
            if (slug) return slug;
          }
        }
      }
    }
  }
  return "";
}

function removeObjectEntryFromSlice(source, baseOffset, obj, propName) {
  const idx = obj.entries.findIndex(e => e.name === propName);
  if (idx < 0) return source;
  const entry = obj.entries[idx];
  let cutStart = entry.keyStart - baseOffset;
  const valueStart = entry.tokens[0].start - baseOffset;
  const valueEnd = entry.tokens.at(-1).end - baseOffset;
  let cutEnd = valueEnd;
  if (entry.commaTok >= 0) {
    cutEnd = entry.commaStart - baseOffset + 1;
  }
  const trivia = source.slice(cutStart, valueStart) + source.slice(valueEnd, cutEnd);
  const comments = trivia.match(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g);
  if (comments) return source.slice(0, cutStart) + comments.join("\n") + "\n" + source.slice(cutEnd);
  // Consume leading horizontal whitespace + newline if on its own line
  let lineStart = cutStart;
  while (lineStart > 0 && (source[lineStart - 1] === " " || source[lineStart - 1] === "\t")) lineStart--;
  if (lineStart > 0 && source[lineStart - 1] === "\n") {
    let trail = cutEnd;
    while (trail < source.length && (source[trail] === " " || source[trail] === "\t")) trail++;
    if (source[trail] === "\r") trail++;
    if (source[trail] === "\n") {
      return source.slice(0, lineStart) + source.slice(trail + 1);
    }
  }
  while (cutEnd < source.length && source[cutEnd] === " ") cutEnd++;
  return source.slice(0, cutStart) + source.slice(cutEnd);
}

function reindentBlock(text, targetIndent = "  ") {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  if (lines.length <= 1) return text.trim();
  let minIndent = Infinity;
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) continue;
    const indent = /^[ \t]*/.exec(l)[0].length;
    if (indent < minIndent) minIndent = indent;
  }
  if (!Number.isFinite(minIndent) || minIndent === 0) return lines.join("\n");
  return lines
    .map((l, idx) => {
      if (idx === 0) return l.trim();
      if (!l.trim()) return "";
      const stripped = l.slice(Math.min(minIndent, /^[ \t]*/.exec(l)[0].length));
      return `${targetIndent}${stripped}`;
    })
    .join("\n");
}

function parseSlidesDefinition(source, list, slidesEntry, scopeInfo) {
  let targetTokens = slidesEntry.tokens;
  let extraRemovedRange = null;

  // Handle `slides` shorthand or `slides: mySlides`
  if (slidesEntry.kind === "shorthand" || (slidesEntry.kind === "prop" && targetTokens.length === 1 && /^[A-Za-z_$][\w$]*$/.test(targetTokens[0].text))) {
    const refName = slidesEntry.kind === "shorthand" ? slidesEntry.name : targetTokens[0].text;
    const decl = scopeInfo.varDecls.get(refName);
    if (!decl) {
      throw new Error(`cannot auto-split deck.js: "${refName}" passed to CracktroDeck.create is not declared in deck.js`);
    }
    // Check for imperative mutations like `slides.push(...)`
    for (let i = 0; i < list.length - 2; i++) {
      if (list[i].text === refName && list[i + 1]?.text === "." && /^(push|unshift|splice)$/.test(list[i + 2]?.text ?? "")) {
        throw new Error(
          `cannot auto-split imperative "${refName}.${list[i + 2].text}(...)" at line ${list[i].line}; replace imperative loop/array pushes with declarative slide entries or per-slide deck/<id>.js modules`
        );
      }
    }
    extraRemovedRange = { start: list[decl.declStartTok].start, end: list[decl.declEndTok].end, name: refName };
    if (decl.kind === "function") {
      return {
        ...parseFunctionSlidesBody(source, list, decl.paramOpenTok, decl.paramCloseTok, decl.bodyOpenTok, decl.bodyCloseTok),
        extraRemovedRange,
      };
    }
    targetTokens = list.slice(decl.rhsStartTok, decl.rhsEndTok + 1);
  }

  if (slidesEntry.kind === "method") {
    return {
      ...parseFunctionSlidesBody(source, list, slidesEntry.paramOpenTok, slidesEntry.paramCloseTok, slidesEntry.bodyOpenTok, slidesEntry.bodyCloseTok),
      extraRemovedRange,
    };
  }

  // Arrow function or direct array in `targetTokens`
  if (!targetTokens.length) throw new Error("cannot auto-split deck.js: empty slides property");

  if (targetTokens[0].text === "[") {
    const startIdx = list.indexOf(targetTokens[0]);
    const arr = parseListElements(list, startIdx);
    if (!arr) throw new Error("cannot auto-split deck.js: malformed slides array");
    return {
      paramNames: [],
      rawParamIdent: null,
      paramSource: "",
      preambleSource: "",
      preambleBindings: [],
      array: arr,
      extraRemovedRange,
    };
  }

  // Arrow function: `({ h, s }) => ...` or `ctx => ...`
  let cur = 0;
  if (targetTokens[cur]?.text === "async") throw new Error("cannot auto-split async slides() factory");
  let paramNames = [];
  let rawParamIdent = null;
  let paramSource = "";
  let arrowIdx = -1;

  if (targetTokens[cur]?.text === "(") {
    const openInList = list.indexOf(targetTokens[cur]);
    const closeInList = matchingClose(list, openInList);
    if (closeInList > openInList && list[closeInList + 1]?.text === "=>") {
      paramSource = source.slice(list[openInList + 1].start, list[closeInList].start).trim();
      if (closeInList === openInList + 1) {
        paramNames = [];
      } else if (list[openInList + 1].text === "{") {
        paramNames = readPatternBindings(list, openInList + 1).names;
      } else if (closeInList === openInList + 2 && /^[A-Za-z_$][\w$]*$/.test(list[openInList + 1].text)) {
        rawParamIdent = list[openInList + 1].text;
      }
      arrowIdx = closeInList + 1;
    }
  } else if (/^[A-Za-z_$][\w$]*$/.test(targetTokens[cur].text) && targetTokens[cur + 1]?.text === "=>") {
    rawParamIdent = targetTokens[cur].text;
    paramSource = rawParamIdent;
    arrowIdx = list.indexOf(targetTokens[cur + 1]);
  }

  if (arrowIdx < 0) {
    throw new Error(`cannot auto-split unsupported "slides" expression at line ${slidesEntry.line}`);
  }

  let bodyTok = arrowIdx + 1;
  while (list[bodyTok]?.text === "(" && matchingClose(list, bodyTok) > bodyTok) {
    // Only unwrap grouping parens around `[`
    if (list[bodyTok + 1]?.text === "[") bodyTok++;
    else break;
  }

  if (list[bodyTok]?.text === "[") {
    const arr = parseListElements(list, bodyTok);
    if (!arr) throw new Error("cannot auto-split deck.js: malformed slides array");
    return {
      paramNames,
      rawParamIdent,
      paramSource,
      preambleSource: "",
      preambleBindings: [],
      array: arr,
      extraRemovedRange,
    };
  }

  if (list[bodyTok]?.text === "{") {
    const bClose = matchingClose(list, bodyTok);
    return {
      ...extractReturnArrayFromBlock(source, list, bodyTok, bClose, { paramNames, rawParamIdent, paramSource }),
      extraRemovedRange,
    };
  }

  throw new Error(`cannot auto-split "slides" body at line ${slidesEntry.line}; expected an array literal or function returning an array`);
}

function parseFunctionSlidesBody(source, list, paramOpenTok, paramCloseTok, bodyOpenTok, bodyCloseTok) {
  const paramSource = paramCloseTok > paramOpenTok + 1
    ? source.slice(list[paramOpenTok + 1].start, list[paramCloseTok].start).trim()
    : "";
  let paramNames = [];
  let rawParamIdent = null;
  if (paramCloseTok > paramOpenTok + 1) {
    if (list[paramOpenTok + 1].text === "{") {
      paramNames = readPatternBindings(list, paramOpenTok + 1).names;
    } else if (paramCloseTok === paramOpenTok + 2 && /^[A-Za-z_$][\w$]*$/.test(list[paramOpenTok + 1].text)) {
      rawParamIdent = list[paramOpenTok + 1].text;
    }
  }
  return extractReturnArrayFromBlock(source, list, bodyOpenTok, bodyCloseTok, { paramNames, rawParamIdent, paramSource });
}

function extractReturnArrayFromBlock(source, list, bodyOpenTok, bodyCloseTok, paramInfo) {
  let returnTok = -1;
  for (let i = bodyOpenTok + 1; i < bodyCloseTok; i++) {
    const t = list[i].text;
    if (t === "{" || t === "(" || t === "[") {
      const sub = matchingClose(list, i);
      i = sub > i ? sub : i;
      continue;
    }
    if (t === "return") {
      returnTok = i;
      break;
    }
  }
  if (returnTok < 0 || list[returnTok + 1]?.text !== "[") {
    throw new Error(`cannot auto-split slides() block at line ${list[bodyOpenTok].line}; expected a top-level "return [ ... ]"`);
  }
  const arr = parseListElements(list, returnTok + 1);
  if (!arr) throw new Error("cannot auto-split slides() block: malformed returned array");
  const preambleScope = collectScopeInfo(list, bodyOpenTok + 1, returnTok);
  const preambleSource = returnTok > bodyOpenTok + 1
    ? source.slice(list[bodyOpenTok + 1].start, list[returnTok].start).trim()
    : "";
  return {
    ...paramInfo,
    preambleSource,
    preambleBindings: preambleScope.orderedBindings,
    array: arr,
  };
}

function replaceObjectPropertyText(source, entry, replacementLine) {
  const startChar = entry.keyStart;
  let endChar = entry.tokens.at(-1).end;
  if (entry.commaTok >= 0) {
    const commaPos = source.indexOf(",", endChar);
    if (commaPos >= 0) endChar = commaPos + 1;
  }

  let lineStart = startChar;
  while (lineStart > 0 && (source[lineStart - 1] === " " || source[lineStart - 1] === "\t")) lineStart--;
  const indent = source.slice(lineStart, startChar);

  if (!replacementLine) {
    if (lineStart > 0 && source[lineStart - 1] === "\n") {
      let trail = endChar;
      while (trail < source.length && (source[trail] === " " || source[trail] === "\t")) trail++;
      if (source[trail] === "\r") trail++;
      if (source[trail] === "\n") {
        return source.slice(0, lineStart) + source.slice(trail + 1);
      }
    }
    while (endChar < source.length && source[endChar] === " ") endChar++;
    return source.slice(0, startChar) + source.slice(endChar);
  }

  return source.slice(0, startChar) + replacementLine.split("\n").map((l, idx) => (idx === 0 ? l : `${indent}${l}`)).join("\n") + source.slice(endChar);
}

function removeDeclarationRange(source, range) {
  if (!range) return source;
  let start = range.start;
  let end = range.end;
  while (start > 0 && (source[start - 1] === " " || source[start - 1] === "\t")) start--;
  if (start > 0 && source[start - 1] === "\n") {
    while (end < source.length && (source[end] === " " || source[end] === "\t")) end++;
    if (source[end] === "\r") end++;
    if (source[end] === "\n") end++;
  }
  return source.slice(0, start) + source.slice(end);
}

function buildSlideFileText({ slideId, scope = true, buildParamText, isBlockBody, bodyText }) {
  const lines = [
    "window.CracktroDeck.slide({",
    `  id: ${JSON.stringify(slideId)},`,
  ];
  if (scope) lines.push("  scope: true,");
  if (isBlockBody) {
    lines.push(`  build: (${buildParamText}) => {`);
    for (const line of bodyText.split("\n")) {
      lines.push(line ? `    ${line}` : "");
    }
    lines.push("  },");
  } else if (bodyText.startsWith("{")) {
    lines.push(`  build: (${buildParamText}) => (${bodyText}),`);
  } else {
    lines.push(`  build: (${buildParamText}) => ${bodyText},`);
  }
  lines.push("});", "");
  return lines.join("\n");
}

function planMonolithicDeckJs(source, { canonicalIds = [], scope = true } = {}) {
  const list = tokenizeWithSpans(source);
  const topIife = unwrapTopIife(list);
  const scopeFrom = topIife.wrapped ? topIife.bodyOpenTok + 1 : 0;
  const scopeTo = topIife.wrapped ? topIife.bodyCloseTok : list.length;
  const scopeInfo = collectScopeInfo(list, scopeFrom, scopeTo);

  let createCall = null;
  let createObj = null;
  const directRegistrations = [];

  for (let i = scopeFrom; i < scopeTo; i++) {
    const call = matchApiCall(list, i, scopeInfo);
    if (!call) continue;
    if (call.api === "CracktroDeck" && call.method === "create") {
      const firstArg = list[call.argOpenTok + 1];
      if (firstArg?.text === "{") {
        createCall = call;
        createObj = parseObjectLiteral(list, call.argOpenTok + 1);
      } else if (firstArg && scopeInfo.varDecls.has(firstArg.text)) {
        const decl = scopeInfo.varDecls.get(firstArg.text);
        if (list[decl.rhsStartTok]?.text === "{") {
          createCall = call;
          createObj = parseObjectLiteral(list, decl.rhsStartTok);
        }
      }
    } else if (isSlideRegistration(call)) {
      const closeParen = matchingClose(list, call.argOpenTok);
      if (closeParen > 0) {
        let stmtEnd = closeParen;
        if (list[stmtEnd + 1]?.text === ";") stmtEnd++;
        directRegistrations.push({ call, startTok: call.startTok, endTok: stmtEnd });
      }
    }
  }

  // Case A: CracktroDeck.create({ ..., slides: ... })
  const slidesEntry = createObj?.props.get("slides");
  if (slidesEntry) {
    const parsed = parseSlidesDefinition(source, list, slidesEntry, scopeInfo);
    if (!parsed.array.elements.length) {
      // Empty `slides: () => []`: just strip the redundant `slides` property
      const updatedDeckJs = replaceObjectPropertyText(source, slidesEntry, "");
      return { changed: updatedDeckJs !== source, updatedDeckJs, slideFiles: [] };
    }

    for (const el of parsed.array.elements) {
      if (el.isSpread) {
        throw new Error(`cannot auto-split spread element "...${el.tokens[1]?.text ?? ""}" in slides array at line ${el.tokens[0].line}`);
      }
    }

    const availableOuter = new Set(
      scopeInfo.orderedBindings.filter(name => !scopeInfo.runtimeDestructured.has(name) && name !== parsed.extraRemovedRange?.name)
    );
    const availablePreamble = new Set(parsed.preambleBindings);
    const serviceCandidates = new Set([...parsed.paramNames, ...scopeInfo.runtimeDestructured]);

    const usedSharedAll = new Set();
    const usedPreambleServices = new Set();
    if (parsed.preambleSource) {
      const preIds = extractFreeIdentifiers(tokenizeWithSpans(parsed.preambleSource));
      for (const id of preIds) {
        if (serviceCandidates.has(id) || RUNTIME_SERVICES.has(id)) usedPreambleServices.add(id);
        if (availableOuter.has(id)) usedSharedAll.add(id);
      }
    }

    const slideFiles = [];
    const usedSlideIds = new Set();

    parsed.array.elements.forEach((elem, index) => {
      let slideId = null;
      let idSource = "static";
      let isBlockBody = false;
      let bodyText = "";
      let bodyTokens = elem.tokens;

      const iife = unwrapExpressionIife(elem.tokens);
      if (iife) {
        isBlockBody = true;
        const innerTokens = elem.tokens.slice(iife.bodyOpenTok + 1, iife.bodyCloseTok);
        bodyTokens = innerTokens;
        let retObj = null;
        for (let k = 0; k < innerTokens.length; k++) {
          if (innerTokens[k].text === "return") {
            retObj = innerTokens[k + 1]?.text === "{" && innerTokens[k].line === innerTokens[k + 1].line
              ? parseObjectLiteral(innerTokens, k + 1)
              : null;
          }
          const close = matchingClose(innerTokens, k);
          if (close > k) k = close;
        }
        slideId = resolveStaticId(retObj?.props.get("id"), scopeInfo.constStrings);
        const blockStart = elem.tokens[iife.bodyOpenTok].end;
        const rawBlock = source.slice(blockStart, elem.tokens[iife.bodyCloseTok].start);
        const cleanedBlock = slideId && retObj?.props.has("id")
          ? removeObjectEntryFromSlice(rawBlock, blockStart, retObj, "id")
          : rawBlock;
        bodyText = reindentBlock(cleanedBlock.trim(), "");
      } else if (elem.tokens[0]?.text === "{") {
        const startInList = elem.startTok;
        const obj = parseObjectLiteral(list, startInList);
        if (obj && obj.end === elem.endTok) {
          slideId = resolveStaticId(obj.props.get("id"), scopeInfo.constStrings);
          const rawObj = source.slice(elem.startChar, elem.endChar);
          const cleanedObj = slideId && obj.props.has("id")
            ? removeObjectEntryFromSlice(rawObj, elem.startChar, obj, "id")
            : rawObj;
          bodyText = reindentBlock(cleanedObj, "  ");
        } else {
          bodyText = reindentBlock(source.slice(elem.startChar, elem.endChar), "  ");
        }
      } else {
        // Call expression (e.g. BG.slide({ id: "..." }) or helper call)
        for (let k = 0; k < elem.tokens.length; k++) {
          if (elem.tokens[k].text === "{") {
            const subObj = parseObjectLiteral(elem.tokens, k);
            const candidate = resolveStaticId(subObj?.props.get("id"), scopeInfo.constStrings);
            if (candidate) { slideId = candidate; break; }
          }
        }
        bodyText = reindentBlock(source.slice(elem.startChar, elem.endChar), "  ");
      }

      if (!slideId && canonicalIds.length === parsed.array.elements.length && !usedSlideIds.has(canonicalIds[index])) {
        slideId = canonicalIds[index];
        idSource = "canonical";
      }
      if (!slideId) {
        const slug = inferHeadingSlug(elem.tokens);
        if (slug && !usedSlideIds.has(slug)) {
          slideId = slug;
          idSource = "heading fallback";
        }
      }
      if (!slideId) {
        slideId = `slide-${index + 1}`;
        idSource = "positional fallback";
      }
      if (usedSlideIds.has(slideId)) {
        throw new Error(`duplicate slide id "${slideId}" while splitting deck.js`);
      }
      usedSlideIds.add(slideId);

      const freeIds = extractFreeIdentifiers(bodyTokens);
      const usedServices = [];
      for (const name of parsed.paramNames) {
        if (freeIds.has(name)) usedServices.push(name);
      }
      for (const name of scopeInfo.runtimeDestructured) {
        if (freeIds.has(name) && !usedServices.includes(name)) usedServices.push(name);
      }
      const usedShared = [];
      for (const name of [...scopeInfo.orderedBindings, ...parsed.preambleBindings]) {
        if ((availableOuter.has(name) || availablePreamble.has(name)) && freeIds.has(name) && !usedShared.includes(name)) {
          usedShared.push(name);
          usedSharedAll.add(name);
        }
      }

      let buildParamText = "";
      if (parsed.rawParamIdent && freeIds.has(parsed.rawParamIdent) && !usedShared.length) {
        buildParamText = parsed.rawParamIdent;
      } else {
        const allParams = [...usedServices, ...usedShared];
        if (parsed.rawParamIdent && freeIds.has(parsed.rawParamIdent)) {
          // Pass rawParamIdent via kit so destructuring works cleanly
          usedSharedAll.add(parsed.rawParamIdent);
          if (!allParams.includes(parsed.rawParamIdent)) allParams.push(parsed.rawParamIdent);
        }
        buildParamText = allParams.length ? `{ ${allParams.join(", ")} }` : "";
      }

      const leading = source.slice(list[elem.startTok - 1].end, elem.startChar).trim();
      const next = list[elem.endTok + 1];
      let trailing = source.slice(elem.endChar, next.start).trim();
      if (index === parsed.array.elements.length - 1 && next.text === ",") {
        trailing += `\n${source.slice(next.end, list[parsed.array.end].start).trim()}`;
      }
      const content = buildSlideFileText({ slideId, scope, buildParamText, isBlockBody, bodyText });
      slideFiles.push({
        id: slideId,
        idSource,
        relPath: `deck/${slideId}.js`,
        content: `${leading ? `${leading}\n` : ""}${content}${trailing.trim() ? `${trailing.trim()}\n` : ""}`,
      });
    });

    const orderedShared = [...scopeInfo.orderedBindings, ...parsed.preambleBindings]
      .filter((name, idx, arr) => arr.indexOf(name) === idx && usedSharedAll.has(name));
    if (parsed.rawParamIdent && usedSharedAll.has(parsed.rawParamIdent)) {
      orderedShared.push(`${parsed.rawParamIdent}: services`);
    }

    const existingKit = createObj.props.get("kit");
    let updatedDeckJs = source;

    if (existingKit && (orderedShared.length || parsed.preambleSource)) {
      const origKitExpr = source.slice(existingKit.tokens[0].start, existingKit.tokens.at(-1).end);
      const identifiers = new Set(list.map(token => token.text));
      const freshName = base => {
        let name = base;
        while (identifiers.has(name)) name += "_";
        identifiers.add(name);
        return name;
      };
      const servicesName = freshName("__splitServices");
      const baseKitName = freshName("__splitBaseKit");
      const mergedServices = `{ ...${servicesName}, ...${baseKitName} }`;
      const shared = orderedShared.map(name =>
        parsed.rawParamIdent && name === `${parsed.rawParamIdent}: services`
          ? `${parsed.rawParamIdent}: ${mergedServices}`
          : name
      );
      const paramBinding = parsed.paramSource
        ? `  const ${parsed.paramSource} = ${mergedServices};\n`
        : "";
      const kitReplacement = parsed.preambleSource
        ? `kit: ${servicesName} => {\n  const ${baseKitName} = (${origKitExpr})(${servicesName});\n${paramBinding}  ${parsed.preambleSource}\n  return { ...${baseKitName}, ${shared.join(", ")} };\n},`
        : `kit: ${servicesName} => {\n  const ${baseKitName} = (${origKitExpr})(${servicesName});\n  return { ...${baseKitName}, ${shared.join(", ")} };\n},`;
      // Replace the later entry in source first so offsets stay valid
      if (existingKit.keyStart > slidesEntry.keyStart) {
        updatedDeckJs = replaceObjectPropertyText(updatedDeckJs, existingKit, kitReplacement);
        updatedDeckJs = replaceObjectPropertyText(updatedDeckJs, slidesEntry, "");
      } else {
        updatedDeckJs = replaceObjectPropertyText(updatedDeckJs, slidesEntry, "");
        updatedDeckJs = replaceObjectPropertyText(updatedDeckJs, existingKit, kitReplacement);
      }
    } else {
      let replacement = "";
      if (parsed.preambleSource) {
        const kitParam = parsed.rawParamIdent
          ? "services"
          : usedPreambleServices.size
            ? `{ ${[...usedPreambleServices].join(", ")} }`
            : "";
        const aliasLine = parsed.rawParamIdent ? `  const ${parsed.rawParamIdent} = services;\n` : "";
        replacement = `kit: (${kitParam}) => {\n${aliasLine}  ${parsed.preambleSource}\n  return { ${orderedShared.join(", ")} };\n},`;
      } else if (orderedShared.length) {
        const needsServicesArg = orderedShared.some(s => s.endsWith(": services"));
        replacement = `kit: (${needsServicesArg ? "services" : ""}) => ({ ${orderedShared.join(", ")} }),`;
      }
      updatedDeckJs = replaceObjectPropertyText(updatedDeckJs, slidesEntry, replacement);
    }

    if (parsed.extraRemovedRange) {
      // Re-tokenize updatedDeckJs to find and remove the now-unused standalone slides declaration cleanly
      const updatedTokens = tokenizeWithSpans(updatedDeckJs);
      const updatedIife = unwrapTopIife(updatedTokens);
      const uFrom = updatedIife.wrapped ? updatedIife.bodyOpenTok + 1 : 0;
      const uTo = updatedIife.wrapped ? updatedIife.bodyCloseTok : updatedTokens.length;
      const uScope = collectScopeInfo(updatedTokens, uFrom, uTo);
      const decl = uScope.varDecls.get(parsed.extraRemovedRange.name);
      if (decl) {
        updatedDeckJs = removeDeclarationRange(updatedDeckJs, {
          start: updatedTokens[decl.declStartTok].start,
          end: updatedTokens[decl.declEndTok].end,
        });
      }
    }

    return {
      changed: true,
      updatedDeckJs,
      slideFiles,
    };
  }

  // Case B: Direct CracktroDeck.slide(...) / K.slide(...) / Q.slide(...) calls inside deck.js
  if (directRegistrations.length > 0) {
    const slideFiles = [];
    const cuts = [];
    for (const reg of directRegistrations) {
      const firstArg = list[reg.call.argOpenTok + 1];
      const spec = firstArg?.text === "{" ? parseObjectLiteral(list, reg.call.argOpenTok + 1) : null;
      let slideId = resolveStaticId(spec?.props.get("id"), scopeInfo.constStrings);
      let idSource = "static";
      if (!slideId && reg.call.api === "CracktroQuiz" && reg.call.method === "leaderboard") {
        slideId = "leaderboard";
        idSource = "built-in";
      }
      if (!slideId) {
        throw new Error(`cannot auto-split registration in deck.js at line ${reg.call.line}: missing static string "id"`);
      }
      const rawCall = source.slice(list[reg.startTok].start, list[reg.endTok].end);
      const freeIds = extractFreeIdentifiers(list.slice(reg.startTok, reg.endTok + 1));
      const aliasLines = [];
      for (const [aliasName, apiName] of scopeInfo.aliases) {
        if (aliasName !== apiName && freeIds.has(aliasName)) {
          aliasLines.push(`const ${aliasName} = window.${apiName};`);
        }
      }
      const body = aliasLines.length
        ? `(() => {\n  ${aliasLines.join("\n  ")}\n  ${reindentBlock(rawCall, "  ")}${rawCall.endsWith(";") ? "" : ";"}\n})();\n`
        : `${reindentBlock(rawCall, "")}${rawCall.endsWith(";") ? "" : ";"}\n`;
      slideFiles.push({ id: slideId, idSource, relPath: `deck/${slideId}.js`, content: body });
      cuts.push({ start: list[reg.startTok].start, end: list[reg.endTok].end });
    }
    let updatedDeckJs = source;
    for (const cut of cuts.sort((a, b) => b.start - a.start)) {
      updatedDeckJs = removeDeclarationRange(updatedDeckJs, cut);
    }
    return { changed: true, updatedDeckJs, slideFiles };
  }

  return { changed: false, updatedDeckJs: source, slideFiles: [] };
}

function planMultiSlideModuleSplit(source, fileName) {
  const list = tokenizeWithSpans(source);
  const topIife = unwrapTopIife(list);
  const scopeFrom = topIife.wrapped ? topIife.bodyOpenTok + 1 : 0;
  const scopeTo = topIife.wrapped ? topIife.bodyCloseTok : list.length;
  const scopeInfo = collectScopeInfo(list, scopeFrom, scopeTo);

  const registrations = [];
  for (let i = scopeFrom; i < scopeTo; i++) {
    const call = matchApiCall(list, i, scopeInfo);
    if (!isSlideRegistration(call)) continue;
    const closeParen = matchingClose(list, call.argOpenTok);
    if (closeParen < 0) continue;
    let endTok = closeParen;
    if (list[endTok + 1]?.text === ";") endTok++;

    const firstArg = list[call.argOpenTok + 1];
    const spec = firstArg?.text === "{" ? parseObjectLiteral(list, call.argOpenTok + 1) : null;
    let slideId = resolveStaticId(spec?.props.get("id"), scopeInfo.constStrings);
    let idSource = "static";
    if (!slideId && call.api === "CracktroQuiz" && call.method === "leaderboard" && (firstArg?.text === ")" || (spec && !spec.props.has("id")))) {
      slideId = "leaderboard";
      idSource = "built-in";
    }
    if (!slideId) {
      throw new Error(
        `cannot auto-split ${fileName} at line ${call.line}: slide registration must declare a static string "id"`
      );
    }
    registrations.push({
      id: slideId,
      idSource,
      call,
      startTok: call.startTok,
      endTok,
      tokens: list.slice(call.startTok, endTok + 1),
    });
    i = endTok;
  }

  if (registrations.length <= 1) {
    return { changed: false, slideFiles: [], removeOriginal: false };
  }

  // Collect preamble declarations before the first registration
  const firstRegStartChar = list[registrations[0].startTok].start;
  const scopeStartChar = topIife.wrapped ? list[topIife.bodyOpenTok].end : 0;
  const preambleDecls = [];
  for (const name of scopeInfo.orderedBindings) {
    const decl = scopeInfo.varDecls.get(name);
    if (!decl) continue;
    const dStart = list[decl.declStartTok].start;
    const dEnd = list[decl.declEndTok].end;
    if (dStart >= scopeStartChar && dEnd <= firstRegStartChar) {
      preambleDecls.push({
        name,
        text: source.slice(dStart, dEnd).trim(),
        tokens: list.slice(decl.declStartTok, decl.declEndTok + 1),
      });
    }
  }

  const usedIds = new Set();
  const slideFiles = registrations.map(reg => {
    if (usedIds.has(reg.id)) {
      throw new Error(`cannot auto-split ${fileName}: duplicate slide id "${reg.id}"`);
    }
    usedIds.add(reg.id);

    const needed = extractFreeIdentifiers(reg.tokens);
    // Transitively include preamble declarations referenced by other needed preamble declarations
    let added = true;
    while (added) {
      added = false;
      for (const decl of preambleDecls) {
        if (!needed.has(decl.name)) continue;
        for (const dep of extractFreeIdentifiers(decl.tokens)) {
          if (!needed.has(dep)) {
            needed.add(dep);
            added = true;
          }
        }
      }
    }

    const keptPreamble = preambleDecls.filter(d => needed.has(d.name)).map(d => (d.text.endsWith(";") || d.text.endsWith("}") ? d.text : `${d.text};`));
    const rawReg = source.slice(list[reg.startTok].start, list[reg.endTok].end).trim();
    const regStmt = rawReg.endsWith(";") ? rawReg : `${rawReg};`;

    let content;
    if (keptPreamble.length > 0) {
      const inner = [
        ...keptPreamble.map(p => reindentBlock(p, "  ")),
        reindentBlock(regStmt, "  "),
      ].map(chunk => chunk.split("\n").map((line, idx) => (idx === 0 ? `  ${line}` : line)).join("\n")).join("\n");
      content = `(() => {\n${inner}\n})();\n`;
    } else {
      content = `${reindentBlock(regStmt, "")}\n`;
    }

    return {
      id: reg.id,
      idSource: reg.idSource,
      relPath: `deck/${reg.id}.js`,
      content,
    };
  });

  const baseId = fileName.replace(/\.js$/i, "");
  return {
    changed: true,
    slideFiles,
    removeOriginal: !usedIds.has(baseId),
  };
}

function updateIndexHtmlScripts(html, { deckJsSlides = [], splitModules = new Map() }) {
  let updated = html;

  // 1. Replace any split multi-slide `<script ... src="...deck/<old>.js"></script>` in place
  for (const [oldBaseName, newIds] of splitModules) {
    const escaped = oldBaseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const tagRe = new RegExp(`^([ \\t]*)(<script\\b[^>]*\\bsrc=["'])(\\.\\/)?deck\\/${escaped}(["'][^>]*><\\/script>)(\\r?\\n|$)`, "m");
    if (tagRe.test(updated)) {
      updated = updated.replace(tagRe, (_, indent, open, dotSlash = "", close, nl) => {
        const lineEnd = nl || "\n";
        return newIds.map(id => `${indent}${open}${dotSlash}deck/${id}.js${close}${lineEnd}`).join("");
      });
    } else {
      throw new Error(`cannot update index.html: script tag for deck/${oldBaseName} not found on its own line`);
    }
  }

  // 2. Insert newly extracted deck.js slides before `<script ... src="...deck.js"></script>`
  if (deckJsSlides.length > 0) {
    const existingTagged = new Set(
      [...updated.matchAll(/<script\b[^>]*\bsrc=["'](?:\.\/)?deck\/([^"'?#]+)\.js["']/gi)].map(m => m[1])
    );
    const orderedIds = deckJsSlides.map(s => s.id).filter(id => !existingTagged.has(id));
    if (orderedIds.length > 0) {
      const deckAnchor = /^([ \t]*)(<script\b([^>]*)\bsrc=(["'])(\.\/)?deck\.js\4[^>]*><\/script>)(\r?\n|$)/m;
      if (deckAnchor.test(updated)) {
        updated = updated.replace(deckAnchor, (_, indent, fullDeckTag, preAttrs, quote, dotSlash = "", nl) => {
          const lineEnd = nl || "\n";
          const hasDefer = /\bdefer\b/i.test(fullDeckTag) ||
            /\stype\s*=\s*(?:"module"|'module'|module)(?=\s|>)/i.test(fullDeckTag);
          const deferAttr = hasDefer ? " defer" : "";
          const prefix = dotSlash ? "./deck/" : "deck/";
          const injected = orderedIds
            .map(id => `${indent}<script${deferAttr} src=${quote}${prefix}${id}.js${quote}></script>${lineEnd}`)
            .join("");
          return `${injected}${indent}${fullDeckTag}${nl}`;
        });
      } else {
        throw new Error("cannot update index.html: script tag for deck.js not found on its own line");
      }
    }
  }

  return updated;
}

/**
 * Plan or apply a 1-file-per-slide split for a Cracktro deck directory.
 * Accepts either `(deckDir, options)` or `({ root, deck, slides, scope, dryRun })`.
 * @param {string | { root?: string, deck?: string, slides?: string, scope?: boolean, dryRun?: boolean }} [deckOrOptions]
 * @param {{ root?: string, slides?: string, scope?: boolean, dryRun?: boolean }} [extraOptions]
 */
export function splitDeck(deckOrOptions = {}, extraOptions = {}) {
  const options = typeof deckOrOptions === "string"
    ? { ...extraOptions, deck: deckOrOptions }
    : (deckOrOptions ?? {});
  const explicitPaths = Boolean(options.deck || options.slides);
  const root = resolve(options.root ?? ((!explicitPaths && findLayoutRoot(process.cwd())) || process.cwd()));
  let deckDir;
  let slidesFile;

  if (options.deck) {
    deckDir = resolve(root, options.deck);
    slidesFile = options.slides ? resolve(root, options.slides) : join(deckDir, "slides.md");
  } else {
    const layout = loadLayout(root);
    deckDir = layout.deck;
    slidesFile = options.slides ? resolve(root, options.slides) : layout.slides;
  }

  if (!existsSync(deckDir)) {
    throw new Error(`deck directory not found: ${deckDir}`);
  }

  const scope = options.scope !== false;
  const dryRun = Boolean(options.dryRun);
  const canonicalSlides = slidesFile && existsSync(slidesFile) ? loadSlides(slidesFile) : [];
  const headers = canonicalSlides.length ? inspectBands(deckDir, canonicalSlides).headers : new Set();
  const canonicalIds = canonicalSlides.filter(slide => !headers.has(slide.id)).map(slide => slide.id);

  const written = [];
  const updated = [];
  const removed = [];

  const mainDeckFile = join(deckDir, "deck.js");
  let deckJsPlan = { changed: false, updatedDeckJs: "", slideFiles: [] };
  if (existsSync(mainDeckFile)) {
    const deckSource = readFileSync(mainDeckFile, "utf8");
    deckJsPlan = planMonolithicDeckJs(deckSource, { canonicalIds, scope });
  }

  const slidesDir = join(deckDir, "deck");
  const splitModules = new Map();
  const moduleSlideFiles = [];
  const moduleRemovals = [];

  if (existsSync(slidesDir)) {
    const existingFiles = readdirSync(slidesDir).filter(f => f.endsWith(".js")).sort();
    for (const fileName of existingFiles) {
      const fullPath = join(slidesDir, fileName);
      const plan = planMultiSlideModuleSplit(readFileSync(fullPath, "utf8"), fileName);
      if (!plan.changed) continue;
      splitModules.set(fileName, plan.slideFiles.map(s => s.id));
      moduleSlideFiles.push(...plan.slideFiles.map(slide => ({ ...slide, sourceFile: fullPath })));
      if (plan.removeOriginal) moduleRemovals.push(fullPath);
    }
  }

  const allNewSlideFiles = [...deckJsPlan.slideFiles, ...moduleSlideFiles];
  // Check for collisions against pre-existing unrelated files
  const targets = new Set();
  for (const sf of allNewSlideFiles) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sf.id)) {
      throw new Error(`cannot split slide with invalid id "${sf.id}": expected lowercase kebab-case`);
    }
    const target = resolve(join(deckDir, sf.relPath));
    if (targets.has(target)) {
      throw new Error(`cannot split: multiple slides target ${relative(root, target)}`);
    }
    targets.add(target);
    if (existsSync(target) && target !== sf.sourceFile) {
      throw new Error(`refusing to overwrite existing slide file ${relative(root, target) || sf.relPath}`);
    }
  }

  const indexFile = join(deckDir, "index.html");
  let nextIndexHtml = null;
  if (existsSync(indexFile) && (deckJsPlan.changed || splitModules.size > 0)) {
    const currentHtml = readFileSync(indexFile, "utf8");
    const synced = updateIndexHtmlScripts(currentHtml, {
      deckJsSlides: deckJsPlan.slideFiles,
      splitModules,
    });
    if (synced !== currentHtml) nextIndexHtml = synced;
  }

  if (!dryRun) {
    for (const sf of allNewSlideFiles) {
      const target = join(deckDir, sf.relPath);
      const existed = existsSync(target);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, sf.content);
      (existed ? updated : written).push(target);
    }
    for (const oldPath of moduleRemovals) {
      rmSync(oldPath);
      removed.push(oldPath);
    }
    if (deckJsPlan.changed) {
      writeFileSync(mainDeckFile, deckJsPlan.updatedDeckJs);
      updated.push(mainDeckFile);
    }
    if (nextIndexHtml !== null) {
      writeFileSync(indexFile, nextIndexHtml);
      updated.push(indexFile);
    }
  } else {
    for (const sf of allNewSlideFiles) {
      const target = join(deckDir, sf.relPath);
      (existsSync(target) ? updated : written).push(target);
    }
    for (const oldPath of moduleRemovals) removed.push(oldPath);
    if (deckJsPlan.changed) updated.push(mainDeckFile);
    if (nextIndexHtml !== null) updated.push(indexFile);
  }

  return {
    ok: true,
    root,
    deckDir,
    changed: Boolean(deckJsPlan.changed || splitModules.size > 0 || nextIndexHtml !== null),
    slidesCreated: allNewSlideFiles.map(s => s.id),
    slideIds: allNewSlideFiles.map(s => ({ id: s.id, source: s.idSource })),
    created: written,
    written,
    updated,
    removed,
  };
}
