import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { Agent, request } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { shellQuote } from "./scaffold.mjs";
import { parseCLI, resolvePreviewTarget, startLocalPreview, startPreview } from "./serve.mjs";
import { miningScript } from "./live-data.mjs";
import { parseLegacyData } from "./build/data.js";

const CLI = fileURLToPath(new URL("./serve.mjs", import.meta.url));
const scaffold = fileURLToPath(new URL("./scaffold.mjs", import.meta.url));

test("server help works without a layout or starting a server", () => {
  const result = spawnSync(process.execPath, [CLI, "--help"], { cwd: tmpdir(), encoding: "utf8", timeout: 5000 });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Usage:.*serve\.mjs/);
  for (const option of ["--dir", "--root", "--serve", "--port", "--help", "--cloudflared-tunnel"]) assert.ok(result.stdout.includes(option));
});

test("a managed Quick Tunnel requires a room and supplies its own HTTPS origin", () => {
  const flags = ["--room", "--cloudflared-tunnel"];
  assert.throws(() => parseCLI(["--cloudflared-tunnel"]), /--cloudflared-tunnel requires --room/);
  assert.throws(() => parseCLI([...flags, "--room-url", "https://room.example.test"]), /cannot be used with --room-url/);
  assert.throws(() => parseCLI([...flags, "--room-cert", "c.pem", "--room-key", "k.pem"]), /omit --room-cert and --room-key/);
  assert.equal(parseCLI(["--room"]).room.host, "0.0.0.0");
  assert.equal(parseCLI(flags).room.host, "127.0.0.1");
});

test("server CLI accepts one positional directory as --dir and rejects ambiguous forms", () => {
  assert.deepEqual(parseCLI(["public/talk", "--serve", "public", "--port", "0"]), { dir: "public/talk", serve: "public", port: 0 });
  assert.deepEqual(parseCLI(["--root", "sub/deck", "--port", "0"]), { dir: undefined, root: "sub/deck", serve: undefined, port: 0 });
  assert.deepEqual(parseCLI(["talk", "--edit"]), { dir: "talk", serve: undefined, port: 4329, edit: true });
  assert.throws(() => parseCLI(["one", "two"]), /at most; use --dir/);
  assert.throws(() => parseCLI(["public/talk", "--dir", "other"]), /both positionally and with --dir/);
  assert.throws(() => parseCLI(["--serve", "public"]), /requires --dir or a positional/);
  assert.throws(() => parseCLI(["--room", "--room-cert", "c.pem"]), /--room-cert and --room-key must be used together/);
  assert.equal(parseCLI(["--live-repo", "githubnext/cracktro"]).liveRepo, "githubnext/cracktro");
});

test("City CLI and programmatic modes have moved to Repotown", async () => {
  for (const flag of ["--city", "--city-read", "--city-write", "--city-tasks", "--city-repo", "--city-interval"]) {
    assert.throws(() => parseCLI([flag]), /Unknown option/);
  }
  await assert.rejects(startPreview({ city: { mode: "write" } }), /moved to githubnext\/repotown/);
  await assert.rejects(startPreview({ standaloneCity: true }), /moved to githubnext\/repotown/);
});

function fixture(t, deck = "public/talk", serve = "public") {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), "cracktro-preview-")));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, ".github"));
  mkdirSync(join(cwd, deck), { recursive: true });
  writeFileSync(join(cwd, ".github/cracktro.md"), `---\ndeck: ${deck}\nserve: ${serve}\n---\n`);
  writeFileSync(join(cwd, deck, "index.html"), "<h1>Preview</h1>");
  writeFileSync(join(cwd, deck, "deck.js"), "// first");
  return cwd;
}

async function preview(t, options) {
  const result = await startPreview({ ...options, port: 0 });
  t.after(() => {
    if (result.server.listening) return new Promise((resolve, reject) => result.server.close(error => error ? reject(error) : resolve()));
  });
  assert.equal(result.server.address().address, "127.0.0.1");
  return result;
}

function get(url, path, { method = "GET", headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(new URL(url), { path, method, headers }, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(chunks), body: Buffer.concat(chunks).toString() }));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end(body);
  });
}

test("preview derives legacy runtime scripts from JSON sources without creating source scripts", async t => {
  const cwd = fixture(t);
  const dir = join(cwd, "public/talk");
  mkdirSync(join(dir, "voice"));
  const captions = { scripts: { a: ["<script>"] }, reading: {} };
  const voice = { version: 1, slides: { a: ["hash", 1] } };
  writeFileSync(join(dir, "captions.json"), JSON.stringify(captions));
  writeFileSync(join(dir, "voice/index.json"), JSON.stringify(voice));
  const { url } = await preview(t, { cwd });
  const response = await get(url, "/talk/captions.js");
  assert.equal(response.status, 200);
  assert.deepEqual(parseLegacyData(response.body, "CracktroCaptions"), captions);
  assert.doesNotMatch(response.body, /<script>/);
  assert.deepEqual(parseLegacyData((await get(url, "/talk/voice/index.js")).body, "CracktroVoice"), voice);
  assert.equal((await get(url, "/talk/captions.js", { method: "HEAD" })).body, "");
  assert.equal(existsSync(join(dir, "captions.js")), false);
  writeFileSync(join(dir, "captions.json"), "{");
  assert.equal((await get(url, "/talk/captions.js")).status, 500);
});

