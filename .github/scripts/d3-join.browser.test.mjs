import assert from "node:assert/strict";
import test from "node:test";
import { TEST_STORAGE_ARGS } from "../../skills/cracktro/perf/perf.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("D3 keeps native node identity with keys, not with index", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/d3", "--port", "0"]);
  t.after(() => server.close());
  const origin = new URL(url).origin;
  const browser = await launchBrowser(chromium, {
    ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const external = [];
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const d3 = page.waitForResponse(response => response.url() === `${url}d3-selection/d3-selection.js`);
  await page.goto(`${url}?motion=off#join`);
  assert.equal((await d3).ok(), true);

  const active = page.locator(".slide.active");
  const record = (lane, id) => active.locator(`[data-d3-lane="${lane}"] [data-d3-id="${id}"]`);
  const ids = lane => active.locator(`[data-d3-lane="${lane}"] [data-d3-id]`)
    .evaluateAll(rows => rows.map(row => row.dataset.d3Id));
  const stepTo = async number => {
    const current = Number(await active.getAttribute("data-step"));
    for (let i = Math.abs(current - number); i > 0; i--)
      await page.keyboard.press(current < number ? "ArrowRight" : "ArrowLeft");
    await active.and(page.locator(`[data-step="${number}"]`)).waitFor();
  };
  const finalStep = () => page.evaluate(() => CracktroDeck.deck().state().steps[1]);

  await record("key", "B").waitFor();
  const keyedB = await record("key", "B").elementHandle();
  const indexedB = await record("index", "B").elementHandle();
  assert.equal(await keyedB.getAttribute("data-d3-checked"), "true");
  assert.equal(await indexedB.getAttribute("data-d3-checked"), "true");
  await stepTo(await finalStep());

  assert.deepEqual(await ids("key"), ["C", "A", "B"]);
  assert.deepEqual(await ids("index"), ["C", "A", "B"]);
  assert.equal(await keyedB.evaluate(node => node === node.parentElement.querySelector('[data-d3-id="B"]')), true);
  assert.equal(await indexedB.evaluate(node => node === node.parentElement.querySelector('[data-d3-id="A"]')), true);
  assert.equal(await record("key", "B").getAttribute("data-d3-checked"), "true");
  assert.equal(await record("index", "A").getAttribute("data-d3-checked"), "true");
  await active.getByRole("button", { name: "Show evidence" }).click();
  const excerpt = page.getByRole("dialog").filter({ hasText: "Modern join: exit, merge, order" });
  await excerpt.getByText(/enter\.merge\(update\)\.order\(\)/).waitFor();
  await page.keyboard.press("Escape");
  await excerpt.waitFor({ state: "hidden" });
  await stepTo(0);
  assert.deepEqual(await ids("key"), ["A", "B", "C"]);
  assert.deepEqual(await ids("index"), ["A", "B", "C"]);

  await page.goto(`${url}?motion=off#replace`);
  await record("key", "B").waitFor();
  const removed = await record("key", "B").elementHandle();
  const retained = await record("key", "C").elementHandle();
  await stepTo(await finalStep());
  assert.deepEqual(await ids("key"), ["C", "A", "D"]);
  assert.equal(await removed.evaluate(node => node.isConnected), false);
  assert.equal(await retained.evaluate(node => node === node.parentElement.firstElementChild), true);
  assert.equal(await record("key", "D").getAttribute("data-d3-checked"), "false");
  await stepTo(0);
  assert.deepEqual(await ids("key"), ["A", "B", "C"]);

  await page.goto(`${url}?motion=off#finale`);
  await record("key", "B").waitFor();
  const checked = await record("key", "B").elementHandle();
  await stepTo(await finalStep());
  assert.deepEqual(await ids("key"), ["B", "D"]);
  assert.equal(await checked.evaluate(node => node === node.parentElement.firstElementChild), true);
  await stepTo(0);
  assert.deepEqual(await ids("key"), ["A", "B", "C"]);

  await page.goto(`${url}?view=reading#join`);
  await page.getByRole("heading", { name: "Same order. Different checked labels." }).waitFor();
  assert.equal(await page.evaluate(() => CracktroDeck.deck().setView()), "reading");
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(external, []);
});

test("Cracktro3D reveals the checked card, reverses, and leaves a readable still", { timeout: 45000 }, async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/d3", "--port", "0"]);
  t.after(() => server.close());
  const browser = await launchBrowser(chromium, {
    ...process.env,
    CRACKTRO_SHOOT_CHROME_ARGS: [...TEST_STORAGE_ARGS, "--enable-unsafe-swiftshader", process.env.CRACKTRO_SHOOT_CHROME_ARGS].join(" "),
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const engines = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith("/cracktro3d.js") && !request.url().includes("/deck/"))
      engines.push(request.url());
  });
  await page.goto(`${url}?layout=spatial#performance`);
  await page.locator('[data-cr-frame="cracktro3d"] .depth-front').waitFor();
  assert.deepEqual(engines, [], "the spatial preview is drawn without loading the renderer");
  await page.goto(`${url}#join`);
  await page.locator(".slide.active [data-d3-lane]").first().waitFor();
  assert.deepEqual(engines, [], "the 3D renderer is not fetched until its band is visited");

  const go = id => page.evaluate(id => CracktroDeck.deck().go(id, { restart: true }), id);
  const settle = () => page.evaluate(() => CracktroDeck.deck().whenSettled());
  const step = async direction => {
    await page.evaluate(direction => CracktroDeck.deck().step(direction), direction);
    await settle();
  };
  const active = page.locator(".slide.active");
  const stage = active.locator(".depth-stage[data-rendered]");
  const pose = () => stage.locator("canvas").evaluate(canvas => {
    const probe = document.createElement("canvas");
    probe.width = 256;
    probe.height = 96;
    const context = probe.getContext("2d");
    context.drawImage(canvas, 0, 0, probe.width, probe.height);
    const { data } = context.getImageData(0, 0, probe.width, probe.height);
    let mint = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3] === 255 && data[i + 1] - data[i] > 30 && data[i + 1] - data[i + 2] > 15) mint++;
    return { image: probe.toDataURL(), mint };
  });
  await go("cracktro3d");
  await settle();
  const front = await pose();
  assert.ok(front.mint < 20, "C fully occludes B from the front");
  assert.equal(engines.length, 1);

  await step(1);
  const oblique = await pose();
  assert.ok(oblique.mint > 200, "the new angle reveals the mint B card");
  await active.getByRole("heading", { name: "B never left." }).waitFor();
  await step(-1);
  assert.deepEqual(await pose(), front);

  const still = await page.evaluate(() => CracktroDeck.deck().capture("cracktro3d", { width: 640, height: 360 }));
  assert.equal(still.final, "still");
  assert.ok(still.image?.startsWith("data:image/png;"));
  assert.match(still.text, /B never left\./);

  await go("finale");
  await settle();
  assert.equal(await page.locator(".depth-stage canvas").count(), 0, "leave releases the scene");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go("cracktro3d");
  await settle();
  assert.deepEqual(await pose(), front);
  await step(1);
  assert.deepEqual(await pose(), oblique);

  await page.emulateMedia({ forcedColors: "active" });
  await go("finale");
  await go("cracktro3d");
  await settle();
  await step(1);
  assert.equal(await stage.count(), 0);
  await active.getByRole("heading", { name: "B never left." }).waitFor();
  assert.deepEqual(errors, []);
});
