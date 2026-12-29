#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { createServer, request } from "node:http";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { buffer } from "node:stream/consumers";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { loadSlides } from "../build/slides.js";
import { extractErrors, rankingURL } from "./rank-input.mjs";
import { decode, MAX_BODY } from "./receive.mjs";

const PREFIX = "/.well-known/cracktro/mcp-rank";
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HELP = `Usage: node story/mcp-rank.mjs --url <loopback-preview> --slides <slides.md> --out <empty-directory> [--timeout <ms>]

Start a temporary loopback bridge; open the printed URL in a Playwright MCP browser.
It serves reviewed extractor/runner files, saves full-motion records and slide captures,
and exits only after validating their coverage. It does not invoke an MCP tool itself.
Never expose or forward this URL. A running reviewed local preview is required.`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    url: { type: "string" }, slides: { type: "string" }, out: { type: "string" },
    timeout: { type: "string", default: "10000" }, help: { type: "boolean" },
  } });
  if (values.help) return { help: true };
  if (positionals.length || !values.url || !values.slides || !values.out) throw new Error(HELP);
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  return { url: previewURL(values.url), slides: resolve(values.slides), out: resolve(values.out), timeout };
}

function previewURL(value) {
  const url = new URL(rankingURL(value));
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) ||
      url.username || url.password || url.pathname.startsWith("//")) throw new Error("Preview must be an uncredentialed loopback HTTP URL.");
  return url;
}

export function bootstrap(html, ids, token, timeout, { extractOnly, checkHooks } = {}) {
  const query = new URLSearchParams({ ids: JSON.stringify(ids), token, timeout: String(timeout) });
  if (extractOnly) query.set("extractOnly", "1");
  if (checkHooks) query.set("hooks", "1");
  const observer = `<script src="${PREFIX}/errors.js"></script>`;
  const first = /<script\b|<\/head\s*>|<body\b/i.exec(html)?.index ?? 0;
  html = html.slice(0, first) + observer + html.slice(first);
  const tags = `<script type="module" src="${PREFIX}/extractor.js"></script>` +
    `<script type="module" src="${PREFIX}/runner.js?${query.toString().replaceAll("&", "&amp;")}"></script>`;
  const body = /<\/body\s*>/i.exec(html);
  const at = body?.index ?? html.length;
  return html.slice(0, at) + tags + html.slice(at);
}

