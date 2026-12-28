import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { captionHash, loadSlides, missingReading, parseSlides, renderCaptions, renderReading } from "./build/slides.js";
import { findChrome, launch, serve } from "./perf/perf.mjs";

const source = reading => `### Example {#example}
#### Summary
An example.
#### Keywords
example
#### Captions
- First.
- Second.
${reading ? `#### Reading\n${reading}\n` : ""}#### Visualization
slide-type: data
`;

test("reading metadata flags missing equivalents and publishes the same caption turns for static and integrated decks", () => {
  assert.deepEqual(missingReading(parseSlides(source(""))).map(s => s.id), ["example"]);
  assert.throws(() => parseSlides(source('[{"type":"table","caption":"Runs","columns":["A"],"rows":[[1,2]]}]')), /slides\.md:9: invalid Reading/);
  const code = "<script>\n<SCRIPT>\ncommand";
  assert.throws(() => parseSlides(source('[{"type":"code","language":"../bad","text":"x"}]')), /invalid Reading/);
  const slides = parseSlides(source(JSON.stringify([{ type: "code", text: code, language: "js" }])));
  slides[0].search = { title: "Rendered title", body: code, notes: "Speaker notes" };
  assert.deepEqual(missingReading(slides), []);
  const window = {};
  const captionsScript = renderCaptions(slides);
  const readingScript = renderReading(slides);
  assert.ok(!captionsScript.includes("<"), "Integrated captions must escape every literal '<'");
  assert.ok(!readingScript.includes("<"), "Standalone reading metadata must escape every literal '<'");
  runInNewContext(captionsScript, { window });
  runInNewContext(readingScript, { window });
  const { captions, ...reading } = window.CracktroReading.example;
  assert.equal(JSON.stringify(captions), '["First.","Second."]');
  assert.equal(JSON.stringify(captions), JSON.stringify(window.CracktroCaptions.scripts.example));
  assert.equal(reading.blocks[0].text, code);
  assert.equal(reading.blocks[0].language, "js");
  assert.deepEqual({ ...reading.search }, slides[0].search);
  assert.equal(JSON.stringify(reading), JSON.stringify(window.CracktroCaptions.reading.example));
});

test("Steps describe in-slide steps for both static and integrated decks without touching the caption turns", () => {
  const withSteps = source("").replace("#### Visualization", "#### Steps\n- Revenue bar appears,\n  then labels.\n- Forecast line.\n#### Visualization");
  const slides = parseSlides(withSteps);
  assert.deepEqual(slides[0].steps, ["Revenue bar appears, then labels.", "Forecast line."]);
  assert.deepEqual(slides[0].captions, ["First.", "Second."]);
  assert.equal(parseSlides(source(""))[0].steps, undefined);
  assert.throws(() => parseSlides(source("").replace("#### Visualization", "#### Steps\nnot a list\n#### Visualization")), /slides\.md:10: Steps for "Example" must be "none" or a "- " list/);
  assert.throws(() => parseSlides(withSteps.replace("#### Summary", "#### Steps\n- x\n#### Summary")), /must come before "Reading"|must come before/);
  const window = {};
  runInNewContext(renderCaptions(slides), { window });
  runInNewContext(renderReading(slides), { window });
  assert.equal(JSON.stringify(window.CracktroCaptions.steps.example), JSON.stringify(slides[0].steps));
  assert.equal(JSON.stringify(window.CracktroReading.example.steps), JSON.stringify(slides[0].steps));
  assert.ok(!("steps" in window.CracktroCaptions.reading.example));
});

const chrome = findChrome();
test("@browser first Tab reveals accessibility settings and opens a keyboard-friendly reading view", {
  skip: !chrome && "Chrome/Chromium is not installed",
}, async t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-reading-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", dir]);
  const slide = loadSlides(new URL("./starter/slides.md", import.meta.url)).find(s => s.id === "accessibility-reading-and-voice");
  const voice = join(dir, "voice");
  mkdirSync(voice);
  writeFileSync(join(voice, "index.js"), `window.CracktroVoice = ${JSON.stringify({ version: 1, slides: { [slide.id]: [captionHash(slide.captions), 1] } })};\n`);
  execFileSync(process.execPath, [fileURLToPath(new URL("./scaffold.mjs", import.meta.url)), "--dir", "deck", "--title", "Reading fixture", "--scheme", "dark", "--voice", voice], { cwd: dir });
  const server = await serve(dir);
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = launch(chrome, []);
  t.after(() => browser.close());
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const js = async expression => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description || exceptionDetails?.text);
    return result.value;
  };
  await send("Page.enable");
  const url = `http://127.0.0.1:${server.address().port}/deck/`;
  const navigate = async suffix => {
    const { loaderId } = await send("Page.navigate", { url: url + suffix });
    assert.ok(loaderId, `Expected a new document for ${suffix}`);
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        if (await js("document.readyState === 'complete' && !!window.CracktroDeck?.deck()")) return;
      } catch (error) {
        if (!/execution context/i.test(error.message)) throw error;
      }
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    assert.fail(`The deck did not initialize for ${suffix}`);
  };
  const key = async (name, code, windowsVirtualKeyCode) => {
    const text = name.length === 1 ? name : name === "Enter" ? "\r" : "";
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode });
  };
  const contrast = (a, b) => {
    const luminance = color => color.match(/\d+/g).slice(0, 3).reduce((sum, n, i) => {
      const c = Number(n) / 255;
      return sum + (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i];
    }, 0);
    const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (hi + .05) / (lo + .05);
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 646, height: 640, deviceScaleFactor: 1, mobile: false });
  await navigate("#feature-data-story");
  const scope = await js("document.documentElement.dataset.cracktroStorageScope");
  assert.match(scope, /^local\/[a-f0-9]+$/);
  const preference = name => js(`localStorage.getItem('${name}@/${scope}/')`);
  const readMode = "CracktroDeck.deck().setView()";
  assert.equal(await js(readMode), "stage");
  const dockGap = (left, right) => js(`document.querySelector('${right}').getBoundingClientRect().left -
    document.querySelector('${left}').getBoundingClientRect().right`);
  assert.equal(await dockGap(".cr-smb", ".cr-fzb"), 6);
  assert.equal(await dockGap(".cr-snd", ".cr-mrb"), 6);
  const idleDock = await js(`(async () => {
    const look = sel => {
      const style = getComputedStyle(document.querySelector(sel));
      return { opacity: style.opacity, color: style.color, fill: style.backgroundColor, border: style.borderTopColor };
    };
    document.body.classList.add('nav-idle');
    look('.cr-smb'), look('.cr-fzb');
    await Promise.all(['.cr-smb', '.cr-fzb'].flatMap(sel => document.querySelector(sel).getAnimations()).map(animation => animation.finished));
    return { dark: !document.body.classList.contains('light'), compact: document.body.classList.contains('compact-nav'), map: look('.cr-smb'), search: look('.cr-fzb') };
  })()`);
  assert.ok(idleDock.dark && idleDock.compact);
  assert.deepEqual(idleDock.map, idleDock.search, "The slide map button is not highlighted among the dock buttons");
  assert.equal(idleDock.map.opacity, "0.4");
  const launcherClip = () => js("getComputedStyle(document.querySelector('.cr-ct-a11y-launch')).clipPath");
  assert.notEqual(await launcherClip(), "none");
  await key("Tab", "Tab", 9);
  assert.equal(await js("document.activeElement.textContent"), "Accessibility settings");
  assert.equal(await launcherClip(), "none");
  const [focusWidth, focusColor, color, background] = await js(`(() => {
    const style = getComputedStyle(document.activeElement);
    return [parseFloat(style.outlineWidth), style.outlineColor, style.color, style.backgroundColor];
  })()`);
  assert.ok(contrast(color, background) >= 7 && focusWidth >= 2 && contrast(focusColor, background) >= 3);
  const menuOpen = () => js("document.querySelector('#cracktro-a11y').open");
  assert.equal(await menuOpen(), false);
  await key("Enter", "Enter", 13);
  assert.equal(await menuOpen(), true);
  assert.equal(await js("document.querySelector('.cr-smp').open"), false);
  assert.equal(await js("document.activeElement.textContent"), "Low vision reading view");
  await key("Tab", "Tab", 9);
  assert.equal(await js("document.activeElement.tagName"), "BUTTON");
  assert.equal(await js("document.activeElement.firstChild.textContent"), "Disable animations");
  assert.equal(await js("document.activeElement.getAttribute('aria-pressed')"), "false");
  await key(" ", "Space", 32);
  assert.equal(await preference("aw-motion"), "off");
  assert.equal(await js("document.activeElement.getAttribute('aria-pressed')"), "true");
  await key("q", "KeyQ", 81);
  assert.equal(await js("document.activeElement.getAttribute('aria-pressed')"), "false");
  await key("Escape", "Escape", 27);
  assert.equal(await menuOpen(), false);
  assert.equal(await js("document.activeElement.classList.contains('cr-ct-a11y-launch')"), true);
  await key("Tab", "Tab", 9);
  assert.equal(await js("document.activeElement.classList.contains('cr-ct-a11y-launch')"), false);
  assert.notEqual(await launcherClip(), "none");
  // the slide map button sits in the dock's visual order (between Notes and Search), not straight after the launcher
  await js("document.querySelector('.cr-smb').focus()");
  assert.equal(await js("document.activeElement.getAttribute('aria-label')"), "Slide map");
  assert.equal(await js("document.activeElement.getBoundingClientRect().width"), 34);
  await key("Enter", "Enter", 13);
  assert.equal(await js("document.activeElement.matches('.cr-smp-t[aria-current=true]')"), true);
  assert.equal(await js("[...document.querySelectorAll('.cr-smp button')].some(b => /Disable animations|Low vision reading view/.test(b.textContent))"), false);
  const helpState = () => js(`[...document.querySelectorAll('.cr-smp details')].map(help => [
    help.querySelector('summary').firstChild.textContent,
    help.open,
  ])`);
  assert.deepEqual(await helpState(), [["Keyboard and touch", false], ["Room mode", false]]);
  await js("document.querySelector('.cr-smp-keys summary').focus()");
  await key("Tab", "Tab", 9);
  assert.equal(await js("document.activeElement.firstChild.textContent"), "Room mode");
  await key(" ", "Space", 32);
  assert.deepEqual(await helpState(), [["Keyboard and touch", false], ["Room mode", true]]);
  const roomHelp = await js("document.activeElement.nextElementSibling.textContent");
  assert.match(roomHelp, /--room.*Keep it private.*QR code.*six-character join code/);
  assert.match(roomHelp, /install cloudflared.*--cloudflared-tunnel.*Cloudflare Quick Tunnel.*public HTTPS link/);
  await js("document.querySelector('.cr-smp-keys summary').focus()");
  await key("Enter", "Enter", 13);
  assert.deepEqual(await helpState(), [["Keyboard and touch", true], ["Room mode", true]]);
  assert.equal(await js(`new Promise(resolve => {
    const map = document.querySelector('.cr-smp');
    map.addEventListener('close', () => resolve(document.activeElement.matches('.cr-smp-t[aria-current=true]')), { once: true });
    map.close();
    document.querySelector('.cr-smb').click();
  })`), true);
  assert.deepEqual(await helpState(), [["Keyboard and touch", false], ["Room mode", false]]);
  await js(`(() => {
    const entry = document.querySelector('.cr-smp-a11y');
    entry.focus();
    entry.click();
  })()`);
  assert.equal(await menuOpen(), true);
  await key("Escape", "Escape", 27);
  assert.equal(await js("document.querySelector('.cr-smp').open && document.activeElement.matches('.cr-smp-a11y')"), true);
  await key("Enter", "Enter", 13);
  await key("Enter", "Enter", 13);
  assert.equal(await menuOpen(), false);
  assert.equal(await js("document.querySelector('.cr-smp').open"), false);
  assert.equal(await js(readMode), "reading");
  assert.equal(await js("location.search + location.hash"), "?view=reading#feature-data-story");
  assert.equal(await js("document.activeElement.textContent"), "One slow run stands out");
  assert.equal(await js("CracktroDeck.deck().whenSettled({timeout: 2000}).then(state => state.id)"), "feature-data-story");
  assert.equal(await js("getComputedStyle(document.querySelector('.stage')).display"), "none");
  assert.equal(await js("document.querySelector('.cracktro-reader table tbody tr:last-child').textContent"), "814");
  const captionTurns = () => js(`[...document.querySelectorAll('section[aria-labelledby="cracktro-read-captions"] p')].map(p => p.textContent)`);
  assert.deepEqual(await captionTurns(), [
    "Can a handful of numbers really point at an outlier?",
    "They can. In this synthetic example, the slowest run takes fourteen minutes, six above the fictional guide.",
  ]);
  assert.equal(await js("CracktroDeck.deck().kiosk(true)"), false);

  await send("Emulation.setDeviceMetricsOverride", { width: 320, height: 480, deviceScaleFactor: 1, mobile: false });
  const dimensions = () => js(`(() => {
    const root = document.documentElement, reader = document.querySelector('.cracktro-reader');
    return [root.clientWidth, root.scrollWidth, root.scrollHeight, parseFloat(getComputedStyle(reader).fontSize)];
  })()`);
  const [width, scrollWidth, height, size] = await dimensions();
  assert.equal(width, 320);
  assert.equal(scrollWidth, width);
  assert.ok(height > 480);
  await key("PageDown", "PageDown", 34);
  assert.equal(await js("location.hash"), "#feature-data-story");
  assert.equal(await js(`new Promise(resolve => {
    const check = () => window.scrollY > 0 ? resolve(true) : requestAnimationFrame(check);
    setTimeout(() => resolve(false), 500);
    check();
  })`), true);
  await js(`new Promise(resolve => {
    const style = document.createElement('style');
    style.textContent = 'html { font-size: 200%; }';
    style.id = 'large-text';
    document.head.append(style);
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  })`);
  const [largerWidth, largerScroll, largerHeight, largerSize] = await dimensions();
  assert.equal(largerScroll, largerWidth);
  assert.equal(largerSize, 2 * size);
  assert.ok(largerHeight > height);
  await js("document.getElementById('large-text').remove()");
  const colors = () => js(`(() => {
    const reader = getComputedStyle(document.querySelector('.cracktro-reader'));
    const control = getComputedStyle(document.querySelector('.cracktro-reader button'));
    return [reader.color, reader.backgroundColor, control.borderTopColor];
  })()`);
  for (const palette of ["light", "dark"]) {
    await js(`(() => { const select = document.querySelector('.cracktro-reader select'); select.value = '${palette}'; select.dispatchEvent(new Event('change')); })()`);
    const [text, fill, border] = await colors();
    assert.ok(contrast(text, fill) >= 7 && contrast(border, fill) >= 3);
  }
  const sizeSelect = "document.querySelector('.cracktro-reader .cracktro-read-controls label:nth-of-type(2) select')";
  assert.equal(await js(`${sizeSelect}.labels[0].textContent.startsWith('Text size')`), true);
  for (const [value, scale] of [["150", 1.5], ["200", 2], ["300", 3]]) {
    await js(`(() => { const select = ${sizeSelect}; select.value = '${value}'; select.dispatchEvent(new Event('change')); })()`);
    const [sizedWidth, sizedScroll, , sizedFont] = await dimensions();
    assert.equal(sizedFont, size * scale);
    assert.equal(sizedScroll, sizedWidth, `text size ${value}% must reflow at 320 CSS px`);
    assert.equal(await preference("cracktro-reading-size"), value);
  }
  await navigate("?view=reading&check=size-restored#feature-data-story");
  assert.equal(await js(`${sizeSelect}.value`), "300");
  assert.equal((await dimensions())[3], size * 3);
  await js(`(() => { const select = ${sizeSelect}; select.value = '100'; select.dispatchEvent(new Event('change')); })()`);
  assert.equal((await dimensions())[3], size);
  assert.equal(await preference("cracktro-reading-size"), "100");
  await navigate("?view=reading&check=size-reset#feature-data-story");
  assert.equal(await js(`${sizeSelect}.value`), "100");
  assert.equal((await dimensions())[3], size);
  await send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
  assert.equal(await js("getComputedStyle(document.querySelector('.cracktro-reader')).getPropertyValue('--read-bg').trim()"), "Canvas");
  await js("[...document.querySelectorAll('.cracktro-reader button')].find(b => b.textContent === 'Next slide').click()");
  assert.equal(await js("location.hash"), "#feature-visual-concepts");
  assert.deepEqual(await captionTurns(), await js("CracktroCaptions.scripts['feature-visual-concepts']"));
  await js("document.querySelector('.cracktro-reader button').click()");
  assert.equal(await js(readMode), "stage");
  assert.equal(await js("location.hash"), "#feature-visual-concepts");
  assert.equal(await js("document.activeElement.classList.contains('cr-ct-a11y-launch')"), true);
  await navigate("?view=reading#feature-data-story");
  assert.equal(await js(readMode), "reading");
  assert.equal(await preference("cracktro-display-mode"), "stage");
  await navigate("?view=reading&slide=feature-interaction&kiosk=1");
  assert.equal(await js("location.search + location.hash"), "?view=reading#feature-interaction");
  assert.equal(await js("document.body.classList.contains('lobby')"), false);
  assert.match(await js("document.querySelector('.cracktro-reader article').textContent"), /Nothing was executed against a live system/);
  await js(`new Promise(resolve => {
    addEventListener('hashchange', () => resolve(), { once: true });
    location.hash = '#anatomy-of-a-slide';
  })`);
  assert.equal(await js("document.querySelectorAll('.cracktro-reader pre code').length"), 2);
  await navigate("?view=reading&check=tour#bands-lines-and-columns&tour=quick");
  assert.equal(await js("document.querySelector('.cracktro-reader nav select').length"), 5);
  assert.equal(await js("document.querySelector('#cracktro-read-status').textContent"), "Slide 3 of 5");
  await js("document.querySelector('.cracktro-reader button').click()");
  assert.equal(await js("location.hash"), "#bands-lines-and-columns&tour=quick");
  await navigate("?view=reading&cc=0#slide-map-and-timer");
  assert.equal(await js("document.querySelector('#cracktro-read-captions').textContent"), "Closed captions");
  assert.deepEqual(await captionTurns(), [
    "Someone asks about a slide twenty minutes back. Do you lose your route to answer?",
    "Not here: jump straight to it from the map, and the tour quietly keeps your place.",
    "And getting back?",
    "One key, B, and you're on the same stop, at the very step you left. When the room needs a break, Ctrl+3 puts a countdown over the deck.",
  ]);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `
    if (location.search.includes('check=integrated')) {
      let authored;
      Object.defineProperty(window, 'CracktroCaptions', {
        configurable: true,
        set(captions) { captions.scripts['slide-map-and-timer'] = ['First <em>turn</em>.', 'Second turn.']; authored = captions; },
        get() { return authored; }
      });
    }
  ` });
  await navigate("?view=reading&check=integrated#slide-map-and-timer");
  assert.deepEqual(await captionTurns(), ["First <em>turn</em>.", "Second turn."]);
  await navigate("?view=reading&embed=1#feature-data-story");
  assert.equal(await js(readMode), "stage");
  assert.equal(await js("!!document.querySelector('.cr-ct-a11y-launch')"), false);
  await navigate("?view=stage#feature-data-story");
  assert.equal(await js("CracktroDeck.deck().setView('reading')"), "reading");
  assert.equal(await preference("cracktro-display-mode"), "reading");
  await navigate("?check=remembered#feature-data-story");
  assert.equal(await js(readMode), "reading");
  await navigate("?view=stage&check=forced-colors#feature-data-story");
  assert.equal(await js(readMode), "stage");
  assert.equal(await preference("cracktro-display-mode"), "reading");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `
    if (location.search.includes('check=demo-voice')) {
      const voice = { name: 'Fixture', lang: 'en-US', localService: true };
      window.spoken = [];
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      speechSynthesis.getVoices = () => [voice];
      speechSynthesis.speak = utterance => { window.spoken.push(utterance.text); };
      speechSynthesis.cancel = () => {};
      // the recorded clip is tried first; a refused start hands the slide to speech synthesis
      window.played = [];
      window.Audio = class { canPlayType() { return 'probably'; } play() { window.played.push(this.src); return Promise.reject(new DOMException('blocked', 'NotAllowedError')); } pause() {} };
    }
  ` });
  await navigate("?view=stage&check=demo-voice#accessibility-reading-and-voice");
  assert.equal(await js("location.hash"), "#accessibility-reading-and-voice");
  const sync = await js("CracktroDeck.deck().voiceSync()");
  assert.equal(sync.captions, true);
  assert.ok(sync.synced.includes("accessibility-reading-and-voice"));
  await key("v", "KeyV", 86);
  const demoCaptions = await js("CracktroCaptions.scripts['accessibility-reading-and-voice']");
  assert.deepEqual(await js("window.played"), ["voice/accessibility-reading-and-voice.webm"]);
  for (let attempt = 0; attempt < 50 && !(await js("window.spoken.length")); attempt++) await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(await js("window.spoken"), demoCaptions);
  await navigate("?view=reading#accessibility-reading-and-voice");
  assert.match(await js("document.querySelector('.cracktro-reader article').textContent"), /kiosk voice reads the same captions aloud/);
  assert.deepEqual(await captionTurns(), demoCaptions);
  for (const width of [960, 800, 480]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 640, deviceScaleFactor: 1, mobile: false });
    await navigate(`?view=stage&width=${width}#columns-hold-examples`);
    assert.equal(await dockGap(".cr-smb", ".cr-fzb"), 6);
    assert.equal(await dockGap(".cr-vnb", width <= 900 ? ".cr-smb" : ".cr-drb.zm"), 6);
    if (width > 900) {
      await js("document.querySelector('.cr-drb.cl').classList.add('on')");
      assert.equal(await dockGap(".cr-vnb", ".cr-drb.cl"), 6);
    }
  }
});
