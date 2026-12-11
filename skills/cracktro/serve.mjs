#!/usr/bin/env node
import { isMain } from "./is-main.mjs";
import { createServer } from "node:http";
import { open, readFile, realpath, stat } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, LAYOUT, readLayout } from "./build/layout.js";
import createDebug from "./debug.mjs";

const log = createDebug("cracktro:serve");

export const HELP = `Usage: node <skill-dir>/serve.mjs [deck-directory] [options]

Preview a deck on loopback using the nearest .github/cracktro.md layout.

  --dir <directory>    Deck directory (overrides the layout)
  A single positional directory is an alias for --dir.
  --serve <directory>  Preview root (requires a deck directory; default: deck parent)
  --port <number>      Port 0-65535 (default: 4329; 0 chooses an available port)
  --help               Show help without starting a server
`;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".webm": "audio/webm",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".mp4": "video/mp4",
  ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8",
};
const inside = (root, path) => {
  const rel = relative(root, path);
  return !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`);
};
const failure = (status, message) => Object.assign(new Error(message), { status });
const pagePath = (serve, deck) => relative(serve, deck).split(sep).filter(Boolean).map(encodeURIComponent).join("/");

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { dir: { type: "string" }, serve: { type: "string" }, port: { type: "string" }, help: { type: "boolean" } },
  });
  if (values.help) return { help: true };
  if (positionals.length > 1) throw new Error("Expected one positional deck directory at most; use --dir DIR.");
  if (positionals.length && values.dir !== undefined) throw new Error("Deck directory was provided both positionally and with --dir.");
  const dir = values.dir ?? positionals[0];
  if (values.serve !== undefined && dir === undefined) throw new Error("--serve requires --dir or a positional deck directory.");
  return { dir, serve: values.serve, port: values.port === undefined ? 4329 : Number(values.port) };
}

// Unlike the build layout loader, preview also supports deck === serve (a deck at /).
export async function startPreview({ cwd = process.cwd(), dir, serve: serveDir, port = 4329 } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("--port must be an integer from 0 to 65535");
  if (serveDir !== undefined && dir === undefined) throw new Error("--serve requires --dir");
  let deck, serve;
  if (dir !== undefined) {
    deck = resolve(cwd, dir);
    serve = serveDir === undefined ? dirname(deck) : resolve(cwd, serveDir);
    log("explicit --dir: deck %s serve %s", deck, serve);
  } else {
    const root = findLayoutRoot(cwd);
    if (!root) {
      log("no %s above %s", LAYOUT, cwd);
      throw new Error(`no ${LAYOUT} above ${cwd}; follow setup.md or pass --dir DIR`);
    }
    const layout = readLayout(await readFile(join(root, LAYOUT), "utf8"));
    if (!layout.deck) throw new Error(`${join(root, LAYOUT)} needs a deck in its front matter`);
    deck = resolve(root, layout.deck);
    serve = layout.serve ? resolve(root, layout.serve) : dirname(deck);
    log("layout %s: deck %s serve %s (%s)", join(root, LAYOUT), deck, serve, layout.serve ? "layout serve" : "deck parent");
  }
  if (!inside(serve, deck)) throw new Error(`deck ${deck} is outside preview root ${serve}`);
  const page = pagePath(serve, deck);
  const root = await realpath(serve);
  if (!(await stat(root)).isDirectory()) throw new Error(`preview root is not a directory: ${serve}`);
  if (!inside(root, await realpath(deck))) throw new Error(`deck symlink escapes preview root: ${deck}`);
  const index = await realpath(join(deck, "index.html"));
  if (!inside(root, index) || !(await stat(index)).isFile()) throw new Error(`deck index must be a regular file inside preview root: ${index}`);
  log("validated root %s index %s page /%s", root, index, page);

  let hosts = new Set();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let file;
    try {
      // DNS rebinding defense: a page on another hostname resolved to 127.0.0.1 still sends its own Host.
      if (!hosts.has((req.headers.host || "").toLowerCase())) throw failure(403, "Host must be a loopback address");
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.setHeader("Allow", "GET, HEAD");
        throw failure(405, "Only GET and HEAD are supported");
      }
      // Parse the raw target before URL normalization can erase traversal segments.
      const target = req.url || "";
      let pathname;
      try {
        pathname = decodeURIComponent(target.split("?")[0]);
      } catch {
        throw failure(400, "Malformed URL encoding");
      }
      if (!pathname.startsWith("/") || pathname.startsWith("//") || /[\\:\x00-\x1f\x7f#]/.test(pathname)) {
        throw failure(400, "Invalid request path");
      }
      if (pathname.split("/").includes("..")) throw failure(403, "Path is outside preview root");
      let path = resolve(root, `.${pathname}`);
      let rel = relative(root, path);
      if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`)) throw failure(403, "Path is outside preview root");
      path = await realpath(path);
      rel = relative(root, path);
      if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`)) throw failure(403, "Symlink escapes preview root");
      let info = await stat(path);
      if (info.isDirectory()) {
        if (!pathname.endsWith("/")) {
          log("%s %s: directory without trailing slash, redirect 308", req.method, pathname);
          res.writeHead(308, { Location: `${pathname.split("/").map(encodeURIComponent).join("/")}/${target.includes("?") ? `?${target.split("?").slice(1).join("?")}` : ""}` });
          res.end();
          return;
        }
        path = await realpath(join(path, "index.html"));
        if (!inside(root, path)) throw failure(403, "Index symlink escapes preview root");
        info = await stat(path);
      }
      if (!info.isFile()) throw failure(404, "Not a regular file");
      file = await open(path, "r");
      info = await file.stat();
      if (!info.isFile()) throw failure(404, "Not a regular file");
      // One snapshot keeps Content-Length and body consistent while an editor rewrites the file.
      const body = await file.readFile();
      log("%s %s -> %s (%d bytes)", req.method, pathname, path, body.length);
      res.writeHead(200, {
        "Content-Type": TYPES[extname(path).toLowerCase()] || "application/octet-stream",
        "Content-Length": body.length,
      });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch (error) {
      const status = error.status || ({ ENOENT: 404, ENOTDIR: 404, EACCES: 403, EPERM: 403, ELOOP: 403 }[error.code]) || 500;
      log("%s %s: %d %s%s", req.method, req.url, status, error.code ? `${error.code}: ` : "", error.message);
      if (status === 500) console.error(`serve: ${req.method} ${req.url}: ${error.message}`);
      if (!res.headersSent) {
        res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`${status}: ${status === 500 ? "Could not read preview file; see server output" : error.status ? error.message : status === 404 ? "Preview file not found" : "Preview file is not accessible"}\n`);
      } else if (!res.writableEnded) res.destroy(error);
    } finally {
      if (file) await file.close();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  const bound = server.address().port;
  hosts = new Set(["127.0.0.1", "localhost"].map(host => `${host}:${bound}`));
  const url = `http://127.0.0.1:${bound}/${page ? `${page}/` : ""}`;
  log("listening on 127.0.0.1:%d (requested %d), allowed hosts %s", bound, port, [...hosts].join(" "));
  return { server, url, root };
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else {
      const { server, url, root } = await startPreview(options);
      console.log(`preview: ${url}\nserve: ${root} (loopback only; Cache-Control: no-store)`);
      server.on("error", error => {
        console.error(`serve: ${error.message}`);
        process.exitCode = 1;
        server.close();
      });
    }
  } catch (error) {
    console.error(`serve: ${error.message}`);
    process.exitCode = 1;
  }
}
