import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { LAYOUT, MEMBER, WORKSPACE, readLayout } from "../build/layout.js";
import { checkNoSymlinkAncestors } from "../scaffold.mjs";

export const slash = path => path.split(sep).join("/");
export const inside = (root, path) => {
  const part = relative(root, path);
  return part !== ".." && !part.startsWith(`..${sep}`) && !isAbsolute(part);
};
export function local(root, path) {
  const file = resolve(root, path);
  if (isAbsolute(path) || !inside(root, file)) throw new Error(`Path outside ${root}: ${path}`);
  checkNoSymlinkAncestors(root, file);
  return file;
}

export const ignored = name => name.startsWith(".") ||
  ["node_modules", "vendor", "dist", "build", "coverage", "out", "_site", "_cracktro-site", "target"].includes(name);

const project = dir => [".git", WORKSPACE, "package.json", "Cargo.toml", "pyproject.toml"].some(name => existsSync(join(dir, name)));

export function publicPath(path) {
  if (typeof path !== "string" || !path.split("/").every(part => /^[\w-][\w.-]*$/.test(part))) {
    throw new Error(`Expected a relative URL-safe path: ${path}`);
  }
  return path;
}

export function discover(root, config, migrate = false) {
  const roots = config.roots ?? ["."];
  if (!Array.isArray(roots) || !roots.length || !Array.isArray(config.resources ?? []) || !Array.isArray(config.assets ?? [])) {
    throw new Error("Expected roots (nonempty), resources and assets to be arrays");
  }
  const sharedPath = publicPath(config.shared ?? "cracktro-shared");
  if (sharedPath.split("/").some(ignored)) throw new Error(`Invalid shared directory: ${sharedPath}`);
  const shared = local(root, sharedPath);
  const found = [];
  const visited = new Set();
  function walk(dir, descend = true) {
    if (visited.has(dir) || dir === shared) return;
    visited.add(dir);
    if (dir !== root && project(dir)) return;
    const markers = [MEMBER, LAYOUT].map(name => local(dir, name)).filter(file => existsSync(file));
    if (markers.length > 1) throw new Error(`Ambiguous layouts in ${dir}`);
    let deck;
    if (markers.length) {
      const file = markers[0];
      const text = readFileSync(file, "utf8");
      const legacy = file === join(dir, LAYOUT);
      const layout = { ...(!legacy && { deck: "public", slides: "slides.md" }), ...readLayout(text) };
      if (!layout.deck) throw new Error(`Missing deck in ${file}`);
      if (layout.release || layout.version || layout.runtime) {
        if (!legacy || !migrate) throw new Error(`${file}: release, version and runtime belong to the workspace; migrate legacy layouts first`);
      }
      deck = local(dir, layout.deck);
      if (deck === root || inside(deck, shared) || inside(shared, deck) || slash(relative(dir, deck)).split("/").some(ignored)) {
        throw new Error(`Invalid or overlapping public root: ${deck}`);
      }
      const id = slash(relative(root, dir)) || ".";
      const serve = resolve(dir, layout.serve ?? dirname(deck));
      const oldPage = (dir === root || serve === root) && inside(root, serve) && inside(serve, deck) && slash(relative(serve, deck));
      const page = layout.page === "/" ? "" : publicPath(layout.page || (legacy && oldPage) || (id === "." ? basename(deck) : id));
      if (/^(runtime|shared|index\.html)(\/|$)/i.test(page)) throw new Error(`Reserved page: ${page}`);
      const slidesFile = layout.slides ? local(dir, layout.slides) : join(deck, "slides.md");
      const voice = layout.voice && local(dir, layout.voice);
      const title = layout.title || layout["social-title"] || /^#\s+(.+)$/m.exec(text)?.[1].trim() || basename(dir);
      found.push({ id, root: dir, file, text, layout, legacy, deck, slidesFile, voice, page, title });
      if (dir !== root) return;
    }
    if (!descend) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || ignored(entry.name)) continue;
      const child = join(dir, entry.name);
      if (child !== deck) walk(child);
    }
  }
  if (!roots.includes(".")) walk(root, false);
  for (const path of roots) {
    const dir = local(root, path);
    if (path !== ".") {
      if (publicPath(path).split("/").some(ignored) || inside(shared, dir)) throw new Error(`Invalid discovery root: ${path}`);
      for (let parent = dir; parent !== root; parent = dirname(parent)) {
        if (project(parent)) throw new Error(`Discovery root crosses a project boundary: ${path}`);
      }
    }
    if (existsSync(dir)) walk(dir);
  }
  if (config.runtime && !found.some(t => t.deck === local(root, publicPath(config.runtime)))) {
    throw new Error("The workspace authoring runtime must be owned by a discovered deck");
  }
  const pages = [config.gallery?.page ? publicPath(config.gallery.page).toLowerCase() : ""];
  if (/^(runtime|shared|index\.html)(\/|$)/.test(pages[0])) throw new Error(`Reserved gallery path: ${pages[0]}`);
  for (const talk of found) {
    const page = talk.page.toLowerCase();
    if (pages.some(other => other === page || (other && page && (inside(other, page) || inside(page, other))))) {
      throw new Error(`Overlapping page: ${talk.page || "/"}`);
    }
    if (found.some(other => talk !== other && inside(talk.deck, other.root))) throw new Error(`Nested presentation in ${talk.deck}`);
    pages.push(page);
  }
  return { shared, talks: found.sort((a, b) => !a.page ? -1 : !b.page ? 1 : a.id.localeCompare(b.id, "en")) };
}

export function checkNewMember(root, config, member) {
  const dir = local(root, publicPath(member));
  const { shared, talks } = discover(root, config);
  const page = member.toLowerCase();
  const gallery = config.gallery?.page?.toLowerCase();
  if (existsSync(dir) && readdirSync(dir).length) throw new Error(`Not an empty directory: ${dir}`);
  if (member.split("/").some(ignored) || /^(runtime|shared|index\.html)(\/|$)/.test(page) ||
      (gallery && (inside(gallery, page) || inside(page, gallery))) ||
      !(config.roots ?? ["."]).some(path => inside(resolve(root, path), dir)) || inside(shared, dir) ||
      talks.some(t => inside(t.deck, dir) || (t.root !== root && inside(t.root, dir)) ||
        (t.page && (inside(t.page.toLowerCase(), page) || inside(page, t.page.toLowerCase()))))) {
    throw new Error(`Outside discovery boundaries or overlapping page: ${member}`);
  }
  for (let parent = dirname(dir); parent !== root; parent = dirname(parent)) {
    if (project(parent)) throw new Error(`Nested project: ${parent}`);
  }
  return dir;
}

export function files(dir) {
  if (!existsSync(dir)) return [];
  if (!lstatSync(dir).isDirectory()) throw new Error(`Expected directory: ${dir}`);
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Symbolic link in workspace inputs: ${path}`);
    if (ignored(entry.name)) return [];
    if (entry.isDirectory()) return files(path);
    if (!entry.isFile()) throw new Error(`Not a regular file: ${path}`);
    return [path];
  }).sort();
}