function liveHeaders(liveUrl) {
  const token = new URLSearchParams(new URL(liveUrl).hash.slice(1)).get("live");
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  return { Authorization: `Bearer ${token}` };
}

test("four concurrent slide previews use distinct ports and serve only their own checkout", async t => {
  const slides = ["intro", "scope", "results", "close"];
  const workers = await Promise.all(slides.map(id => {
    const cwd = fixture(t);
    writeFileSync(join(cwd, "public/talk/index.html"), id);
    return preview(t, { cwd });
  }));
  const urls = workers.map(({ url }) => new URL(url));
  assert.equal(new Set(urls.map(url => url.port)).size, slides.length);
  await Promise.all(urls.map(async (url, i) => {
    const response = await get(url, url.pathname);
    assert.equal(response.status, 200);
    assert.equal(response.body, slides[i]);
  }));
});

test("preview settings identify the local deck, not its URL or current content", async t => {
  const first = fixture(t);
  const second = fixture(t);
  const html = '<!doctype html><html data-cracktro-storage-scope="gallery/old"><body>Preview</body></html>';
  for (const cwd of [first, second]) writeFileSync(join(cwd, "public/talk/index.html"), html);
  const [a, b, root] = await Promise.all([
    preview(t, { cwd: first }),
    preview(t, { cwd: second }),
    preview(t, { cwd: first, dir: "public/talk", serve: "public/talk" }),
  ]);
  async function scope({ url }) {
    const { body } = await get(url, new URL(url).pathname);
    const scopes = [...body.matchAll(/data-cracktro-storage-scope="([^"]+)"/g)].map(match => match[1]);
    assert.equal(scopes.length, 1);
    assert.match(scopes[0], /^preview\/[0-9a-f]{64}$/);
    return scopes[0];
  }
  const original = await scope(a);
  assert.notEqual(await scope(b), original, "identical deck files from different checkouts stay isolated");
  assert.equal(await scope(root), original, "the same deck keeps its identity under a different URL");
  writeFileSync(join(first, "public/talk/index.html"), html.replace("Preview", "Edited"));
  assert.equal(await scope(a), original, "editing a deck preserves its settings");
});

test("the dedicated viewer tracks integrated file changes without affecting the agent preview", async t => {
  const cwd = fixture(t);
  const dir = join(cwd, "public/talk");
  mkdirSync(join(dir, "slides"));
  const { url } = await preview(t, { cwd, ...parseCLI(["--watch"]) });
  const { url: agentUrl, server: agent } = await preview(t, { cwd });
  const endpoint = "/.cracktro/watch/revision";
  const revision = async () => {
    const response = await get(url, endpoint);
    assert.equal(response.status, 200);
    assert.equal(response.headers["cache-control"], "no-store");
    return response.body;
  };
  const original = await revision();
  const tag = `<script type="module" src="/.cracktro/watch/client.js" data-revision="${original}"></script>`;
  assert.ok((await get(url, "/talk/")).body.includes(tag));
  assert.equal((await get(url, "/.cracktro/watch/client.js")).status, 200);
  assert.doesNotMatch((await get(agentUrl, "/talk/")).body, /cracktro\/watch/);
  assert.equal((await get(agentUrl, endpoint)).status, 404);
  await new Promise(resolve => {
    agent.once("close", resolve);
    agent.close();
  });
  writeFileSync(join(dir, "slides/next.js"), "// integrated");
  const deadline = Date.now() + 4000;
  let latest;
  do {
    latest = await revision();
    if (latest !== original) break;
    await delay(50);
  } while (Date.now() < deadline);
  assert.notEqual(latest, original);
  assert.match((await get(url, "/talk/")).body, new RegExp(`data-revision="${latest}"`));
  assert.equal((await get(url, "/talk/slides/next.js")).body, "// integrated");
  await assert.rejects(startPreview({ cwd, watch: true, edit: true }), /read-only/);
});

test("live queries require an authenticated same-origin request and a registered ID", async t => {
  const cwd = fixture(t);
  const path = "/.cracktro/live/repo-stars";
  const disabled = await preview(t, { cwd });
  assert.doesNotMatch((await get(disabled.url, "/talk/")).body, /cracktro-live-data/);
  assert.equal((await get(disabled.url, path)).status, 404);
  await assert.rejects(startPreview({ cwd, liveRepo: "owner/.." }), /owner\/name/);

  let calls = 0;
  const { url, liveUrl } = await preview(t, { cwd, liveQueries: {
    "repo-stars": async ({ signal }) => {
      assert.equal(signal.aborted, false);
      calls++;
      return { repo: "githubnext/cracktro", count: 42 };
    },
  } });
  const headers = liveHeaders(liveUrl);
  const html = (await get(url, "/talk/")).body;
  assert.match(html, /<meta name="cracktro-live-data" content="enabled">/);
  assert.ok(!html.includes(headers.Authorization.slice(7)));
  const unauthorized = await get(url, path);
  assert.equal(unauthorized.status, 401);
  assert.match(unauthorized.headers["www-authenticate"], /^Bearer/);
  assert.equal((await get(url, path, { headers: { Authorization: `Bearer ${"!".repeat(43)}` } })).status, 401);
  assert.equal((await get(url, path, { headers: { ...headers, "Sec-Fetch-Site": "same-site" } })).status, 403);
  assert.equal((await get(url, path, { headers: { ...headers, Origin: "https://example.test" } })).status, 403);
  assert.equal((await get(url, path, { headers, method: "POST" })).status, 405);
  assert.equal((await get(url, `${path}?repo=other`, { headers })).status, 404);
  assert.equal(calls, 0);

  const before = Date.now();
  const result = await get(url, path, { headers });
  assert.equal(result.status, 200);
  assert.equal(result.headers["cache-control"], "no-store");
  assert.equal(result.headers["cross-origin-resource-policy"], "same-origin");
  const payload = JSON.parse(result.body);
  assert.deepEqual(payload.data, { repo: "githubnext/cracktro", count: 42 });
  assert.ok(Date.parse(payload.asOf) >= before && Date.parse(payload.asOf) <= Date.now());
  assert.equal((await get(url, path, { headers })).body, result.body);
  assert.equal((await get(url, path)).status, 401);
  assert.equal(calls, 1);
});

