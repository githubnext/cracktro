import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { workspace } from "../../../skills/cracktro/workspace.mjs";
import { launchBrowser, loadPlaywright } from "../../../skills/cracktro/verify/shoot.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));

test("@browser takeaway keeps same-cadence packets visible as bitrate falls", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }

  const preview = await workspace(["preview", "demos/odyssey", "--root", root, "--port", "0"]);
  t.after(() => preview.server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(`${preview.url}#takeaway`);
  await page.getByRole("heading", { name: "The OS estimates; apps decide" }).waitFor();
  await page.evaluate(() => window.CracktroDeck.deck().whenSettled({ timeout: 10000 }));

  const measure = () => page.locator(".slide.active [data-call-packet]").evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      center: box.left + box.width / 2,
      width: box.width,
      visible: element.getClientRects().length > 0 && box.width > 0 && box.height > 0 &&
        style.display !== "none" && style.visibility === "visible" && Number(style.opacity) > 0,
    };
  }));
  const checkPackets = packets => {
    assert.equal(packets.length, 9);
    assert.ok(packets.every(packet => packet.visible), "all call packets remain visible");
    const gaps = packets.slice(1).map((packet, index) => packet.center - packets[index].center);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1, "packet spacing remains even");
  };

  const before = await measure();
  checkPackets(before);
  await page.getByRole("button", { name: "Next step" }).click();
  await page.waitForFunction(width => {
    const packet = document.querySelector(".slide.active [data-call-packet]");
    return packet && packet.getBoundingClientRect().width < width * .75;
  }, before[0].width);
  const after = await measure();
  checkPackets(after);
  for (const [index, packet] of after.entries()) {
    assert.ok(packet.width < before[index].width * .75, `packet ${index + 1} gets narrower`);
    assert.ok(Math.abs(packet.center - before[index].center) < 1, `packet ${index + 1} stays in place`);
  }
});
