import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { serve, TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { compileSoundtrack, soundtrackPlan } from "../../skills/cracktro/engine/soundtrack.js";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { gradeSoundtrack } from "../../skills/cracktro/soundtrack-grade.mjs";
import { soundtrackSlides } from "../../skills/cracktro/verify/soundtrack-slides.mjs";
import { launchBrowser, loadPlaywright, soundtrackMeter, walkSlides, withDeckPage } from "../../skills/cracktro/verify/shoot.mjs";
import { demoOptions } from "./soundtrack-demos.mjs";

test("gallery soundtracks start on interaction and follow their slides", async t => {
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

  async function grade(url, quiet, { bassOnly = false } = {}) {
    const { score, slides } = await soundtrackSlides({ browser, url, score: true, quiet });
    assert.ok(score, url);
    assert.deepEqual(gradeSoundtrack(score, { slides }).failures, []);
    const layers = compileSoundtrack(score);
    for (const slide of slides) {
      const motifs = layers(slide).filter(layer => layer.lines.length);
      if (!motifs.length) continue;
      const plan = soundtrackPlan(score, slide, { seconds: 60 });
      for (const { id } of motifs)
        assert.ok(plan.some(event => event.layer === id && event.at <= 2), `#${slide.id} ${id} misses the opening two seconds`);
      if (bassOnly) continue;
      const lead = leadNotes(score, slide, plan);
      assert.equal(lead[0]?.at, 0, `#${slide.id} must start its melody on the first beat`);
      assert.ok(new Set(lead.filter(note => note.at <= 4).flatMap(note => note.notes)).size >= 3, `#${slide.id} needs three pitches by four seconds`);
      const times = [...lead.map(note => note.at), 60];
      for (let i = 1; i < times.length; i++)
        assert.ok(times[i] - times[i - 1] <= 4.001, `#${slide.id} melody stalls at ${times[i - 1]}s`);
    }
    return slides;
  }

  function leadNotes(score, slide, plan) {
    const leads = compileSoundtrack(score)(slide).filter(layer => ["chip", "bloom"].includes(layer.instrument));
    return plan.filter(event => leads.some(layer => layer.id === event.layer));
  }

  async function speakerButton(page, on) {
    const speaker = page.getByRole("button", { name: "Toggle sound (M)", exact: true });
    await speaker.locator("svg").waitFor({ state: "visible" });
    assert.equal(await speaker.isEnabled(), true);
    assert.equal(await speaker.getAttribute("aria-pressed"), String(on));
    return speaker;
  }

  async function melody(t, page, slide, meter) {
    const score = await page.evaluate(() => CracktroDeck.deck().soundState().score);
    const notes = leadNotes(score, slide, soundtrackPlan(score, slide, { seconds: 5 }));
    const pitches = [...new Set(notes.flatMap(event => event.notes))];
    assert.ok(pitches.length >= 3, `#${slide.id} needs a melodic phrase, not just a sustained chord`);
    const floor = -42;
    const levels = await meter.evaluate(async (level, { pitches, floor }) => {
      const peaks = pitches.map(() => -Infinity);
      const start = performance.now();
      let first;
      while (performance.now() - start < 5000) {
        for (const [i, pitch] of pitches.entries()) {
          const db = level(440 * 2 ** ((pitch - 69) / 12));
          if (db !== undefined) peaks[i] = Math.max(peaks[i], db);
        }
        if (peaks.some(db => db > floor)) first ??= performance.now() - start;
        if (peaks.filter(db => db > floor).length >= 3) break;
        await new Promise(resolve => setTimeout(resolve, 40));
      }
      return { peaks, first };
    }, { pitches, floor });
    const audible = pitches.filter((_, i) => levels.peaks[i] > floor);
    t.diagnostic(`#${slide.id} melody: first pitch at ${Math.round(levels.first)} ms; ${audible.length} distinct pitches above ${floor} dB`);
    assert.ok(levels.first < 1000, "the melody must reach the output within one second");
    assert.ok(audible.length >= 3, "three melodic pitches must reach the output within five seconds");
  }

  await t.test("starter", async t => {
    const site = await mkdtemp(join(tmpdir(), "cracktro-shuttle-"));
    t.after(() => rm(site, { recursive: true, force: true }));
    execFileSync(process.execPath, ["skills/cracktro/scaffold.mjs", "--dir", site, "--title", "Cracktro"], { cwd: root });
    const { server, url } = await startPreview({ dir: site, serve: site, port: 0 });
    t.after(() => server.close());
    await withDeckPage({ url: `${url}#title`, browser }, async (page, slides) => {
      assert.equal(await page.locator(".cr-score-button").count(), 0);
      const button = await speakerButton(page, true);
      const state = await page.evaluate(() => CracktroDeck.deck().soundState());
      assert.ok(state.available && state.on && !state.scoreHasBandMusic);
      assert.ok(state.score.slides["feature-orbital-loom"]);
      const groove = soundtrackPlan(state.score, { id: "feature-animation-graph", group: "features" }, { seconds: 4 });
      const pitched = groove.filter(note => note.notes.length);
      assert.deepEqual([...new Set(pitched.map(note => note.layer))], ["deck:drive"]);
      assert.deepEqual(pitched.slice(0, 3).map(note => note.notes[0]), [36, 43, 48]);
      await page.evaluate(() => {
        const start = OscillatorNode.prototype.start;
        window.technoAttacks = 0;
        OscillatorNode.prototype.start = function (...args) {
          if (this.type === "sawtooth") window.technoAttacks++;
          return start.apply(this, args);
        };
      });
      const technoMeter = await soundtrackMeter(page);
      assert.equal(await technoMeter.evaluate(level => level()), undefined);
      await page.keyboard.press("Tab");
      await page.waitForFunction(() => window.technoAttacks > 0);
      await page.keyboard.press("m");
      await speakerButton(page, false);
      await page.waitForFunction(level => level() < -100, technoMeter);
      const attacks = await page.evaluate(() => window.technoAttacks);
      await page.keyboard.press("m");
      await speakerButton(page, true);
      await page.waitForFunction(before => window.technoAttacks > before, attacks);
      await button.click();
      await page.reload();
      await page.waitForFunction(() => window.CracktroDeck?.deck?.());
      await speakerButton(page, false);
      const count = await walkSlides(page, slides, { async visit() {
        assert.equal(await button.getAttribute("aria-pressed"), "false");
      } });
      t.diagnostic(`Silent traversal: ${slides.length} slides, ${count} states`);
      const meter = await soundtrackMeter(page);
      await page.keyboard.press("m");
      await page.waitForFunction(level => level() > -75, meter);
    });
    await grade(url, [], { bassOnly: true });
    const page = await browser.newPage();
    t.after(() => page.close());
    page.setDefaultTimeout(12000);
    await page.goto(`${url}#feature-orbital-loom`);
    await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
    const loomMeter = await soundtrackMeter(page);
    await page.keyboard.press("Tab");
    await page.waitForFunction(level => level(196) > -70, loomMeter);
    await page.keyboard.press("m");
    await page.waitForFunction(level => level() < -100, loomMeter);
    await page.goto(`${url}#feature-animation-graph`);
    await page.reload();
    await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
    assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().scoreHasBandMusic), false);
    const button = await speakerButton(page, false);
    const meter = await soundtrackMeter(page);
    await button.click();
    await speakerButton(page, true);
    await page.waitForFunction(level => level(65) > -75, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForURL("**#feature-orbital-loom");
    await page.waitForFunction(level => level(196) > -70 && level(131) > -65 && level(294) < -80, meter);
    await page.waitForFunction(level => level(196) > -70 && level(131) < -80 && level(294) < -80, meter);
    await page.waitForFunction(level => level(196) > -70 && level(131) < -80 && level(294) > -65, meter);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level() > -65, meter);
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await page.evaluate(() => CracktroDeck.deck().go("sound-is-data"));
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level(1047) > -75, meter);
  });

  await t.test("Waterloo drum calls", async t => {
    const page = await browser.newPage();
    t.after(() => page.close());
    page.setDefaultTimeout(7500);
    // Play as soon as the controls appear, even on a slow soundtrack fetch.
    await page.route("**/soundtrack.js", async route => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/demos/waterloo/?lang=en#read-the-drums`, { waitUntil: "commit" });
    const meter = await soundtrackMeter(page);
    const button = name => page.getByRole("button", { name, exact: true });
    await button("Play L’Assemblée").click();
    await page.waitForFunction(level => level() > -75, meter);
    await button("Play La Marche").click();
    await button("Play L’Assemblée").waitFor();
    const drummer = page.locator(".drum-player .wl-world[data-rendered]");
    await drummer.waitFor();
    const portrait = await page.locator(".drum-player").boundingBox();
    await page.locator(".drum-grid .on:nth-child(6)").waitFor();
    const rest = await page.screenshot({ clip: portrait });
    await page.locator(".drum-grid .on:nth-child(13)").waitFor();
    assert.ok(!rest.equals(await page.screenshot({ clip: portrait })), "drummer should move during the held roll");
    await button("Stop La Marche").click();
    await page.waitForFunction(level => level() < -100, meter);
    await button("Play La Charge").click();
    await page.locator(".drum-grid .on:nth-child(15)").waitFor();
    await page.locator(".drum-grid .on:nth-child(2)").waitFor();
    assert.ok(await page.locator(".wl-read-the-drums").evaluate(el => Number(el.style.getPropertyValue("--drum-slot")) > 16));
    await page.waitForFunction(level => level() > -75, meter, { timeout: 1200 });
    await page.keyboard.press("m");
    await button("Play La Charge").waitFor();
    await page.waitForFunction(level => level() < -100, meter);
  });

  function demo(name, id, listen, quietIds, options = {}) {
    const { path, startsMuted } = demoOptions(name, options);
    return t.test(name, async t => {
      const url = `http://127.0.0.1:${server.address().port}/${path}/`;
      await withDeckPage({ url, browser }, async (page, slides) => {
        assert.equal(await page.locator(".cr-score-button").count(), 0);
        const button = await speakerButton(page, !startsMuted);
        if (!startsMuted) await button.click();
        const count = await walkSlides(page, slides, { async visit() {
          assert.deepEqual(await page.evaluate(() => (({ available, on }) => ({ available, on }))(CracktroDeck.deck().soundState())),
            { available: true, on: false });
        } });
        t.diagnostic(`Silent traversal: ${slides.length} slides, ${count} states`);
      });
      const slides = await grade(url, quietIds);
      const page = await browser.newPage();
      t.after(() => page.close());
      page.setDefaultTimeout(7500);
      await page.goto(`${url}#${id}`);
      await page.waitForFunction(() => window.CracktroSoundtrack && CracktroDeck.deck().state().settled);
      assert.equal(await page.evaluate(() => CracktroDeck.deck().soundState().scoreBlockedBySkin), false);
      const button = await speakerButton(page, !startsMuted);
      const meter = await soundtrackMeter(page);
      assert.equal(await meter.evaluate(level => level()), undefined);
      await page.keyboard.press("Tab");
      await speakerButton(page, !startsMuted);
      if (startsMuted) await button.click();
      await melody(t, page, slides.find(slide => slide.id === id), meter);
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
  }, [], { path: "skills/cracktro/cracktro3d/examples" });

  await demo("Night Shift", "dispatch", async ({ page, meter, button, mute }) => {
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
    await page.waitForFunction(level => level() > -42 && level(175) < -80 && level(131) < -80, meter);
  }, [], { path: "skills/cracktro/images/examples" });

  await demo("Kinetic", "kinetic-agent-execution", async ({ page, meter, button, mute }) => {
    const noAccent = () => page.waitForFunction(level => level(220) < -80 && level() > -42, meter);
    const advance = async (id, listen) => {
      await page.keyboard.press("ArrowRight");
      if (listen) await listen();
      await page.locator(`.slide.active .kn-lit[data-node="${id}"]`).waitFor();
      if (!listen) {
        await page.waitForFunction(() => CracktroDeck.deck().state().settled);
        await noAccent();
      }
    };
    const fifth = (hz, near, far) => page.waitForFunction(({ level, hz, near, far }) =>
      level(hz) > -70 && level(220, near) > -65 && level(220, near) > level(220, far) + 6,
      { level: meter, hz, near, far });
    for (const id of ["start", "read", "search"]) await advance(id);
    await advance("emit", () => fifth(330, "left", "right"));
    await noAccent();
    await advance("agent");
    await page.waitForURL("**#kinetic-safe-outputs");
    await advance("detect");
    await advance("safe", () => fifth(147, "right", "left"));
    await mute();
    await button.click();
    await advance("api");
  }, [], { path: "skills/cracktro/kinetic/examples" });

  await demo("cyp2d6", "activity-score", async ({ page, meter, mute }) => {
    const ruler = page.locator(".slide.active .as-ruler");
    await ruler.getByText("AS 1.5", { exact: true }).waitFor();
    await page.waitForFunction(level => level(147) > -60 && level(220) > -60, meter);
    await page.keyboard.press("ArrowRight");
    await ruler.getByText("AS 1.25", { exact: true }).waitFor();
    await ruler.getByText("*1/*10 → Normal metabolizer (NM)", { exact: true }).waitFor();
    await page.waitForFunction(level => level(147) > -60 && level(220) > -60, meter);
    await page.getByLabel("Allele 1", { exact: true }).selectOption("*1×2");
    await page.getByLabel("Allele 2", { exact: true }).selectOption("*1×2");
    await ruler.getByText("AS 4", { exact: true }).waitFor();
    await ruler.getByText("*1×2/*1×2 → Ultrarapid metabolizer (UM)", { exact: true }).waitFor();
    const pinX = await ruler.locator("[data-cr-chart-mark]").evaluate(el => new DOMMatrix(el.style.transform).m41);
    const tickX = await ruler.getByText("4", { exact: true }).getAttribute("x");
    assert.equal(pinX, Number(tickX));
    await page.evaluate(() => CracktroDeck.deck().go("copy-number"));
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
    await page.reload();
    await speakerButton(page, false);
    const reloadedMeter = await soundtrackMeter(page);
    await page.keyboard.press("Tab");
    assert.equal(await reloadedMeter.evaluate(level => level()), undefined);
  });

  await t.test("Allocation Lab starts muted and plays on request", async () => {
    const url = `http://127.0.0.1:${server.address().port}/demos/allocation-lab/#rotate-bundles`;
    await withDeckPage({ url, browser }, async page => {
      const button = await speakerButton(page, false);
      const meter = await soundtrackMeter(page);
      await page.getByRole("button", { name: "Rotate bundles" }).click();
      assert.equal(await meter.evaluate(level => level()), undefined);
      await button.click();
      await page.waitForFunction(level => level() > -65, meter);
      await page.keyboard.press("m");
      await page.waitForFunction(level => level() < -100, meter);
    });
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

  await demo("llguidance", "stop-reasons", async ({ page, meter, mute }) => {
    await page.evaluate(() => CracktroDeck.deck().go("verdict"));
    await page.waitForFunction(level => level(110) > -70 && level(165) > -70 && level(262) > -70, meter);
    await page.evaluate(() => CracktroDeck.deck().go("title"));
    await page.waitForFunction(level => level(110) < -80 && level(165) < -80 && level() > -65, meter);
    await mute();
  });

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
    assert.ok((await grade(preview.url)).some(s => s.id === "ontology" && !s.quiet));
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

  await demo("sarsop", "open-water", async ({ page, meter, mute }) => {
    await page.goto(new URL("#follow-the-gap", page.url()).href);
    await page.locator(".slide.active").getByRole("heading", { name: "Follow the gap that matters" }).waitFor();
    await page.waitForFunction(() => CracktroDeck.deck().state().settled);
    await page.waitForFunction(level => level() > -75, meter);
    await mute();
  }, [], { path: "demos/sarsop/public", startsMuted: true });

  await demo("soc-x", "retention", async ({ page, meter, mute, slides }) => {
    const bands = new Set(slides.map(s => s.group).filter(group => group?.startsWith("soc-")));
    assert.deepEqual([...bands], ["soc-1", "soc-2", "soc-3"]);
    await page.keyboard.press("ArrowRight");
    await page.locator(".sx-needle", { hasText: "Day 8" }).waitFor();
    await page.waitForFunction(level => level() > -80, meter);
    await mute();
  }, [], { path: "demos/soc-x/public" });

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

  await demo("dark-matter", "pattern", async ({ page, meter, mute }) => {
    await page.keyboard.press("ArrowRight");
    await page.locator('[data-story="pattern"][data-phase="1"]').waitFor();
    await page.waitForFunction(level => level() > -65, meter);
    await mute();
  });

  await demo("ocean-carbon", "carbon-lab", async ({ page, meter, button, mute }) => {
    await page.keyboard.press("Alt+ArrowRight");
    await page.waitForURL("**#filter");
    await page.waitForFunction(level => level() > -65, meter);
    await mute();
    await button.click();
    await page.waitForFunction(level => level() > -65, meter);
  });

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

  await demo("containerization", "before-the-box", async ({ page, meter, button, mute, quiet }) => {
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(level => level() > -65, meter);
    await page.evaluate(() => CracktroDeck.deck().go("uneven-geography"));
    await quiet();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await page.evaluate(() => CracktroDeck.deck().go("resilience-and-finale"));
    await page.waitForFunction(level => level() > -65, meter);
    await mute();
  }, ["uneven-geography"]);
});
