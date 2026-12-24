import { globSync, readFileSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { levels, roles } from "../../skills/cracktro/story/model-routing.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const skill = "skills/cracktro/";
const coordinator = skill + "child-sessions-coordinate.md";
const assignments = skill + "child-sessions-roles.md";
const summary = "Reserve Opus or Astra with high reasoning for story planning. Use cheaper models for other work.";
const reviewer = `fresh read-only reviewer (${roles["Rank reviewer"][0]})`;

export function readInstructions() {
  const paths = globSync(["skills/**/*.md", "AGENTS.md", "README.md", ".github/agents/**/*.md",
    ".github/instructions/**/*.md", ".github/prompts/**/*.md", ".github/copilot-instructions.md"], {
    cwd: root, exclude: ["**/node_modules/**"],
  });
  return new Map(paths.sort().map(path => [path.split(sep).join("/"), readFileSync(join(root, path), "utf8")]));
}

const examples = ids => ids.map(id => `\`${id}\``).join(" or ");
const modelRows = Object.entries(levels).map(([hint, { when, models, fallback }]) =>
  `| ${hint} | ${when} | ${examples(models)}${fallback ? `; ${examples(fallback)} if needed` : ""} |`);

// Outside the managed cells, reference the policy instead of restating it.
const directives = [
  /\b(?:opus|astra|haiku|sonnet|luna|sol|claude-[\w.-]+|gpt[- ]\d[\w.-]*)\b/i,
  /\b(?:large|small|medium|fast|standard)\s*\/\s*(?:none|low|medium|high|xhigh|max)\b/i,
  /\b(?:none|low|medium|high|xhigh|max)[ -]reasoning\b/i,
  /\b(?:use|choose|prefer|select|assign|default to|child|reviewer|producer|agent)\b.{0,35}\b(?:larger?|small(?:er)?|cheap(?:er)?|premium|fast) models?\b/i,
  /\b(?:models?.{0,50}(?:unset|inherit\w*)|inherit\w*.{0,40}models?)\b/i,
  /^model\s*:|\b(?:kickoff\.model|reasoning[_ -]effort|auto_tier)\s*["'`]?\s*[:=]/i,
];

function syncTable(file, lines, scan, report, write) {
  const header = file === coordinator ? "| Model / effort | When | Example host model IDs |" :
    "| Role | Phase | Preload | Inputs | Writes, then stops | Model / effort |";
  const start = lines.indexOf(header);
  const separator = header.replace(/\|[^|]+/g, "|---");
  if (start < 0 || lines.lastIndexOf(header) !== start || lines[start + 1] !== separator) {
    report(0, `expected one routing table with header ${header}`);
    return;
  }
  const seen = new Set();
  let i = start + 2;
  for (; lines[i]?.startsWith("|"); i++) {
    let expected;
    if (file === coordinator) {
      expected = modelRows[i - start - 2];
      scan[i] = "";
    } else {
      const cells = lines[i].split("|");
      const role = cells[1].trim();
      if (cells.length !== 8 || cells.at(-1).trim() || !Object.hasOwn(roles, role) || seen.has(role)) {
        report(i, `invalid, unknown or duplicate role row: ${role}`);
        continue;
      }
      seen.add(role);
      scan[i] = cells.slice(0, -2).join("|");
      expected = `${scan[i]}| ${roles[role][0]} |`;
    }
    if (expected && lines[i] !== expected) {
      if (write) lines[i] = expected;
      else report(i, `expected ${expected}`);
    }
  }
  if (file === coordinator && i - start - 2 !== modelRows.length)
    report(start, `expected ${modelRows.length} model levels`);
  if (file === assignments) {
    for (const role of Object.keys(roles)) if (!seen.has(role)) report(start, `missing role: ${role}`);
  }
}

export function checkRouting(files, write = false) {
  const errors = [], updates = new Map();
  const link = "child-sessions-coordinate.md#model-and-reasoning";
  const required = new Map([
    [coordinator, ["### Model and reasoning", "kickoff.model", "kickoff.reasoning_effort", "child-sessions-roles.md#roles-and-preloads"]],
    [skill + "remake-card.md", [reviewer]],
  ]);
  for (const file of ["SKILL.md", "README.md", "coordinator-card.md", "child-sessions.md", "child-sessions-roles.md",
    "paper/SKILL.md", "optimize/SKILL.md", "playtest/SKILL.md"]) {
    const parts = [file.includes("/") ? `(../${link})` : `(${link})`];
    if (file === "SKILL.md" || file === "README.md") parts.push(summary);
    if (file === "coordinator-card.md") parts.push("child-sessions-roles.md");
    if (file.endsWith("/SKILL.md")) parts.push("modelHint");
    required.set(skill + file, parts);
  }
  for (const [file, parts] of required) {
    for (const part of parts) {
      if (!files.get(file)?.includes(part)) errors.push(`${file}: missing ${part}`);
    }
  }

  for (const [file, text] of files) {
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    const lines = text.split(eol);
    const report = (i, message) => errors.push(`${file}:${i + 1}: ${message}`);
    const scan = [...lines];
    if (file === coordinator || file === assignments) syncTable(file, lines, scan, report, write);
    for (const [i, line] of scan.entries()) {
      let rest = line;
      if (file === skill + "SKILL.md" || file === skill + "README.md") rest = rest.replace(summary, "");
      if (file === skill + "remake-card.md") rest = rest.replace(reviewer, "");
      if (directives.some(pattern => pattern.test(rest)) || (file.endsWith(".agent.md") && /^\s+model\s*:/i.test(rest)))
        report(i, "unexpected model guidance; link to child-sessions-coordinate.md#model-and-reasoning instead");
    }
    if (write && lines.join(eol) !== text) updates.set(file, lines.join(eol));
  }
  return { errors, updates };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && !["--check", "--write"].includes(args[0])))
    throw new Error("Usage: node .github/scripts/model-routing.mjs [--check|--write]");
  const { errors, updates } = checkRouting(readInstructions(), args[0] === "--write");
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else {
    for (const [file, text] of updates) writeFileSync(join(root, file), text);
    console.log(`Model routing: ${Object.keys(roles).length} roles checked, ${updates.size} files updated.`);
  }
}
