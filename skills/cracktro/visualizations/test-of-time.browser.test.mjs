import assert from "node:assert/strict";
import { test } from "node:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAxePath } from "../a11y/axe-path.mjs";
import { serve } from "../perf/perf.mjs";
import { loadPlaywright, launchBrowser } from "../verify/shoot.mjs";

const SLIDES = [
  { id: "upset", steps: 4 },
  { id: "kshape", steps: 5 },
  { id: "rrt-star", steps: 7 },
  { id: "sarsop", steps: 4 },
  { id: "privbayes", steps: 6 },
];

test("Test of Time laboratory: single graph clock, interactive workers, 3D relief, WCAG AA and label legibility", { timeout: 120000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { t.skip(error.message); return; }
  const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: "--use-angle=swiftshader --enable-unsafe-swiftshader",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "no-preference" });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  t.after(() => { if (errors.length) t.diagnostic(errors.join("\n")); });

  let workerJobs = 0;
  page.on("worker", worker => { if (worker.url().endsWith("/viz-worker.js")) workerJobs++; });

  const root = `http://127.0.0.1:${server.address().port}`;
  await page.goto(`${root}/visualizations/examples/test-of-time.html`);
  const settle = () => page.evaluate(() => CracktroDeck.deck().whenSettled());
  await settle();

  const axe = resolveAxePath();
  if (axe) await page.addScriptTag({ path: axe });

  const slide = page.locator(".active.tot-lab");
  const viewport = slide.locator(".tot-view");
  const chart = slide.locator(".tot-chart svg[role=img]");

  for (const { id, steps } of SLIDES) {
    await page.evaluate(target => CracktroDeck.deck().go(target, { restart: true }), id);
    await settle();

    // Verify single Animation Graph with viz output (and scene3D on rrt-star).
    const graphInfo = await page.evaluate(() => CracktroDeck.deck().inspectGraph());
    assert.ok(graphInfo.outputs.includes("viz"), `${id}: graph owns viz`);
    if (id === "rrt-star") assert.ok(graphInfo.outputs.includes("scene3D"), "rrt-star: graph owns scene3D");

    for (let stepIdx = 0; stepIdx < steps; stepIdx++) {
      if (stepIdx > 0) {
        assert.ok(await page.evaluate(() => CracktroDeck.deck().step(1)));
        await settle();
      }
      assert.ok((await chart.getAttribute("aria-label"))?.trim().length > 10, `${id} step ${stepIdx}: accessible summary`);

      // Check that no SVG text labels clip outside the chart viewport or collide.
      const textIssues = await viewport.evaluate(el => {
        const rect = el.getBoundingClientRect(), problems = [];
        const labels = [...el.querySelectorAll(".tot-chart svg text")].map(n => [n.textContent, n.getBoundingClientRect()]);
        for (const [idx, [txt, r]] of labels.entries()) {
          if (r.width === 0 || r.height === 0) continue;
          if (r.left < rect.left - 2 || r.top < rect.top - 2 || r.right > rect.right + 2 || r.bottom > rect.bottom + 2)
            problems.push(`clipped: ${txt}`);
          for (const [other, q] of labels.slice(0, idx)) {
            if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 &&
                Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2)
              problems.push(`overlap: ${txt} / ${other}`);
          }
        }
        return problems;
      });
      assert.deepEqual(textIssues, [], `${id} step ${stepIdx}: legible non-overlapping labels`);

      if (axe && stepIdx === 0) {
        const violations = await slide.evaluate(async el => {
          const report = await window.axe.run(el, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
          return report.violations.map(v => [v.id, v.nodes[0]?.failureSummary]);
        });
        assert.deepEqual(violations, [], `${id}: WCAG 2.1 AA clean`);
      }

      if (id === "rrt-star" && stepIdx === 6) {
        const canvas = slide.locator(".tot-spatial[data-rendered] canvas");
        await canvas.waitFor();
        assert.ok(await canvas.evaluate(c => {
          const gl = c.getContext("webgl2"), px = new Uint8Array(c.width * c.height * 4);
          gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
          return px.some((v, k) => k % 4 === 3 && v > 0);
        }), "rrt-star: 3D spatial view renders geometry");
      }

      if (process.env.VIZ_TOT_SHOTS && (stepIdx === Math.min(2, steps - 1) || (id === "rrt-star" && stepIdx === 6))) {
        await page.screenshot({ path: join(process.env.VIZ_TOT_SHOTS, `tot-${id}-step-${stepIdx}.png`) });
      }
    }

    // Reversible transitions: back one step and forward restores identical pixels under reduced motion.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await settle();
    const settledShot = await viewport.screenshot();
    assert.ok(await page.evaluate(() => CracktroDeck.deck().step(-1)));
    await settle();
    assert.ok(await page.evaluate(() => CracktroDeck.deck().step(1)));
    await settle();
    assert.ok((await viewport.screenshot()).equals(settledShot), `${id}: reversible step parity`);
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // Static capture parity.
    const cap = await page.evaluate(target => CracktroDeck.deck().capture(target, { image: false }), id);
    assert.equal(cap.final, "still", `${id}: static capture settles`);
  }

  // Representative interactive worker checks:
  // 1. SARSOP audience prediction button advances to posterior reveal and updates explanation.
  await page.evaluate(() => CracktroDeck.deck().go("sarsop", { restart: true }));
  await settle();
  await slide.getByRole("button", { name: "Toward Channel" }).click();
  await settle();
  assert.match(await slide.locator(".tot-finding p").innerText(), /Correct: Clear boosts Channel/);

  // 2. UpSet sort/mode selector dispatches a real Web Worker job and updates scene in place.
  await page.evaluate(() => CracktroDeck.deck().go("upset", { restart: true }));
  await settle();
  assert.ok(await page.evaluate(() => CracktroDeck.deck().step(1)));
  await settle();
  const beforeJobs = workerJobs;
  const workerDone = page.waitForEvent("worker", w => w.url().endsWith("/viz-worker.js"));
  await slide.locator("#upset-sort").selectOption("inclusive:degree");
  await workerDone;
  await page.waitForFunction(() => document.querySelector(".active.tot-lab .tot-chart svg")?.getAttribute("aria-label")?.includes("inclusive"));
  await settle();
  assert.ok(workerJobs > beforeJobs, "UpSet control change ran in a Web Worker");

  assert.deepEqual(errors, []);
});
