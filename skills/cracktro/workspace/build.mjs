import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { registryFiles } from "../build/bibliography.js";
import { ONTOLOGY, WORKSPACE, WORKSPACE_OUTPUT as OUTPUT } from "../build/layout.js";
import { loadSlides, slideSourceFiles } from "../build/slides.js";
import { classicBrandGridScripts } from "../brand-grid/upgrade.mjs";
import {
  copyRuntime, deckSources, ENGINE, engineSource, loadedSlideIds, optionalModules, runtimePrefix, scaffoldMember,
  slideFiles, stageDeck, syncLoaderThumbnail, unloadedSlides, validateDeckSources,
} from "../scaffold.mjs";
import { files, ignored, inside, local, publicPath, slash } from "./discover.mjs";
import { gallery } from "./gallery.mjs";

const read = path => readFileSync(path, "utf8");
const scriptSources = html => [...html.matchAll(/<script\b[^>]*?\ssrc=["']([^"']+)["']/gi)].map(m => m[1]);
const scriptPath = (dir, src) => join(dir, decodeURIComponent(src.split(/[?#]/)[0]));
const hash = data => createHash("sha256").update(data).digest("hex");
const fingerprint = (root, paths) => hash(JSON.stringify(paths.map(path => [slash(relative(root, path)), hash(readFileSync(path))])));
const copy = (source, target) => {
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
};

function resourcesFor(config, talk, shared) {
  const names = new Map();
  for (const key of ["resources", "assets"]) {
    const defaults = new Set(config[key] ?? []);
    for (const name of (talk.layout[key] || "").split(",").map(s => s.trim()).filter(Boolean)) {
      if (name.startsWith("-")) defaults.delete(name.slice(1));
      else defaults.add(name);
    }
    for (const name of defaults) {
      if (names.has(name)) throw new Error(`Duplicate resource and asset: ${name}`);
      names.set(name, key === "assets");
    }
  }
  return [...names].map(([name, asset]) => {
    const override = local(talk.deck, `resources/${publicPath(name)}`);
    const own = existsSync(override);
    const file = own ? override : local(shared, name);
    if (!existsSync(file) || name.split("/").some(ignored)) throw new Error(`${talk.id}: missing resource ${name}`);
    return { name, file, own, asset };
  });
}

function linkResources(html, resources, prefix) {
  if (!resources.length) return html;
  const tags = resources.map(({ name, own, asset }) => {
    const url = (own ? "./resources/" : prefix) + name;
    const key = `data-cracktro-resource="${name}"`;
    if (!asset && name.endsWith(".js")) return `<script type="module" ${key} src="${url}"></script>`;
    return `<link ${key} rel="${!asset && name.endsWith(".css") ? "stylesheet" : "cracktro-asset"}" href="${url}">`;
  });
  const anchor = /<script\b[^>]*\ssrc=["']\.\/deck(?:\/[^"']+)?\.js["']/i;
  if (!anchor.test(html)) throw new Error("Workspace resources require a relative deck.js tag");
  return html.replace(anchor, match => `${tags.join("\n    ")}\n    ${match}`);
}

function checkScripts(paths, checked) {
  for (const path of paths) {
    if (checked.has(path) || !/\.m?js$/.test(path)) continue;
    checked.add(path);
    execFileSync(process.execPath, ["--check", path], { stdio: ["ignore", "ignore", "pipe"] });
  }
}

async function seed(root, talk, selected, config) {
  const { layout } = talk;
  await scaffoldMember(talk.root, {
    ...layout, serve: relative(talk.root, root) || ".", runtime: relative(talk.root, join(root, config.runtime ?? `${OUTPUT}/site/runtime`)),
    "social-description": layout.description || layout["social-description"],
  }, talk.title, selected, talk.id);
}

export function memberInputs(talk) {
  const tutorial = talk.layout.starter === "tutorial";
  const inputs = new Set([talk.file, ...(tutorial ? [] : files(talk.deck)), ...(talk.voice ? files(talk.voice) : [])]);
  if (!tutorial && existsSync(talk.slidesFile)) {
    for (const path of [...slideSourceFiles(talk.slidesFile), ...registryFiles(talk.slidesFile)]) inputs.add(path);
  }
  if (talk.layout.ontology === "on" && existsSync(join(talk.root, ONTOLOGY))) inputs.add(join(talk.root, ONTOLOGY));
  return inputs;
}

async function buildMember(context, talk) {
  const { root, config, site, shared, previous, platform, checked, scaffold, url } = context;
  const { layout, page } = talk;
  const destination = join(site, page);
  const pageUrl = layout.url || new URL(page ? `${page}/` : "./", url).href;
  const resources = resourcesFor(config, talk, shared);
  const scripts = resources.map(r => r.file).filter(path => path.endsWith(".js"));
  const selected = optionalModules(scripts.map(read).join("\n"));
  const tutorial = layout.starter === "tutorial";
  const fresh = tutorial || (!talk.legacy && !existsSync(join(talk.deck, "index.html")) &&
    existsSync(join(talk.deck, "deck.js")) === existsSync(talk.slidesFile));
  const temporary = tutorial || (fresh && !scaffold);
  if (!fresh) validateDeckSources(talk.root, talk.deck, talk.slidesFile);
  if (scaffold && fresh && !tutorial) await seed(root, talk, selected, config);
  const inputs = memberInputs(talk);
  for (const file of inputs) local(root, relative(root, file));
  const dependencies = resources.map(({ name, asset, own, file }) => [name, asset, own, hash(readFileSync(file))]);
  const starter = join(import.meta.dirname, "../starter");
  if (temporary) context.starterHash ??= fingerprint(starter, files(starter));
  const key = hash(JSON.stringify([platform, page, pageUrl, dependencies, fingerprint(root, [...inputs]),
    temporary && context.starterHash]));
  const cached = previous.get(page);
  const prior = join(root, OUTPUT, "site", page);
  if (cached?.key === key && existsSync(prior)) {
    const paths = page ? files(prior) : cached.paths.map(name => local(prior, name));
    if (paths.every(existsSync) && cached.digest === fingerprint(prior, paths)) {
      if (!context.check) for (const path of paths) copy(path, join(destination, relative(prior, path)));
      return { ...cached, reused: true };
    }
  }

  if (context.check) return { reused: false };
  // Never seed the checkout during validation, preview, CI or a trial upgrade.
  if (temporary) {
    const scratch = mkdtempSync(join(dirname(site), "seed-"));
    const target = path => join(scratch, relative(talk.root, path));
    for (const path of inputs) copy(path, target(path));
    // A seed is outside the configured discovery roots. Keep its Cracktro.md
    // visible to the build's layout loader, including ontology and checkpoints.
    if (!talk.legacy) writeFileSync(join(scratch, WORKSPACE), "{}");
    talk = { ...talk, root: scratch, deck: target(talk.deck), slidesFile: target(talk.slidesFile) };
    await seed(root, talk, selected, config);
    context.scratch.push(scratch);
  }
  const { deck, slidesFile } = talk;
  const index = read(join(deck, "index.html"));
  const legacyBrandGrid = classicBrandGridScripts(deck, index);
  if (legacyBrandGrid.length) {
    const { line, src } = legacyBrandGrid[0];
    throw new Error(`${slash(relative(root, join(deck, "index.html")))}:${line}: ${src} is the shipped ESM Brand Grid loaded as a classic script; change it to <script type="module" src="${src}"></script> or run node <skill-dir>/brand-grid/upgrade.mjs --write <deck-dir>`);
  }
  const ids = new Set([...loadedSlideIds(index), ...loadSlides(slidesFile).map(slide => slide.id)]);
  const missing = unloadedSlides(index, slideFiles(deck).filter(id => ids.has(id)));
  if (missing.length) throw new Error(missing.join("; "));
  const localScripts = scriptSources(index).map(src => scriptPath(deck, src))
    .filter(path => inside(deck, path) && existsSync(path));
  checkScripts([...scripts, ...localScripts, join(deck, "deck.js"), ...files(join(deck, "deck"))], checked);
  const extra = layout.publish && layout.publish !== "none" ? layout.publish.split(",").map(s => publicPath(s.trim())) : [];
  const allowed = new Set(["deck", "deck.js", "favicon.svg", "og.png", "sticker.svg", "sticker.png", "slides.md", "resources", ...extra]);
  const result = await stageDeck({
    root: talk.root, layout, dir: deck, slidesFile, pageUrl, selected, page: "/", stickerId: talk.id,
    stageRoot: root, stageDir: destination, sharedRuntime: join(site, "runtime"),
    include(path) {
      if (path === deck) return true;
      const name = slash(relative(deck, path));
      if (ignored(basename(path)) || name === "Cracktro.md" || name === "README.md") return false;
      if (layout.publish && !allowed.has(name.split("/")[0])) return false;
      if (!ENGINE.includes(name)) return true;
      if (name === "runtime.js") return false;
      return !readFileSync(path).equals(readFileSync(engineSource(name)));
    },
  });
  if (!result.slides.length) throw new Error("Empty presentation");
  for (const name of extra) {
    if (name === "references" || name === "slides") {
      for (const file of files(join(deck, name))) copy(file, join(destination, relative(deck, file)));
    }
    if (!existsSync(join(destination, name))) throw new Error(`Missing public asset: ${name}`);
  }
  let html = linkResources(result.html, resources, runtimePrefix(destination, join(site, "shared")));
  if (tutorial) {
    copy(join(starter, "og.png"), join(destination, "og.png"));
    html = html.replace(/<html\b/, `<html data-cracktro-demo-base="${runtimePrefix(destination, join(site, "demos"))}"`);
  }
  if (layout["social-image"] && !existsSync(join(destination, "og.png")) &&
      layout["social-image"] === new URL("og.png", pageUrl).href) throw new Error("Missing advertised og.png");
  if (existsSync(join(destination, "og.png"))) html = syncLoaderThumbnail(html, "./og.png");
  writeFileSync(result.indexFile, html);
  const paths = files(destination);
  return { key, modules: result.modules, ...(context.thumbnails ? { capture: result } : { digest: fingerprint(destination, paths) }),
    ...(!page && { paths: paths.map(path => slash(relative(destination, path))) }) };
}

// Assemble a fresh tree even on a cache hit. Never overlay a previous deployment.
export async function assemble({ root, config, shared, talks, release, url, scaffold, force, publish, commit, thumbnails = false, check = false }) {
  const output = local(root, OUTPUT);
  const manifest = local(output, "manifest.json");
  if (existsSync(output) && !existsSync(manifest)) throw new Error(`Unmanaged output: ${output}`);
  const previous = new Map(!force && existsSync(manifest) ? JSON.parse(read(manifest)) : []);
  if (previous.size) files(output);
  const temp = mkdtempSync(join(root, ".cracktro-stage-"));
  const site = join(temp, "site");
  const rebuilt = [];
  try {
    const platform = hash(JSON.stringify([config.release, release.treeSha, hash(readFileSync(import.meta.filename)),
      hash(readFileSync(new URL("../scaffold.mjs", import.meta.url))),
      thumbnails && ["../thumbnails.mjs", "../verify/shoot.mjs", "../build/slides.js", "../build/deck.js",
        "../icons/catalog.json", "../icons/registry.js", "../icons/bundle.mjs", "../package-lock.json"]
        .map(file => hash(readFileSync(new URL(file, import.meta.url)))),
      ENGINE.map(file => hash(readFileSync(engineSource(file))))]));
    const context = { root, config, site, shared, previous, platform, checked: new Set(), scaffold, scratch: [], thumbnails, check,
      url: (url || config.url || "http://localhost/").replace(/\/?$/, "/") };
    const entries = [];
    const captures = [], outdated = [];
    const modules = new Set();
    for (const talk of talks) {
      try {
        const { reused, capture, ...entry } = await buildMember(context, talk);
        if (check) {
          if (!reused) outdated.push(talk.id);
          continue;
        }
        if (capture) captures.push({ capture, entry });
        entries.push([talk.page, entry]);
        if (!reused) rebuilt.push(talk.id);
        for (const name of entry.modules) modules.add(name);
      } catch (error) {
        throw new Error(`${talk.id}: ${error.message}`, { cause: error });
      }
    }
    if (check) {
      if (outdated.length) throw new Error(`Missing or outdated thumbnails: ${outdated.join(", ")}. Run workspace.mjs build --thumbnails`);
      return { rebuilt, cleanup: () => rmSync(temp, { recursive: true }) };
    }
    for (const path of context.scratch) rmSync(path, { recursive: true });
    for (const reserved of ["runtime", "shared", config.gallery?.page]) {
      if (reserved && existsSync(join(site, reserved))) throw new Error(`Presentation conflicts with workspace path: ${reserved}`);
    }
    for (const path of files(shared)) copy(path, join(site, "shared", relative(shared, path)));
    const sources = talks.map(talk => deckSources(join(site, talk.page)));
    for (const dir of [shared, ...talks.map(talk => join(site, talk.page, "resources"))]) {
      if (existsSync(dir)) for (const path of files(dir)) if (path.endsWith(".js")) sources.push(read(path));
    }
    copyRuntime(join(site, "runtime"), [...modules], { release, sources: sources.join("\n") });
    for (const { page } of talks) {
      const dir = join(site, page);
      const scripts = scriptSources(read(join(dir, "index.html")));
      const runtime = runtimePrefix(dir, join(site, "runtime")) + "runtime.js";
      const engines = scripts.filter(src => /(?:^|\/)runtime\.js(?:[?#]|$)/.test(src));
      if (engines.length !== 1 || engines[0] !== runtime) throw new Error(`${page}: expected exactly one shared runtime`);
      for (const src of scripts) {
        const path = scriptPath(dir, src);
        if (!inside(site, path) || !existsSync(path)) throw new Error(`${page}: missing staged script ${src}`);
      }
    }
    // Capture only after the shared runtime and resources are available.
    if (captures.length) {
      const { publishThumbnails } = await import("../thumbnails.mjs");
      await publishThumbnails(site, captures.map(item => item.capture));
      for (const { capture: { stagedDeck }, entry } of captures) {
        if (entry.paths) {
          for (const path of files(join(stagedDeck, "thumbnails"))) entry.paths.push(slash(relative(stagedDeck, path)));
        }
        const paths = entry.paths ? entry.paths.map(name => local(stagedDeck, name)) : files(stagedDeck);
        entry.digest = fingerprint(stagedDeck, paths);
      }
    }
    const landing = join(site, config.gallery?.page || "");
    mkdirSync(landing, { recursive: true });
    writeFileSync(join(landing, "index.html"), gallery(site, talks, config.gallery));
    writeFileSync(join(temp, "manifest.json"), JSON.stringify(entries));
    if (!publish) return { site, rebuilt, cleanup: () => rmSync(temp, { recursive: true }) };
    const backup = `${temp}-previous`;
    if (existsSync(output)) renameSync(output, backup);
    try {
      renameSync(temp, output);
      commit?.();
    } catch (error) {
      if (existsSync(output)) renameSync(output, temp);
      if (existsSync(backup)) renameSync(backup, output);
      throw error;
    }
    if (existsSync(backup)) rmSync(backup, { recursive: true });
    return { site: join(output, "site"), rebuilt };
  } catch (error) {
    if (existsSync(temp)) rmSync(temp, { recursive: true });
    throw error;
  }
}
