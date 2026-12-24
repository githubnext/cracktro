import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { loadPlaywright, launchBrowser } from '../../skills/cracktro/verify/shoot.mjs';
import { gradeSoundtrack } from '../../skills/cracktro/soundtrack-grade.mjs';
import { soundtrackPlan } from '../../skills/cracktro/engine/soundtrack.js';

test('both schemes keep the comparison accessible and reversible', async t => {
  const server = spawn(process.execPath, ['skills/cracktro/workspace.mjs', 'preview', 'demos/change-function', '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
  t.after(() => server.kill());
  let output = '';
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Preview did not start')), 30000);
    server.stdout.on('data', chunk => {
      output += chunk;
      const match = output.match(/http:\/\/127\.0\.0\.1:\d+\/demos\/change-function\//);
      if (match) { clearTimeout(timer); resolve(match[0]); }
    });
    server.on('error', reject);
    server.on('exit', code => { clearTimeout(timer); reject(new Error(`Preview exited: ${code}`)); });
  });
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium, process.env);
  t.after(() => browser.close());
  for (const scheme of ['dark', 'light']) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce', colorScheme: scheme });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${url}#comparison`);
    const expectedUrl = 'https://githubnext.github.io/cracktro/demos/change-function/';
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), expectedUrl);
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), expectedUrl);
    assert.equal(await page.locator('script[type="application/ld+json"]').evaluate(node => JSON.parse(node.textContent).url), expectedUrl);
    const slide = page.locator('.slide.active');
    const slider = slide.getByLabel('Perceived setup burden');
    await slider.waitFor();
    const soundState = await page.evaluate(() => window.CracktroDeck.deck().soundState());
    assert.ok(soundState.score);
    const scoreSlides = [
      { id: 'title', group: 'intro' },
      ...['status-quo', 'adoption-pain', 'heuristic', 'comparison', 'snapshot', 'rational-no'].map(id => ({ id, group: 'story' })),
      { id: 'finale', group: 'finale' },
    ];
    const grade = gradeSoundtrack(soundState.score, { slides: scoreSlides });
    assert.deepEqual(grade.failures, []);
    t.diagnostic(`${scheme} soundtrack: ${grade.verdict}; warnings: ${JSON.stringify(grade.warnings)}`);
    for (const scoreSlide of scoreSlides) {
      assert.ok(soundtrackPlan(soundState.score, scoreSlide, { seconds: 5 }).some(event => event.layer.includes('melody') && event.at <= 2));
    }
    const speaker = page.getByRole('button', { name: 'Toggle sound (M)', exact: true });
    if (await speaker.getAttribute('aria-pressed') === 'true') await speaker.click();
    assert.equal(await speaker.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => window.CracktroDeck.deck().soundState().on), false);
    assert.equal(await page.locator('html').getAttribute('data-scheme'), scheme);
    const contrast = await page.evaluate(() => {
      const color = (element, property) => getComputedStyle(element)[property].match(/\d+/g).slice(0, 3).map(Number);
      const luminance = rgb => rgb.map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
      const ratio = (foreground, background) => {
        const [a, b] = [luminance(foreground), luminance(background)].sort((x, y) => y - x);
        return (a + 0.05) / (b + 0.05);
      };
      const active = document.querySelector('.slide.active');
      return [['h2', '.switch-slide'], ['.warm strong', '.warm'], ['.cool strong', '.cool'],
        ['.readout', '.cool'], ['button', 'button'], ['.small', '.switch-slide']].map(([fg, bg]) => ({
        selector: fg, ratio: ratio(color(active.querySelector(fg), 'color'), color(active.matches(bg) ? active : active.querySelector(bg), 'backgroundColor')),
      }));
    });
    for (const { selector, ratio } of contrast) assert.ok(ratio >= 4.5, `${scheme} ${selector}: contrast ${ratio}`);
    await slider.focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await slider.inputValue(), '2');
    assert.match(await slide.locator('.readout').textContent(), /similar/);
    await slide.getByRole('button', { name: 'Try a smaller first step' }).click();
    assert.equal(await slider.inputValue(), '1');
    assert.match(await slide.locator('.readout').textContent(), /easier/);
    await slide.getByRole('button', { name: 'Reset comparison' }).click();
    assert.equal(await slider.inputValue(), '3');
    assert.match(await slide.locator('.readout').textContent(), /harder/);
    for (const id of ['title', 'status-quo', 'adoption-pain', 'heuristic', 'comparison', 'snapshot', 'rational-no', 'finale']) {
      await page.evaluate(id => window.CracktroDeck.deck().go(id), id);
      await page.waitForTimeout(200);
      const visible = await page.locator('.slide.active .panel').evaluateAll(nodes => nodes.every(node => {
        const rect = node.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
      }));
      assert.ok(visible, `${id}: panel clipped`);
      if (id === 'heuristic' || id === 'snapshot') {
        assert.equal(await page.locator('.slide.active a[target="_blank"]').count(), 0);
      }
    }
    await speaker.click();
    assert.equal(await page.evaluate(() => window.CracktroDeck.deck().soundState().on), true);
    await page.evaluate(() => window.CracktroDeck.deck().go('comparison'));
    assert.deepEqual(await page.evaluate(() => window.CracktroDeck.deck().soundState().score), soundState.score);
    await page.evaluate(() => window.CracktroDeck.deck().go('title'));
    assert.equal(await page.evaluate(() => window.CracktroDeck.deck().soundState().on), true);
    assert.deepEqual(errors, []);
    await page.close();
  }
});
