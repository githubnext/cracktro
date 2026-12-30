// Cracktro deck layout (.github/cracktro.md front matter), shared by scaffold.mjs,
// the docs build (integration.js, slides.js), tts/voice.mjs and the tests. The layout is per repository and written
// on first run per setup.md; paths resolve against the repository root, never against this skill's install location.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { VISUALIZATION_MODES, visualizationMode } from "./visualization.js";

export const LAYOUT = ".github/cracktro.md";
export const ONTOLOGY = ".github/cracktro-ontology.json";
export const WORKSPACE = "cracktro.workspace.json";
export const MEMBER = "Cracktro.md";
export const WORKSPACE_OUTPUT = ".cracktro-output";

// `key: value` lines; quote values containing `#` to distinguish them from a trailing comment.
export const readLayout = text => {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] || "";
  return Object.fromEntries(
    fm
      .split(/\r?\n/)
      .map(l => /^([\w-]+):(.*)$/.exec(l))
      .map(m => m && [m[1], layoutValue(m[2])])
      .filter(m => m && m[1])
  );
};

const layoutValue = raw => {
  const value = raw.trim();
  const quoted = /^(["'])(.*?)\1(?:\s+#.*)?$/.exec(value);
  return quoted?.[2] ?? value.split(/(?:^|\s)#/, 1)[0].trimEnd();
};

export const findWorkspace = start => {
  for (let dir = resolve(start); ; dir = dirname(dir)) {
    if (process.permission && !process.permission.has("fs.read", join(dir, WORKSPACE))) return "";
    if (existsSync(join(dir, WORKSPACE))) {
      if (resolve(start) === dir) return dir;
      const { roots = ["."] } = JSON.parse(readFileSync(join(dir, WORKSPACE), "utf8"));
      const included = roots.some(root => {
        const path = relative(resolve(dir, root), resolve(start));
        return !isAbsolute(path) && path !== ".." && !path.startsWith(`..${sep}`);
      });
      return included ? dir : "";
    }
    if (existsSync(join(dir, ".git")) || dirname(dir) === dir) return "";
  }
};

export function layoutSource(root) {
  const workspace = findWorkspace(root);
  const marker = workspace && existsSync(join(root, MEMBER));
  const layout = readLayout(readFileSync(join(root, marker ? MEMBER : LAYOUT), "utf8"));
  if (!workspace) return layout;
  const config = JSON.parse(readFileSync(join(workspace, WORKSPACE), "utf8"));
  const runtime = join(workspace, config.runtime ?? `${WORKSPACE_OUTPUT}/site/runtime`);
  return {
    ...(marker && { deck: "public", slides: "slides.md" }), ...layout,
    release: config.release,
    serve: relative(root, workspace) || ".",
    runtime: relative(root, runtime) || ".",
  };
}

// Nearest directory at or above `start` holding a layout, else "".
export const findLayoutRoot = start => {
  for (let dir = resolve(start); ; dir = dirname(dir)) {
    if (existsSync(join(dir, LAYOUT)) || (existsSync(join(dir, MEMBER)) && findWorkspace(dir))) return dir;
    if (dirname(dir) === dir) return "";
  }
};

export function runtimeDirectory(root, layout, deck) {
  if (!layout.runtime) return deck;
  const serve = layout.serve ? resolve(root, layout.serve) : dirname(deck);
  const runtime = resolve(root, layout.runtime);
  const path = relative(serve, runtime);
  if (isAbsolute(layout.runtime) || /^[a-z][\w+.-]*:/i.test(layout.runtime) ||
      isAbsolute(path) || path === ".." || path.startsWith(`..${sep}`)) {
    throw new Error(`cracktro: layout runtime must be a relative directory inside serve: ${layout.runtime}`);
  }
  return runtime;
}

// The layout's `people` key: `mascots` (default) draws every person as a mascot (mona, ducky or a RepoTown resident); `github` lets slides
// show real GitHub logins and avatars. The deck page mirrors it as <meta name="cracktro-people"> for the runtime (aw.who).
export const PEOPLE = /** @type {const} */ (["mascots", "github"]);
export const peopleMode = (/** @type {string | undefined} */ v) => {
  if (!v) return "mascots";
  if (!PEOPLE.includes(/** @type {any} */ (v))) throw new Error(`cracktro: layout people "${v}" is not one of ${PEOPLE.join(", ")}`);
  return /** @type {"mascots" | "github"} */ (v);
};

// The layout's `engines` key: `workflow` (default) draws each workflow with its declared engine; `random` draws a seeded
// engine per slide. The deck page mirrors it as <meta name="cracktro-engines"> for the runtime (aw.pickEngine).
export const ENGINES = /** @type {const} */ (["workflow", "random"]);
export const enginesMode = (/** @type {string | undefined} */ v) => {
  if (!v) return "workflow";
  if (!ENGINES.includes(/** @type {any} */ (v))) throw new Error(`cracktro: layout engines "${v}" is not one of ${ENGINES.join(", ")}`);
  return /** @type {"workflow" | "random"} */ (v);
};

// Social previews are independent of slide artwork, including in decks with imageGeneration: off.
export function thumbnailMode(value = "on") {
  if (value !== "on" && value !== "off") throw new Error("cracktro: thumbnailGeneration must be on or off");
  return value;
}

export function ontologyFile(root, mode = "off") {
  if (mode !== "on" && mode !== "off") throw new Error("cracktro: ontology must be on or off");
  return mode === "on" ? join(root, ONTOLOGY) : undefined;
}

// The layout's `checkpoints` key: `on` adds a deck-wide review from the published ontology (checkpoints.md).
// It needs `ontology: on`. The deck page mirrors it as
// <meta name="cracktro-checkpoints"> for the runtime.
export function checkpointsMode(value = "off", ontology = "off") {
  if (value !== "on" && value !== "off") throw new Error("cracktro: checkpoints must be on or off");
  if (value === "on" && ontology !== "on") throw new Error("cracktro: checkpoints: on needs ontology: on");
  return value;
}

// The layout's `visualization` key: the repository's visualization preference, `editorial` (default), `analytical` or
// `experimental`; it sets the visualization inventory's soft-penalty thresholds (story/check.mjs --visuals).
export const VISUALIZATION = VISUALIZATION_MODES;
export { visualizationMode };

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * A deck's whole source: deck.js followed by its per-slide files (deck/<id>.js, sorted by name), each preceded by a
 * `// file: <path>` line. Decks without a deck/ folder are deck.js alone.
 * @param {string} dir the deck folder
 */
export function deckSource(dir) {
  const slides = join(dir, "deck");
  const files = existsSync(slides) ? readdirSync(slides).filter(file => file.endsWith(".js")).sort().map(file => `deck/${file}`) : [];
  return [readFileSync(join(dir, "deck.js"), "utf8"), ...files.map(file => `// file: ${file}\n${readFileSync(join(dir, file), "utf8")}`)].join("\n");
}

/**
 * Absolute layout paths for the working repository, falling back to the repository holding this skill
 * (`.github/skills/cracktro` or `.agents/skills/cracktro`). `slides` defaults to `<deck>/slides.md`, `serve` to the deck's parent and `page` is
 * the deck folder relative to `serve`, with a trailing slash (`cracktro/`), or `""` for a deck published at the site root
 * (`deck` equal to `serve`). `voice` is the recorded voice track's folder,
 * `<deck>/voice` by default; a folder elsewhere is the source that scaffold.mjs copies into `<deck>/voice/`.
 * `shortUrl`, present only when set, is the `short-url`: an external short link (e.g. `https://gh.io/talk`) that redirects to `url`.
 * `stories`, present only when set, is the repository's story dossier directory or file.
 * `staleness`, present only when set, is the slide staleness JSON configuration (../staleness.md "Configuration").
 * @param {string} [root]
 */
export function loadLayout(root = findLayoutRoot(process.cwd()) || findLayoutRoot(HERE)) {
  if (!root) throw new Error(`cracktro: no ${LAYOUT} above ${process.cwd()} or ${HERE}; follow the cracktro skill's setup.md to write it`);
  const fm = layoutSource(root);
  const imageGeneration = fm.imageGeneration ?? "auto";
  if (!["auto", "off"].includes(imageGeneration)) throw new Error("cracktro: imageGeneration must be auto or off");
  const thumbnailGeneration = thumbnailMode(fm.thumbnailGeneration);
  const dataSnapshots = fm.dataSnapshots ?? "on";
  if (!["on", "off"].includes(dataSnapshots)) throw new Error("cracktro: dataSnapshots must be on or off");
  const ontology = ontologyFile(root, fm.ontology);
  const checkpoints = checkpointsMode(fm.checkpoints, fm.ontology);
  if (!fm.deck) throw new Error(`cracktro: ${join(root, LAYOUT)} has no \`deck\` in its front matter`);
  const deck = resolve(root, fm.deck);
  const serve = fm.serve ? resolve(root, fm.serve) : dirname(deck);
  const page = relative(serve, deck).split(sep).join("/");
  if (page.startsWith("..") || isAbsolute(page)) throw new Error(`cracktro: layout deck ${fm.deck} is not inside serve ${fm.serve}`);
  return { root, deck, ...(fm.runtime && { runtime: runtimeDirectory(root, fm, deck) }), slides: fm.slides ? resolve(root, fm.slides) : join(deck, "slides.md"), voice: fm.voice ? resolve(root, fm.voice) : join(deck, "voice"), serve, page: page ? `${page}/` : "", url: fm.url || "", ...(fm["short-url"] ? { shortUrl: fm["short-url"] } : {}), ...(fm.stories ? { stories: resolve(root, fm.stories) } : {}), release: fm.release || "", people: peopleMode(fm.people), engines: enginesMode(fm.engines), imageGeneration, thumbnailGeneration, dataSnapshots, visualization: visualizationMode(fm.visualization), checkpoints, ...(ontology && { ontology }), ...(fm.staleness ? { staleness: resolve(root, fm.staleness) } : {}) };
}
