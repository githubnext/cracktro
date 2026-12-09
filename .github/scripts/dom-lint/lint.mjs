import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { lintHTML, lintJS } from "./rule.mjs";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trimEnd();
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard",
  "--", "*.js", "*.mjs", "*.cjs", "*.html"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
for (const file of files) {
  const source = readFileSync(join(root, file), "utf8");
  try {
    const findings = file.endsWith(".html") ? lintHTML(source) : lintJS(source, {
      sourceType: file.endsWith(".cjs") ? "commonjs" : "module",
    });
    for (const { line, property } of findings) {
      console.error(`${file}:${line}: use DOM operations instead of ${property} (only assigning an empty string is allowed)`);
      process.exitCode = 1;
    }
  } catch (error) {
    throw new Error(`Cannot lint ${file}: ${error.message}`, { cause: error });
  }
}
