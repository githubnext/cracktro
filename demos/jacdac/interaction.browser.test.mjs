import assert from "node:assert/strict";
import { test } from "node:test";
import { workspace } from "../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../skills/cracktro/verify/shoot.mjs";

test("the staged Jacdac deck supports offline bench traffic, worker input and layout round trips", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const { server, url } = await workspace(["preview", "demos/jacdac", "--port", "0"], undefined, { freshPreview: true });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.stack ?? error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.route("**/*", route => new URL(route.request().url()).origin === new URL(url).origin
    ? route.continue() : route.abort());
  const deck = new URL("/demos/jacdac/", url);
  const slide = page.locator(".jd-slide.active");
  await page.goto(`${deck}#lab`);
  await slide.getByRole("button", { name: "Toggle Thermometer A" }).click();
  await slide.getByText("ambient · Thermometer A #1", { exact: true }).waitFor();
  await slide.getByRole("button", { name: "Toggle Lamp" }).click();
  await slide.getByText("indicator · Lamp #1", { exact: true }).waitFor();
  await slide.getByRole("button", { name: "Turn lamp on" }).click();
  await slide.getByRole("button", { name: "Read + request ACK" }).click();
  const filter = slide.getByRole("combobox", { name: "Packet filter" });
  await filter.selectOption("Advertisement");
  const advertisement = slide.getByRole("button", { name: "Advertisement · Thermometer A · Control" }).first();
  await advertisement.focus();
  const focusedPacket = await page.locator(":focus").getAttribute("data-packet");
  assert.ok(focusedPacket);
  const counters = slide.getByText(/^JDOM · \d+ frames/);
  const frameCount = text => Number(text.match(/(\d+) frames/)[1]);
  const before = frameCount(await counters.textContent());
  await page.waitForFunction(count =>
    Number(document.querySelector(".jd-slide.active .jd-counts")?.textContent.match(/(\d+) frames/)?.[1]) >= count + 6, before);
  assert.equal(await page.locator(":focus").getAttribute("data-packet"), focusedPacket,
    "background advertisements must not replace the packet under keyboard focus");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(":focus").getAttribute("aria-pressed"), "true");
  await filter.selectOption("ACK");
  await slide.getByRole("button", { name: "ACK · Thermometer A · CRC-ACK" }).first().click();
  await slide.getByText("CRC / ACK flag", { exact: true }).waitFor();
  await page.keyboard.press("i");
  await page.locator('[data-cr-panel="lab"]').waitFor();
  await page.keyboard.press("Escape");
  await page.locator('[data-cr-frame="lab"] [data-cr-part="visual"]').waitFor();
  await page.keyboard.press("Enter");
  await page.locator('[data-cr-panel="lab"]').waitFor();
  await page.keyboard.press("i");
  await slide.getByText("ambient · Thermometer A #1", { exact: true }).waitFor();
  assert.equal(await filter.inputValue(), "ACK");
  if (process.env.JACDAC_LAB_SCREENSHOT) {
    await filter.selectOption("");
    await slide.getByRole("button", { name: "Read + request ACK" }).click();
    await slide.getByRole("button", { name: "Toggle Button" }).click();
    await slide.getByText("trigger · Button #1", { exact: true }).waitFor();
    await slide.getByRole("button", { name: "Press button" }).click();
    await slide.getByRole("button", { name: "Release button" }).click();
    await filter.selectOption("Report");
    await slide.getByRole("button", { name: "Report · Thermometer A · Temperature" }).first().click();
    await page.locator(".stage").screenshot({ path: process.env.JACDAC_LAB_SCREENSHOT });
  }
  await slide.getByRole("button", { name: "Toggle Thermometer B" }).click();
  await slide.getByRole("button", { name: "Swap bound thermometer" }).click();
  await slide.getByText("ambient · Thermometer B #1", { exact: true }).waitFor();
  await page.goto(`${deck}#wire`);
  await slide.getByText("ambient · Thermometer B #1", { exact: true }).waitFor();
  await slide.getByRole("button", { name: "Read + request ACK" }).click();
  await slide.getByRole("combobox", { name: "Packet filter" }).selectOption("ACK");
  await slide.getByRole("button", { name: "ACK · Thermometer B · CRC-ACK" }).first().waitFor();
  await page.goto(`${deck}#tradeoffs`);
  await slide.getByText(/22.1% offered wire load/).waitFor();
  const compare = slide.getByRole("table", { name: /Bus trade-offs/ });
  assert.deepEqual(await compare.getByRole("columnheader").allTextContents(), ["Jacdac", "I²C", "SPI", "Direct wiring"]);
  assert.deepEqual(await compare.getByRole("rowheader").allTextContents(),
    ["Throughput", "Latency", "Module RAM", "Cost", "Reliability", "Composability"]);
  await slide.getByRole("slider", { name: "Streaming devices" }).press("End");
  await slide.getByText(/70.8% offered wire load/).waitFor();
  await slide.getByRole("slider", { name: "Reports per device (Hz)" }).press("End");
  await slide.getByText(/274.3% offered wire load.*exceeds capacity/).waitFor();
  await page.goto(`${deck}#twins`);
  await page.reload();
  const plugA = slide.getByRole("button", { name: "Toggle Thermometer A" });
  const plugB = slide.getByRole("button", { name: "Toggle Thermometer B" });
  await plugA.click();
  await slide.getByText("ambient · Thermometer A #1", { exact: true }).waitFor();
  await plugB.click();
  await slide.getByRole("slider", { name: "Thermometer B temperature" }).press("End");
  const read = slide.getByRole("button", { name: "Read temperature" });
  const temperature = slide.getByText(/^Temperature report: \d+\.\d °C\.$/);
  await read.press("Enter");
  await temperature.waitFor();
  assert.ok(Math.abs(Number((await temperature.textContent()).match(/[\d.]+/)[0]) - 22) < 1);
  assert.equal(await read.evaluate(button => button === document.activeElement), true);
  await slide.getByRole("button", { name: "Swap bound thermometer" }).click();
  await slide.getByText("ambient · Thermometer B #1", { exact: true }).waitFor();
  await read.press("Enter");
  await temperature.waitFor();
  assert.ok(Math.abs(Number((await temperature.textContent()).match(/[\d.]+/)[0]) - 50) < 1);
  assert.deepEqual(errors, []);
});
