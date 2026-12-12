import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { Agent, request } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { shellQuote } from "./scaffold.mjs";
import { parseCLI, startPreview } from "./serve.mjs";

const CLI = fileURLToPath(new URL("./serve.mjs", import.meta.url));
const scaffold = fileURLToPath(new URL("./scaffold.mjs", import.meta.url));

test("server help works without a layout or starting a server", () => {
  const result = spawnSync(process.execPath, [CLI, "--help"], { cwd: tmpdir(), encoding: "utf8", timeout: 5000 });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Usage:.*serve\.mjs/);
  for (const option of ["--dir", "--serve", "--port", "--help"]) assert.ok(result.stdout.includes(option));
});

test("server CLI accepts one positional directory as --dir and rejects ambiguous forms", () => {
  assert.deepEqual(parseCLI(["public/talk", "--serve", "public", "--port", "0"]), { dir: "public/talk", serve: "public", port: 0 });
  assert.throws(() => parseCLI(["one", "two"]), /at most; use --dir/);
  assert.throws(() => parseCLI(["public/talk", "--dir", "other"]), /both positionally and with --dir/);
  assert.throws(() => parseCLI(["--serve", "public"]), /requires --dir or a positional/);
  assert.throws(() => parseCLI(["--room", "--room-cert", "c.pem"]), /--room-cert and --room-key must be used together/);
});

test("--city serves a standalone simulation outside any deck layout", async t => {
  const { url } = await preview(t, { ...parseCLI(["--city"]), cwd: tmpdir() });
  assert.match(await (await fetch(url)).text(), /Capture City trace/);
  for (const path of ["play.js", "../../engine/runtime.js", "../../engine/city.js"]) {
    const response = await fetch(new URL(path, url));
    assert.equal(response.status, 200);
    await response.body.cancel();
  }
  for (const flag of ["deck", "--room", "--city-read", "--city-write"]) {
    assert.throws(() => parseCLI(["--city", flag]), /--city cannot be combined/);
  }
});

