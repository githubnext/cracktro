import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkOntologyAssets } from "./build/ontology.js";
import { isMain } from "./is-main.mjs";
import { installedRelease, stampRuntime } from "./release.mjs";
import { checkNoSymlinkAncestors, CORE_ENGINE, deckSources, ENGINE, ENGINE_DIR, engineFiles } from "./scaffold.mjs";

export function updateRuntime(dir, { sharedRuntime = false, selected = [] } = {}) {
  dir = resolve(dir);
  if (!lstatSync(dir).isDirectory()) throw new Error(`Not a deck directory: ${dir}`);
  const index = join(dir, "index.html");
  checkNoSymlinkAncestors(dir, index);
  const html = readFileSync(index, "utf8");
  const existing = ENGINE.filter(file => existsSync(join(dir, file)));
  const modules = html.includes('<template id="cracktro-ontology">') ? [...selected, "ontology"] : selected;
  const required = sharedRuntime
    ? (existing.includes("runtime.js") ? CORE_ENGINE : [])
    : engineFiles(deckSources(dir), modules);
  const files = new Set([...required, ...existing]);
  if (files.has("ontology.js")) checkOntologyAssets(ENGINE_DIR);

  const { tag } = installedRelease();
  const writes = [];
  for (const file of files) {
    const target = join(dir, file);
    checkNoSymlinkAncestors(dir, target);
    const source = readFileSync(join(ENGINE_DIR, file));
    const content = file === "runtime.js" && tag ? Buffer.from(stampRuntime(source.toString("utf8"), tag)) : source;
    if (!existsSync(target) || !readFileSync(target).equals(content)) writes.push({ target, content });
  }
  for (const { target, content } of writes) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return writes.map(({ target }) => relative(dir, target));
}

if (isMain(import.meta.url)) {
  try {
    const usage = "Usage: node update.mjs [--shared-runtime | --with MODULES] DECK_DIR";
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { help: { type: "boolean", short: "h" }, "shared-runtime": { type: "boolean" }, with: { type: "string" } },
    });
    if (values.help) {
      console.log(usage);
    } else {
      if (positionals.length !== 1 || (values["shared-runtime"] && values.with !== undefined)) throw new Error(usage);
      const [dir] = positionals;
      const changed = updateRuntime(dir, { sharedRuntime: values["shared-runtime"], selected: values.with?.split(",") });
      console.log(`${dir}: ${changed.length ? `updated ${changed.length} runtime file(s)` : "runtime already current"}`);
    }
  } catch (error) {
    console.error(`cracktro update: ${error.message}`);
    process.exitCode = 1;
  }
}
