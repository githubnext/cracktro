import { isMain } from "../is-main.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";
import { setTimeout as delay } from "node:timers/promises";

// Count visible changes, not rAF callbacks or messages queued by the worker.
export function graphRates(samples, seconds) {
  const counts = Array(seconds).fill(0);
  let previous;
  for (const [ms, value] of samples) {
    const second = Math.floor(ms / 1000);
    if (second >= 0 && second < seconds && value && value !== previous) counts[second]++;
    previous = value;
  }
  return { counts, average: counts.reduce((a, b) => a + b, 0) / seconds, minimum: Math.min(...counts) };
}

async function check([url, channel, duration = "16"]) {
  const seconds = Number(duration);
  if (!/^https?:\/\//.test(url) || !/^--[\w-]+$/.test(channel) ||
      !Number.isSafeInteger(seconds) || seconds < 1 || seconds > 600)
    throw new Error("Usage: node perf/graph-fps.mjs <http(s)://deck/#slide> <--channel> [seconds: 1-600]");
  const browser = await launchBrowser(await loadPlaywright());
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "no-preference" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    if (!response?.ok()) throw new Error(`Cannot load deck: HTTP ${response?.status()}`);
    await page.locator(".slide.active").waitFor();
    const session = await page.context().newCDPSession(page);
    await session.send("DOM.enable");
    const { root } = await session.send("DOM.getDocument");
    const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector: ".slide.active" });
    const property = new RegExp(`(?:^|;)\\s*${channel}:\\s*([^;]+)`);
    const read = style => property.exec(style)?.[1];
    const samples = [];
    // The applier writes each slot at most once per rAF. Observe the host
    // without injecting a second loop or forcing computed style/layout.
    const start = performance.now() + 1000;
    async function record() {
      const { attributes } = await session.send("DOM.getAttributes", { nodeId });
      for (let i = 0; i < attributes.length; i += 2)
        if (attributes[i] === "style") samples.push([performance.now() - start, read(attributes[i + 1])]);
    }
    await record();
    session.on("DOM.inlineStyleInvalidated", ({ nodeIds }) => {
      if (nodeIds.includes(nodeId)) record().catch(error => errors.push(error.message));
    });
    await delay(seconds * 1000 + 1000);
    if (errors.length) throw new Error(errors.join("\n"));
    if (!samples.some(([, value]) => value)) throw new Error(`No inline ${channel} on the active slide`);
    const { counts, average, minimum } = graphRates(samples, seconds);
    console.log(`${channel}: ${counts.join(", ")} fps; average ${average.toFixed(1)}, minimum ${minimum} (required 30, target 60)`);
    return minimum >= 30 ? 0 : 1;
  } finally {
    await browser.close();
  }
}

if (isMain(import.meta.url)) {
  try { process.exitCode = await check(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; }
}