test("overlapping live reads share a query and failures do not expose upstream output", async t => {
  const cwd = fixture(t);
  const path = "/.cracktro/live/metric";
  let calls = 0;
  let started;
  let fail;
  const running = new Promise(resolve => { started = resolve; });
  const result = new Promise((_, reject) => { fail = reject; });
  const { server, url, liveUrl } = await preview(t, { cwd, liveQueries: { metric: () => { calls++; started(); return result; } } });
  const headers = liveHeaders(liveUrl);
  const first = get(url, path, { headers });
  await running;
  const secondArrived = once(server, "request");
  const second = get(url, path, { headers });
  await secondArrived;
  fail(new Error("private upstream response"));
  for (const response of await Promise.all([first, second])) {
    assert.equal(response.status, 503);
    assert.deepEqual(JSON.parse(response.body), { error: "Live query unavailable" });
  }
  assert.equal(calls, 1);
});

test("a registered slide miner runs from its fixed checkout and returns its JSON snapshot", async t => {
  const cwd = fixture(t);
  const script = join(cwd, "mine-runs.mjs");
  writeFileSync(join(cwd, "runs.json"), JSON.stringify([{ status: "success" }, { status: "failure" }, { status: "success" }]));
  writeFileSync(script, `
import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync("runs.json", "utf8"));
console.error("private query progress");
console.log(JSON.stringify({ count: rows.filter(row => row.status === process.argv[2]).length }));
`);
  const { url, liveUrl } = await preview(t, { cwd, liveQueries: {
    "sample-runs": miningScript(pathToFileURL(script), { cwd, args: ["success"] }),
  } });
  const response = await get(url, "/.cracktro/live/sample-runs", { headers: liveHeaders(liveUrl) });
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body).data, { count: 2 });
  assert.doesNotMatch(response.body, /private query progress/);
});

for (const [deck, serve, page] of [
  ["public/talk", "public", "/talk/"],
  ["site/static/talk with spaces", "site/static", "/talk%20with%20spaces/"],
  [".", ".", "/"],
]) {
  test(`preview layout ${deck} under ${serve}: fresh bytes at the same URL`, async t => {
    const cwd = fixture(t, deck, serve);
    const { url } = await preview(t, { cwd: join(cwd, deck) });
    assert.equal(new URL(url).pathname, page);
    const index = await get(url, page);
    assert.equal(index.status, 200);
    assert.equal(index.body, "<h1>Preview</h1>");
    assert.match(index.headers["content-type"], /text\/html/);
    const path = `${page}deck.js`;
    const before = await get(url, path);
    assert.equal(before.body, "// first");
    assert.equal(before.headers["cache-control"], "no-store");
    assert.match(before.headers["content-type"], /javascript/);
    assert.equal(before.headers.etag, undefined);
    assert.equal(before.headers["last-modified"], undefined);
    writeFileSync(join(cwd, deck, "deck.js"), "// second");
    const after = await get(url, path, { headers: { "If-None-Match": "*", "If-Modified-Since": new Date().toUTCString() } });
    assert.equal(after.status, 200);
    assert.equal(after.body, "// second");
    assert.equal(after.headers["cache-control"], "no-store");
    const head = await get(url, path, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.body, "");
    assert.equal(head.headers["content-length"], String(Buffer.byteLength(after.body)));
    assert.equal(head.headers["cache-control"], "no-store");
    const bytes = Buffer.from([0, 127, 128, 255]);
    writeFileSync(join(cwd, deck, "font.woff2"), bytes);
    const font = await get(url, `${page}font.woff2`);
    assert.deepEqual(font.bytes, bytes);
    assert.equal(font.headers["content-type"], "font/woff2");
    if (page !== "/") {
      const redirect = await get(url, `${page.slice(0, -1)}?x=1`);
      assert.equal(redirect.status, 308);
      assert.equal(redirect.headers.location, `${page}?x=1`);
      assert.equal(redirect.headers["cache-control"], "no-store");
    }
  });
}

test("a repository-root preview never serves the ontology authoring snapshot", async t => {
  const cwd = fixture(t, "talk", ".");
  writeFileSync(join(cwd, ".github/cracktro-ontology.json"), "private");
  const { url } = await preview(t, { cwd });
  assert.equal((await get(url, "/.github/cracktro-ontology.json")).status, 404);
});

