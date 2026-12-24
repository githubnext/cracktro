import { existsSync, lstatSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findWorkspace } from "./build/layout.js";
import { checkOntologyAssets } from "./build/ontology.js";
import { isMain } from "./is-main.mjs";
import { checkNoSymlinkAncestors, copyEngineFiles, CORE_ENGINE, deckSources, ENGINE, ENGINE_DIR, engineFiles } from "./scaffold.mjs";

export function updateRuntime(dir, { sharedRuntime = false, selected = [] } = {}) {
  dir = resolve(dir);
  if (findWorkspace(dir)) throw new Error("Use workspace.mjs upgrade to update the shared runtime for all presentations");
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

  return copyEngineFiles(dir, files);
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
