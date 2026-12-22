#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { browserLaunchDetails, launchBrowser, loadPlaywright, resolvedPlaywrightEntry } from "./shoot.mjs";

export const HELP = `Usage: node <skill-dir>/verify/preflight.mjs [options]

Validate the Playwright module resolved by shoot.mjs and launch one real browser.
This command never installs packages or downloads a browser.

  --json  Print one compact capability record instead of human-readable text
  --help  Show this help
`;

async function packageInfo(moduleEntry) {
  let dir = dirname(moduleEntry);
  for (let depth = 0; depth < 8; depth++, dir = dirname(dir)) {
    try {
      const pkg = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
      if (pkg.name && pkg.version) return { name: pkg.name, version: pkg.version };
    } catch {}
    if (dirname(dir) === dir) break;
  }
  return { name: "unknown", version: "unknown" };
}

export async function preflightBrowser({
  cwd = process.cwd(),
  env = process.env,
  load = loadPlaywright,
  launch = launchBrowser,
} = {}) {
  try {
    const chromium = await load(cwd);
    const browser = await launch(chromium, env);
    try {
      const entry = resolvedPlaywrightEntry(chromium);
      const pkg = entry ? await packageInfo(entry) : { name: "unknown", version: "unknown" };
      return {
        ok: true,
        status: "browser-ready",
        module: pkg.name,
        version: pkg.version,
        ...browserLaunchDetails(browser),
        args: env.CRACKTRO_SHOOT_CHROME_ARGS || null,
      };
    } finally {
      await browser.close();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      status: "browser-unavailable",
      error: message,
      recipe: 'npm ci --prefix "$SKILL_DIR" --ignore-scripts --no-audit --no-fund && "$SKILL_DIR/node_modules/.bin/playwright" install chromium',
    };
  }
}

export function printPreflight(record, json = false) {
  if (json) {
    console.log(JSON.stringify(record));
    return;
  }
  if (record.ok) {
    const browser = record.channel ? `channel=${record.channel}` : `executable=${record.executable}`;
    console.log(`Browser ready: ${record.module}@${record.version}; ${browser}`);
  } else {
    console.error(`Browser unavailable: ${record.error}`);
    console.error(`Approved setup recipe: ${record.recipe}`);
  }
}

async function main(args) {
  const { values } = parseArgs({
    args,
    allowPositionals: false,
    options: { json: { type: "boolean" }, help: { type: "boolean" } },
  });
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  const record = await preflightBrowser();
  printPreflight(record, values.json);
  return record.ok ? 0 : 2;
}

if (isMain(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