test("raw malformed and traversal paths cannot leave the preview root", async t => {
  const cwd = fixture(t);
  writeFileSync(join(cwd, "secret.txt"), "PRIVATE");
  const { url } = await preview(t, { cwd });
  for (const [path, status] of [
    ["/../secret.txt", 403], ["/%2e%2e/secret.txt", 403],
    ["/talk/%2e%2e/%2e%2e/secret.txt", 403], ["/talk/..%2f..%2fsecret.txt", 403],
    ["/talk/%5c..%5csecret.txt", 400], ["/C:/secret.txt", 400],
    ["/%", 400], ["/%zz", 400], ["/%c0%af", 400], ["/%00", 400],
    ["//outside/secret.txt", 400], ["http://outside/secret.txt", 400],
    ["/missing.js", 404], ["/", 404],
  ]) {
    const res = await get(url, path);
    assert.equal(res.status, status, path);
    assert.equal(res.headers["cache-control"], "no-store", path);
    assert.doesNotMatch(res.body, /PRIVATE/);
  }
  const method = await get(url, "/talk/deck.js", { method: "POST" });
  assert.equal(method.status, 405);
  assert.equal(method.headers.allow, "GET, HEAD");
  assert.equal(method.headers["cache-control"], "no-store");
});

test("file, directory and index symlinks are confined to the resolved root", async t => {
  const cwd = fixture(t);
  const outside = join(cwd, "public-sibling");
  mkdirSync(outside);
  writeFileSync(join(outside, "secret.txt"), "PRIVATE");
  writeFileSync(join(outside, "index.html"), "PRIVATE");
  try {
    symlinkSync(outside, join(cwd, "public/escape"), "junction");
  } catch (error) {
    if (process.platform !== "win32" || error.code !== "EPERM") throw error;
    t.skip("Windows requires permission to create symlinks");
    return;
  }
  try {
    symlinkSync(join(outside, "secret.txt"), join(cwd, "public/file.txt"));
    mkdirSync(join(cwd, "public/index-escape"));
    symlinkSync(join(outside, "index.html"), join(cwd, "public/index-escape/index.html"));
  } catch (error) {
    if (process.platform !== "win32" || error.code !== "EPERM") throw error;
    t.skip("Windows requires permission to create file symlinks");
    return;
  }
  symlinkSync(join(cwd, "public/talk"), join(cwd, "public/internal"), "junction");
  const { url } = await preview(t, { cwd });
  for (const path of ["/escape/secret.txt", "/escape/", "/file.txt", "/index-escape/"]) {
    const res = await get(url, path);
    assert.equal(res.status, 403, path);
    assert.equal(res.headers["cache-control"], "no-store");
    assert.doesNotMatch(res.body, /PRIVATE/);
  }
  assert.equal((await get(url, "/internal/")).status, 200);
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\ndeck: public/escape\nserve: public\n---\n");
  await assert.rejects(startPreview({ cwd, port: 0 }), /deck symlink escapes/);
});

test("an explicit preview root serves shared files outside the deck's parent", async t => {
  const cwd = fixture(t, "public/nested/talk");
  writeFileSync(join(cwd, "public/shared.js"), "// shared asset");
  const { url } = await preview(t, { cwd, dir: "public/nested/talk", serve: "public" });
  assert.equal(new URL(url).pathname, "/nested/talk/");
  assert.equal((await get(url, "/nested/talk/")).status, 200);
  assert.equal((await get(url, "/shared.js")).body, "// shared asset");
  assert.equal((await get(url, "/.github/cracktro.md")).status, 404);
  await assert.rejects(startPreview({ cwd, dir: "public/nested/talk", serve: ".github", port: 0 }), /outside preview root/);
  const missingDir = spawnSync(process.execPath, [CLI, "--serve", "public"], { cwd, encoding: "utf8" });
  assert.equal(missingDir.status, 1);
  assert.match(missingDir.stderr, /--serve requires --dir/);
});

test("startup reports invalid layouts, missing files, bad ports and occupied ports", async t => {
  const cwd = fixture(t);
  await assert.rejects(startPreview({ cwd, port: -1 }), /--port/);
  const { server } = await preview(t, { cwd });
  await assert.rejects(startPreview({ cwd, port: server.address().port }), /EADDRINUSE/);
  const occupied = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, "--port", String(server.address().port)], { cwd });
    let stderr = "";
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("exit", code => resolve({ code, stderr }));
  });
  assert.equal(occupied.code, 1);
  assert.match(occupied.stderr, /EADDRINUSE.*127\.0\.0\.1/);
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\nserve: public\n---\n");
  await assert.rejects(startPreview({ cwd, port: 0 }), /needs a deck/);
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\ndeck: outside\nserve: public\n---\n");
  await assert.rejects(startPreview({ cwd, port: 0 }), /outside preview root/);
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\ndeck: public/missing\nserve: public\n---\n");
  await assert.rejects(startPreview({ cwd, port: 0 }), /ENOENT.*missing/);
  rmSync(join(cwd, ".github/cracktro.md"));
  const result = spawnSync(process.execPath, [CLI], { cwd, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no .github\/cracktro.md/);
});

