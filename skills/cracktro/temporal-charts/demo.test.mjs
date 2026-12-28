import assert from "node:assert/strict";
import { test } from "node:test";
import { findChrome, fixtureURL, launch } from "../perf/perf.mjs";

const chrome = findChrome();
test("@browser the playback strip matches the static history after seeking, finishing and replaying", {
  skip: !chrome && "no Chrome/Chromium found (set CHROME_PATH)",
}, async t => {
  const browser = launch(chrome, []);
  try {
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, params) => browser.send(method, params, sessionId);
    await send("Page.enable");
    const loaded = new Promise(resolve => browser.on(event => {
      if (event.sessionId === sessionId && event.method === "Page.loadEventFired") resolve();
    }));
    await send("Page.navigate", { url: (await fixtureURL(t, "temporal-charts/demo.html")).href });
    await loaded;
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression: `(async () => {
        const slider = document.querySelector("input"), play = document.querySelector("#play");
        const counts = () => [...document.querySelectorAll("#strip b")].map(b => b.textContent).join("");
        const frames = [counts()];
        for (let i = 1; i <= 5; i++) {
          slider.value = i;
          slider.dispatchEvent(new Event("input"));
          frames.push(counts());
        }
        play.click();
        await new Promise((resolve, reject) => {
          const end = setTimeout(() => { observer.disconnect(); reject(Error("Playback did not finish")); }, 5000);
          const observer = new MutationObserver(() => {
            if (play.textContent === "Replay") { clearTimeout(end); observer.disconnect(); resolve(); }
          });
          observer.observe(play, { childList: true });
        });
        frames.push(counts());
        play.click();
        play.click();
        document.querySelectorAll("#strip button")[3].click();
        document.querySelectorAll("#history button")[3].click();
        return [frames, counts(), slider.value, play.textContent,
          document.querySelector("#station-title").textContent,
          document.querySelector('#history [aria-current="time"]').getAttribute("aria-label")];
      })()`,
      awaitPromise: true, returnByValue: true,
    });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
    assert.deepEqual(result.value, [
      ["941111", "494111", "149411", "114941", "111494", "111149", "191114"], "114941", "3", "Play",
      "Station D / arrival history", "Minute 3: 9 arrivals at D",
    ]);
  } finally {
    await browser.close();
  }
});
