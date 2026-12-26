#!/usr/bin/env node
// Check, re-pin or mine every Show evidence excerpt bundled in deck.js and its deck/<id>.js slide files (slide and flow-node `evidence: {...}` fields and
// `CracktroDeck.evidence({...})` calls) against its public source. Run from the repo root:
//   node <skill-dir>/refresh/evidence.mjs [check] [--measurement FILE] [--json]   summary, exit 1 on failures
//   node <skill-dir>/refresh/evidence.mjs repin [ref] [--json]    re-pin at ref (default origin/main)
//   node <skill-dir>/refresh/evidence.mjs mine [--apply] [--slide TEXT] [--kinds issue,pull,...] [--skip HREF|ID,...] [--runs N]
// repin finds each excerpt verbatim at the new commit, then rewrites only `first`, `mark` and `href` in
// the layout's deck.js or slide file (`.github/cracktro.md` `deck`) and matching permalinks in its optional `tests` file.
// An excerpt whose lines changed upstream is reported as "stale" and blocks all writes:
// edit its `lines` (and `mark`) by hand, then repin again. Excerpts may come from several repositories; each
// resolves `ref` in its own repository (`origin/<branch>` becomes `<branch>` for other repositories).
// Sources come from local git objects (`git fetch origin` first), else `gh api` raw contents. No secrets.
// A generated-item excerpt (`issue`, `pull`, `comment`, `review`, `discussion`) quotes the body of the item a
// workflow posted (`gh api`); the item has no commit pin, so repin only re-locates its lines, then re-pins its
// nested `source` workflow excerpt like a file excerpt.
// mine (outcomes.mjs, refresh/evidence.md "Mine outcomes") looks, per workflow-backed file excerpt, for a
// generated item that led to an outcome (execution evidence of the last --runs runs via `gh aw logs --adoption`,
// default 10, 0 to skip; then the workflow_id marker search) and reports the best one; --apply turns the excerpt into that item,
// keeping the old file excerpt as its `source`, and adds the item link to talk.spec.ts. Each slide gets the best
// candidate not already shown on another slide and not listed in --skip (items, or workflow ids whose slides keep
// their file excerpt, rejected on review).
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve as resolvePath } from "node:path";
import { parseArgs, promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { findLayoutRoot, LAYOUT, loadLayout, readLayout } from "../build/layout.js";
import createDebug from "../debug.mjs";
import { repo as currentRepo, repoRoot } from "./repo.mjs";
import { readTable } from "./table.mjs";

const log = createDebug("cracktro:evidence");
// Failure reason without the command line or stderr: exit code, errno code or error name.
const why = error => error?.code ?? error?.name ?? "error";
const apiFailure = error => {
  const http = /\bHTTP ([1-5]\d\d)\b/.exec(error.stderr || "");
  return http ? `HTTP ${http[1]}` : why(error);
};
const sh = promisify(execFile);
const layout = loadLayout(findLayoutRoot(process.cwd()) || repoRoot());
const ROOT = pathToFileURL(`${layout.root}/`);
const options = readLayout(readFileSync(join(layout.root, LAYOUT), "utf8"));
// deck.js, then its slide files (deck/<id>.js) by name; each excerpt is rewritten in the file that holds it.
const SLIDES = join(layout.deck, "deck");
const DECKS = [join(layout.deck, "deck.js"), ...(existsSync(SLIDES) ? readdirSync(SLIDES).filter(f => f.endsWith(".js")).sort().map(f => join(SLIDES, f)) : [])];
const SPEC = options.tests ? pathToFileURL(resolvePath(layout.root, options.tests)) : null;
const PIN = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/blob\/([0-9a-f]{40})\/([^#?\s]+)\?plain=1#L(\d+)(?:-L(\d+))?$/;
// Keep in step with the runtime's evidence kinds. Snapshots have source links, not comparable pins.
const FILE = new Set(["yaml", "markdown"]);
const SNAPSHOT = new Set(["run", "diff"]);
const GH = String.raw`^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/`;
// Generated-item kinds: href pattern (owner, repo, number, optional comment id); keep in step with runtime.js EVIDENCE_ITEM.
const ITEM = {
  issue: new RegExp(`${GH}issues\\/(\\d+)()$`),
  pull: new RegExp(`${GH}pull\\/(\\d+)()$`),
  comment: new RegExp(`${GH}(?:issues|pull)\\/(\\d+)#issuecomment-(\\d+)$`),
  review: new RegExp(`${GH}pull\\/(\\d+)#discussion_r(\\d+)$`),
  discussion: new RegExp(`${GH}discussions\\/(\\d+)(?:#discussioncomment-(\\d+))?$`),
};

class LiteralError extends Error {
  constructor(message, offset) {
    super(message);
    this.offset = offset;
  }
}

// Returns [start, end) of the object literal whose "{" is at `open`, skipping strings and comments.
const literalEnd = (src, open) => {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === "\\") i++;
    } else if (c === "/" && src[i + 1] === "/") {
      i = src.indexOf("\n", i);
      if (i < 0) break;
    } else if (c === "/" && src[i + 1] === "*") {
      i = src.indexOf("*/", i);
      if (i < 0) break;
      i++;
    } else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i + 1;
  }
  throw new LiteralError("unterminated evidence literal", open);
};