export async function startBridge({ url, slides, ids, out, timeout, checkHooks = false }, { log = console.log } = {}) {
  url = previewURL(url);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  const entries = slides ? loadSlides(slides) : undefined;
  ids ??= entries?.map(slide => slide.id) ?? [];
  const extractOnly = !out;
  if (extractOnly) ids = [...new Set(ids)];
  if ((!extractOnly && !ids.length) || ids.some(id => typeof id !== "string" || !ID.test(id)) || new Set(ids).size !== ids.length)
    throw new Error("Slide IDs must be nonempty, unique and URL-safe.");
  if (out) {
    await mkdir(out, { recursive: true, mode: 0o700 });
    if ((await readdir(out)).length) throw new Error("Output directory must be empty.");
  }
  const token = randomBytes(32).toString("hex");
  const scripts = new Map([
    [`${PREFIX}/extractor.js`, await readFile(new URL("./rank-extract.js", import.meta.url))],
    [`${PREFIX}/runner.js`, await readFile(new URL("./mcp-rank-runner.js", import.meta.url))],
    [`${PREFIX}/errors.js`, await readFile(new URL("./rank-errors.js", import.meta.url))],
    ["/.well-known/cracktro/verify/step-hooks.js", await readFile(new URL("../verify/step-hooks.js", import.meta.url))],
  ]);
  const received = new Set();
  const upstream = new AbortController();
  let records;
  let browserVersion;
  let finished = false;
  let writing = false;
  let resolveDone;
  let rejectDone;
  const done = new Promise((resolve, reject) => { resolveDone = resolve; rejectDone = reject; });
  const finish = error => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    upstream.abort();
    if (error) rejectDone(error);
    else resolveDone({
      records, browserVersion, url: url.href,
      captures: out ? Object.fromEntries(ids.map(id => [id, join(out, `${id}.jpg`)])) : {},
    });
  };
  const server = createServer(async (req, res) => {
    try {
      const address = server.address();
      const origin = `http://127.0.0.1:${address.port}`;
      if (req.headers.host !== `127.0.0.1:${address.port}` ||
          (req.headers.origin && req.headers.origin !== origin)) {
        res.writeHead(403).end("forbidden origin");
        return;
      }
      if (!req.url.startsWith("/") || req.url.startsWith("//") || req.url.startsWith("/\\")) {
        res.writeHead(400).end("invalid path"); return;
      }
      const path = new URL(req.url, origin);
      if (path.origin !== origin || path.pathname.startsWith("//")) { res.writeHead(400).end("invalid path"); return; }
      if (req.method === "POST") {
        if (req.headers.origin !== origin || writing) {
          res.writeHead(403).end("forbidden request"); return;
        }
        const base = `${PREFIX}/${token}/`;
        const name = path.pathname.startsWith(base) ? path.pathname.slice(base.length) : "";
        const allowed = new Set(["records.json", "capture-result.json", "error.json", ...ids.map(id => `${id}.jpg`)]);
        if (!allowed.has(name) || received.has(name) || finished ||
            (name === "records.json" && received.size) ||
            (name !== "records.json" && name !== "error.json" && !records)) {
          res.writeHead(400).end("invalid evidence"); return;
        }
        writing = true;
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > MAX_BODY) throw new Error("Evidence exceeds the receiver size limit.");
          chunks.push(chunk);
        }
        const body = Buffer.concat(chunks).toString("utf8");
        if (name === "error.json") {
          const error = JSON.parse(body);
          res.end("error received");
          finish(new Error(error.message || "Browser extraction failed."));
          return;
        }
        if (name === "records.json") {
          const next = JSON.parse(body);
          if (!Array.isArray(next) || !next.length || next.some(row => typeof row?.id !== "string" || !ID.test(row.id)) ||
              new Set(next.map(row => row.id)).size !== next.length ||
              (ids.length && (next.length !== ids.length || next.some((row, i) => extractOnly ? !ids.includes(row.id) : row.id !== ids[i]))))
            throw new Error("Extracted slide IDs do not match the canonical order.");
          const errors = extractErrors(next);
          if (errors.length) throw new Error(errors.join("; "));
          records = next;
          browserVersion = req.headers["x-rank-browser"];
          if (extractOnly) {
            res.end("received");
            finish();
            return;
          }
        }
        const contents = name.endsWith(".jpg") ? decode(body) : body;
        if (name.endsWith(".jpg")) {
          if (!body.startsWith("data:image/jpeg;base64,") || !Buffer.isBuffer(contents) ||
              contents.length < 4 || contents[0] !== 0xff || contents[1] !== 0xd8 ||
              contents.at(-2) !== 0xff || contents.at(-1) !== 0xd9)
            throw new Error(`Invalid JPEG capture: ${name}`);
        }
        if (name === "capture-result.json") {
          const result = JSON.parse(body);
          if (!Array.isArray(result.saved) || !Array.isArray(result.indeterminate) ||
              result.indeterminate.length || result.saved.length !== ids.length ||
              result.saved.some((id, i) => id !== ids[i] || !received.has(`${id}.jpg`)))
            throw new Error("Capture coverage is incomplete or indeterminate.");
        }
        await writeFile(join(out, name), contents, { flag: "wx", mode: 0o600 });
        received.add(name);
        writing = false;
        res.end("saved");
        if (name === "capture-result.json") {
          const errors = extractErrors(records, entries);
          if (errors.length) finish(new Error(errors.join("; ")));
          else {
            log(`Saved ${ids.length} records and captures to ${out}`);
            finish();
          }
        }
        return;
      }
      if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end("method not allowed"); return; }
      if (scripts.has(path.pathname)) {
        res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" });
        res.end(req.method === "HEAD" ? undefined : scripts.get(path.pathname));
        return;
      }
      // Only the configured preview selects the connection. Never resolve a request target as a URL.
      const response = await new Promise((resolve, reject) => {
        const proxy = request(url.origin, {
          method: req.method, path: path.pathname + path.search, signal: upstream.signal,
        }, resolve);
        res.once("close", () => { if (!res.writableFinished) proxy.destroy(); });
        proxy.on("error", reject).end();
      });
      const { statusCode } = response;
      if (statusCode >= 300 && statusCode < 400) {
        response.destroy();
        throw new Error("Preview redirects are not supported.");
      }
      const contentType = response.headers["content-type"] || "application/octet-stream";
      const headers = { "content-type": contentType, "cache-control": "no-store" };
      let body = await buffer(response);
      if (req.method === "HEAD") { res.writeHead(statusCode, headers).end(); return; }
      if (path.pathname === url.pathname) {
        if (statusCode < 200 || statusCode >= 300 || !contentType.includes("text/html"))
          throw new Error(`Preview returned HTTP ${statusCode} (${contentType}).`);
        body = Buffer.from(bootstrap(body.toString("utf8"), ids, token, timeout, { extractOnly, checkHooks }));
      }
      res.writeHead(statusCode, headers).end(body);
    } catch (error) {
      // A browser can cancel an asset without abandoning the evidence upload.
      if (res.destroyed && req.method !== "POST") return;
      if (!res.headersSent) res.writeHead(500);
      res.end("rank bridge failed");
      finish(error);
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const timer = setTimeout(() => finish(new Error("Timed out waiting for the Rank browser.")),
    Math.min(2_147_483_647, 60_000 + (ids.length ? timeout * ids.length * (extractOnly ? 1 : 2) : 600_000)));
  const target = new URL(url.pathname + url.search + url.hash, `http://127.0.0.1:${server.address().port}`);
  return { url: target.href, done, server, close: () => finish(new Error("Rank browser closed before extraction completed.")) };
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else {
      const bridge = await startBridge(options);
      console.log(`Open in Playwright MCP: ${bridge.url}`);
      await bridge.done;
    }
  } catch (error) {
    console.error(`mcp-rank: ${error.message}`);
    process.exitCode = 1;
  }
}
