#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { captureSlides, parseCLI as parseShootCLI, walkSlides, withDeckPage } from "./shoot.mjs";
import { checkStepHooks } from "./step-hooks.mjs";

export const HELP = `Usage: node <skill-dir>/verify/walk.mjs <url> [ids] [options]

Visit every slide's initial frame and every consumed step, reporting status.
Fail on browser console errors or uncaught page errors, including during load.
Fail on stepped slides missing a required lifecycle hook.
Optional ids select comma-separated slide ids (or pass multiple arguments).

  --out <directory>  Save a PNG at every visited position
  --timeout <ms>     Load/settle timeout (default: 10000)
  --max-steps <n>    Safety limit per slide (default: 1000)
  --help             Show help without requiring a browser

Uses shoot.mjs's existing Playwright and browser lookup; no packages are installed.
`;

export const parseCLI = args => parseShootCLI(args, { defaultOut: null });

export async function walk({ outDir, timeout = 10000, maxSteps = 1000, log = console.log, ...options }) {
  const result = await withDeckPage({ ...options, timeout }, async (page, slides) => {
    if (!slides.length) throw new Error("The deck has no slides.");
    await checkStepHooks(page, slides.map(slide => slide.id));
    let frames;
    if (outDir) {
      await mkdir(outDir, { recursive: true });
      frames = await captureSlides(page, slides, { outDir, timeout, maxSteps, log });
    } else {
      frames = await walkSlides(page, slides, { timeout, maxSteps, visit({ slide, step, state }) {
        log(`${slide.id} step ${step}${state.steps ? ` [${state.steps.join("/")}]` : ""}`);
      } });
    }
    return { slides: slides.length, frames };
  });
  log(`Walk passed: ${result.frames} positions across ${result.slides} slides; no console or page errors.`);
  return result;
}

if (isMain(import.meta.url)) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else await walk(options);
  } catch (error) {
    console.error(`cracktro walk: ${error.message}`);
    process.exitCode = 1;
  }
}
