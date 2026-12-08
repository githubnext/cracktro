import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { startPreview } from "./serve.mjs";

const CLI = fileURLToPath(new URL("./serve.mjs", import.meta.url));
const scaffold = fileURLToPath(new URL("./scaffold.mjs", import.meta.url));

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

test("scaffold prints a runnable no-cache preview command for a layout-free deck", async t => {
  const cwd = fixture(t);
  rmSync(join(cwd, ".github/cracktro.md"));
  const init = spawnSync("git", ["init", "--quiet"], { cwd, encoding: "utf8" });
  assert.equal(init.status, 0, init.stderr);
  const generated = spawnSync(process.execPath, [scaffold, "--dir", "new deck", "--minimal"], { cwd, encoding: "utf8" });
  assert.equal(generated.status, 0, generated.stderr);
  assert.ok(generated.stdout.includes(`preview: node ${JSON.stringify(CLI)} --dir ${JSON.stringify(join(cwd, "new deck"))}`));
  const child = spawn(process.execPath, [CLI, "--dir", join(cwd, "new deck"), "--port", "0"], { cwd, stdio: ["ignore", "pipe", "pipe"] });
  const exited = once(child, "exit");
  t.after(async () => {
    child.kill();
    await exited;
  });
  let output = "";
  const url = await new Promise((resolve, reject) => {
    child.stdout.on("data", chunk => {
      output += chunk;
      const url = output.match(/preview: (http:\/\/\S+)/)?.[1];
      if (url) resolve(url);
    });
    child.on("error", reject);
    child.on("exit", code => reject(new Error(`serve exited before readiness: ${code}`)));
  });
  const res = await get(url, new URL(url).pathname);
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "no-store");
});
