// Installs a Cracktro skill from the action's own checkout (`uses: githubnext/cracktro@vX.Y.Z`) with
// `gh skill install --from-local`, then records upstream provenance in the installed front matter the way a
// remote `gh skill install` does, so `scaffold.mjs --version` reports the pinned release.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const SKILLS = new Set(["cracktro", "cracktro-setup"]);
const SKIP = new Set([".git", "node_modules"]);

// { repo, ref } of the action, from the runner context or its `_actions/<owner>/<repo>/<ref>` download path;
// null for a local `uses: ./` checkout, which stays unversioned.
export const actionSource = ({ repository = "", ref = "", path = "" } = {}) => {
  if (repository && ref) return { repo: repository, ref };
  const parts = resolve(path).split(sep);
  const at = parts.lastIndexOf("_actions");
  if (at < 0 || parts.length < at + 4) return null;
  return { repo: `${parts[at + 1]}/${parts[at + 2]}`, ref: parts.slice(at + 3).join("/") };
};

// Front matter with the installer's `local-path` replaced by remote-install provenance.
export const stampProvenance = (text, { repo, ref, skill }) => {
  const m = /^(---\r?\n)([\s\S]*?)(\r?\n---)/.exec(text);
  if (!m) throw new Error("SKILL.md has no front matter");
  const lines = m[2].split(/\r?\n/);
  let start = lines.findIndex(line => /^metadata:\s*$/.test(line));
  if (start < 0) { lines.push("metadata:"); start = lines.length - 1; }
  let end = start + 1;
  while (end < lines.length && /^\s+\S/.test(lines[end])) end++;
  const keep = lines.slice(start + 1, end).filter(line => !/^\s+(local-path|github-[\w-]+):/.test(line));
  const fullRef = RELEASE_TAG.test(ref) ? `refs/tags/${ref}` : ref;
  const entries = [`github-repo: ${repo}`, `github-ref: ${fullRef}`, `github-path: skills/${skill}`].map(e => `    ${e}`);
  lines.splice(start + 1, end - start - 1, ...keep, ...entries);
  return m[1] + lines.join("\n") + m[3] + text.slice(m[0].length);
};

// Installed `<skill>/SKILL.md` files under roots whose `local-path` metadata names this source.
export const findInstalled = (roots, skill, source, depth = 4) => {
  const found = [];
  const marker = `local-path: ${source}`;
  const walk = (dir, left) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (!entry.isDirectory() || SKIP.has(entry.name)) continue;
      const sub = join(dir, entry.name);
      const file = join(sub, "SKILL.md");
      if (entry.name === skill && existsSync(file) && readFileSync(file, "utf8").split(/\r?\n/).some(l => l.trim() === marker)) found.push(file);
      else if (left > 0) walk(sub, left - 1);
    }
  };
  for (const root of new Set(roots)) walk(root, depth);
  return found;
};

const main = () => {
  const env = process.env;
  const actionPath = resolve(env.CRACKTRO_ACTION_PATH || join(fileURLToPath(import.meta.url), "..", "..", ".."));
  const skill = (env.INPUT_SKILL || "cracktro").trim();
  if (!SKILLS.has(skill)) throw new Error(`Unknown skill "${skill}"; expected one of: ${[...SKILLS].join(", ")}`);
  const args = ["skill", "install", actionPath, skill, "--from-local", "--force"];
  const dir = (env.INPUT_DIR || "").trim();
  const scope = (env.INPUT_SCOPE || "project").trim();
  if (dir) args.push("--dir", dir);
  else args.push("--agent", (env.INPUT_AGENT || "universal").trim(), "--scope", scope);
  execFileSync("gh", args, { stdio: "inherit" });

  const source = join(actionPath, "skills", skill);
  const gitRoot = () => {
    try { return execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim(); } catch { return process.cwd(); }
  };
  const roots = dir ? [resolve(dir)] : [scope === "user" ? homedir() : gitRoot()];
  const installed = findInstalled(roots, skill, source);
  if (!installed.length) throw new Error(`gh skill install did not produce ${skill}/SKILL.md under ${roots.join(", ")}`);
  const origin = actionSource({ repository: env.CRACKTRO_ACTION_REPOSITORY, ref: env.CRACKTRO_ACTION_REF, path: actionPath });
  for (const file of installed) {
    if (origin) writeFileSync(file, stampProvenance(readFileSync(file, "utf8"), { ...origin, skill }));
    console.log(`Installed ${skill} ${origin ? `${origin.repo}@${origin.ref}` : "(unversioned local checkout)"} at ${file}`);
  }
  if (env.GITHUB_OUTPUT) writeFileSync(env.GITHUB_OUTPUT, `path=${join(installed[0], "..")}\n`, { flag: "a" });
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(`::error::${error.message}`); process.exit(1); }
}
