import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { updateRuntime } from "../../skills/cracktro/update.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const scaffold = (layoutRoot, ...args) => execFileSync(process.execPath, ["skills/cracktro/scaffold.mjs", "--root", layoutRoot, "--title", "Cracktro", ...args], {
  cwd: root,
  stdio: "inherit",
});

function refresh(path) {
  const dir = join(root, path);
  const changed = updateRuntime(dir);
  console.log(`${path}: ${changed.length ? `updated ${changed.length} runtime file(s)` : "runtime already current"}`);
}

for (const [path, args] of [
  ["demo", []],
  ["out/cracktro-starters/minimal", ["--dir", ".", "--minimal"]],
  ["out/cracktro-starters/light", ["--dir", ".", "--scheme", "light"]],
]) {
  if (!existsSync(join(root, path, "index.html"))) scaffold(args.length ? join(root, path) : root, ...args);
  else if (args.length) refresh(path);
}

const gallery = join(root, "demos");
const roots = [];
for (const entry of readdirSync(gallery, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
  const dir = join(gallery, entry.name);
  if (!entry.isDirectory() || !existsSync(join(dir, "index.html"))) continue;
  roots.push("--root", dir);
}
scaffold(root, "--runtime-only", ...roots);
