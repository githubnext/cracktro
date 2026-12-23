#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { parseArgs } from "node:util";
import { withDeckPage } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/soundtrack-slides.mjs <url> [--timeout <ms>]

Print the soundtrack grader's --slides manifest from the live deck: every slide
in navigation order (generated bibliography and band headers included) with its
id, group and step count. The bibliography is marked quiet. Add "speech" and
"quiet" for your own slides by hand, then run soundtrack-grade.mjs.
Uses shoot.mjs's existing Playwright and browser lookup; no packages are installed.
`;

/** Read [{ id, group, steps, quiet? }] for every slide of a served deck. */
export function soundtrackSlides({ url, timeout = 10000, ...options }) {
  return withDeckPage({ ...options, url, timeout }, async (page, slides) => {
    const manifest = [];
    for (const { id, group, index } of slides) {
      const total = await page.evaluate(async ({ index, timeout }) => {
        const deck = window.CracktroDeck.deck();
        deck.go(index, { restart: true });
        await deck.whenSettled({ timeout });
        return deck.state().steps?.[1] ?? 0;
      }, { index, timeout });
      manifest.push({ id, group, steps: total, ...(id === "bibliography" && { quiet: true }) });
    }
    return manifest;
  });
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true,
      options: { help: { type: "boolean" }, timeout: { type: "string", default: "10000" } } });
    if (values.help || !positionals[0]) {
      process.stdout.write(HELP);
      process.exitCode = values.help ? 0 : 2;
    } else {
      const timeout = Number(values.timeout);
      if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
      console.log(JSON.stringify(await soundtrackSlides({ url: positionals[0], timeout }), null, 1));
    }
  } catch (error) {
    console.error(`cracktro soundtrack-slides: ${error.message}`);
    process.exitCode = 1;
  }
}
