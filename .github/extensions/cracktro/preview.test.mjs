import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { deckCanvas } from "./preview.mjs";

class CanvasError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

test("deck panels rehydrate independently and serve only the generated deck", async t => {
  const dir = await mkdtemp(join(tmpdir(), "cracktro-panel-"));
  const panel = deckCanvas(CanvasError, dir);
  const ctx = { instanceId: "one", input: { slide: "feature-statistics" } };
  const other = { instanceId: "two" };
  t.after(async () => {
    await Promise.all([panel.onClose(ctx), panel.onClose(other)]);
    await rm(dir, { recursive: true });
  });
  await assert.rejects(panel.open(ctx), { code: "missing_deck" });
  await writeFile(join(dir, "index.html"), '<script type="module" src="./deck/title.js"></script><script type="module" src="./deck/feature-statistics.js"></script>');
  await writeFile(join(dir, "sim.js"), "// runtime");
  await assert.rejects(panel.open({ ...ctx, input: { slide: "missing" } }), { code: "unknown_slide" });
  const [first, second] = await Promise.all([panel.open(ctx), panel.open({ ...ctx, reason: "rehydrate" })]);
  assert.equal(first.url, second.url);
  assert.equal(new URL(first.url).hash, "#feature-statistics");
  assert.deepEqual(await panel.actions[0].handler(ctx), ["title", "feature-statistics"]);
  assert.equal(await (await fetch(new URL("sim.js", first.url))).text(), "// runtime");
  const { url } = await panel.open(other);
  assert.equal(new URL(url).hash, "#title");
  await panel.onClose(ctx);
  await assert.rejects(fetch(first.url), /fetch failed/);
  assert.equal((await fetch(url)).status, 200);
});
