#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { extname, parse, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

const usage = "usage: fonts.mjs <font> --text <deck-file-or-directory> [--out <file.woff2>]";

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { text: { type: "string" }, out: { type: "string" }, help: { type: "boolean" } },
  });
  if (values.help) return console.log(usage);
  if (positionals.length !== 1 || !values.text) throw new Error(usage);
  const [font] = positionals;
  const { dir, name } = parse(font);
  const out = values.out ?? join(dir, `${name}.subset.woff2`);
  if (extname(out).toLowerCase() !== ".woff2") throw new Error("--out must name a .woff2 file");
  const helper = fileURLToPath(new URL("./fonts.py", import.meta.url));
  const result = spawnSync("python3", ["-B", helper, font, values.text, out], { stdio: "inherit" });
  if (result.error?.code === "ENOENT") throw new Error("fonts.mjs requires Python 3 (python3) with fontTools and Brotli.");
  if (result.error) throw result.error;
  if (result.signal) throw new Error(`Font subsetting stopped by ${result.signal}`);
  process.exitCode = result.status;
}

if (isMain(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
