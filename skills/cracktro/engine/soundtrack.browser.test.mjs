import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "../perf/perf.mjs";
import { declaredSoundtrack, launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("soundtrack: silent capture, explicit activation, live worker and offline mix", { timeout: 30000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const url = `http://127.0.0.1:${server.address().port}/study`;
  await page.route("**/study*", route => route.fulfill({ contentType: "text/html",
    body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="/starter/favicon.svg"><body><script type="module" src="/engine/runtime.js"></script>' }));
  async function open(query = "", scoreButton = false, music) {
    await page.goto(url + query);
    await page.evaluate(({ scoreButton, music }) => {
      const { create, synth, h } = CracktroDeck;
      const el = h("section", { class: "slide" }, h("h1", {}, "Hold"));
      window.starts = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (at) {
        starts.push(this.frequency.value);
        return start.call(this, at);
      };
      window.Audio = class {
        canPlayType() { return "probably"; }
        play() { window.clip = this; }
        pause() {}
      };
      window.targets = [];
      const automate = AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime = function (value, at, smooth) {
        targets.push(value);
        return automate.call(this, value, at, smooth);
      };
      const sound = synth(k => {
        window.kit = k;
        return { music, ui: false, soundtrack: { bands: { dark: { bed: { instrument: "pad", notes: [50] } } },
          slides: { one: { rise: { instrument: "pluck", notes: [60], cue: { row: 60 } } } } } };
      });
      const skins = { normal: {}, quiet: { sound: { music: false } }, zero: { sound: { volume: 0 } } };
      window.controller = create({ sound, scoreButton, skins, voice: { slides: { one: ["", 1] } }, slides: [
        { id: "one", group: "dark", el, graph: { signals: { progress: 100 }, ambient: { targets: { core: "breathe" } } } },
        { id: "two", group: "dark", el: h("section", { class: "slide" }, h("h1", {}, "Next")) },
      ] });
    }, { scoreButton, music });
  }
  const button = page.locator(".cr-snd");
  await open("?embed=1#one", true);
  assert.equal(await page.locator(".cr-score-button").count(), 0);
  await page.keyboard.press("m");
  assert.equal(await page.evaluate(() => kit.ac), null);
  await open("?diagnose", true);
  assert.equal(await page.locator(".cr-score-button").count(), 0);
  await page.keyboard.press("m");
  assert.equal(await page.evaluate(() => kit.ac), null);
  await open("", true);
  await page.waitForFunction(() => window.CracktroSoundtrack && controller.state().settled);
  assert.equal(await page.locator(".cr-score-button").count(), 0);
  assert.equal(await button.count(), 1);
  await t.test("score export warns for silent mixes, not ordinary pre-opt-in mute", async t => {
    const warn = t.mock.method(console, "warn", () => {});
    const score = await declaredSoundtrack(page);
    assert.ok(score);
    assert.equal(warn.mock.callCount(), 0);
    for (const [skin, warnings] of [["quiet", 1], ["zero", 2], ["normal", 2]]) {
      await page.evaluate(name => controller.skin(name), skin);
      assert.deepEqual(await declaredSoundtrack(page), score);
      assert.equal(warn.mock.callCount(), warnings, skin);
    }
    assert.match(warn.mock.calls[0].arguments[0], /skin blocks this score/);
  });
  await page.evaluate(() => controller.capture("one", { image: false }));
  assert.equal(await page.evaluate(() => kit.ac), null);
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  const share = page.locator("dialog.cr-shr");
  const record = share.getByRole("button", { name: "Record video" });
  const includeScore = share.getByRole("checkbox", { name: /^Sound/ });
  await t.test("a silent video request does not unlock the synth or request tab audio", async () => {
    await page.evaluate(() => {
      navigator.mediaDevices.getDisplayMedia = async options => {
        window.requestedAudio = options.audio;
        throw new DOMException("Test cancelled the picker", "AbortError");
      };
    });
    await page.keyboard.press("s");
    await share.locator('input[value="video"]').check({ force: true });
    assert.equal(await includeScore.isChecked(), false);
    await share.getByRole("checkbox", { name: /^Voice/ }).uncheck();
    await record.click();
    await share.getByText(/Recording cancelled/).waitFor();
    assert.deepEqual(await page.evaluate(() => [requestedAudio, kit.ac]), [false, null]);
    await page.keyboard.press("Escape");
  });
  await button.click();
  assert.equal(await button.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".cr-snd").getAttribute("aria-pressed"), "true");
  await page.waitForFunction(() => starts.length >= 2);
  await page.keyboard.press("v");
  await page.waitForFunction(() => window.clip && targets.includes(.025 * .12));
  assert.deepEqual(await page.evaluate(async () => {
    const context = kit.ac, ended = clip.onended;
    await controller.setLayout("spatial");
    await controller.setLayout("grid");
    return [kit.ac === context, clip.onended === ended];
  }), [true, true], "switching layouts keeps the live synth and current narration playback");
  await page.evaluate(() => { targets.length = 0; clip.onended(); });
  await page.waitForFunction(() => targets.includes(.025));
  await page.keyboard.press("v");
  await page.keyboard.press("q");
  await page.evaluate(() => controller.go("two"));
  await page.waitForFunction(() => controller.current() === 1);
  await page.keyboard.press("m");
  assert.equal(await button.getAttribute("aria-pressed"), "false");
  assert.equal(await page.evaluate(() => starts.length), 2);
  // Supply only this test's tracks, never request the user's screen or microphone.
  await page.evaluate(() => {
    navigator.mediaDevices.getDisplayMedia = async () => {
      const canvas = document.createElement("canvas");
      window.stream = canvas.captureStream(15);
      if (window.includeAudio) {
        const out = kit.ac.createMediaStreamDestination();
        kit.dry.connect(out);
        stream.addTrack(out.stream.getAudioTracks()[0]);
      }
      const track = stream.getVideoTracks()[0];
      requestAnimationFrame(function draw(t) {
        canvas.getContext("2d").fillRect(0, 0, t % 300, 80);
        if (track.readyState === "live") requestAnimationFrame(draw);
      });
      return stream;
    };
  });
  await page.keyboard.press("s");
  await share.locator('input[value="video"]').check({ force: true });
  await includeScore.check();
  await record.click();
  await share.getByText(/share this tab with tab audio/).waitFor();
  assert.equal(await page.evaluate(() => stream.getVideoTracks()[0].readyState), "ended");
  await page.evaluate(() => {
    window.includeAudio = true;
    const start = MediaRecorder.prototype.start;
    MediaRecorder.prototype.start = function (...args) {
      start.apply(this, args);
      window.recording = this;
      this.addEventListener("dataavailable", event => { if (event.data.size) window.hasMedia = true; });
    };
  });
  await record.click();
  await page.waitForFunction(() => window.recording?.state === "recording");
  assert.match(await page.evaluate(() => recording.mimeType), /^video\/webm.*opus/i);
  assert.equal(await page.evaluate(() => recording.audioBitsPerSecond), 192000);
  await page.waitForFunction(() => window.hasMedia);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => stream.getTracks().every(track => track.readyState === "ended"));
  await page.waitForFunction(() => document.querySelector("video.cr-shr-vid")?.videoWidth > 0);
  await open();
  assert.equal(await page.locator(".cr-score-button").count(), 0);
  await page.waitForFunction(() => window.CracktroSoundtrack);
  const stats = await page.evaluate(async () => {
    const offline = new OfflineAudioContext(2, 48000 * 3, 48000);
    const original = window.AudioContext;
    window.AudioContext = class { constructor() { return offline; } };
    let renderKit;
    CracktroDeck.synth(k => { renderKit = k; return { muted: false }; });
    renderKit.init();
    window.AudioContext = original;
    // Drive a deterministic control clock while queuing native nodes for one offline render.
    const ac = { state: "running", currentTime: 0, sampleRate: offline.sampleRate };
    for (const name of ["createGain", "createStereoPanner", "createOscillator", "createBiquadFilter", "createBuffer", "createBufferSource"])
      ac[name] = offline[name].bind(offline);
    const k = { ...renderKit, ac, muted: false };
    const score = CracktroSoundtrack({ seed: 42, bpm: 60, motifs: { pair: { degrees: [8, 12] } }, layers: {
      pad: { instrument: "pad", notes: [50, 57], gain: .04 },
      room: { instrument: "air", gain: .02 },
      glass: { instrument: "glass", notes: [62, 69], gain: .03 },
      line: { instrument: "bloom", motif: "pair", gain: .08 },
    } }, k, () => ({ time: ac.currentTime, duck: ac.currentTime >= 1 }));
    score.enter({ id: "mix" }, 0);
    for (let i = 1; i <= 80; i++) {
      ac.currentTime = i / 40;
      k.muted = i === 80;
      score.refresh();
    }
    const rendered = await offline.startRendering();
    const stats = { peak: 0, clips: 0, normal: 0, ducked: 0, tail: 0 };
    for (let c = 0; c < 2; c++) {
      const samples = rendered.getChannelData(c);
      for (let i = 0; i < samples.length; i++) {
        const x = Math.abs(samples[i]), s = i / 48000;
        stats.peak = Math.max(stats.peak, x);
        if (x >= 1) stats.clips++;
        if (s >= .5 && s < 1) stats.normal += x * x;
        if (s >= 1.5 && s < 2) stats.ducked += x * x;
        if (s >= 2.2) stats.tail = Math.max(stats.tail, x);
      }
    }
    return { ...stats, ratio: Math.sqrt(stats.ducked / stats.normal) };
  });
  t.diagnostic(JSON.stringify(stats));
  assert.ok(stats.peak > .05 && stats.peak < 1);
  assert.equal(stats.clips, 0);
  assert.ok(stats.ratio > 0 && stats.ratio < .2);
  assert.equal(stats.tail, 0);
  await t.test("score export flags legacy music without folding it into the score", async t => {
    const warn = t.mock.method(console, "warn", () => {});
    const score = await declaredSoundtrack(page);
    await open("", false, { dark: [{ voice: "bell", note: 60 }] });
    assert.deepEqual(await declaredSoundtrack(page), score);
    assert.equal(warn.mock.callCount(), 1);
    assert.match(warn.mock.calls[0].arguments[0], /double-score/);
  });
  await t.test("the legacy quiz beat takes over without stacking two backing tracks", async () => {
    await page.goto(url);
    await page.evaluate(() => {
      const { create, h } = CracktroDeck;
      const start = OscillatorNode.prototype.start;
      window.waves = [];
      OscillatorNode.prototype.start = function (at) {
        waves.push(this.type);
        return start.call(this, at);
      };
      create({ slides: ({ sound }) => {
        window.sound = sound;
        return [{ id: "quiz", group: "dark", el: h("section", { class: "slide" }, "Quiz") }];
      } });
    });
    await page.keyboard.press("Tab");
    await page.waitForFunction(() => waves.includes("square"));
    await page.evaluate(() => { waves.length = 0; sound.techno(.3); });
    await page.waitForFunction(() => waves.filter(w => w === "sawtooth").length >= 12);
    assert.equal(await page.evaluate(() => waves.includes("square")), false);
    await page.evaluate(() => sound.techno(0));
    await page.waitForFunction(() => waves.includes("square"));
  });
  await t.test("a scored action replaces the stock sound without silencing later navigation", async () => {
    await page.goto(url);
    await page.evaluate(() => {
      const { create, synth, h } = CracktroDeck;
      window.actions = [];
      const log = (_, kind, opts) => actions.push([kind, opts.dir]);
      const sound = synth(kit => {
        const osc = kit.osc;
        kit.osc = (type, hz, ...args) => {
          if (hz === 880) actions.push("goal");
          return osc(type, hz, ...args);
        };
        return { ui: { step: log, slide: log, press: () => actions.push("press") },
          sounds: { send: { always: true, play: () => actions.push("send") } } };
      });
      let step = 0;
      const el = () => h("section", { class: "slide" }, h("h1", {}, "Test"));
      window.controller = create({ sound, slides: [
        { id: "game", group: "dark", el: el(), stepNav: true, steps: () => [step, 3],
          enter() { step = 0; },
          onNext() { if (step === 3) return false; if (++step === 1) sound.send(); return true; },
          onPrev() { if (!step) return false; step--; return true; },
          graph: { soundtrack: { goal: { instrument: "pluck", notes: [81], cue: { step: 2 } } } } },
        { id: "next", group: "dark", el: el() },
      ] });
    });
    await page.waitForFunction(() => window.CracktroSoundtrack && controller.state().settled);
    await page.keyboard.press("Tab");
    const advance = page.getByRole("button", { name: /^Next step/ });
    await advance.click();
    await advance.click();
    await page.waitForFunction(() => actions.includes("goal"));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Alt+ArrowRight");
    await page.keyboard.press("Alt+ArrowLeft");
    assert.deepEqual(await page.evaluate(() => actions), ["send", "goal", ["step", 1], ["step", -1], ["slide", 1], ["slide", -1]]);
  });
  await t.test("file launches skip the score module but keep mute and navigation feedback", async t => {
    const dir = mkdtempSync(join(tmpdir(), "cracktro-file-score-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = join(dir, "index.html");
    // A file: document cannot fetch a sibling module. Serve only the engine from the fixture server.
    const runtime = new URL("/engine/runtime.js", url).href;
    await page.route(runtime, async route => route.fulfill({ response: await route.fetch(),
      headers: { "Content-Type": "text/javascript", "Access-Control-Allow-Origin": "null" } }));
    writeFileSync(file, `<!doctype html><body><script type="module" src="${runtime}"></script>`);
    for (const muted of [true, false]) {
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(muted => {
        const { create, h, synth } = CracktroDeck;
        window.actions = [];
        const sound = synth({
          ...(muted && { muted, soundtrack: { layers: { beat: { instrument: "kick" } } } }),
          ui: { slide: (_, kind, opts) => actions.push(opts.dir) },
        });
        window.controller = create({ sound, slides: ["one", "two"].map(id => ({
          id, group: "dark", el: h("section", { class: "slide" }, id),
        })) });
      }, muted);
      assert.equal(await button.getAttribute("aria-pressed"), String(!muted));
      assert.ok(await page.evaluate(() => controller.soundState().score));
      if (muted) await page.keyboard.press("m");
      await page.keyboard.press("ArrowRight");
      assert.deepEqual(await page.evaluate(() => actions), [1]);
      assert.equal(await page.locator('script[src$="/soundtrack.js"]').count(), 0);
    }
  });
  assert.deepEqual(errors, []);
});