test("a file growing during a response cannot corrupt the next keep-alive response", async t => {
  const cwd = fixture(t);
  const big = join(cwd, "public/talk/big.bin");
  writeFileSync(big, Buffer.alloc(8 * 1024 * 1024, 97));
  const { url } = await preview(t, { cwd });
  const agent = new Agent({ keepAlive: true, maxSockets: 1 });
  t.after(() => agent.destroy());
  const fetch = (path, onResponse) => new Promise((resolve, reject) => {
    const req = request(new URL(url), { path, agent }, res => {
      onResponse?.();
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, length: Number(res.headers["content-length"]), body: Buffer.concat(chunks) }));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end();
  });
  const grown = await fetch("/talk/big.bin", () => appendFileSync(big, Buffer.alloc(64 * 1024, 98)));
  assert.equal(grown.status, 200);
  assert.equal(grown.body.length, grown.length);
  const next = await fetch("/talk/deck.js");
  assert.equal(next.status, 200);
  assert.equal(next.body.toString(), "// first");
});

test("requests with a non-loopback Host are refused (DNS rebinding)", async t => {
  const cwd = fixture(t);
  const warnings = [];
  t.mock.method(console, "warn", message => warnings.push(message));
  const { url } = await preview(t, { cwd });
  const port = new URL(url).port;
  for (const host of [`evil.example:${port}`, "127.0.0.1", `127.0.0.1:${Number(port) + 1}`, `localhost.evil.example:${port}`]) {
    const res = await get(url, "/talk/deck.js", { headers: { Host: host } });
    assert.equal(res.status, 403, host);
    assert.equal(res.headers["cache-control"], "no-store");
    assert.doesNotMatch(res.body, /first/);
    assert.match(res.body, /--forwarded-origin .*remote-sandbox-preview/, "403 names the forwarded-origin fix");
    assert.doesNotMatch(res.body, /evil/, "403 never reflects the request Host");
  }
  await get(url, "/talk/deck.js", { headers: { Host: `evil.example:${port}` } });
  assert.equal(warnings.length, 4, "warn once per rejected host");
  assert.match(warnings[0], /rejected Host "evil\.example:\d+".*--forwarded-origin/);
  for (const host of [`127.0.0.1:${port}`, `localhost:${port}`, `LOCALHOST:${port}`]) {
    assert.equal((await get(url, "/talk/deck.js", { headers: { Host: host } })).body, "// first", host);
  }
});

test("private forwarding allows one exact host only for a read-only deck root", async t => {
  const cwd = fixture(t);
  const options = { cwd, ...parseCLI(["public/talk", "--serve", "public/talk", "--forwarded-origin", "https://deck.example.test"]) };
  const { url } = await preview(t, options);
  const headers = { Host: "deck.example.test" };
  assert.equal((await get(url, "/deck.js", { headers })).body, "// first");
  assert.equal((await get(url, "/../secret", { headers })).status, 403);
  assert.equal((await get(url, "/.cracktro/edit/save", { headers, method: "POST" })).status, 405);
  assert.equal((await get(url, "/", { headers: { Host: "deck.example.test.evil" } })).status, 403);
  const watched = await preview(t, { cwd, ...parseCLI(["public/talk", "--watch", "--serve", "public/talk", "--port", "0", "--forwarded-origin", "https://sandbox--4173.region.adcproxy.io"]) });
  assert.equal((await get(watched.url, "/deck.js", { headers: { Host: "sandbox--4173.region.adcproxy.io" } })).body, "// first");
  for (const override of [{ serve: "public" }, { room: {} }, { edit: true }, { liveRepo: "githubnext/cracktro" },
    { forwardedOrigin: "https://*.example.test" }, { forwardedOrigin: "https://deck.example.test/path" }]) {
    await assert.rejects(preview(t, { ...options, ...override }), /--forwarded-origin/);
  }
});

test("scaffold prints a runnable no-cache preview command for a layout-free deck", async t => {
  const cwd = fixture(t);
  rmSync(join(cwd, ".github/cracktro.md"));
  const init = spawnSync("git", ["init", "--quiet"], { cwd, encoding: "utf8" });
  assert.equal(init.status, 0, init.stderr);
  const posix = process.platform !== "win32";
  // Spaces everywhere; on POSIX also every character double quotes would expand or end ($, backticks, ', ").
  const name = posix ? `new deck $HOME \`touch pwned\` $(touch pwned) 'q' "d"` : "new deck";
  const generated = spawnSync(process.execPath, [scaffold, "--dir", name, "--minimal"], { cwd, encoding: "utf8" });
  assert.equal(generated.status, 0, generated.stderr);
  const command = generated.stdout.match(/^preview: (.*?) {2}\(no-store/m)?.[1];
  assert.ok(command, generated.stdout);
  const child = posix
    ? spawn("sh", ["-c", `exec ${command} --port 0`], { cwd, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PATH: `${dirname(process.execPath)}:${process.env.PATH}` } })
    : spawn(process.execPath, [CLI, "--dir", join(cwd, name), "--port", "0"], { cwd, stdio: ["ignore", "pipe", "pipe"] });
  const exited = once(child, "exit");
  t.after(async () => {
    child.kill();
    await exited;
  });
  let output = "";
  let stderr = "";
  child.stderr.on("data", chunk => { stderr += chunk; });
  const url = await new Promise((resolve, reject) => {
    child.stdout.on("data", chunk => {
      output += chunk;
      const url = output.match(/preview: (http:\/\/\S+)/)?.[1];
      if (url) resolve(url);
    });
    child.on("error", reject);
    child.on("exit", code => reject(new Error(`serve exited before readiness: ${code} ${stderr}`)));
  });
  assert.equal(new URL(url).pathname, `/${encodeURIComponent(name)}/`);
  assert.ok(!existsSync(join(cwd, "pwned")), "printed command must not run substitutions");
  const res = await get(url, new URL(url).pathname);
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "no-store");
});

