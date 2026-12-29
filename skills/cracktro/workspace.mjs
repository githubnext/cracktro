import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findWorkspace, MEMBER, WORKSPACE, WORKSPACE_OUTPUT as OUTPUT } from "./build/layout.js";
import { isMain } from "./is-main.mjs";
import { installedRelease, RELEASE_TAG } from "./release.mjs";
import { cleanRuntimeCopies, relocateRuntime, runtimePrefix } from "./scaffold.mjs";
import { startPreview } from "./serve.mjs";
import { assemble } from "./workspace/build.mjs";
import { checkNewMember, discover, local, slash } from "./workspace/discover.mjs";

const help = `Usage: node <skill-dir>/workspace.mjs COMMAND [member] [--root DIR]
  init                  Pin the installed release and create the Pages workflow
  migrate [--retire YML] Adopt existing layouts; archive reviewed old publishers
  list                  Discover presentation roots and URLs
  add PATH              Create PATH/Cracktro.md and scaffold just that presentation
  scaffold [PATH]       Refresh authored scaffolds, preserving talk files
  preview [PATH]        Preview one talk or the gallery (--port 4329)
  validate              Clean validation of every talk
  build [--url URL]     Incrementally assemble .cracktro-output/site
    --thumbnails        Capture spatial slide previews (requires Playwright and Chromium)
  thumbnails [--url URL] Rebuild all presentations and recapture every spatial preview
    --check             Report outdated built thumbnails without launching a browser
  upgrade               Validate all talks against the newly installed release, then repin`;
const read = file => readFileSync(file, "utf8");
const encode = value => JSON.stringify(value, null, 2) + "\n";

function publisher(root, retire, workflow) {
  const dir = local(root, ".github/workflows");
  const name = "cracktro-pages.yml";
  if (workflow && (!/^[\w.-]+\.ya?ml$/i.test(workflow) || !existsSync(local(dir, workflow)))) {
    throw new Error(`Missing workspace publisher: ${workflow}`);
  }
  const template = read(new URL("./workspace/pages.yml", import.meta.url));
  const archive = local(root, ".github/cracktro/retired");
  const retired = new Set(retire);
  const moves = [];
  for (const file of existsSync(dir) ? readdirSync(dir).filter(file => /\.ya?ml$/i.test(file)) : []) {
    const path = local(dir, file);
    const source = read(path);
    if (file === workflow) continue;
    if (!workflow && file === name && source.startsWith("# Managed by Cracktro workspace.mjs\n")) continue;
    if (retired.has(file)) {
      const target = local(archive, file);
      if (existsSync(target)) throw new Error(`Already archived: ${file}`);
      moves.push([path, target]);
      retired.delete(file);
    } else if (file === name || /deploy-pages@|upload-pages-artifact@|actions-gh-pages@|github-pages-deploy-action@/i.test(source)) {
      throw new Error(`Existing Pages publisher ${file}: review before migrate --retire ${file}`);
    }
  }
  for (const file of retired) {
    if (!/^[\w.-]+\.ya?ml$/i.test(file) || !existsSync(local(archive, file))) throw new Error(`Unknown publisher: ${file}`);
  }
  return () => {
    mkdirSync(dir, { recursive: true });
    if (moves.length) mkdirSync(archive, { recursive: true });
    for (const [from, to] of moves) renameSync(from, to);
    const path = join(dir, name);
    if (!workflow && (!existsSync(path) || read(path) !== template)) writeFileSync(path, template);
    const ignore = local(root, ".gitignore");
    const old = existsSync(ignore) ? read(ignore) : "";
    const missing = ["/.agents/skills/cracktro/", `/${OUTPUT}/`, "/.cracktro-stage-*/"].filter(line => !old.split(/\r?\n/).includes(line));
    if (missing.length) writeFileSync(ignore, `${old}${old && !old.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n`);
  };
}

function adopt(root, talks, config) {
  const runtime = join(root, config.runtime ?? `${OUTPUT}/site/runtime`);
  for (const talk of talks.filter(t => t.legacy)) {
    const updated = talk.text.replace(/^---\r?\n[\s\S]*?\r?\n---/, header =>
      header.replace(/^(?:release|version|runtime):[^\n]*\n/gm, ""));
    if (updated !== talk.text) writeFileSync(talk.file, updated);
    if (talk.deck === runtime || talk.layout.starter === "tutorial") continue;
    const index = join(talk.deck, "index.html");
    const html = read(index);
    const linked = relocateRuntime(html, runtimePrefix(talk.deck, runtime), talk.deck);
    if (html !== linked) writeFileSync(index, linked);
    cleanRuntimeCopies(talk.deck, runtime, false);
  }
}

export function pagesMembers(talks) {
  return talks.filter(({ id, layout }) => {
    if (layout.pages === "off") return false;
    if (layout.pages !== undefined && layout.pages !== "on") throw new Error(`${id}: pages must be on or off`);
    return true;
  });
}

