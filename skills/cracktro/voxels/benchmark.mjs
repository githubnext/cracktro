import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { findChrome, launch, serve } from "../perf/perf.mjs";

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  software: { type: "boolean" }, inside: { type: "boolean" }, ortho: { type: "boolean" }, runs: { type: "string", default: "5" },
  quality: { type: "string", default: "high" },
} });
const chrome = findChrome();
if (!chrome) throw Error("Chrome required; set CHROME_PATH");
const server = await serve(fileURLToPath(new URL("../", import.meta.url)));
const browser = launch(chrome, values.software ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [], 180000);
try {
  const works = positionals.length ? positionals : ["discrete","dense","heightfield","city","checker","dirty"];
  for (const work of works) for (const backend of ["bricks","instances"]) {
    const params = new URLSearchParams({ work, backend, quality: values.quality, runs: values.runs, measure: "" });
    for (const flag of ["inside","ortho"]) if (values[flag]) params.set(flag, "");
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (method, args) => browser.send(method, args, sessionId);
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/voxels/benchmark.html?${params}` });
    const deadline = Date.now() + 240000;
    for (;;) {
      await delay(200);
      const { root } = await send("DOM.getDocument", { depth: 3 });
      const body = root.children.find(n => n.nodeName === "HTML")?.children.find(n => n.nodeName === "BODY");
      const attrs = body?.children.find(n => n.nodeName === "OUTPUT")?.attributes ?? [];
      if (attrs.includes("data-error")) throw Error(attrs[attrs.indexOf("data-error")+1]);
      if (attrs.includes("data-row")) {
        const row = JSON.parse(attrs[attrs.indexOf("data-row")+1]);
        console.log(JSON.stringify({ ...row, inside: !!values.inside, ortho: !!values.ortho }));
        break;
      }
      if (Date.now() >= deadline) throw Error(`Timed out: ${work}/${backend}`);
    }
    await browser.send("Target.closeTarget", { targetId });
  }
} finally {
  await browser.close();
  server.close();
}