test("shellQuote keeps metacharacters literal for POSIX shells and PowerShell", () => {
  assert.equal(shellQuote("/a/b-c_d.mjs", "linux"), "/a/b-c_d.mjs");
  assert.equal(shellQuote("a b", "linux"), "'a b'");
  assert.equal(shellQuote("it's $x `y`", "linux"), `'it'\\''s $x \`y\`'`);
  assert.equal(shellQuote("C:\\skills\\serve.mjs", "win32"), "C:\\skills\\serve.mjs");
  assert.equal(shellQuote("C:\\my deck's $x", "win32"), "'C:\\my deck''s $x'");
});

test("cloudflared forwards the bound phone port and supplies the join URL, not the presenter URL", {
  skip: process.platform === "win32", timeout: 10_000,
}, async t => {
  const cwd = fixture(t);
  writeFileSync(join(cwd, "cloudflared"), `#!/bin/sh
printf '%s\\n' "$@" > ${shellQuote(join(cwd, "args"))}
echo 'https://wrong.trycloudflare.com.example.test'
echo '|  https://test-room.trycloudflare.com  |' >&2
exec /bin/sleep 30
`, { mode: 0o700 });
  const path = process.env.PATH;
  let live;
  try {
    process.env.PATH = cwd;
    live = await preview(t, { cwd, ...parseCLI(["--room", "--room-port", "0", "--cloudflared-tunnel"]) });
  } finally {
    process.env.PATH = path;
  }
  const { room, presenter, url } = live;
  const target = `http://127.0.0.1:${room.server.address().port}`;
  const args = readFileSync(join(cwd, "args"), "utf8").trim().split("\n");
  assert.equal(args[0], "tunnel");
  assert.equal(args[args.indexOf("--url") + 1], target);
  assert.equal(room.server.address().address, "127.0.0.1");
  assert.equal(room.join, "https://test-room.trycloudflare.com/");
  assert.equal(room.room.state().join.url, `${room.join}#k=${room.room.joinKey()}`);
  assert.equal(presenter, `${url}#room=${room.room.hostToken}`);
  const headers = { Host: new URL(room.join).host, Origin: new URL(room.join).origin };
  assert.equal((await get(target, "/", { headers })).status, 200);
  const joined = await get(target, "/api/join", {
    method: "POST", headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ key: room.room.joinKey(), login: "mona" }),
  });
  assert.equal(joined.status, 200, joined.body);
  assert.equal((await get(target, "/.cracktro/room/api/status", { headers })).status, 404);
  assert.equal((await get(url, "/", { headers })).status, 403);
});

