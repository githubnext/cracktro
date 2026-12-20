import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { isMain } from "../is-main.mjs";
import { withBrowserPage } from "./shoot.mjs";

// A session can replay a path or choose the next action from each rendered frame.
// Never expose the page, author metadata or selectors to the decision maker.
export async function explore({ url, out, limit = 24, timeout = 10000, signal }, decide) {
  if (!["https:", "http:", "file:"].includes(new URL(url).protocol))
    throw new Error("Use a local file or HTTP(S) preview");
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("Invalid action limit");
  if (out) await mkdir(out, { recursive: true });
  return withBrowserPage({ url, timeout }, async page => {
    const trace = [];
    const origin = new URL(url).origin;
    await page.waitForLoadState("load");
    for (let step = 0; step <= limit; step++) {
      signal?.throwIfAborted();
      if (new URL(page.url()).origin !== origin) throw new Error("Left deck origin");
      const image = out && join(out, `${step}.png`);
      if (image) await page.screenshot({ path: image });
      const frame = { step, image, view: await page.locator("body").ariaSnapshot() };
      const action = await decide(frame);
      trace.push({ ...frame, action });
      if (!action) return trace;
      if (step === limit) throw new Error("Playtest action budget exhausted");
      if (typeof action.key === "string" && /^(Arrow(Right|Left|Up|Down)|Enter|Space|Escape|Tab|Shift\+Tab)$/.test(action.key)) {
        await page.keyboard.press(action.key);
      } else if (typeof action.button === "string" && action.button.trim()) {
        await page.getByRole("button", { name: action.button, exact: true }).click();
      } else {
        throw new Error("Expected navigation key or accessible button name");
      }
      if (action.expect) await page.getByText(action.expect, { exact: false }).first().waitFor();
    }
  });
}

if (isMain(import.meta.url)) {
  const [url, path, out] = process.argv.slice(2);
  if (!url || !path) throw new Error("Usage: playtest.mjs URL actions.json [capture-dir]");
  const actions = JSON.parse(await readFile(path, "utf8"));
  if (!Array.isArray(actions) || actions.some(a => !a || typeof a !== "object"))
    throw new Error("Expected an array of actions");
  console.log(JSON.stringify(await explore({ url, out }, ({ step }) => actions[step]), null, 2));
}
