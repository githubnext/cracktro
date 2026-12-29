#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { loadSlides } from "../build/slides.js";
import { extractErrors, rankingURL } from "./rank.mjs";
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
  const url = new URL(rankingURL(values.url));
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) ||
      url.username || url.password) throw new Error("Preview must be an uncredentialed loopback HTTP URL.");
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  return { url, slides: resolve(values.slides), out: resolve(values.out), timeout };
}

export function bootstrap(html, ids, token, timeout) {
  const query = new URLSearchParams({ ids: JSON.stringify(ids), token, timeout: String(timeout) });
  const tags = `<script type="module" src="${PREFIX}/extractor.js"></script>` +
    `<script type="module" src="${PREFIX}/runner.js?${query.toString().replaceAll("&", "&amp;")}"></script>`;
  const body = /<\/body\s*>/i.exec(html);
  const at = body?.index ?? html.length;
  return html.slice(0, at) + tags + html.slice(at);
}

export async function startBridge({ url, slides, out, timeout }, { log = console.log } = {}) {
  const entries = loadSlides(slides);
  const ids = entries.map(slide => slide.id);
  if (!ids.length || ids.some(id => !ID.test(id)) || new Set(ids).size !== ids.length)
    throw new Error("Slide IDs must be nonempty, unique and URL-safe.");
  await mkdir(out, { recursive: true, mode: 0o700 });
  if ((await readdir(out)).length) throw new Error("Output directory must be empty.");
  const token = randomBytes(32).toString("hex");
  const scripts = new Map([
    [`${PREFIX}/extractor.js`, await readFile(new URL("./rank-extract.js", import.meta.url))],
    [`${PREFIX}/runner.js`, await readFile(new URL("./mcp-rank-runner.js", import.meta.url))],
  ]);
  const received = new Set();
  let records;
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
    if (error) rejectDone(error); else resolveDone();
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
      const path = new URL(req.url, origin);
      if (path.origin !== origin) { res.writeHead(400).end("invalid path"); return; }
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
          if (!Array.isArray(next) || next.length !== ids.length || next.some((row, i) => row.id !== ids[i]))
            throw new Error("Extracted slide IDs do not match the canonical order.");
          const errors = extractErrors(next);
          if (errors.length) throw new Error(errors.join("; "));
          records = next;
        }
        if (name.endsWith(".jpg")) {
          const image = decode(body);
          if (!body.startsWith("data:image/jpeg;base64,") || !Buffer.isBuffer(image) ||
              image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8 ||
              image[image.length - 2] !== 0xff || image[image.length - 1] !== 0xd9)
            throw new Error(`Invalid JPEG capture: ${name}`);
        }
        if (name === "capture-result.json") {
          const result = JSON.parse(body);
          if (!Array.isArray(result.saved) || !Array.isArray(result.indeterminate) ||
              result.indeterminate.length || result.saved.length !== ids.length ||
              result.saved.some((id, i) => id !== ids[i] || !received.has(`${id}.jpg`)))
            throw new Error("Capture coverage is incomplete or indeterminate.");
        }
        await writeFile(join(out, name), name.endsWith(".jpg") ? decode(body) : body, { flag: "wx", mode: 0o600 });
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
      const upstream = new URL(path.pathname + path.search, url.origin);
      if (upstream.origin !== url.origin) { res.writeHead(400).end("invalid upstream"); return; }
      const response = await fetch(upstream, { method: req.method, redirect: "manual" });
      if (response.status >= 300 && response.status < 400) throw new Error("Preview redirects are not supported.");
      const contentType = response.headers.get("content-type") || "application/octet-stream";
      const headers = { "content-type": contentType, "cache-control": "no-store" };
      if (req.method === "HEAD") { res.writeHead(response.status, headers).end(); return; }
      let body = Buffer.from(await response.arrayBuffer());
      if (path.pathname === url.pathname && response.ok && contentType.includes("text/html"))
        body = Buffer.from(bootstrap(body.toString("utf8"), ids, token, timeout));
      res.writeHead(response.status, headers).end(body);
    } catch (error) {
      if (!res.headersSent) res.writeHead(500);
      res.end("rank bridge failed");
      finish(error);
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const timer = setTimeout(() => finish(new Error("Timed out waiting for the MCP browser.")),
    timeout * Math.max(1, ids.length) * 2 + 15000);
  const target = new URL(url.pathname + url.search + url.hash, `http://127.0.0.1:${server.address().port}`);
  return { url: target.href, done, server };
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