test("city flags pick read or write mode, are single player only and validate the poll interval", () => {
  assert.deepEqual(parseCLI(["--city-read"]).city, { mode: "read", repo: undefined, interval: 30000 });
  assert.deepEqual(parseCLI(["--city-read", "--city-write", "--city-repo", "octo/city", "--city-interval", "10"]).city, { mode: "write", repo: "octo/city", interval: 10000 });
  assert.equal(parseCLI(["--port", "0"]).city, undefined);
  assert.throws(() => parseCLI(["--city-write", "--room"]), /single player only; drop --room/);
  assert.throws(() => parseCLI(["--city-repo", "octo/city"]), /requires --city-read or --city-write/);
  assert.throws(() => parseCLI(["--city-read", "--city-interval", "1"]), /--city-interval/);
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
  t.after(() => new Promise((resolve, reject) => result.server.close(error => error ? reject(error) : resolve())));
  assert.equal(result.server.address().address, "127.0.0.1");
  return result;
}

function get(url, path, { method = "GET", headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(new URL(url), { path, method, headers }, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(chunks), body: Buffer.concat(chunks).toString() }));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end();
  });
}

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
  const { url } = await preview(t, { cwd });
  const port = new URL(url).port;
  for (const host of [`evil.example:${port}`, "127.0.0.1", `127.0.0.1:${Number(port) + 1}`, `localhost.evil.example:${port}`]) {
    const res = await get(url, "/talk/deck.js", { headers: { Host: host } });
    assert.equal(res.status, 403, host);
    assert.equal(res.headers["cache-control"], "no-store");
    assert.doesNotMatch(res.body, /first/);
  }
  for (const host of [`127.0.0.1:${port}`, `localhost:${port}`, `LOCALHOST:${port}`]) {
    assert.equal((await get(url, "/talk/deck.js", { headers: { Host: host } })).body, "// first", host);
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

test("preview captures the City host at startup for live links and the browser picker", async t => {
  const cwd = fixture(t);
  writeFileSync(join(cwd, "public/talk/index.html"), "<!doctype html><head></head><body>City</body>");
  const env = { GITHUB_SERVER_URL: "https://git.example.org:8443/" };
  const run = async args => args[0] === "api" ? "octocat" : args[0] === "repo" ? '{"nameWithOwner":"octo/city"}' : "[]";
  const { url, city } = await preview(t, { cwd, env, city: { repo: "octo/city", run } });
  env.GH_HOST = "octo.ghe.com";
  await city.poll();
  assert.equal(city.state().url, "https://git.example.org:8443/octo/city");
  const page = await fetch(url);
  const html = await page.text();
  assert.equal(Number(page.headers.get("content-length")), Buffer.byteLength(html));
  assert.match(html, /<meta name="cracktro-city-host" content="https:\/\/git\.example\.org:8443">/);
  const next = await preview(t, { cwd, env });
  assert.match(await (await fetch(next.url)).text(), /content="https:\/\/octo\.ghe\.com"/);
  await assert.rejects(startPreview({ cwd, env: { GITHUB_SERVER_URL: "https://git.example.org/path" } }), /HTTP\(S\) origin/);
});

test("cloud tasks are an explicit presenter capability, never a participant or ordinary write capability", async t => {
  assert.throws(() => parseCLI(["--city-tasks"]), /requires --room/);
  assert.throws(() => parseCLI(["--room", "--city-tasks", "--city-write"]), /single player/);
  const options = parseCLI(["--room", "--room-host", "127.0.0.1", "--room-port", "0", "--city-tasks", "--city-repo", "octo/city"]);
  options.city.run = async args => args[0] === "api" ? "octocat" : args[0] === "repo" ? '{"nameWithOwner":"octo/city"}' : "[]";
  const { url, room, presenter } = await preview(t, { ...options, cwd: fixture(t) });
  const params = new URLSearchParams(new URL(presenter).hash.slice(1));
  assert.equal(params.get("room"), room.room.hostToken);
  assert.equal(params.has("city"), false);
  const base = new URL("/.cracktro/city/api/", url);
  const headers = { authorization: `Bearer ${params.get("room")}`, "content-type": "application/json" };
  const state = await (await fetch(`${base}state`, { headers })).json();
  assert.deepEqual(state.tasks, []);
  assert.equal(state.mode, "read");
  const post = { method: "POST", headers, body: "{}" };
  assert.equal((await fetch(`${base}action`, post)).status, 403);
  assert.equal((await fetch(`${base}task`, { ...post, headers: { ...headers, authorization: "Bearer participant" } })).status, 401);
  assert.equal((await fetch(`${base}task`, { ...post, headers: { ...headers, origin: "https://example.com" } })).status, 403);
});

test("the for-real city API rides the loopback preview behind the token in the printed URL", async t => {
  const cwd = fixture(t);
  const run = async args => {
    if (args[0] === "api") return "octocat";
    if (args[0] === "repo") return JSON.stringify({ nameWithOwner: "octo/city", url: "https://github.com/octo/city", defaultBranchRef: { name: "main" } });
    return "[]";
  };
  await assert.rejects(startPreview({ cwd, port: 0, room: {}, city: { mode: "read", repo: "octo/city", run } }), /single player only/);
  const { url, city, cityUrl } = await preview(t, { cwd, city: { mode: "read", repo: "octo/city", interval: 60000, run } });
  assert.equal(cityUrl, `${url}#city=${city.token}`);
  assert.equal((await get(url, "/.cracktro/city/api/state")).status, 401);
  const res = await get(url, "/.cracktro/city/api/state", { headers: { Authorization: `Bearer ${city.token}` } });
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.body).data.name, "octo/city");
  assert.equal((await get(url, "/.cracktro/city/api/state", { headers: { Host: "evil.example", Authorization: `Bearer ${city.token}` } })).status, 403);
});
