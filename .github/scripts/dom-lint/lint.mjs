import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { lintHTML, lintJS } from "./rule.mjs";

// Dynamic code evaluation is refused everywhere except tests, which load runtime slices and drive Chrome,
// and these reviewed files. Do not grow this list: parse data instead of evaluating it.
const tests = /\.(test|spec)\.m?js$/;
const evalAllowed = new Set([
  // Browser drivers that run serialized functions in the deck page through Playwright or the DevTools protocol.
  "skills/cracktro/a11y/lint-axe.mjs",
  "skills/cracktro/a11y/lint-contrast.mjs",
  "skills/cracktro/a11y/scan.js",
  "skills/cracktro/graph/bench.mjs",
  "skills/cracktro/perf/perf.mjs",
  "skills/cracktro/story/rank.mjs",
  "skills/cracktro/verify/diagnose.mjs",
  "skills/cracktro/verify/gallery.mjs",
  "skills/cracktro/verify/overflow.mjs",
  "skills/cracktro/verify/shoot.mjs",
  "skills/cracktro/verify/smoke.mjs",
  "skills/cracktro/verify/social.mjs",
  // Loads the vendored classic-script msagl bundle in an isolated vm context.
  "skills/cracktro/graph/layout.mjs",
  // Pre-existing evaluation of deck object literals; replace with a literal parser.
  "skills/cracktro/refresh/evidence.mjs",
  "skills/cracktro/refresh/grade-the-session-not-just-the-answer.mjs",
]);

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trimEnd();
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard",
  "--", "*.js", "*.mjs", "*.cjs", "*.html"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
for (const file of files) {
  const source = readFileSync(join(root, file), "utf8");
  let findings;
  try {
    findings = file.endsWith(".html") ? lintHTML(source) : lintJS(source, {
      sourceType: file.endsWith(".cjs") ? "commonjs" : "module",
    });
  } catch (error) {
    throw new Error(`Cannot lint ${file}: ${error.message}`, { cause: error });
  }
  for (const { line, rule, name } of findings) {
    if (rule === "dom") {
      console.error(name.startsWith("document.")
        ? `${file}:${line}: use DOM operations instead of ${name}`
        : `${file}:${line}: use DOM operations instead of ${name} (only assigning an empty string is allowed)`);
    } else if (!tests.test(file) && !evalAllowed.has(file)) {
      console.error(`${file}:${line}: do not evaluate code (${name}); parse data or call functions directly`);
    } else continue;
    process.exitCode = 1;
  }
}
for (const file of evalAllowed) {
  if (!files.includes(file)) {
    console.error(`${file}: listed in evalAllowed but not found`);
    process.exitCode = 1;
  }
}