test("the CLI exits on a missing or disconnected cloudflared instead of falling back to LAN", { skip: process.platform === "win32" }, t => {
  const cwd = fixture(t);
  const run = () => spawnSync(process.execPath, [CLI, "--room", "--cloudflared-tunnel", "--room-port", "0", "--port", "0"], {
    cwd, env: { ...process.env, PATH: cwd }, encoding: "utf8", timeout: 5000,
  });
  const missing = run();
  assert.equal(missing.status, 1, missing.stderr);
  assert.match(missing.stderr, /requires cloudflared on PATH/);
  assert.doesNotMatch(missing.stdout, /room:/);

  writeFileSync(join(cwd, "cloudflared"), "#!/bin/sh\necho https://demo.trycloudflare.com\nexit 17\n", { mode: 0o700 });
  const disconnected = run();
  assert.equal(disconnected.status, 1, disconnected.stderr);
  assert.match(disconnected.stdout, /room: https:\/\/demo\.trycloudflare\.com\//);
  assert.match(disconnected.stderr, /cloudflared exited unexpectedly .*code 17/);
});

test("room status reports whether a preview has a live room", async t => {
  const cwd = fixture(t);
  const path = "/.cracktro/room/api/status";
  const disabled = await preview(t, { cwd });
  const status = await get(disabled.url, path);
  assert.equal(status.status, 200);
  assert.match(status.headers["content-type"], /^application\/json/);
  assert.equal(status.headers["cache-control"], "no-store");
  assert.deepEqual(JSON.parse(status.body), { room: false });
  assert.equal((await get(disabled.url, `${path}?other=1`)).status, 404);
  assert.equal((await get(disabled.url, path, { method: "HEAD" })).status, 404);
  assert.equal((await get(disabled.url, path, { method: "POST" })).status, 405);
  assert.equal((await get(disabled.url, "/.cracktro/room/api/state")).status, 404);

  const live = await preview(t, { cwd, room: { host: "127.0.0.1", port: 0 } });
  const liveStatus = await get(live.url, path);
  assert.equal(liveStatus.status, 200);
  assert.deepEqual(JSON.parse(liveStatus.body), { room: true, count: 0 });
  assert.equal((await get(live.url, "/.cracktro/room/api/state")).status, 401);
});

test("rooms serve only the public Repotown participant assets, without a second room", async t => {
  const { url, room } = await preview(t, { cwd: fixture(t), room: { host: "127.0.0.1", port: 0 } });
  for (const file of ["phone.html", "phone.js", "phone.css"]) {
    const response = await fetch(new URL(`/repotown/${file}`, room.join));
    assert.equal(response.status, 200);
    const text = await response.text();
    if (file === "phone.html") assert.match(text, /src="\/repotown\/phone.js"/);
    if (file === "phone.js") {
      assert.match(text, /sessionStorage.getItem\("cracktro.room.token"\)/);
      assert.doesNotMatch(text, new RegExp(room.room.hostToken));
    }
  }
  assert.equal((await fetch(new URL("/repotown/repotown.js", room.join))).status, 404);
  assert.equal((await fetch(new URL("/.cracktro/city/api/state", url))).status, 404);
});

test("edit mode saves a whole staged layout, only for current same-origin JSON posts", async t => {
  const cwd = fixture(t);
  const deck = join(cwd, "public/talk");
  const section = id => `### ${id} {#${id}}\n\n#### Summary\n\nAbout ${id}.\n\n#### Keywords\n\n${id}\n\n#### Captions\n\n- One ${id}.\n- Two ${id}.\n`;
  writeFileSync(join(deck, "slides.md"), `# Slides\n\n${["one", "two", "three"].map(section).join("\n")}`);
  mkdirSync(join(deck, "deck"));
  for (const id of ["one", "two", "three"]) writeFileSync(join(deck, "deck", `${id}.js`), `// ${id}`);
  const tags = ids => ids.map(id => `<script type="module" src="./deck/${id}.js"></script>\n`).join("");
  const index = `<head>\n</head>\n<body>\n${tags(["one", "two", "three"])}<script type="module" src="./deck.js"></script>\n</body>\n`;
  writeFileSync(join(deck, "index.html"), index);
  const plain = await preview(t, { cwd });
  assert.doesNotMatch((await get(plain.url, "/talk/")).body, /cracktro\/edit/);
  assert.equal((await get(plain.url, "/.cracktro/edit/client.js")).status, 404);

  const { url, edit } = await preview(t, { cwd, edit: true });
  assert.equal(edit, true);
  const page = (await get(url, "/talk/")).body;
  assert.match(page, /<script type="module" src="\/\.cracktro\/edit\/client\.js"><\/script>\n<\/body>/);
  assert.match((await get(url, "/.cracktro/edit/client.js")).body, /Organize slides/);
  assert.equal((await get(url, "/.cracktro/edit/organize.mjs")).status, 200);
  const revision = /name="cracktro-edit-revision" content="([^"]+)"/.exec(page)[1];
  const origin = new URL(url).origin;
  const save = (body, headers = { Origin: origin, "Content-Type": "application/json" }) =>
    fetch(new URL("/.cracktro/edit/save", url), { method: "POST", headers, body: JSON.stringify(body) });
  const top = id => ({ id, kids: [] });
  const before = [{ group: "core", slides: ["one", "two", "three"].map(top) }];
  const after = [{ group: "core", slides: [{ id: "one", kids: ["three"] }] }, { group: "new-band-1", slides: [top("two")] }];
  const draft = { revision, before, after };
  assert.equal((await save(draft, { "Content-Type": "application/json" })).status, 403);
  assert.equal((await save(draft, { Origin: "http://evil.example", "Content-Type": "application/json" })).status, 403);
  assert.equal((await save(draft, { Origin: origin, "Content-Type": "text/plain" })).status, 415);
  const unknown = await save({ ...draft, after: [{ group: "core", slides: [top("nope")] }] });
  assert.equal(unknown.status, 400);
  assert.match(await unknown.text(), /Unknown or duplicate slide #nope/);
  assert.equal(readFileSync(join(deck, "index.html"), "utf8"), index);

  assert.equal((await save(draft)).status, 200);
  const slides = readFileSync(join(deck, "slides.md"), "utf8");
  assert.deepEqual([...slides.matchAll(/\{#(\w+)\}/g)].map(m => m[1]), ["one", "three", "two"]);
  const saved = readFileSync(join(deck, "index.html"), "utf8");
  assert.ok(saved.includes(tags(["one", "three", "two"])));
  assert.match(saved, /name="cracktro-slide-placement"/);
  assert.equal((await save(draft)).status, 409);
  assert.equal(readFileSync(join(deck, "index.html"), "utf8"), saved);
});

test("nested layout roots honor layout serve with both --dir and --root", async t => {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), "cracktro-nested-layout-")));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "shared"), { recursive: true });
  mkdirSync(join(cwd, "sub/deck/.github"), { recursive: true });
  writeFileSync(join(cwd, "shared/runtime.js"), "// shared runtime");
  writeFileSync(join(cwd, "sub/deck/.github/cracktro.md"), "---\ndeck: .\nserve: ../..\n---\n");
  writeFileSync(join(cwd, "sub/deck/index.html"), '<script type="module" src="../../shared/runtime.js"></script>\n');
  writeFileSync(join(cwd, "sub/deck/deck.js"), "// nested");

  const viaDir = await preview(t, { cwd, dir: "sub/deck" });
  assert.equal(new URL(viaDir.url).pathname, "/sub/deck/");
  assert.equal((await get(viaDir.url, "/sub/deck/")).status, 200);
  assert.equal((await get(viaDir.url, "/shared/runtime.js")).status, 200);
  assert.equal((await get(viaDir.url, "/shared/runtime.js")).body, "// shared runtime");

  const viaRoot = await preview(t, { cwd, root: "sub/deck" });
  assert.equal(new URL(viaRoot.url).pathname, "/sub/deck/");
  assert.equal((await get(viaRoot.url, "/shared/runtime.js")).status, 200);
});