export async function workspace(args, release = installedRelease(), { freshPreview = false } = {}) {
  const { values, positionals: [command, member, ...extra] } = parseArgs({
    args, allowPositionals: true, options: {
      root: { type: "string" }, port: { type: "string" }, url: { type: "string" },
      thumbnails: { type: "boolean" }, check: { type: "boolean" },
      retire: { type: "string", multiple: true }, source: { type: "boolean" }, help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return { message: help };
  if (!["init", "migrate", "list", "add", "scaffold", "preview", "validate", "build", "thumbnails", "upgrade"].includes(command) ||
      extra.length || (member && !["add", "preview", "scaffold"].includes(command)) || (command === "add" && !member) ||
      (values.retire && command !== "migrate") || (values.thumbnails && command !== "build") ||
      (values.check && command !== "thumbnails")) throw new Error(help);
  const root = realpathSync(values.root || findWorkspace(process.cwd()) || process.cwd());
  const file = local(root, WORKSPACE);
  const existing = existsSync(file);
  const migrate = command === "migrate";
  const upgrade = command === "upgrade";
  if (!existing && !migrate && command !== "init") throw new Error(`Missing ${file}; run init or migrate`);
  const config = existing ? JSON.parse(read(file)) : { release: release.tag };
  // Only the engine's own workspace ships the same checkout as its demos.
  const selfHosted = config.source === "skills/cracktro" && join(root, config.source) === import.meta.dirname &&
    !release.tag && !("release" in config);
  if ("source" in config && !selfHosted) throw new Error("Only the Cracktro source checkout can own the workspace engine");
  if (!selfHosted && !RELEASE_TAG.test(config.release)) {
    throw new Error("Install a reviewed vMAJOR.MINOR.PATCH release first");
  }
  if (upgrade) {
    if (selfHosted) throw new Error("Update the engine and demos together in the source checkout");
    if (!release.tag) throw new Error("Install the target release before upgrading");
    config.release = release.tag;
  }
  const sourcePreview = values.source && command === "preview" && !release.tag;
  if (command !== "list" && !selfHosted && !sourcePreview && release.tag !== config.release) {
    throw new Error(`Workspace requires ${config.release}; install that release or use upgrade`);
  }
  const configure = ["init", "migrate", "upgrade"].includes(command) ? publisher(root, values.retire, config.workflow) : null;
  const save = () => {
    configure?.();
    if (!existing || upgrade) {
      const temp = mkdtempSync(join(root, ".cracktro-stage-"));
      writeFileSync(join(temp, WORKSPACE), encode(config));
      renameSync(join(temp, WORKSPACE), file);
      rmdirSync(temp);
    }
  };
  if (command === "add") {
    const dir = checkNewMember(root, config, member);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, MEMBER), `# ${member.split("/").at(-1)}\n`, { flag: "wx" });
  }
  const { shared, talks: members } = discover(root, config, migrate);
  const talks = command === "build" || command === "thumbnails" ? pagesMembers(members) : members;
  if (command === "init") {
    save();
    return { message: `Workspace initialized at ${root}` };
  }
  const selected = member ? talks.filter(t => t.id === slash(relative(root, resolve(root, member))) || (member === "." && t.id === ".")) : talks;
  if (member && !selected.length) throw new Error(`Unknown presentation: ${member}`);
  if (command === "list") return { message: talks.map(t => `${t.id}\t${t.page}/`).join("\n"), talks };
  const refresh = command === "thumbnails" && !values.check;
  const publish = refresh || ["build", "upgrade", "migrate"].includes(command) || (command === "scaffold" && !member);
  const result = await assemble({
    root, config, shared, talks: selected, release, url: values.url, publish,
    thumbnails: command === "thumbnails" || values.thumbnails,
    check: values.check,
    scaffold: command === "scaffold" || command === "add",
    force: refresh || upgrade || migrate || command === "validate" || (command === "preview" && freshPreview),
    commit: configure && (() => {
      if (migrate) adopt(root, talks, config);
      save();
    }),
  });
  if (command === "preview") {
    try {
      const preview = await startPreview({ serve: result.site, dir: join(result.site, member ? selected[0].page : config.gallery?.page || ""),
        port: Number(values.port ?? 4329) });
      preview.server.once("close", result.cleanup);
      return { ...preview, message: preview.url };
    } catch (error) {
      result.cleanup();
      throw error;
    }
  }
  result.cleanup?.();
  if (values.check) return { message: `${selected.length} presentation(s); thumbnails up to date` };
  return { rebuilt: result.rebuilt, message: `${selected.length} presentation(s); rebuilt: ${result.rebuilt.join(", ") || "none"}` };
}

if (isMain(import.meta.url)) {
  try {
    const result = await workspace(process.argv.slice(2));
    console.log(result.message);
    if (result.server) {
      for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => result.server.close());
    }
  } catch (error) {
    console.error(`workspace: ${error.message}`);
    process.exitCode = 1;
  }
}
