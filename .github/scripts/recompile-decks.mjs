import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { updateRuntime } from "../../skills/cracktro/update.mjs";
import { inspectBands } from "../../skills/cracktro/build/deck.js";
import { loadSlides } from "../../skills/cracktro/build/slides.js";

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

// Only the published previews use the gallery mark and chapter plan. Keep
// scaffold's placeholder warnings for authors making their own talks.
function preparePreview(dir) {
  const icon = join(dir, "favicon.svg");
  if (existsSync(icon) && readFileSync(icon).equals(readFileSync(join(root, "skills/cracktro/starter/favicon.svg"))))
    copyFileSync(join(root, ".github/gallery.svg"), icon);
  const inventory = join(dir, "stories/deck.json");
  if (existsSync(inventory)) return;
  const { metadata, order } = inspectBands(dir, loadSlides(join(dir, "slides.md")));
  const arcs = {
    intro: "Introduce the deck and invite the audience to explore.",
    title: "Introduce the deck and invite the audience to explore.",
    story: "Move from the chapter question to a worked example.",
    finale: "Turn the example into a next step for the audience.",
  };
  const bands = order.map(({ band: id, slides }) => ({
    id, slides, arc: arcs[id] ?? metadata.bands[id].subtitle, solo: slides.length === 1,
  }));
  mkdirSync(join(dir, "stories"), { recursive: true });
  writeFileSync(inventory, JSON.stringify({ thesis: "A talk can be an interactive, self-contained website.", bands }, null, 2) + "\n");
}

for (const [path, args] of [
  ["demo", []],
  ["out/cracktro-starters/minimal", ["--dir", ".", "--minimal"]],
  ["out/cracktro-starters/light", ["--dir", ".", "--scheme", "light"]],
]) {
  if (!existsSync(join(root, path, "index.html"))) scaffold(args.length ? join(root, path) : root, ...args);
  else if (args.length) refresh(path);
  preparePreview(join(root, path));
}

const gallery = join(root, "demos");
const roots = [];
for (const entry of readdirSync(gallery, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
  const dir = join(gallery, entry.name);
  if (!entry.isDirectory() || !existsSync(join(dir, "index.html"))) continue;
  roots.push("--root", dir);
}
scaffold(root, "--runtime-only", ...roots);
