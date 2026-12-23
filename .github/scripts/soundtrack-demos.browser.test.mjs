import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { gradeSoundtrack } from "../../skills/cracktro/soundtrack-grade.mjs";
import { soundtrackSlides } from "../../skills/cracktro/verify/soundtrack-slides.mjs";
import { launchBrowser, loadPlaywright, soundtrackMeter, walkSlides, withDeckPage } from "../../skills/cracktro/verify/shoot.mjs";

test("gallery soundtracks stay opt-in and follow their slides", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const server = await serve(root);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env, CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());

  async function grade(url, quiet) {
    const { score, slides } = await soundtrackSlides({ browser, url: `${url}?score=1`, score: true, quiet });
    assert.ok(score, url);
    assert.deepEqual(gradeSoundtrack(score, { slides }).failures, []);
    return slides;
  }

  async function speakerButton(page, on = null) {
    const available = on !== null;
    const speaker = page.getByRole("button", { name: available ? "Toggle sound (M)" : "Sound", exact: true });
    await speaker.locator("svg").waitFor({ state: "visible" });
    assert.equal(await speaker.isDisabled(), !available);
    assert.equal(await speaker.getAttribute("aria-pressed"), String(on === true));
    if (!available) assert.equal(await speaker.getAttribute("title"), "scoring not available");
    return speaker;
  }

  await t.test("starter", async t => {
    const site = await mkdtemp(join(tmpdir(), "cracktro-shuttle-"));
    t.after(() => rm(site, { recursive: true, force: true }));
    execFileSync(process.execPath, ["skills/cracktro/scaffold.mjs", "--dir", site, "--title", "Cracktro"], { cwd: root });
    const { server, url } = await startPreview({ dir: site, serve: site, port: 0 });
    t.after(() => server.close());
    await withDeckPage({ url, browser }, async (page, slides) => {
      assert.equal(await page.locator(".cr-score-button").count(), 0);
      assert.deepEqual(await page.evaluate(() => CracktroDeck.deck().soundState()), { available: true, on: true });
      await (await speakerButton(page, true)).click();
      await page.reload();
      await page.waitForFunction(() => window.CracktroDeck?.deck?.());
      await speakerButton(page, false);
      const count = await walkSlides(page, slides, { async visit() {
        assert.deepEqual(await page.evaluate(() => CracktroDeck.deck().soundState()), { available: true, on: false });
      } });
      t.diagnostic(`Silent traversal: ${slides.length} slides, ${count} states`);
      const meter = await soundtrackMeter(page);
      await page.keyboard.press("m");
      await page.waitForFunction(level => level() > -75, meter);
    });
    await grade(url, ["feature-graph", "sound-is-data", "feature-animation-graph", "feature-cracktro3d"]);
    const page = await browser.newPage();
    t.after(() => page.close());
    page.setDefaultTimeout(12000);
    await page.goto(`${url}?score=1#feature-animation-graph`);
    await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
    assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().scoreHasBandMusic), false);
    const button = page.getByRole("button", { name: "Score", exact: true });
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    await speakerButton(page, false);
    const meter = await soundtrackMeter(page);
    await button.click();
    await speakerButton(page, true);
    const quiet = () => page.waitForFunction(level => level() < -100, meter);
    await quiet();
    await page.keyboard.press("ArrowRight");
    await page.waitForURL("**#feature-orbital-loom");
    await page.waitForFunction(level => level(196) > -70 && level(131) > -65 && level(294) < -80, meter);
    await page.waitForFunction(level => level(196) > -70 && level(131) < -80 && level(294) < -80, meter);
    await page.waitForFunction(level => level(196) > -70 && level(131) < -80 && level(294) > -65, meter);
    await page.keyboard.press("ArrowRight");
    await quiet();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await page.evaluate(() => CracktroDeck.deck().go("sound-is-data"));
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(1047) > -75, meter);
  });

  function demo(name, id, listen, quietIds, path = `demos/${name}`) {
    return t.test(name, async t => {
      const url = `http://127.0.0.1:${server.address().port}/${path}/`;
      // Gallery decks always load their score muted; skill examples offer it only at ?score=1.
      const gallery = path.startsWith("demos/");
      await withDeckPage({ url, browser }, async (page, slides) => {
        if (gallery) {
          assert.equal(await page.getByRole("button", { name: "Score", exact: true }).count(), 1);
          await speakerButton(page, false);
        } else {
          await page.keyboard.press("m");
          assert.equal(await page.locator(".cr-score-button").count(), 0);
          await speakerButton(page);
        }
        const count = await walkSlides(page, slides, { async visit() {
          assert.deepEqual(await page.evaluate(() => (({ available, on }) => ({ available, on }))(CracktroDeck.deck().soundState())),
            gallery ? { available: true, on: false } : { available: false, on: false });
        } });
        t.diagnostic(`Silent traversal: ${slides.length} slides, ${count} states`);
      });
      const slides = await grade(url, quietIds);
      const page = await browser.newPage();
      t.after(() => page.close());
      page.setDefaultTimeout(7500);
      await page.goto(`${url}${gallery ? "" : "?score=1"}#${id}`);
      await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
      assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().scoreBlockedBySkin), false);
      const button = page.getByRole("button", { name: "Score", exact: true });
      assert.equal(await button.getAttribute("aria-pressed"), "false");
      const speaker = await speakerButton(page, false);
      const meter = await soundtrackMeter(page);
      assert.equal(await meter.evaluate(level => level()), undefined);
      await speaker.click();
      await speakerButton(page, true);
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      const quiet = () => page.waitForFunction(level => level() < -100, meter);
      const mute = async () => {
        await page.keyboard.press("m");
        assert.equal(await button.getAttribute("aria-pressed"), "false");
        await quiet();
      };
      await listen({ t, page, meter, button, mute, quiet, slides });
    });
  }

  await demo("Spatial studies", "replicas", async ({ page, meter, mute }) => {
    const advance = () => page.keyboard.press("ArrowRight");
    const high = () => page.waitForFunction(level => level(370) > -65 && level(185) < -80, meter);
    const low = () => page.waitForFunction(level => level(185) > -65 && level(370) < -80, meter);
    const panned = (near, far) => page.waitForFunction(({ level, near, far }) =>
      level(370, near) > -65 && level(370, near) > level(370, far) + 6, { level: meter, near, far });
    await page.waitForFunction(level => level(220) > -65 && level(370) < -80, meter);
    await advance();
    await panned("left", "right");
    await advance();
    await panned("right", "left");
    await advance();
    await page.waitForURL("**#backlog");
    await page.getByText("13 waiting", { exact: false }).waitFor();
    await high();
    await advance();
    await page.waitForFunction(level => level(185) > -65 && level(370) > -65, meter);
    await advance();
    await low();
    await advance();
    await page.waitForURL("**#interference");
    await high();
    await low();
    await mute();
  }, [], "skills/cracktro/cracktro3d/examples");

  await demo("Night Shift", "dispatch", async ({ page, meter, button, mute, quiet }) => {
    const check = async loading => {
      const counts = page.locator(".dispatch-counts > div");
      await counts.nth(0).filter({ hasText: `${loading ? 0 : 5} waiting` }).waitFor();
      await counts.nth(1).filter({ hasText: `${loading ? 6 : 0} waiting` }).waitFor();
      await counts.nth(2).getByText("2 shipped").waitFor();
      await page.waitForFunction(({ level, loading }) => {
        const hz = loading ? 131 : 262;
        const pan = level(hz, "right") - level(hz, "left");
        return level(175) > -65 && level(hz) > -65 && level(loading ? 262 : 131) < -80 &&
          (loading ? pan > 6 : pan < -6);
      }, { level: meter, loading });
    };
    await check(false);
    await page.getByRole("button", { name: "Add two sorters" }).click();
    await check(true);
    await mute();
    await button.click();
    await check(true);
    await page.keyboard.press("ArrowLeft");
    await check(false);
    await page.keyboard.press("ArrowRight");
    await check(true);
    await page.keyboard.press("ArrowRight");
    await page.waitForURL("**#takeaway");
    await quiet();
  }, ["bottleneck", "parcel-detail", "flow", "takeaway"], "skills/cracktro/images/examples");

  await demo("Kinetic", "kinetic-agent-execution", async ({ page, meter, button, mute, quiet }) => {
    const advance = async (id, listen) => {
      await page.keyboard.press("ArrowRight");
      if (listen) await listen();
      await page.locator(`.slide.active .kn-lit[data-node="${id}"]`).waitFor();
      if (!listen) {
        await page.waitForFunction(() => CracktroDeck.deck().state().settled);
        await quiet();
      }
    };
    const fifth = (hz, near, far) => page.waitForFunction(({ level, hz, near, far }) =>
      level(hz) > -70 && level(220, near) > -65 && level(220, near) > level(220, far) + 6,
      { level: meter, hz, near, far });
    for (const id of ["start", "read", "search"]) await advance(id);
    await advance("emit", () => fifth(330, "left", "right"));
    await quiet();
    await advance("agent");
    await page.waitForURL("**#kinetic-safe-outputs");
    await advance("detect");
    await advance("safe", () => fifth(147, "right", "left"));
    await mute();
    await button.click();
    await advance("api");
  }, ["kinetic-workflow-yaml", "kinetic-markdown-to-lock", "kinetic-compiler-walkthrough"], "skills/cracktro/kinetic/examples");

  await demo("cyp2d6", "copy-number", async ({ page, meter, mute }) => {
    await page.waitForFunction(level => level(294) > -80 && level(587) < -90, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => CracktroDeck.deck().state().settled && level(587) < -90, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(587) > -80 && level(880) > -80, meter);
    await page.evaluate(() => CracktroDeck.deck().go("alignment"));
    await page.waitForFunction(level => level(147) > -70 && level(880) < -80, meter);
    for (let step = 1; step <= 3; step++) await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(440) > -75 && level(880) > -75, meter);
    await mute();
  });

  await demo("attention", "multi-head", async ({ page, meter, quiet }) => {
    await page.waitForFunction(level => level(110) > -70 && level(165) > -70, meter);
    await page.evaluate(() => CracktroDeck.deck().go("attention"));
    await quiet();
  }, ["attention", "wmt-results", "tradeoffs"]);

  await demo("gan", "balance-the-mix", async ({ page, meter, mute }) => {
    const slider = page.locator(".slide.active .mix-range input");
    await slider.fill("0");
    await page.waitForFunction(level => level(294) > -65 && level(175) < -80, meter);
    await slider.fill("100");
    await page.waitForFunction(level => level(175) > -65 && level(294) < -80, meter);
    await slider.blur();
    await mute();
  }, ["look-at-the-samples", "reported-results", "diagnose-the-generator"]);

  await demo("odyssey", "radio-shadow", async ({ page, meter, mute }) => {
    await page.waitForFunction(level => level(131) > -65 && level(392) > -65, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(131) > -65 && level(392) < -75, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(131) > -65 && level(392) > -65, meter);
    await mute();
  });

  await demo("onnx-webgpu", "chunked-default", async ({ t, page, meter, mute, quiet, slides }) => {
    await page.waitForFunction(level => level(247) > -65 && level(370) < -80, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(247) > -65 && level(370) > -65, meter);
    await page.keyboard.press("ArrowRight");
    await quiet();
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(level => level(247) > -65 && level(370) > -65, meter);
    await mute();

    const preview = await startPreview({ dir: "demos/onnx-webgpu", cwd: root, serve: root, port: 0 });
    t.after(() => preview.server.close());
    assert.ok(!slides.some(s => s.id === "ontology"));
    assert.ok((await grade(preview.url)).some(s => s.id === "ontology" && s.quiet));
  });

  await demo("path-dependence", "urn-lab", async ({ page, meter, button, mute, quiet }) => {
    await page.waitForFunction(level => [147, 220, 262, 349].every(hz => level(hz) > -72) && level(392) < -85, meter);
    const advanceRun = async () => {
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.querySelectorAll(".ul-tick.on").length === 240);
    };
    await advanceRun();
    await page.waitForFunction(level => level(262) > level(147) + 20, meter);
    await advanceRun();
    await page.waitForFunction(level => level(147) > level(262) + 20, meter);
    await advanceRun();
    await page.waitForFunction(level => level(147) > -60 && level(392) < -80, meter);
    await advanceRun();
    await page.waitForFunction(level => level(262) > -65 && level(392) > -74, meter);
    await page.getByRole("button", { name: "strong", exact: true }).click();
    await page.waitForFunction(level => level(147) > level(262) + 20 && level(392) < -80, meter);
    await mute();
    await button.click();
    await page.waitForFunction(level => level(147) > -60, meter);
    await page.keyboard.press("Alt+ArrowRight");
    await quiet();
    await page.evaluate(() => {
      const deck = CracktroDeck.deck();
      deck.go("break-the-path");
      for (let i = 0; i < 4; i++) deck.step(1);
    });
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => [147, 220, 262, 349].every(hz => level(hz) > -78), meter);
    await quiet();
  });

  await demo("self-determination", "support", async ({ page, meter, button, mute, quiet }) => {
    const check = async (name, hz) => {
      assert.equal(await page.getByRole("button", { name, exact: true }).getAttribute("aria-pressed"), "true");
      await page.waitForFunction(({ level, hz }) => level(196) > -65 && level(hz) > -65 &&
        [294, 247, 330].every(f => f === hz || level(f) < level(hz) - 16), { level: meter, hz });
    };
    await check("Autonomy", 294);
    await page.keyboard.press("ArrowRight");
    await check("Competence", 247);
    await page.getByRole("button", { name: "Relatedness", exact: true }).click();
    await check("Relatedness", 330);
    await mute();
    await button.click();
    await check("Relatedness", 330);
    await page.keyboard.press("ArrowRight");
    await quiet();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  }, ["evidence"]);

  await demo("tokengeist", "trace-lab", async ({ page, meter, button, quiet }) => {
    const check = (build, cap) => page.waitForFunction(({ level, build, cap }) => level(330) > -68 &&
      (build ? level(220) > -68 : level(220) < -85) &&
      (cap ? level(494) > -68 : level(494) < -85), { level: meter, build, cap });
    await check(false, false);
    const depth = page.getByRole("combobox", { name: "Depth limit" });
    const cutoff = page.getByRole("combobox", { name: "Relative cutoff" });
    await depth.selectOption("3");
    await check(false, true);
    await depth.selectOption("4");
    await check(true, true);
    await cutoff.selectOption("95");
    await check(true, false);
    await cutoff.selectOption("90");
    await check(true, true);
    await button.click();
    await quiet();
    await page.keyboard.press("m");
    await check(true, true);
    await page.keyboard.press("Alt+ArrowRight");
    await page.waitForURL("**#reported-results");
    await quiet();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  }, ["your-story", "first-idea", "reported-results", "next-step", "atlas-recurse", "atlas-shapes", "atlas-gains", "atlas-cost"]);

  await demo("wanninkhof", "gust-lab", async ({ page, meter, button, mute, quiet }) => {
    const gust = page.getByRole("slider", { name: /Gust size/ });
    const spread = () => page.waitForFunction(level => [147, 220, 330].every(hz => level(hz) > -68), meter);
    await spread();
    await gust.press("Home");
    await page.waitForFunction(level => level(220) > -65 && level(147) < -85 && level(330) < -85, meter);
    await gust.press("End");
    await spread();
    await gust.blur();
    await mute();
    await button.click();
    await spread();
    await page.keyboard.press("ArrowRight");
    await quiet();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await page.keyboard.press("ArrowLeft");
    await spread();
  }, ["radiocarbon", "wind-weight", "fetch", "lakes", "calm-chemistry", "water-properties", "finale"]);
});
