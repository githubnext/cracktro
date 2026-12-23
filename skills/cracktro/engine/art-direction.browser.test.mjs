import assert from "node:assert/strict";
import test from "node:test";
import { join } from "node:path";
import { open } from "../art-direction/browser.mjs";
import studies from "../art-direction/studies.js";

async function move(page, id, steps = 0) {
  await page.evaluate(async ({ id, steps }) => {
    const deck = CracktroDeck.deck();
    if (id) deck.go(id, { restart: true });
    for (let i = 0; i < Math.abs(steps); i++) if (!deck.step(Math.sign(steps))) throw Error("step refused");
    await deck.whenSettled({ timeout: 8000 });
  }, { id, steps });
}

test("native plan through spatial encoding to exact profile; every hold, Back, direct entry, cleanup and PDF",
  { timeout: 90000 }, async t => {
    const page = await open(t);
    if (!page) return;
    const host = page.locator(".active .art-model");
    const capture = id => page.evaluate(async id => {
      const { final, image } = await CracktroDeck.deck().capture(id, { width: 480, height: 270 });
      return { final, image };
    }, id);
    const cold = await capture("risk-front");
    assert.equal(cold.final, "still");
    assert.ok(cold.image.length > 3000);
    for (const spec of studies) {
      const stages = spec.staging ?? spec.hybrid.phases;
      await move(page, spec.id);
      const pixels = [];
      for (let i = 0; i < stages.length; i++) {
        if (i) await move(page, null, 1);
        assert.equal(await host.getAttribute("data-stage"), stages[i].id);
        const flat = spec.medium === "2d";
        assert.equal(await page.locator(".art-model canvas").count(), flat ? 0 : 1);
        if (!flat) {
          const canvas = host.locator("canvas");
          assert.equal(await canvas.getAttribute("aria-hidden"), "true");
          assert.equal(await canvas.evaluate(c => getComputedStyle(c).pointerEvents), "none");
          assert.equal(await canvas.isVisible(), !spec.hybrid || !stages[i].medium);
          pixels.push(await canvas.evaluate(c => c.toDataURL()));
        }
        if (spec.hybrid && stages[i].medium) {
          const keys = await host.locator(`.${stages[i].id}:visible [data-key]`).evaluateAll(nodes => nodes.map(n => n.dataset.key));
          assert.deepEqual(keys, spec.hybrid.keys.map(k => k.key));
        }
        if (process.env.ART_CAPTURES) await page.screenshot({ path: join(process.env.ART_CAPTURES, `${spec.id}-${i}.png`) });
      }
      if (spec.hybrid) {
        assert.match(await host.locator(".profile").textContent(), /5 m.*4 m limit/);
        assert.notEqual(pixels[1], pixels[2]);
      }
      for (let i = stages.length - 2; i >= 0; i--) {
        await move(page, null, -1);
        assert.equal(await host.getAttribute("data-stage"), stages[i].id);
        if (pixels.length) assert.equal(await host.locator("canvas").evaluate((c, image) => c.toDataURL() === image, pixels[i]), true);
      }
      await move(page, spec.id, stages.length - 1);
      assert.equal(await host.getAttribute("data-stage"), spec.export.stage);
      const shot = await capture(spec.id);
      assert.equal(shot.final, "still");
      if (spec.hybrid) assert.ok(shot.image === cold.image, "cold and warm profile differ");
    }
    await move(page, "loading-bay");
    const canvas = host.locator("canvas");
    await canvas.evaluate(c => new Promise(resolve => {
      c.addEventListener("webglcontextlost", () => resolve(), { once: true });
      c.loss = c.getContext("webgl2").getExtension("WEBGL_lose_context");
      c.loss.loseContext();
    }));
    assert.ok(await host.locator(".art-fallback").isVisible());
    await canvas.evaluate(c => c.loss.restoreContext());
    await page.locator(".active .art-model[data-rendered]").waitFor();
    await move(page, "crowd");
    assert.equal(await page.locator(".art-model canvas").count(), 0);
    await page.keyboard.press("s");
    await page.locator('dialog.cr-shr input[value="pdf"]').check();
    const download = page.waitForEvent("download", { timeout: 30000 });
    await page.getByRole("button", { name: "Download PDF" }).click();
    const stream = await (await download).createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    assert.match(Buffer.concat(chunks).toString("latin1"), /\/Type \/Pages \/Kids \[[^\]]+\] \/Count 4\b/);
    await move(page);
  });

for (const mode of ["disabled", "forced"]) test(`readable native endpoints in both themes: ${mode}`, async t => {
  const page = await open(t, mode);
  if (!page) return;
  for (const scheme of ["dark", "light"]) {
    await page.evaluate(s => CracktroDeck.deck().scheme(s), scheme);
    for (const spec of studies) {
      await move(page, spec.id);
      assert.equal(await page.locator(".active [data-rendered]").count(), 0);
      assert.ok(await page.getByText(spec.accessibility.conclusion, { exact: true }).first().isVisible());
      assert.ok(await page.locator(".active .art-model :is(.profile,.distribution,.art-fallback)").isVisible());
    }
  }
});

test("Q, overlapping graph inputs, camera lock and inspection overlays", async t => {
  const page = await open(t, "moving", true);
  if (!page) return;
  await move(page, "loading-bay");
  for (const kind of ["silhouette", "occluder", "safe-area", "focus"])
    assert.ok(await page.locator(`.active [data-overlay="${kind}"]`).first().isVisible());
  await move(page, "risk-front");
  const eyes = await page.evaluate(async () => {
    const deck = CracktroDeck.deck(), eyes = [];
    const render = Cracktro3D.Renderer.prototype.render;
    Cracktro3D.Renderer.prototype.render = function (frame, snapshot) {
      render.call(this, frame, snapshot);
      const height = this.scene.nodes.get("strip-3").scale[1];
      if (height > .1 && height < 5) eyes.push([...this.camera.position]);
    };
    try {
      deck.step(); deck.step(); deck.step();
      await deck.whenSettled({ timeout: 8000 });
      return eyes;
    } finally { Cracktro3D.Renderer.prototype.render = render; }
  });
  assert.ok(eyes.length > 1);
  assert.ok(eyes.every(x => x.join() === "0,0,10"));
  await page.keyboard.press("q");
  assert.ok(await page.evaluate(() => CracktroDeck.deck().motionState().reduced));
  await move(page, null, -1);
  assert.equal(await page.locator(".active .art-model").getAttribute("data-stage"), "extrude");
});