const maskNonCode = src => {
  const chars = src.split("");
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      chars[i] = " ";
      for (i++; i < chars.length; i++) {
        if (chars[i] === "\n") continue;
        const current = chars[i];
        chars[i] = " ";
        if (current === "\\") {
          if (i + 1 < chars.length && chars[i + 1] !== "\n") chars[++i] = " ";
        } else if (current === quote) break;
      }
    } else if (c === "/" && chars[i + 1] === "/") {
      for (; i < chars.length && chars[i] !== "\n"; i++) chars[i] = " ";
    } else if (c === "/" && chars[i + 1] === "*") {
      chars[i] = " ";
      chars[++i] = " ";
      for (; i < chars.length; i++) {
        if (chars[i] === "*" && chars[i + 1] === "/") {
          chars[i] = " ";
          chars[++i] = " ";
          break;
        }
        if (chars[i] !== "\n") chars[i] = " ";
      }
    }
  }
  return chars.join("");
};

// Track, band and theme names are not citation fields. Mask only direct map keys,
// leaving their values visible for citation discovery without executing source.
const maskNamedMaps = (src, code) => {
  const chars = code.split("");
  const skipSpace = index => {
    while (/\s/.test(code[index] ?? "")) index++;
    return index;
  };
  const previousCode = index => {
    while (index >= 0 && /\s/.test(code[index])) index--;
    return code[index];
  };
  const configOpen = (call, allowArrow) => {
    const argument = skipSpace(call);
    if (code[argument] === "{") return argument;
    if (!allowArrow) return -1;
    const arrow = /^(?:[A-Za-z_$][\w$]*|\(\s*(?:[A-Za-z_$][\w$]*)?\s*\))\s*=>\s*\(\s*/.exec(code.slice(argument));
    if (!arrow) return -1;
    const open = skipSpace(argument + arrow[0].length);
    if (code[open] !== "{") return -1;
    try {
      return code[skipSpace(literalEnd(src, open))] === ")" ? open : -1;
    } catch {
      return -1;
    }
  };
  const maskNames = open => {
    let end;
    try {
      end = literalEnd(src, open);
    } catch {
      return;
    }

    let braces = 0, brackets = 0, parens = 0;
    for (let i = open + 1; i < end - 1; i++) {
      const identifier = code.startsWith("evidence", i) && !/[\w$]/.test(code[i + 8] ?? "");
      if (braces === 0 && brackets === 0 && parens === 0 && identifier &&
        ["{", ","].includes(previousCode(i - 1))) {
        const colon = skipSpace(i + 8);
        if (code[colon] === ":") {
          for (let j = i; j < i + 8; j++) if (chars[j] !== "\n") chars[j] = " ";
        }
      }

      if (code[i] === "{") braces++;
      else if (code[i] === "}") braces--;
      else if (code[i] === "[") brackets++;
      else if (code[i] === "]") brackets--;
      else if (code[i] === "(") parens++;
      else if (code[i] === ")") parens--;
    }
  };
  for (const match of code.matchAll(/\bCracktroDeck\s*\.\s*(synth|create)\s*\(/g)) {
    const mapNames = match[1] === "synth" ? ["music"] : ["bands", "themes"];
    const open = configOpen(match.index + match[0].lastIndexOf("(") + 1, match[1] === "synth");
    if (open < 0) continue;
    let end;
    try {
      end = literalEnd(src, open);
    } catch {
      continue;
    }

    let braces = 0, brackets = 0, parens = 0;
    for (let i = open + 1; i < end - 1; i++) {
      for (const mapName of mapNames) {
        if (braces === 0 && brackets === 0 && parens === 0 && (code.startsWith(mapName, i) || src[i] === "'" || src[i] === '"')) {
          const identifier = code.startsWith(mapName, i) && !/[\w$]/.test(code[i + mapName.length] ?? "");
          const quoted = !identifier && (src[i] === "'" || src[i] === '"') &&
            src.slice(i, i + mapName.length + 2) === `${src[i]}${mapName}${src[i]}`;
          if ((identifier || quoted) && ["{", ","].includes(previousCode(i - 1))) {
            const colon = skipSpace(i + mapName.length + (identifier ? 0 : 2));
            const value = skipSpace(colon + 1);
            if (code[colon] === ":" && code[value] === "{") {
              maskNames(value);
            }
          }
        }
      }

      if (code[i] === "{") braces++;
      else if (code[i] === "}") braces--;
      else if (code[i] === "[") brackets++;
      else if (code[i] === "]") brackets--;
      else if (code[i] === "(") parens++;
      else if (code[i] === ")") parens--;
    }
  }
  return chars.join("");
};

const filePin = cfg => {
  const pin = typeof cfg.href === "string" && PIN.exec(cfg.href);
  if (!pin) return null;
  const [, owner, repo, sha, path] = pin;
  return { owner, repo, sha, path };
};

// Data-only reader for an evidence object literal: strings (no `${}`), numbers, booleans, null, arrays, objects,
// comments and trailing commas. Deck text is never executed (no eval or Function); anything else throws.
const ESCAPES = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", 0: "\0" };
const parseLiteral = text => {
  let i = 0, sourceRange;
  const fail = (why, field) => {
    throw new LiteralError(`evidence literal is not plain data (${why}${field ? ` in ${field}` : ""}); use only strings, numbers, booleans, null, arrays and objects`, i);
  };
  const skip = () => {
    for (;;) {
      if (/\s/.test(text[i] ?? "")) i++;
      else if (text.startsWith("//", i)) i = text.indexOf("\n", i) < 0 ? text.length : text.indexOf("\n", i) + 1;
      else if (text.startsWith("/*", i)) i = text.indexOf("*/", i) < 0 ? text.length : text.indexOf("*/", i) + 2;
      else return;
    }
  };
  const string = field => {
    const quote = text[i++];
    let out = "";
    while (i < text.length && text[i] !== quote) {
      if (quote === "`" && text.startsWith("${", i)) fail("template expression", field);
      if (text[i] !== "\\") {
        out += text[i++];
        continue;
      }
      const e = text[++i];
      const hex = e === "u" ? /^[0-9a-f]{4}/i.exec(text.slice(i + 1, i + 5))?.[0] : e === "x" ? /^[0-9a-f]{2}/i.exec(text.slice(i + 1, i + 3))?.[0] : undefined;
      if (hex) {
        out += String.fromCharCode(parseInt(hex, 16));
        i += hex.length + 1;
      } else if (e === "\n") i++;
      else {
        out += ESCAPES[e] ?? e ?? "";
        i++;
      }
    }
    if (text[i] !== quote) fail("unterminated string", field);
    i++;
    return out;
  };
  const value = field => {
    skip();
    const c = text[i];
    if (c === '"' || c === "'" || c === "`") return string(field);
    if (c === "[" || c === "{") {
      const close = c === "[" ? "]" : "}";
      const items = c === "[" ? [] : {};
      i++;
      for (skip(); text[i] !== close; skip()) {
        if (i >= text.length) fail("unterminated literal", field);
        let entry = field;
        if (c === "[") items.push(value(entry));
        else {
          const quoted = /["'`]/.test(text[i]);
          const key = quoted ? string(field) : /^[A-Za-z_$][\w$]*/.exec(text.slice(i))?.[0];
          if (key === undefined) fail("unsupported key", field);
          entry = field ? `${field}.${key}` : key;
          if (!quoted) i += key.length;
          skip();
          if (text[i] !== ":") fail("expected ':'", entry);
          i++;
          skip();
          const start = i;
          const v = value(entry);
          if (!field && key === "source") sourceRange = [start, i];
          if (key !== "__proto__") items[key] = v;
        }
        skip();
        if (text[i] === ",") i++;
        else if (text[i] !== close) fail("expected ',' or closing bracket", entry);
      }
      i++;
      return items;
    }
    const word = /^(?:true|false|null|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)(?![\w$.])/i.exec(text.slice(i))?.[0];
    if (word === undefined) fail("expression", field);
    i += word.length;
    return word === "true" ? true : word === "false" ? false : word === "null" ? null : Number(word);
  };
  const result = value();
  skip();
  if (i < text.length) fail("trailing code");
  return { cfg: result, sourceRange };
};

const excerptError = cfg => {
  if (!Array.isArray(cfg.lines) || !cfg.lines.length || cfg.lines.some(line => typeof line !== "string") ||
    !Number.isInteger(cfg.first) || cfg.first < 1) return "excerpt needs lines and a 1-based first line";
  if (cfg.file != null && typeof cfg.file !== "string") return "file must be a string";
  if (cfg.mark != null && (!Array.isArray(cfg.mark) || cfg.mark.some(n => !Number.isInteger(n)))) return "mark must be an array of line numbers";
};

const findConfigs = (src, deckFile) => {
  const file = relative(layout.deck, deckFile);
  const location = offset => `${file}:${src.slice(0, offset).split("\n").length}`;
  const code = maskNamedMaps(src, maskNonCode(src));
  // Forwarding an excerpt that is defined as a literal elsewhere, e.g. `evidence: stage.evidence` in a shared helper.
  const forwards = new Set([...code.matchAll(/\bevidence\s*:\s*[A-Za-z_$][\w$]*(?:\s*\??\.\s*[A-Za-z_$][\w$]*)*\s*\??\.\s*evidence\b(?!\s*[\w$.?([])/g)].map(m => m.index));
  return [...code.matchAll(/\b(?:CracktroDeck\s*\.\s*evidence\s*\(|evidence\s*:)\s*/g)].flatMap(m => {
    if (forwards.has(m.index)) return [];
    const start = m.index + m[0].length;
    const diagnostic = (status, note, offset = start) => ({ status, note, deckLine: location(offset) });
    if (code[start] !== "{") return diagnostic("unverifiable", "unparsed evidence reference; evidence configs must be inline object literals", m.index);
    let end, text, cfg, sourceRange;
    try {
      end = literalEnd(src, start);
      text = src.slice(start, end);
      ({ cfg, sourceRange } = parseLiteral(text));
    } catch (error) {
      if (!(error instanceof LiteralError)) throw error;
      return diagnostic("unverifiable", error.message, end === undefined ? error.offset : start + error.offset);
    }
    const line = location(start);
    const entry = { start, end, text, cfg, deckFile, line, call: m[0].startsWith("CracktroDeck") };
    const title = typeof cfg.title === "string" ? cfg.title : undefined;
    const href = typeof cfg.href === "string" ? cfg.href : undefined;
    const result = (status, note) => ({ ...diagnostic(status, note), title, href });
    if (!title) return result("invalid-config", "title must be a non-empty string");
    const error = excerptError(cfg);
    if (error) return result("invalid-config", error);
    if (typeof cfg.kind !== "string") return result("invalid-config", "kind must be a string");
    if (SNAPSHOT.has(cfg.kind)) {
      if (!/^https:\/\//.test(href)) return result("invalid-config", "href must be an https link to the source");
      return result("skipped", `${cfg.kind} is a bundled snapshot; the source is not compared`);
    }
    if (Object.hasOwn(ITEM, cfg.kind)) {
      const it = ITEM[cfg.kind].exec(href);
      if (!it) return result("invalid-config", `href is not a ${cfg.kind} link: ${href ?? "(not a string)"}`);
      const [, owner, repo, number, id] = it;
      let source;
      if (cfg.source) {
        const pin = filePin(cfg.source);
        if (!pin) return result("invalid-pin", `source href is not a pinned ?plain=1 blob permalink: ${typeof cfg.source.href === "string" ? cfg.source.href : "(not a string)"}`);
        const error = excerptError(cfg.source);
        if (error) return result("invalid-config", `source: ${error}`);
        source = { ...pin, range: sourceRange };
      }
      return { ...entry, owner, repo, number, id: id || "", item: cfg.kind, source };
    }
    if (!FILE.has(cfg.kind)) return result("invalid-config", `unknown evidence kind: ${cfg.kind}`);
    const pin = filePin(cfg);
    return pin ? { ...entry, ...pin } : result("invalid-pin", `href is not a pinned ?plain=1 blob permalink: ${href ?? "(not a string)"}`);
  });
};

const cache = new Map();
const source = async (owner, repo, sha, path) => {
  const key = `${owner}/${repo}@${sha}:${path}`;
  if (cache.has(key)) log("source cache hit %s", key);
  else {
    let text;
    const t0 = log.enabled ? Date.now() : 0;
    try {
      text = (await sh("git", ["cat-file", "-p", `${sha}:${path}`], { cwd: ROOT, maxBuffer: 1 << 26 })).stdout;
      log("source %s via git cat-file (%dms)", key, log.enabled ? Date.now() - t0 : 0);
    } catch (gitError) {
      log("source %s not in local git (%s); trying gh api", key, why(gitError));
      try {
        text = (await sh("gh", ["api", "-H", "Accept: application/vnd.github.raw", `repos/${owner}/${repo}/contents/${path}?ref=${sha}`], { maxBuffer: 1 << 26 })).stdout;
        log("source %s via gh api (%dms)", key, log.enabled ? Date.now() - t0 : 0);
      } catch (ghError) {
        let missing = false;
        try {
          const tree = await sh("git", ["--literal-pathspecs", "ls-tree", "--full-tree", sha, "--", path], { cwd: ROOT, maxBuffer: 1 << 26 });
          missing = !tree.stdout;
        } catch { /* The local tree cannot establish whether the file exists. */ }
        if (missing) text = null;
        else {
          text = new Error(`could not retrieve ${owner}/${repo}:${path} at ${sha}: gh api failed (${apiFailure(ghError)})`);
        }
        log("source %s %s: gh api failed (%s, %dms)", key, missing ? "missing" : "unverifiable", why(ghError), log.enabled ? Date.now() - t0 : 0);
      }
    }
    cache.set(key, text === null || text instanceof Error ? text : text.replace(/\r\n/g, "\n").split("\n"));
  }
  const result = cache.get(key);
  if (result instanceof Error) throw result;
  return result;
};

const gh = async args => (await sh("gh", args, { maxBuffer: 1 << 26 })).stdout;
const DISCUSSION = `query($owner: String!, $name: String!, $n: Int!, $after: String) { repository(owner: $owner, name: $name) { discussion(number: $n) {
  body comments(first: 50, after: $after) { pageInfo { hasNextPage endCursor } nodes { databaseId body replies(first: 50) { nodes { databaseId body } } } } } } }`;
const discussionBody = async (owner, repo, number, id) => {
  for (let after = null; ; ) {
    const vars = ["-F", `n=${number}`, "-f", `owner=${owner}`, "-f", `name=${repo}`, ...(after ? ["-f", `after=${after}`] : [])];
    const d = JSON.parse(await gh(["api", "graphql", "-f", `query=${DISCUSSION}`, ...vars])).data.repository.discussion;
    if (!id) return d.body;
    for (const c of d.comments.nodes) for (const x of [c, ...c.replies.nodes]) if (String(x.databaseId) === id) return x.body;
    if (!d.comments.pageInfo.hasNextPage) return null;
    after = d.comments.pageInfo.endCursor;
  }
};
// Body lines of a generated item (CRLF normalised, one trailing newline dropped); null when missing.
const itemBody = async ({ item, owner, repo, number, id }) => {
  const key = `${item}:${owner}/${repo}#${number}:${id}`;
  if (cache.has(key)) log("%s body cache hit %s#%s", item, `${owner}/${repo}`, number);
  else {
    let text;
    const t0 = log.enabled ? Date.now() : 0;
    try {
      const r = `repos/${owner}/${repo}`;
      if (item === "discussion") text = await discussionBody(owner, repo, number, id);
      else text = await gh(["api", item === "comment" ? `${r}/issues/comments/${id}` : item === "review" ? `${r}/pulls/comments/${id}` : `${r}/issues/${number}`, "--jq", ".body"]);
      text = text?.replace(/\r\n/g, "\n").replace(/\n$/, "") ?? null;
      log("%s %s/%s#%s%s body %s (%dms)", item, owner, repo, number, id ? `:${id}` : "", text === null ? "not found" : "fetched", log.enabled ? Date.now() - t0 : 0);
    } catch (error) {
      log("%s %s/%s#%s%s body unreadable (%s, %dms)", item, owner, repo, number, id ? `:${id}` : "", why(error), log.enabled ? Date.now() - t0 : 0);
      text = new Error(`could not retrieve ${item} ${owner}/${repo}#${number}: gh api failed (${apiFailure(error)})`);
    }
    cache.set(key, text === null || text instanceof Error ? text : text.split("\n"));
  }
  const result = cache.get(key);
  if (result instanceof Error) throw result;
  return result;
};

const source_ = ({ owner, repo, sha, path }) => source(owner, repo, sha, path);

const shas = new Map();
const resolve = async (slug, ref) => {
  const key = `${slug}@${ref}`;
  if (!shas.has(key)) {
    let sha = "";
    if (slug.toLowerCase() === currentRepo().toLowerCase()) {
      try {
        sha = (await sh("git", ["rev-parse", "--verify", `${ref}^{commit}`], { cwd: ROOT })).stdout.trim();
        log("resolved %s in %s via local git: %s", ref, slug, sha);
      } catch (error) {
        log("local git cannot resolve %s (%s); falling back to gh api", ref, why(error));
      }
    } else log("%s is not the current repository; resolving %s via gh api", slug, ref);
    if (!sha) sha = (await sh("gh", ["api", `repos/${slug}/commits/${ref.replace(/^origin\//, "")}`, "--jq", ".sha"])).stdout.trim();
    log("resolved sha for %s in %s: %s", ref, slug, sha);
    if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`could not resolve ${ref} in ${slug} to a full commit SHA`);
    shas.set(key, sha);
  }
  return shas.get(key);
};

const json = process.argv.includes("--json");
const args = process.argv.slice(2).filter(a => a !== "--json"),
  mode = args[0]?.startsWith("--measurement") ? "check" : args[0] || "check",
  ref = mode === "repin" ? args[1] || "origin/main" : "origin/main",
  opt = name => {
    const i = args.indexOf(name);
    return i < 0 ? undefined : args[i + 1];
  };
if (!["check", "repin", "mine"].includes(mode) || (mode !== "check" && args.some(a => a.startsWith("--measurement")))) {
  console.error("usage: evidence.mjs [check [--measurement FILE] | repin [ref] | mine [--apply] [--slide TEXT] [--kinds issue,pull,comment,review,discussion] [--skip HREF|WORKFLOW_ID,...] [--runs N]] [--json]");
  process.exit(2);
}
let measurements = [];
if (mode === "check") {
  try {
    const { values } = parseArgs({ args: args[0] === "check" ? args.slice(1) : args, options: {
      measurement: { type: "string", multiple: true },
    } });
    measurements = values.measurement ?? [];
  } catch (error) {
    console.error(`evidence check: ${error.message}`);
    process.exit(2);
  }
}
const decks = new Map();
for (const file of DECKS) decks.set(file, await readFile(file, "utf8"));
const discovered = [...decks].flatMap(([file, text]) => findConfigs(text, file));
const configs = discovered.filter(c => !c.status);
const discoveryFailed = discovered.some(c => c.status && c.status !== "skipped");
log("mode %s ref %s root %s: %d deck files, %d excerpts (%d usable)", mode, ref, layout.root, DECKS.length, discovered.length, configs.length);
for (const c of discovered) if (c.status) log("excerpt at %s not checked: %s (%s)", c.deckLine, c.status, c.note);
if (discoveryFailed) log("discovery failed; no excerpts will be checked or rewritten");
// Replaces [start, end) of an excerpt's file; callers go from the end of each file so earlier offsets stay valid.
const splice = (c, text) => {
  const src = decks.get(c.deckFile);
  decks.set(c.deckFile, src.slice(0, c.start) + text + src.slice(c.end));
};
const saved = new Map(decks);
const writeDecks = async () => {
  for (const [file, text] of decks) if (text !== saved.get(file)) await writeFile(file, text);
};
const report = [];
const hasSpec = SPEC !== null && existsSync(SPEC);
const originalSpec = hasSpec ? await readFile(SPEC, "utf8") : "";
let spec = originalSpec;

// Excerpt lines may carry ANSI colour codes an agent added for highlighting; keep in step with runtime.js ANSI_ESC.
const ANSI_ESC = /\x1b\[([0-?]*)[ -/]*([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)?|\x1b[@-_]?/g;
const plain = l => l.replace(ANSI_ESC, "");
const drift = (lines, first, src, what) =>
  !src ? [`${what} missing`] : lines.flatMap((l, i) => (plain(l) === src[first - 1 + i] ? [] : [`L${first + i}: deck ${JSON.stringify(l)} != source ${JSON.stringify(src[first - 1 + i] ?? null)}`]));
// 1-based start of `lines` in `src` nearest `near`, or 0.
const locate = (lines, src, near) => {
  let best = 0;
  if (src) for (let i = 0; i + lines.length <= src.length; i++) if (lines.every((l, k) => src[i + k] === plain(l)) && (!best || Math.abs(i + 1 - near) < Math.abs(best - near))) best = i + 1;
  return best;
};
// Rewrites the first `first:`, `mark:` and (when given) `href:` of an evidence literal.
const rewrite = (text, cfg, first, href) => {
  const shift = first - cfg.first;
  let out = text.replace(/(\bfirst:\s*)\d+/, `$1${first}`);
  if (href) out = out.replace(/(\bhref:\s*)(["'])[^"']*\2/, `$1"${href}"`);
  if (cfg.mark) out = out.replace(/(\bmark:\s*)\[[^\]]*\]/, `$1[${cfg.mark.map(x => x + shift).join(", ")}]`);
  return out;
};

// Measurements can be aggregates: check their input pins, not the derived values.
async function checkMeasurement(file) {
  const entry = { deckLine: file, title: "Measurement" };
  try {
    const { source } = JSON.parse(await readFile(resolvePath(layout.root, file), "utf8"));
    const drift = [];
    for (const pin of source?.join === undefined ? [source] : [source, source.join]) {
      if (!pin || typeof pin.file !== "string" || !pin.file || !Number.isSafeInteger(pin.table) || pin.table < 1 ||
          !Number.isSafeInteger(pin.rowCount) || pin.rowCount < 0)
        return { ...entry, status: "invalid-config", note: "measurement source needs file, table and rowCount" };
      if (typeof pin.commit !== "string" || !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(pin.commit))
        return { ...entry, status: "invalid-pin", note: `${pin.file}: measurement source needs a full commit SHA` };
      const current = readTable(pin.file, { root: layout.root, table: pin.table }).source;
      if (pin.commit !== current.commit) drift.push(`${pin.file}: source commit ${pin.commit} != ${current.commit ?? "uncommitted file"}`);
      if (pin.rowCount !== current.rowCount) drift.push(`${pin.file}: source row count ${pin.rowCount} != ${current.rowCount}`);
    }
    return drift.length ? { ...entry, status: "drift", drift } : { ...entry, status: "ok" };
  } catch (error) {
    return { ...entry, status: "unverifiable", note: error.message };
  }
}

if (mode === "check") {
  for (const c of discovered) {
    if (c.status) {
      report.push(c);
      continue;
    }
    const { cfg, path, item, source, line } = c;
    try {
      const d = item ? drift(cfg.lines, cfg.first, await itemBody(c), cfg.kind) : drift(cfg.lines, cfg.first, await source_(c), "file at pin");
      if (path && cfg.file && cfg.file !== path) d.push(`file "${cfg.file}" != href path "${path}"`);
      if (source) {
        d.push(...drift(cfg.source.lines, cfg.source.first, await source_(source), "source file at pin").map(x => `source ${x}`));
        if (cfg.source.file && cfg.source.file !== source.path) d.push(`source file "${cfg.source.file}" != href path "${source.path}"`);
      }
      report.push({ deckLine: line, title: cfg.title, href: cfg.href, status: d.length ? "drift" : "ok", ...(d.length && { drift: d }) });
    } catch (error) {
      report.push({ deckLine: line, title: cfg.title, href: cfg.href, status: "unverifiable", note: error.message });
    }
  }
  for (const file of measurements) report.push(await checkMeasurement(file));
} else if (discoveryFailed) {
  report.push(...discovered.filter(c => c.status));
} else if (mode === "repin") {
  // Re-pins a file excerpt at `ref`; returns { text, href, status } or null when its lines are gone.
  const repinFile = async (text, cfg, pin) => {
    let sha;
    try {
      sha = await resolve(`${pin.owner}/${pin.repo}`, ref);
    } catch (error) {
      return { status: "unresolved", note: `could not resolve ${ref} in ${pin.owner}/${pin.repo}: ${error.message}` };
    }
    let src;
    try {
      src = await source(pin.owner, pin.repo, sha, pin.path);
    } catch (error) {
      return { status: "unverifiable", note: error.message };
    }
    const first = locate(cfg.lines, src, cfg.first);
    if (!first) return { status: src ? "stale" : "missing", note: `excerpt not found verbatim in ${pin.path} at ${sha.slice(0, 7)}; old pin kept` };
    const href = `https://github.com/${pin.owner}/${pin.repo}/blob/${sha}/${pin.path}?plain=1#L${first}-L${first + cfg.lines.length - 1}`;
    return { text: rewrite(text, cfg, first, href), href, shift: first - cfg.first };
  };
  // Rewrite from the end so earlier offsets stay valid.
  for (const c of [...configs].reverse()) {
    const { cfg, item, source, number } = c;
    let text = c.text,
      status = "unchanged",
      note;
    if (item) {
      // Mask the nested source so the outer rewrite cannot touch its fields, then re-pin the source on its own.
      const [s0, s1] = source ? source.range : [text.length, text.length],
        inner = text.slice(s0, s1);
      let body;
      try {
        body = await itemBody(c);
      } catch (error) {
        report.unshift({ deckLine: c.line, title: cfg.title, status: "unverifiable", note: error.message });
        continue;
      }
      const first = locate(cfg.lines, body, cfg.first);
      let outer = text.slice(0, s0) + "\u0000" + text.slice(s1);
      if (first) outer = rewrite(outer, cfg, first);
      else (status = "stale"), (note = `excerpt not found verbatim in ${cfg.kind} #${number}; old lines kept`);
      if (first && first !== cfg.first) status = "repinned";
      let newInner = inner;
      if (source) {
        const r = await repinFile(inner, cfg.source, source);
        if (r.text) {
          newInner = r.text;
          if (r.href !== cfg.source.href) {
            spec = spec.replaceAll(cfg.source.href, r.href);
            if (status === "unchanged") status = "repinned";
          }
        } else (status = r.status), (note = `source ${r.note}`);
      }
      text = outer.replace("\u0000", () => newInner);
    } else {
      const r = await repinFile(text, cfg, c);
      if (!r.text) {
        report.unshift({ deckLine: c.line, title: cfg.title, status: r.status, note: r.note });
        continue;
      }
      text = r.text;
      spec = spec.replaceAll(cfg.href, r.href);
      if (r.href !== cfg.href || r.shift) status = "repinned";
    }
    splice(c, text);
    report.unshift({ deckLine: c.line, title: cfg.title, status, href: cfg.href, ...(note && { note }) });
  }
  log(() => ["repin results: %o", report.map(r => `${r.deckLine}=${r.status}`)]);
  if (report.some(r => r.status !== "repinned" && r.status !== "unchanged")) {
    log("repin blocked: an excerpt is stale, missing or unresolved; nothing written");
    for (const r of report) if (r.status === "repinned") {
      r.status = "skipped";
      r.note = "repin not written because another excerpt failed";
    }
  } else {
    log("repin writing %d deck file(s)%s", [...decks].filter(([f, t]) => t !== saved.get(f)).length, hasSpec && spec !== originalSpec ? " and the tests file" : "");
    await writeDecks();
    if (hasSpec && spec !== originalSpec) await writeFile(SPEC, spec);
  }
  report.push(...discovered.filter(c => c.status === "skipped"));
} else {
  const { mine } = await import("./outcomes.mjs");
  const apply = args.includes("--apply"),
    slide = opt("--slide"),
    kinds = opt("--kinds")?.split(","),
    skip = new Set(opt("--skip")?.split(",") || []),
    runs = Number(opt("--runs") ?? 10),
    used = new Set(configs.filter(c => c.item).flatMap(c => [c.cfg.href, c.cfg.lines.join("\n")]));
  const js = v => JSON.stringify(v);
  // Workflow-backed file excerpts only: not demo-placed panels (CracktroDeck.evidence), shared imports, lock files or smoke tests.
  const WORKFLOW = /^\.github\/workflows\/(?!smoke-)([\w.-]+)\.md$/;
  // Pick in deck order (earlier slides win a shared item), then rewrite from the end so offsets stay valid.
  const picks = [];
  for (const c of configs) {
    const { cfg, path, item, call } = c;
    const id = WORKFLOW.exec(path || "")?.[1];
    if (item || call || !id || skip.has(id) || (slide && !cfg.title.includes(slide))) continue;
    const t0 = log.enabled ? Date.now() : 0;
    const found = await mine(`${c.owner}/${c.repo}`, id, kinds, runs);
    log("mine %s/%s workflow %s: %d candidate(s) (%dms)", c.owner, c.repo, id, found.length, log.enabled ? Date.now() - t0 : 0);
    // Not an item another slide shows, nor one whose excerpt repeats another's (boilerplate comments).
    const best = found.find(f => !skip.has(f.href) && !used.has(f.href) && !used.has(f.lines.join("\n")));
    if (best) used.add(best.href).add(best.lines.join("\n"));
    report.push({ deckLine: c.line, title: cfg.title, workflow: id, status: best ? (apply ? "applied" : "found") : "none", candidates: found.length, ...(best && { best: { ...best, score: Math.round(best.score) } }) });
    if (best) picks.push([c, best]);
  }
  for (const [c, best] of apply ? picks.reverse() : []) {
    const { cfg } = c;
    const src = { kind: cfg.kind, file: cfg.file, first: cfg.first, lines: cfg.lines, ...(cfg.mark && { mark: cfg.mark }), ...(cfg.note && { note: cfg.note }), href: cfg.href };
    // Keep the replaced literal's indentation: `i` is its property indent, `o` its closing brace's.
    const i = /\n([ \t]*)\S/.exec(c.text)?.[1] ?? "  ",
      o = /\n([ \t]*)\}$/.exec(c.text)?.[1] ?? "",
      j = `${i}  `,
      k2 = `${j}  `;
    const field = (k, v) => `${j}${k}: ${js(v)},`;
    const text = [
      "{",
      `${i}kind: ${js(best.kind)},`,
      `${i}title: ${js(cfg.title)},`,
      `${i}file: ${js(best.file)},`,
      `${i}outcome: ${js(best.outcome)},`,
      `${i}first: ${best.first},`,
      `${i}lines: [`,
      ...best.lines.map(l => `${j}${js(l)},`),
      `${i}],`,
      `${i}mark: [${best.mark.join(", ")}],`,
      `${i}note: ${js(best.note)},`,
      `${i}href: ${js(best.href)},`,
      `${i}source: {`,
      ...Object.entries(src).flatMap(([k, v]) => (k === "lines" ? [`${j}lines: [`, ...v.map(l => `${k2}${js(l)},`), `${j}],`] : k === "mark" ? [`${j}mark: [${v.join(", ")}],`] : [field(k, v)])),
      `${i}},`,
      `${o}}`,
    ].join("\n");
    splice(c, text);
    if (hasSpec) {
      const row = `${js(cfg.title)}, ${js(cfg.href)}]`;
      if (!spec.includes(row)) throw new Error(`mine --apply: ${SPEC.pathname} has no row ending ${row}; nothing written`);
      spec = spec.replace(row, `${js(cfg.title)}, ${js(best.href)}, ${js(cfg.href)}]`);
    }
  }
  if (apply) {
    await writeDecks();
    if (hasSpec) await writeFile(SPEC, spec);
  }
}

const passed = report.filter(r => ["ok", "unchanged", "repinned", "found", "none", "applied"].includes(r.status)).length;
const skipped = report.filter(r => r.status === "skipped").length;
const failed = report.length - passed - skipped;
if (json) console.log(JSON.stringify(report, null, 2));
else for (const r of report) {
  if (["unverifiable", "invalid-config", "invalid-pin"].includes(r.status)) {
    console.error(`evidence ${mode}: ${r.deckLine}: ${r.note} (${r.status})`);
    continue;
  }
  console.log(`${r.status}: ${r.title} (${r.deckLine})`);
  for (const detail of r.drift || (r.note ? [r.note] : [])) console.log(`  ${detail}`);
}
(json ? console.error : console.log)(`evidence ${mode}: ${passed} passed, ${failed} failed, ${report.length} checked${skipped ? ` (${skipped} skipped)` : ""}`);
if (mode === "check" && !report.length)
  console.error("No Show evidence excerpts found. To check pinned table snapshots, pass --measurement FILE for each snapshot.");
process.exitCode = failed ? 1 : 0;