test("resolvePreviewTarget and startLocalPreview preserve explicit deck directories under an ancestor layout", async t => {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), "cracktro-explicit-deck-")));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, ".github"), { recursive: true });
  mkdirSync(join(cwd, "demo/assets"), { recursive: true });
  mkdirSync(join(cwd, "shared"), { recursive: true });
  mkdirSync(join(cwd, "examples/study"), { recursive: true });
  mkdirSync(join(cwd, "demos/nested/.github"), { recursive: true });
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\ndeck: demo\nserve: .\n---\n");
  writeFileSync(join(cwd, "demo/index.html"), "<!doctype html><title>Ancestor demo</title>");
  writeFileSync(join(cwd, "shared/runtime.js"), "// shared runtime");
  writeFileSync(join(cwd, "examples/study/index.html"), '<!doctype html><title>Study</title><script type="module" src="../../shared/runtime.js"></script>');
  writeFileSync(join(cwd, "demos/nested/.github/cracktro.md"), "---\ndeck: .\nserve: ../..\n---\n");
  writeFileSync(join(cwd, "demos/nested/index.html"), "<!doctype html><title>Nested layout</title>");

  // Explicit standalone deck inside ancestor layout keeps its own deck while inheriting ancestor serve root.
  const studyTarget = resolvePreviewTarget(join(cwd, "examples/study"));
  assert.equal(studyTarget.mode, "deck");
  assert.equal(studyTarget.deck, join(cwd, "examples/study"));
  assert.equal(studyTarget.serve, cwd);

  const studyPreview = await startLocalPreview(join(cwd, "examples/study"));
  t.after(() => new Promise(res => studyPreview.server.close(res)));
  assert.equal(new URL(studyPreview.url).pathname, "/examples/study/");
  assert.match((await get(studyPreview.url, "/examples/study/")).body, /<title>Study<\/title>/);
  assert.equal((await get(studyPreview.url, "/shared/runtime.js")).body, "// shared runtime");

  // startPreview with --root and --dir both serve the standalone deck under the ancestor serve root.
  const viaRoot = await preview(t, { cwd, root: "examples/study" });
  assert.equal(new URL(viaRoot.url).pathname, "/examples/study/");
  assert.equal((await get(viaRoot.url, "/shared/runtime.js")).status, 200);
  const viaDir = await preview(t, { cwd, dir: "examples/study" });
  assert.equal(new URL(viaDir.url).pathname, "/examples/study/");
  assert.equal((await get(viaDir.url, "/shared/runtime.js")).status, 200);

  // Ancestor layout root, its owned deckDir, and subdirectories inside deckDir stay on the layout.
  for (const dir of [cwd, join(cwd, "demo"), join(cwd, "demo/assets")]) {
    const resolved = resolvePreviewTarget(dir);
    assert.equal(resolved.mode, "layout", dir);
    assert.equal(resolved.layoutRoot, cwd);
    assert.equal(resolved.deck, join(cwd, "demo"));
  }

  // Nested .github/cracktro.md layout root resolves to the nested layout.
  const nested = resolvePreviewTarget(join(cwd, "demos/nested"));
  assert.equal(nested.mode, "layout");
  assert.equal(nested.layoutRoot, join(cwd, "demos/nested"));
  assert.equal(nested.serve, cwd);

  // Non-existent --root fails explicitly instead of falling back to an ancestor layout.
  assert.throws(() => resolvePreviewTarget(join(cwd, "examples/missing")), /preview root is not a directory/);

  // Ancestor serve root that does NOT contain the explicit deck falls back to dirname(deck).
  writeFileSync(join(cwd, ".github/cracktro.md"), "---\ndeck: demo\nserve: demo\n---\n");
  const outsideServe = resolvePreviewTarget(join(cwd, "examples/study"));
  assert.equal(outsideServe.mode, "deck");
  assert.equal(outsideServe.deck, join(cwd, "examples/study"));
  assert.equal(outsideServe.serve, join(cwd, "examples"));
});

test("resolvePreviewTarget selects Spatial studies examples instead of the repository tutorial", () => {
  const repoRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));
  const examples = join(repoRoot, "skills/cracktro/cracktro3d/examples");
  const target = resolvePreviewTarget(examples);
  assert.equal(target.mode, "deck");
  assert.equal(target.deck, examples);
  assert.equal(target.serve, repoRoot);

  const rootTarget = resolvePreviewTarget(repoRoot);
  assert.equal(rootTarget.mode, "workspace");
  assert.equal(rootTarget.member, ".");
});

