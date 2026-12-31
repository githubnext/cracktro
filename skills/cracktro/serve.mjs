#!/usr/bin/env node
import { isMain } from "./is-main.mjs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, statSync, watch } from "node:fs";
import { createServer } from "node:http";
import { open, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { findLayoutRoot, findWorkspace, LAYOUT, layoutSource, ONTOLOGY, ontologyFile } from "./build/layout.js";
import { loadOntology, syncOntology } from "./build/ontology.js";
import { loadLocalization } from "./build/localization-files.js";
import { syncLocalization } from "./build/localization.js";
import { loadSlides, readSlidesMarkdown, syncNoScript, writeSlidesMarkdown } from "./build/slides.js";
import { renderLegacyData } from "./build/data.js";
import { checkImages, renderImages } from "./build/images.js";
import { cloudflaredTunnel } from "./room/cloudflared.mjs";
import { ghLookup } from "./room/github.mjs";
import { ANONYMOUS, PRESENTER_PREFIX, startRoom } from "./room/server.mjs";
import { participantAssets } from "./repotown/participant.mjs";
import { organizeDeck, writePlacement } from "./edit/reorder.mjs";
import { loadedSlideIds, slideFiles, syncSlideScripts, syncStorageScope } from "./scaffold.mjs";
import createDebug from "./debug.mjs";
import { createLiveData, LIVE_PREFIX, liveRepoQueries } from "./live-data.mjs";

const log = createDebug("cracktro:serve");

export const HELP = `Usage: node <skill-dir>/serve.mjs [deck-directory] [options]

Preview a deck on loopback using the nearest .github/cracktro.md layout.

  --dir <directory>    Deck directory (overrides the layout)
  A single positional directory is an alias for --dir.
  --root <directory>   Layout root or working directory (default: process.cwd())
  --serve <directory>  Preview root (requires a deck directory; default: layout serve or deck parent)
  --port <number>      Port 0-65535 (default: 4329; 0 chooses an available port)
  --watch              Read-only viewer; reload the open deck when files in it change
  --forwarded-origin <https-origin>  Also accept this exact private proxy host (read-only, deck root only)
  --edit               Organize slides in the slide map; Save updates slides.md and index.html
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
const EDIT_SAVE = "/.cracktro/edit/save";
const EDIT_MODEL = "/.cracktro/edit/organize.mjs";
const EDIT_TAG = `<script type="module" src="${EDIT_CLIENT}"></script>`;
const WATCH_CLIENT = "/.cracktro/watch/client.js";
const WATCH_REVISION = "/.cracktro/watch/revision";
const LIVE_TAG = `<meta name="cracktro-live-data" content="enabled">`;
const EDIT_MAX = 64 * 1024;
const editRevision = (html, markdown) => createHash("sha256").update(html).update("\0").update(markdown).digest("hex");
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
      dir: { type: "string" }, root: { type: "string" }, serve: { type: "string" }, port: { type: "string" }, help: { type: "boolean", short: "h" }, edit: { type: "boolean" },
      watch: { type: "boolean" },
      "live-repo": { type: "string" },
      "forwarded-origin": { type: "string" },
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
  const options = { dir, ...(values.root !== undefined ? { root: values.root } : {}), serve: values.serve, port: values.port === undefined ? 4329 : Number(values.port), ...(values.edit ? { edit: true } : {}), ...(values["live-repo"] !== undefined ? { liveRepo: values["live-repo"] } : {}) };
  if (values.watch) options.watch = true;
  if (values["forwarded-origin"] !== undefined) options.forwardedOrigin = values["forwarded-origin"];
  return room ? { ...options, room } : options;
}

export function resolvePreviewTarget(root = process.cwd()) {
  const target = resolve(root);
  if (!existsSync(target) || !statSync(target).isDirectory()) {
    throw new Error(`preview root is not a directory: ${target}`);
  }
  const layoutRoot = findLayoutRoot(target);
  if (!layoutRoot) {
    return { mode: "deck", target, deck: target, serve: dirname(target), layoutRoot: "" };
  }
  const layout = layoutSource(layoutRoot);
  const layoutDeck = layout.deck ? resolve(layoutRoot, layout.deck) : null;
  const layoutServe = layout.serve ? resolve(layoutRoot, layout.serve) : (layoutDeck ? dirname(layoutDeck) : null);
  const ownsDeck = layoutRoot === target || (layoutDeck !== null && layoutDeck === target);
  if (existsSync(join(target, "index.html")) && !ownsDeck) {
    const serve = layoutServe && inside(layoutServe, target) ? layoutServe : dirname(target);
    return { mode: "deck", target, deck: target, serve, layoutRoot };
  }
  const workspaceRoot = findWorkspace(layoutRoot);
  if (workspaceRoot) {
    return {
      mode: "workspace",
      target,
      layoutRoot,
      workspaceRoot,
      member: relative(workspaceRoot, layoutRoot) || ".",
    };
  }
  return { mode: "layout", target, layoutRoot, deck: layoutDeck, serve: layoutServe };
}

export async function startLocalPreview(root = process.cwd(), { port = 0 } = {}) {
  const target = resolvePreviewTarget(root);
  if (target.mode === "workspace") {
    const { workspace } = await import("./workspace.mjs");
    return workspace(["preview", target.member, "--root", target.workspaceRoot, "--port", String(port)]);
  }
  if (target.mode === "layout") {
    return startPreview({ cwd: target.layoutRoot, port });
  }
  return startPreview({ cwd: target.deck, dir: target.deck, serve: target.serve, port });
}

// Like the build layout loader, preview supports deck === serve (a deck at /).
// With `room` (options for room/server.mjs startRoom, with `cert`/`key` as PEM file paths that are read here once),
// also starts the participant listener and serves the presenter
// room API under /.cracktro/room/api/ on this loopback server; the result then includes `room` and `presenter`.
// With `edit`, the deck page loads the slide-map organizer. Only Save writes deck sources.
export async function startPreview({ cwd = process.cwd(), root: rootDir, dir, serve: serveDir, port = 4329, room: roomOptions, edit = false, watch: watchDeck = false, liveRepo, liveQueries = {}, forwardedOrigin, ...removed } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("--port must be an integer from 0 to 65535");
  if (removed.city || removed.standaloneCity) throw new Error("City modes moved to githubnext/repotown; see repotown.md");
  if (liveRepo !== undefined && Object.hasOwn(liveQueries, "repo-stars")) throw new Error("Specify repo-stars via liveRepo or liveQueries, not both");
  const liveData = createLiveData({ ...(liveRepo === undefined ? {} : liveRepoQueries(liveRepo)), ...liveQueries }, message => console.warn(`serve: ${message}`));
  if (watchDeck && (edit || roomOptions || liveData)) throw new Error("--watch requires a read-only preview without edit, room or live data");
  const liveToken = liveData ? randomBytes(32).toString("base64url") : null;
  const liveAuthorization = liveToken ? Buffer.from(`Bearer ${liveToken}`) : null;
  let live = null;
  if (serveDir !== undefined && dir === undefined) throw new Error("--serve requires --dir");
  const base = rootDir === undefined ? cwd : resolve(cwd, rootDir);
  let deck, serve, slidesFile, snapshot;
  if (dir !== undefined) {
    const target = resolve(base, dir);
    deck = target;
    slidesFile = join(deck, "slides.md");
    serve = serveDir === undefined ? dirname(deck) : resolve(base, serveDir);
    // In-place and nested layout roots declare their own serve root, deck, and slides.
    const nearestLayout = findLayoutRoot(target);
    if (nearestLayout === target) {
      if (serveDir === undefined && findWorkspace(target) && !existsSync(join(target, LAYOUT))) {
        throw new Error("Use workspace.mjs preview [member] to serve the assembled workspace, not its source tree");
      }
      const layout = layoutSource(target);
      if (!existsSync(join(target, "index.html")) && layout.deck) {
        deck = resolve(target, layout.deck);
        slidesFile = layout.slides ? resolve(target, layout.slides) : join(deck, "slides.md");
      } else if (layout.slides && (!layout.deck || resolve(target, layout.deck) === target)) {
        slidesFile = resolve(target, layout.slides);
      }
      if (serveDir === undefined) {
        const layoutServe = layout.serve ? resolve(target, layout.serve) : dirname(deck);
        if (inside(layoutServe, deck)) serve = layoutServe;
      }
      if (layout.deck && resolve(target, layout.deck) === deck) snapshot = ontologyFile(target, layout.ontology);
    } else if (nearestLayout && serveDir === undefined) {
      const layout = layoutSource(nearestLayout);
      const layoutDeck = layout.deck ? resolve(nearestLayout, layout.deck) : null;
      const layoutServe = layout.serve ? resolve(nearestLayout, layout.serve) : (layoutDeck ? dirname(layoutDeck) : null);
      if (layoutServe && inside(layoutServe, deck)) serve = layoutServe;
    }
    log("explicit --dir: deck %s serve %s", deck, serve);
  } else {
    const target = resolvePreviewTarget(base);
    if (target.mode === "deck") {
      if (!target.layoutRoot && !existsSync(join(base, "index.html"))) {
        log("no %s above %s", LAYOUT, base);
        throw new Error(`no ${LAYOUT} above ${base}; follow setup.md or pass --dir DIR`);
      }
      deck = target.deck;
      serve = target.serve;
      slidesFile = join(deck, "slides.md");
      log("explicit deck: deck %s serve %s", deck, serve);
    } else {
      const root = target.layoutRoot;
      const layout = layoutSource(root);
      if (findWorkspace(root) && !existsSync(join(root, LAYOUT))) {
        throw new Error("Use workspace.mjs preview [member] to serve the assembled workspace, not its source tree");
      }
      if (!layout.deck) throw new Error(`${join(root, LAYOUT)} needs a deck in its front matter`);
      deck = resolve(root, layout.deck);
      serve = layout.serve ? resolve(root, layout.serve) : dirname(deck);
      slidesFile = layout.slides ? resolve(root, layout.slides) : join(deck, "slides.md");
      if (deck === root) snapshot = ontologyFile(root, layout.ontology);
      log("layout %s: deck %s serve %s (%s)", join(root, LAYOUT), deck, serve, layout.serve ? "layout serve" : "deck parent");
    }
  }
  if (!inside(serve, deck)) throw new Error(`deck ${deck} is outside preview root ${serve}`);
  let forwardedHost;
  if (forwardedOrigin !== undefined) {
    if (edit || roomOptions || liveData || !dir || serve !== deck)
      throw new Error("--forwarded-origin requires matching --dir and --serve without edit, room or live data");
    const proxy = URL.parse(forwardedOrigin);
    if (!proxy || proxy.protocol !== "https:" || proxy.hostname.includes("*") ||
        ![proxy.origin, `${proxy.origin}/`].includes(forwardedOrigin))
      throw new Error("--forwarded-origin requires an exact HTTPS origin without credentials, path, query or fragment");
    forwardedHost = proxy.host;
  }
  const page = pagePath(serve, deck);
  const root = await realpath(serve);
  if (!(await stat(root)).isDirectory()) throw new Error(`preview root is not a directory: ${serve}`);
  const deckRoot = await realpath(deck);
  if (!inside(root, deckRoot)) throw new Error(`deck symlink escapes preview root: ${deck}`);
  const index = await realpath(join(deck, "index.html"));
  if (!inside(root, index) || !(await stat(index)).isFile()) throw new Error(`deck index must be a regular file inside preview root: ${index}`);
  const storageScope = `preview/${createHash("sha256").update(deckRoot).digest("hex")}`;
  log("validated root %s index %s page /%s", root, index, page);
  if (edit) log("edit mode: slides %s", slidesFile);

  let revision = 0, pending, watchError;
  const watcher = watchDeck ? watch(deckRoot, { recursive: true, persistent: false }, (_event, name) => {
    if (name?.split(sep).some(part => part === ".git" || part === "node_modules")) return;
    clearTimeout(pending);
    pending = setTimeout(() => { revision++; }, 250);
  }) : null;
  watcher?.on("error", error => {
    watchError = error;
    console.error(`serve: automatic reload stopped: ${error.message}`);
  });

  // Serialize saves so tabs cannot interleave their reads and writes.
  let editing = Promise.resolve();
  const editSave = async (req, res) => {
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
    let draft;
    try {
      draft = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw failure(400, "Edit request is not valid JSON");
    }
    const run = editing.then(async () => {
      const html = await readFile(index, "utf8");
      const markdown = readSlidesMarkdown(slidesFile);
      if (draft?.revision !== editRevision(html, markdown)) throw failure(409, "Deck sources changed. Reload the preview before saving.");
      const files = loadedSlideIds(html);
      const existing = new Set(slideFiles(deck, markdown));
      if (!files.length || files.some(id => !existing.has(id))) throw failure(409, "Edit mode needs per-slide deck/<id>.js files loaded by index.html");
      let next, synced;
      try {
        next = organizeDeck(markdown, html, files, draft);
      } catch (error) {
        throw failure(400, error.message);
      }
      try {
        synced = writePlacement(syncSlideScripts(html, next.ids), next.placement);
      } catch (error) {
        throw failure(409, error.message);
      }
      if (next.markdown !== markdown) writeSlidesMarkdown(slidesFile, next.markdown, markdown);
      if (synced !== html) await writeFile(index, synced);
      log("edit: saved organization for %d slide files", next.ids.length);
    });
    editing = run.catch(() => {});
    await run;
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true }));
  };

  let hosts = new Set();
  const rejectedHosts = new Set();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let file;
    try {
      // DNS rebinding defense: a page on another hostname resolved to 127.0.0.1 still sends its own Host.
      const host = (req.headers.host || "").toLowerCase();
      if (!hosts.has(host)) {
        if (!rejectedHosts.has(host) && rejectedHosts.size < 8) {
          rejectedHosts.add(host);
          console.warn(`serve: rejected Host ${JSON.stringify(host)}; for a private port forward restart with --dir DECK --serve DECK --port PORT --forwarded-origin https://<forwarded-host> (setup-discover.md#remote-sandbox-preview)`);
        }
        throw failure(403, "Host is not allowed for this preview. Opened through a port forward? Restart serve.mjs with --forwarded-origin set to this exact https origin (setup-discover.md#remote-sandbox-preview)");
      }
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
      if (!live && req.method === "GET" && target === `${PRESENTER_PREFIX}status`) {
        res.writeHead(200, { "Content-Type": TYPES[".json"] });
        res.end('{"room":false}');
        return;
      }
      if (edit && (req.url || "").split("?")[0] === EDIT_SAVE) return await editSave(req, res);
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
      if (watchDeck && (pathname === WATCH_CLIENT || pathname === WATCH_REVISION)) {
        if (watchError && pathname === WATCH_REVISION) throw failure(503, "Automatic reload is unavailable; reload manually");
        const client = pathname === WATCH_CLIENT;
        const body = client ? await readFile(new URL("./preview-watch.js", import.meta.url)) : Buffer.from(String(revision));
        res.writeHead(200, {
          "Content-Type": TYPES[client ? ".js" : ".txt"],
          "Content-Length": body.length,
          "Cross-Origin-Resource-Policy": "same-origin",
        });
        res.end(req.method === "HEAD" ? undefined : body);
        return;
      }
      if (edit && (pathname === EDIT_CLIENT || pathname === EDIT_MODEL)) {
        const client = await readFile(new URL(pathname === EDIT_CLIENT ? "./edit/client.js" : "./edit/organize.mjs", import.meta.url));
        res.writeHead(200, { "Content-Type": TYPES[".js"], "Content-Length": client.length });
        res.end(req.method === "HEAD" ? undefined : client);
        return;
      }
      const local = `/${page ? `${decodeURIComponent(page)}/` : ""}`;
      const generated = new Map([
        [`${local}captions.js`, ["captions.json", "CracktroCaptions"]],
        [`${local}reading.js`, ["reading.json", "CracktroReading"]],
        [`${local}voice/index.js`, ["voice/index.json", "CracktroVoice"]],
        [`${local}images.js`, ["images.json", "CracktroImages"]],
      ]).get(pathname);
      if (generated && existsSync(join(deckRoot, generated[0]))) {
        const source = await realpath(join(deckRoot, generated[0]));
        if (!inside(deckRoot, source) || !(await stat(source)).isFile())
          throw failure(403, "Data file must be inside the deck");
        const data = JSON.parse(await readFile(source, "utf8"));
        const body = Buffer.from(generated[1] === "CracktroImages"
          ? renderImages(checkImages(deckRoot)) : renderLegacyData(generated[1], data));
        res.writeHead(200, { "Content-Type": TYPES[".js"], "Content-Length": body.length });
        res.end(req.method === "HEAD" ? undefined : body);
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
      if (path.toLowerCase().endsWith(join(sep, ONTOLOGY))) throw failure(404, "Not found");
      if (!info.isFile()) throw failure(404, "Not a regular file");
      const pageRevision = revision;
      file = await open(path, "r");
      info = await file.stat();
      if (!info.isFile()) throw failure(404, "Not a regular file");
      // One snapshot keeps Content-Length and body consistent while an editor rewrites the file.
      let body = await file.readFile();
      if (edit && path === index) {
        const html = body.toString("utf8");
        const markdown = readSlidesMarkdown(slidesFile);
        const tag = `<meta name="cracktro-edit-revision" content="${editRevision(html, markdown)}">\n${EDIT_TAG}\n`;
        const at = html.search(/<\/body>/i);
        body = Buffer.from(at < 0 ? `${html}\n${tag}` : `${html.slice(0, at)}${tag}${html.slice(at)}`);
      }
      if (path === index) {
        const html = syncStorageScope(syncNoScript(body.toString("utf8"), dirname(index)), storageScope);
        const localized = syncLocalization(html, loadLocalization(dirname(index)));
        body = Buffer.from(snapshot ? syncOntology(localized, loadOntology(snapshot, loadSlides(slidesFile))) : localized);
        if (watchDeck) {
          const html = body.toString("utf8");
          const tag = `<script type="module" src="${WATCH_CLIENT}" data-revision="${pageRevision}"></script>`;
          const at = html.search(/<\/body>/i);
          body = Buffer.from(at < 0 ? `${html}\n${tag}` : `${html.slice(0, at)}${tag}\n${html.slice(at)}`);
        }
      }
      if (liveData && path === index) {
        const html = body.toString("utf8");
        const opening = /<head\b[^>]*>/i.exec(html) || /^\s*<!doctype[^>]*>(?:\s*<html\b[^>]*>)?/i.exec(html);
        const at = opening ? opening.index + opening[0].length : 0;
        body = Buffer.from(`${html.slice(0, at)}\n${LIVE_TAG}\n${html.slice(at)}`);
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
  const stopWatching = () => {
    watcher?.close();
    clearTimeout(pending);
  };
  server.once("close", stopWatching);
  await new Promise((resolve, reject) => {
    const failed = error => {
      stopWatching();
      reject(error);
    };
    server.once("error", failed);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", failed);
      resolve();
    });
  });
  const bound = server.address().port;
  hosts = new Set(["127.0.0.1", "localhost"].map(host => `${host}:${bound}`));
  if (forwardedHost) hosts.add(forwardedHost);
  const url = `http://127.0.0.1:${bound}/${page ? `${page}/` : ""}`;
  const preview = { server, url, root, deck, ...(liveToken ? { liveUrl: `${url}#live=${liveToken}` } : {}), ...(edit ? { edit: true } : {}) };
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
      if (edit) console.log("edit: open the slide map (G), choose Organize slides, then Save");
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
