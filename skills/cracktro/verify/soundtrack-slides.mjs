#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { declaredSoundtrack, generatedReferenceIds, selectSlides, walkSlides, withDeckPage } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/soundtrack-slides.mjs <url> [--score <file>] [--quiet <id>] [--timeout <ms>]

Print the soundtrack grader's --slides manifest from the live deck: every slide
in navigation order (generated references and band headers included) with its
id, group and step count. The bibliography and generated ontology are marked
quiet. Repeat --quiet <id> to mark additional slides that must stay silent.
Add "speech" by hand where needed, then run soundtrack-grade.mjs.
--score <file> also saves the score the live deck declared (soundState().score)
as the grader's score.json; load the URL with the deck's opt-in query (?score=1).
Uses shoot.mjs's existing Playwright and browser lookup; no packages are installed.
`;

/** Read [{ id, group, steps, quiet? }] for every slide of a served deck; with `score`, { slides, score }. */
export function soundtrackSlides({ url, timeout = 10000, score = false, quiet: quietIds = [], ...options }) {
  return withDeckPage({ ...options, url, timeout }, async (page, slides) => {
    const declared = score ? await declaredSoundtrack(page) : undefined;
    const quiet = new Set(["bibliography", ...await generatedReferenceIds(page)]);
    if (quietIds.length) {
      for (const { id } of selectSlides(slides, quietIds)) quiet.add(id);
    }
    const manifest = [];
    await walkSlides(page, slides, { timeout, entryOnly: true, visit({ slide: { id, group }, state }) {
      manifest.push({ id, group, steps: state.steps?.[1] ?? 0, ...(quiet.has(id) && { quiet: true }) });
    } });
    return score ? { slides: manifest, score: declared } : manifest;
  });
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true,
      options: { help: { type: "boolean" }, score: { type: "string" }, quiet: { type: "string", multiple: true },
        timeout: { type: "string", default: "10000" } } });
    if (values.help || !positionals[0]) {
      process.stdout.write(HELP);
      process.exitCode = values.help ? 0 : 2;
    } else {
      const timeout = Number(values.timeout);
      if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
      const options = { url: positionals[0], timeout, quiet: values.quiet };
      if (values.score === undefined) console.log(JSON.stringify(await soundtrackSlides(options), null, 1));
      else {
        const { slides, score } = await soundtrackSlides({ ...options, score: true });
        if (!score) throw new Error("The deck declares no soundtrack at this URL; add its opt-in query (for example ?score=1).");
        writeFileSync(values.score, JSON.stringify(score, null, 1) + "\n");
        console.log(JSON.stringify(slides, null, 1));
      }
    }
  } catch (error) {
    console.error(`cracktro soundtrack-slides: ${error.message}`);
    process.exitCode = 1;
  }
}
