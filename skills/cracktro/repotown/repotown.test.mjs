import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import api from "../engine/repotown/repotown.js";
import { NETWORK } from "../engine/repotown/modules/catalog.js";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { digest, OUT, RELEASE, verifyArchive } from "./vendor.mjs";
import { engineFiles, optionalModules } from "../scaffold.mjs";

test("the scaffold ships the verified browser modules and worker without a standalone server or phone UI", async () => {
  const manifest = JSON.parse(await readFile(new URL("release.json", OUT), "utf8"));
  assert.equal(manifest.tag, RELEASE.tag);
  assert.equal(manifest.sha256, RELEASE.sha256);
  for (const [file, hash] of Object.entries(manifest.files)) {
    assert.equal(digest(await readFile(new URL(file, OUT))), hash, file);
  }
  assert.equal(api.release.tag, RELEASE.tag);
  assert.equal(typeof api.mount, "function");
  assert.equal(typeof api.hostRoom, "function");
  assert.throws(() => verifyArchive(Buffer.from("not the approved release")), /SHA-256 mismatch/);
  assert.deepEqual(optionalModules("CracktroRepotown.slide({})"), ["repotown", "room"]);
  const files = engineFiles("RepoTown.mount(container)");
  assert.ok(files.includes("repotown/repotown.js"));
  assert.ok(files.includes("repotown/load.js"));
  assert.ok(files.includes("repotown/modules/net/worker.js"));
  assert.ok(files.includes("repotown/fictional.html"));
  assert.ok(!files.some(file => file.startsWith("repotown/phone.") || file === "repotown/room.js"));
  assert.ok(files.includes("room.js"));
  assert.ok(!files.includes("city.js"));
  assert.throws(() => optionalModules("", ["city"]), /unknown optional module/);
});

async function fixture({ released = true } = {}) {
  const mounts = [], scripts = [];
  let closed = 0;
  const element = () => ({
    style: {}, children: [], setAttribute() {}, addEventListener() {},
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren(...children) { this.children = children; },
    remove() {},
  });
  const room = { pipe() {}, state() {}, close() { closed++; } };
  const api = {
    mount(el, options) {
      const mount = { options, el, viewer: {}, destroyed: false, destroy() { this.destroyed = true; } };
      mounts.push(mount);
      return mount;
    },
  };
  const root = {
    CracktroRoom: room,
    document: {
      currentScript: { src: "https://example.test/talk/repotown.js" },
      createElement: element,
      getElementById: id => scripts.find(el => el.id === id),
      head: { appendChild(el) { scripts.push(el); } },
    },
    ...(released ? { RepoTown: api } : {}),
  };
  runInNewContext(await readFile(new URL("../engine/repotown.js", import.meta.url), "utf8"), { globalThis: root, URL });
  return { root, adapter: root.CracktroRepotown, mounts, scripts, api, room, get closed() { return closed; } };
}

test("the editor styles each named network set with its own scaffolded logo and keeps the defaults globe", async () => {
  const f = await fixture();
  const slide = f.adapter.slide({ id: "game", data: {} });
  await slide.enter();
  slide.leave();
  await slide.enter();
  assert.equal(f.scripts.length, 1);
  const css = f.scripts[0].textContent;
  const files = engineFiles("CracktroRepotown.slide({})");
  assert.ok(files.includes("assets/repotown/LICENSE.txt"));
  assert.ok(!engineFiles("").some(file => file.startsWith("assets/repotown/")));
  assert.doesNotMatch(css, /net:defaults/);
  for (const id of Object.keys(NETWORK).filter(id => id !== "defaults")) {
    const file = `assets/repotown/${id}.svg`;
    const rule = css.split("\n").find(line => line.includes(`[data-block="net:${id}"]`));
    assert.ok(rule?.includes(`mask:url("https://example.test/talk/${file}")`), id);
    assert.ok(files.includes(file), file);
  }
  slide.destroy();
});

test("slide lifecycle shares room identity and releases only game resources on leave and re-entry", async () => {
  const f = await fixture();
  const data = { name: "octo/test" };
  const slide = f.adapter.slide({ id: "game", data });
  await Promise.all([slide.enter(), slide.enter()]);
  assert.equal(f.mounts.length, 1);
  assert.equal(f.mounts[0].options.room, f.room);
  assert.equal(f.mounts[0].options.data, data);
  slide.leave();
  assert.equal(f.mounts[0].destroyed, true);
  assert.equal(slide.viewer, null);
  assert.equal(f.closed, 0);
  await slide.enter();
  assert.equal(f.mounts.length, 2);
  slide.destroy();
  assert.equal(f.mounts[1].destroyed, true);
  assert.equal(f.closed, 0);
  assert.throws(() => slide.enter(), /destroyed/);
});

test("late release loading never mounts an inactive slide and reports retryable load failures", async () => {
  const f = await fixture({ released: false });
  const slide = f.adapter.slide({ id: "game", data: {} });
  const pending = slide.enter();
  assert.equal(f.scripts[0].type, "module");
  assert.equal(f.scripts[0].src, "https://example.test/talk/repotown/load.js");
  slide.leave();
  f.root.RepoTown = f.api;
  f.scripts[0].onload();
  await pending;
  assert.equal(f.mounts.length, 0);
  await slide.enter();
  assert.equal(f.mounts.length, 1);
  slide.destroy();

  const failing = await fixture({ released: false });
  const other = failing.adapter.slide({ id: "failed", data: {} });
  const failure = other.enter();
  failing.scripts[0].onerror();
  await failure;
  assert.match(other.error.message, /Could not load Repotown/);
  assert.match(other.el.children[0].textContent, /Repotown unavailable/);
  const retry = other.enter();
  failing.root.RepoTown = failing.api;
  failing.scripts[1].onload();
  await retry;
  assert.equal(other.error, null);
  assert.equal(failing.mounts.length, 1);
  other.destroy();
});
