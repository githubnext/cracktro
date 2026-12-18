#!/usr/bin/env node
import { isMain } from "./is-main.mjs";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { open, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, LAYOUT, readLayout } from "./build/layout.js";
import { cloudflaredTunnel } from "./room/cloudflared.mjs";
import { ghLookup } from "./room/github.mjs";
import { ANONYMOUS, PRESENTER_PREFIX, startRoom } from "./room/server.mjs";
import { participantAssets } from "./repotown/participant.mjs";
import { arrangeSlides, moveSlides, swapChapterIds } from "./edit/reorder.mjs";
import { slideFiles, syncSlideScripts } from "./scaffold.mjs";
import createDebug from "./debug.mjs";
import { createLiveData, LIVE_PREFIX, liveRepoQueries } from "./live-data.mjs";

const log = createDebug("cracktro:serve");

export const HELP = `Usage: node <skill-dir>/serve.mjs [deck-directory] [options]

Preview a deck on loopback using the nearest .github/cracktro.md layout.

  --dir <directory>    Deck directory (overrides the layout)
  A single positional directory is an alias for --dir.
  --serve <directory>  Preview root (requires a deck directory; default: deck parent)
  --port <number>      Port 0-65535 (default: 4329; 0 chooses an available port)
  --edit               Edit layout in the slide map (G); Save writes the deck sources (see slides.md "Editing")
  --live-repo <owner/name>  Enable the server-side repo-stars query for a public GitHub repository
  --help               Show help without starting a server

Live room (see room.md): phones join from the LAN or a tunnel; the deck stays on loopback.
  --room               Start the participant listener and the presenter room API
  --room-host <addr>   Participant listener address (default: 0.0.0.0; loopback with --cloudflared-tunnel)
  --room-port <number> Participant listener port 0-65535 (default: 4330)
  --room-url <origin>  Public https origin phones open, e.g. a tunnel (default: LAN address)
  --cloudflared-tunnel Start a public HTTPS Quick Tunnel for phones (requires cloudflared on PATH)
  --room-cert <file>   TLS certificate (PEM) for the participant listener
  --room-key <file>    TLS private key (PEM) for the participant listener
  --room-max <number>  Participant cap (default: 500)

Repository games use the pinned Repotown release (see repotown.md).
Standalone play and the game's live GitHub access belong to githubnext/repotown, not this server.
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
const EDIT_CLIENT = "/.cracktro/edit/client.js";
const EDIT_MOVE = "/.cracktro/edit/move";
const EDIT_TAG = `<script defer src="${EDIT_CLIENT}"></script>`;
const LIVE_TAG = `<meta name="cracktro-live-data" content="enabled">`;
const EDIT_MAX = 64 * 1024;
const pagePath = (serve, deck) => relative(serve, deck).split(sep).filter(Boolean).map(encodeURIComponent).join("/");

function normalizeRoomOptions(options) {
  const { cloudflaredTunnel, host, url, cert, key } = options;
  if (cloudflaredTunnel && url !== undefined) throw new Error("--cloudflared-tunnel cannot be used with --room-url");
  if (cloudflaredTunnel && (cert !== undefined || key !== undefined)) {
    throw new Error("--cloudflared-tunnel provides HTTPS; omit --room-cert and --room-key");
  }
  if ((cert === undefined) !== (key === undefined) || Boolean(cert) !== Boolean(key)) {
    throw new Error("--room-cert and --room-key must be used together");
  }
  return { ...options, host: host ?? (cloudflaredTunnel ? "127.0.0.1" : "0.0.0.0") };
}

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: {
      dir: { type: "string" }, serve: { type: "string" }, port: { type: "string" }, help: { type: "boolean" }, edit: { type: "boolean" },
      "live-repo": { type: "string" },
      room: { type: "boolean" }, "room-host": { type: "string" }, "room-port": { type: "string" }, "room-url": { type: "string" },
      "cloudflared-tunnel": { type: "boolean" },
      "room-cert": { type: "string" }, "room-key": { type: "string" }, "room-max": { type: "string" },
    },
  });
  if (values.help) return { help: true };
  if (positionals.length > 1) throw new Error("Expected one positional deck directory at most; use --dir DIR.");
  if (positionals.length && values.dir !== undefined) throw new Error("Deck directory was provided both positionally and with --dir.");
  const dir = values.dir ?? positionals[0];
  if (values.serve !== undefined && dir === undefined) throw new Error("--serve requires --dir or a positional deck directory.");
  const roomFlags = Object.keys(values).filter(k => k.startsWith("room-") || k === "cloudflared-tunnel");
  if (roomFlags.length && !values.room) throw new Error(`--${roomFlags[0]} requires --room`);
  const room = values.room ? normalizeRoomOptions({
    host: values["room-host"],
    ...(values["cloudflared-tunnel"] ? { cloudflaredTunnel: true } : {}),
    port: values["room-port"] === undefined ? 4330 : Number(values["room-port"]),
    url: values["room-url"], cert: values["room-cert"], key: values["room-key"],
    max: values["room-max"] === undefined ? 500 : Number(values["room-max"]),
  }) : undefined;
  const options = { dir, serve: values.serve, port: values.port === undefined ? 4329 : Number(values.port), ...(values.edit ? { edit: true } : {}), ...(values["live-repo"] !== undefined ? { liveRepo: values["live-repo"] } : {}) };
  return room ? { ...options, room } : options;
}

// Like the build layout loader, preview supports deck === serve (a deck at /).
// With `room` (options for room/server.mjs startRoom, with `cert`/`key` as PEM file paths that are read here once),
// also starts the participant listener and serves the presenter
// room API under /.cracktro/room/api/ on this loopback server; the result then includes `room` and `presenter`.
// With `edit`, the slide map posts a complete draft to /.cracktro/edit/move.
export async function startPreview({ cwd = process.cwd(), dir, serve: serveDir, port = 4329, room: roomOptions, edit = false, liveRepo, liveQueries = {}, ...removed } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("--port must be an integer from 0 to 65535");
  if (removed.city || removed.standaloneCity) throw new Error("City modes moved to githubnext/repotown; see repotown.md");
  if (liveRepo !== undefined && Object.hasOwn(liveQueries, "repo-stars")) throw new Error("Specify repo-stars via liveRepo or liveQueries, not both");
  const liveData = createLiveData({ ...(liveRepo === undefined ? {} : liveRepoQueries(liveRepo)), ...liveQueries }, message => console.warn(`serve: ${message}`));
  const liveToken = liveData ? randomBytes(32).toString("base64url") : null;
  const liveAuthorization = liveToken ? Buffer.from(`Bearer ${liveToken}`) : null;
  let live = null;
  if (serveDir !== undefined && dir === undefined) throw new Error("--serve requires --dir");
  let deck, serve, slidesFile;
  if (dir !== undefined) {
    deck = resolve(cwd, dir);
    slidesFile = join(deck, "slides.md");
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
    slidesFile = layout.slides ? resolve(root, layout.slides) : join(deck, "slides.md");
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
  if (edit) log("edit mode: slides %s", slidesFile);

  // One move at a time, so two quick clicks cannot interleave their reads and writes.
  let editing = Promise.resolve();
  const editMove = async (req, res) => {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      throw failure(405, "Only POST is supported");
    }
    // A page on another origin may still reach 127.0.0.1; only the deck's own page may rewrite sources.
    const origin = (req.headers.origin || "").toLowerCase();
    if (![...hosts].some(host => origin === `http://${host}`)) throw failure(403, "Edit requests must come from the preview page");
    if (!/^application\/json\s*(;|$)/i.test(req.headers["content-type"] || "")) throw failure(415, "Edit requests must be application/json");
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > EDIT_MAX) throw failure(413, "Edit request is too large");
      chunks.push(chunk);
    }
    let move;
    try {
      move = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw failure(400, "Edit request is not valid JSON");
    }
    const run = editing.then(async () => {
      const markdown = await readFile(slidesFile, "utf8");
      let next, config, swapped;
      const layout = move && Object.hasOwn(move, "rows");
      if (layout) config = join(deck, "deck.js");
      const source = layout ? await readFile(config, "utf8") : null;
      try {
        if (layout) {
          ({ next, source: swapped } = arrangeSlides(markdown, source, slideFiles(deck, markdown), move));
          if (source === swapped) config = undefined;
        } else next = moveSlides(markdown, move || {});
      } catch (error) {
        throw failure(400, error.message);
      }
      const ids = slideFiles(deck, next);
      if (!ids.length) throw failure(409, "Edit mode needs per-slide deck/<id>.js files loaded by index.html");
      const html = await readFile(index, "utf8");
      let synced;
      try {
        synced = syncSlideScripts(html, ids);
      } catch (error) {
        throw failure(409, error.message);
      }
      // A swap of a band's chapter-start slide keeps the chapter boundary in place: deck.js's chapters trade the two ids.
      if (!layout && move.chapters !== undefined) {
        const [a, b] = Array.isArray(move.chapters) ? move.chapters : [];
        if (typeof a !== "string" || typeof b !== "string") throw failure(400, "chapters must be two slide ids");
        config = join(deck, "deck.js");
        const source = await readFile(config, "utf8");
        swapped = swapChapterIds(source, a, b);
        if (swapped === source) throw failure(409, `deck.js has no bands chapters entry for #${a} or #${b}`);
      }
      await writeFile(slidesFile, next);
      if (synced !== html) await writeFile(index, synced);
      if (config) await writeFile(config, swapped);
      log("edit: saved slide order %o", ids);
    });
    editing = run.catch(() => {});
    await run;
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true }));
  };

  let hosts = new Set();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let file;
    try {
      // DNS rebinding defense: a page on another hostname resolved to 127.0.0.1 still sends its own Host.
      if (!hosts.has((req.headers.host || "").toLowerCase())) throw failure(403, "Host must be a loopback address");
      const target = req.url || "";
      if (target.startsWith(LIVE_PREFIX)) {
        if (!liveData) throw failure(404, "Live data is not enabled");
        if (req.method !== "GET") {
          res.setHeader("Allow", "GET");
          throw failure(405, "Only GET is supported");
        }
        if ((req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin") ||
            (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`)) {
          throw failure(403, "Live data requires a same-origin request");
        }
        const authorization = Buffer.from(req.headers.authorization || "");
        if (authorization.length !== liveAuthorization.length || !timingSafeEqual(authorization, liveAuthorization)) {
          res.setHeader("WWW-Authenticate", 'Bearer realm="cracktro-live"');
          throw failure(401, "Live data requires the authenticated preview link");
        }
        const result = await liveData(target.slice(LIVE_PREFIX.length));
        if (!result) throw failure(404, "Unknown live query");
        res.writeHead(result.status, {
          "Content-Type": TYPES[".json"], "X-Content-Type-Options": "nosniff",
          "Cross-Origin-Resource-Policy": "same-origin",
        });
        res.end(result.body);
        return;
      }
      if (live && (req.url || "").startsWith(PRESENTER_PREFIX)) return await live.room.presenter(req, res);
      if (edit && (req.url || "").split("?")[0] === EDIT_MOVE) return await editMove(req, res);
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.setHeader("Allow", "GET, HEAD");
        throw failure(405, "Only GET and HEAD are supported");
      }
      // Parse the raw target before URL normalization can erase traversal segments.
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
      if (edit && pathname === EDIT_CLIENT) {
        const client = await readFile(new URL("./edit/client.js", import.meta.url));
        res.writeHead(200, { "Content-Type": TYPES[".js"], "Content-Length": client.length });
        res.end(req.method === "HEAD" ? undefined : client);
        return;
      }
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
      let body = await file.readFile();
      if (liveData && path === index) {
        const html = body.toString("utf8");
        const opening = /<head\b[^>]*>/i.exec(html) || /^\s*<!doctype[^>]*>(?:\s*<html\b[^>]*>)?/i.exec(html);
        const at = opening ? opening.index + opening[0].length : 0;
        body = Buffer.from(`${html.slice(0, at)}\n${LIVE_TAG}\n${html.slice(at)}`);
      }
      if (edit && path === index) {
        const html = body.toString("utf8");
        const at = html.search(/<\/body>/i);
        body = Buffer.from(at < 0 ? `${html}\n${EDIT_TAG}\n` : `${html.slice(0, at)}${EDIT_TAG}\n${html.slice(at)}`);
      }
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
  const preview = { server, url, root, ...(liveToken ? { liveUrl: `${url}#live=${liveToken}` } : {}), ...(edit ? { edit: true } : {}) };
  log("listening on 127.0.0.1:%d (requested %d), allowed hosts %s", bound, port, [...hosts].join(" "));
  if (!roomOptions) return preview;
  try {
    const { cert, key, cloudflaredTunnel: quickTunnel, ...rest } = normalizeRoomOptions(roomOptions);
    if (quickTunnel) rest.tunnel = cloudflaredTunnel;
    // The room server never touches the file system, so the TLS key pair and the anonymous mascots are loaded here.
    const tls = cert ? { cert: await readFile(resolve(cwd, cert)), key: await readFile(resolve(cwd, key)) } : null;
    const mascots = Object.fromEntries(await Promise.all(ANONYMOUS.map(async name =>
      [name, await readFile(new URL(`./engine/assets/avatars/${name}.jpg`, import.meta.url))])));
    live = await startRoom({ lookup: ghLookup(), mascots, assets: await participantAssets(), ...rest, tls });
  } catch (error) {
    live?.server.close();
    server.close();
    throw error;
  }
  server.on("upgrade", (req, socket, head) => {
    if (!hosts.has((req.headers.host || "").toLowerCase())) return socket.destroy();
    live.room.upgrade(req, socket, head, true, [`http://${req.headers.host}`]);
  });
  const close = server.close.bind(server);
  server.close = callback => {
    live.server.close();
    server.closeAllConnections();
    return close(callback);
  };
  log("room: participants on %s, allowed hosts %s", live.join, live.hosts.join(" "));
  // The browser removes capabilities from the fragment; they are never sent as request URLs.
  return { ...preview, room: live, presenter: `${url}#room=${live.room.hostToken}${liveToken ? `&live=${liveToken}` : ""}` };
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else {
      if (options.room?.cloudflaredTunnel) {
        // Run the tunnel's exit cleanup even when a signal arrives during startup.
        process.once("SIGINT", () => process.exit(130));
        process.once("SIGTERM", () => process.exit(143));
        process.once("SIGHUP", () => process.exit(129));
      }
      const { server, url, root, room, presenter, edit, liveUrl } = await startPreview(options);
      console.log(`preview: ${url}\nserve: ${root} (loopback only; Cache-Control: no-store)`);
      if (liveUrl && !room) console.log(`live preview (private): ${liveUrl}\n  Open this URL to enable server queries; do not share it.`);
      if (edit) console.log("edit: open the slide map (G), choose Edit layout, then Save");
      if (room) {
        console.log(`presenter: ${presenter}\n  Open this URL to run the room; it carries the presenter token, so do not share it.`);
        console.log(`room: ${room.join} (click the joined count in the deck's top-right corner to show the join QR code and the 6-character join code)`);
        if (room.plaintext) console.warn("room: warning: participant traffic is unencrypted on the network; use --room-cert/--room-key or an https --room-url tunnel");
        room.server.on("error", error => {
          console.error(`room: ${error.message}`);
          process.exitCode = 1;
          server.close();
        });
      }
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
