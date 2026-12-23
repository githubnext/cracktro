#!/usr/bin/env node
// Copies release artifacts and overlays the upstream resident roster and portraits.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { isMain } from "../is-main.mjs";

export const RELEASE = Object.freeze({
  repository: "githubnext/repotown",
  tag: "v0.0.2",
  asset: "repotown-runtime-v0.0.2.tar.gz",
  sha256: "647ef26a2c2a0735784d14dec350124f5e7428a62643313e613a32f3769582e7",
});
export const RELEASE_URL = `https://github.com/${RELEASE.repository}/releases/download/${RELEASE.tag}/${RELEASE.asset}`;
const UPSTREAM = `https://github.com/${RELEASE.repository}.git`;
export const RESIDENTS_COMMIT = "1d129dbb7aec123688c486519436c28110b7fa79";
export const OUT = new URL("../engine/repotown/", import.meta.url);
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export function verifyArchive(bytes) {
  if (digest(bytes) !== RELEASE.sha256) throw new Error("Repotown release SHA-256 mismatch");
}

export async function checkLatestRelease(fetchRelease = fetch) {
  const response = await fetchRelease(`https://api.github.com/repos/${RELEASE.repository}/releases/latest`);
  if (!response.ok) throw new Error(`Repotown latest release: HTTP ${response.status}`);
  const { tag_name: tag, assets } = await response.json();
  if (typeof tag !== "string" || !/^v\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(assets)) {
    throw new Error("Repotown latest release has invalid metadata");
  }
  const asset = `repotown-runtime-${tag}.tar.gz`;
  const runtime = assets.find(entry => entry?.name === asset && entry.state === "uploaded");
  if (typeof runtime?.digest !== "string" || !/^sha256:[a-f0-9]{64}$/.test(runtime.digest)) {
    throw new Error(`Repotown ${tag}: no published runtime asset with a SHA-256 digest`);
  }
  if (tag !== RELEASE.tag) {
    throw new Error(`Repotown is pinned to ${RELEASE.tag}; upstream latest is ${tag}. Review ${asset} and update the pin before vendoring.`);
  }
  if (asset !== RELEASE.asset || runtime.digest !== `sha256:${RELEASE.sha256}`) {
    throw new Error(`Repotown ${tag}: published runtime asset does not match the pin`);
  }
}

function replaceOnce(source, before, after) {
  const at = source.indexOf(before);
  if (at < 0 || at !== source.lastIndexOf(before)) throw new Error(`Repotown resident overlay expected one occurrence of: ${before}`);
  return source.slice(0, at) + after + source.slice(at + before.length);
}

function addResidents(files, source) {
  const read = path => execFileSync("git", ["-C", source, "show", `${RESIDENTS_COMMIT}:${path}`]);
  // Read the upstream catalog as data, without executing code from main.
  const catalog = read("src/engine/catalog.js").toString();
  const block = catalog.match(/^export const AVATAR_NAMES = \{([^}]+)\};$/m)?.[1];
  if (!block) throw new Error("Repotown upstream avatar catalog has changed format");
  const names = Object.fromEntries(block.split(",").map(entry => entry.trim()).filter(Boolean).map(entry => {
    const match = entry.match(/^([a-z][a-z0-9-]*): ("[^"\\]+")$/);
    if (!match) throw new Error(`Invalid RepoTown avatar entry: ${entry}`);
    return [match[1], JSON.parse(match[2])];
  }));
  if (!names.mona || !names.ducky) throw new Error("Repotown upstream catalog must include Mona and Ducky");
  for (const path of Object.keys(files)) if (/^assets\/avatars\/[^/]+\.jpg$/.test(path)) delete files[path];
  for (const id of Object.keys(names)) files[`assets/avatars/${id}.jpg`] = read(`public/engine/assets/avatars/${id}.jpg`);
  files["LICENSE.txt"] = read("LICENSE");

  const patch = (file, ...edits) => {
    const path = `modules/${file}.js`;
    files[path] = Buffer.from(edits.reduce((body, [from, to]) => replaceOnce(body, from, to), files[path].toString()));
  };
  patch("catalog", [
    'const AVATARS = ["mona", "ducky"];\nconst AVATAR_FILES = { mona: "assets/avatars/mona.jpg", ducky: "assets/avatars/ducky.jpg" };',
    `export const AVATAR_NAMES = Object.freeze(${JSON.stringify(names, null, 2)});\nconst AVATARS = Object.keys(AVATAR_NAMES);\nconst AVATAR_FILES = Object.fromEntries(AVATARS.map(id => [id, \`assets/avatars/\${id}.jpg\`]));`,
  ]);
  patch("view",
    ["import { ENGINE_NAMES, AVATARS, AVATAR_FILES,", "import { ENGINE_NAMES, AVATARS, AVATAR_FILES, AVATAR_NAMES,"],
    ["// A mascot (Mona, Ducky) or a coding agent's engine (Copilot, Claude, ...) by name.", "// A mascot or a coding agent's engine by name."],
    ['ENGINE_NAMES[name] || (name === "mona" ? "Mona" : "Ducky")', "ENGINE_NAMES[name] || AVATAR_NAMES[name]"]);
  // Cracktro decks share a Pages origin: key the mute choice with the deck's directory, like runtime.js storeKey.
  patch("sound", [
    'const STORAGE_KEY = "repotown-city-sound";',
    'const preview = globalThis.document?.documentElement?.dataset?.cracktroStorageScope;\nconst dir = preview ? `/${preview}/` : (globalThis.location?.pathname ?? "").replace(/[^/]*$/, "");\nconst STORAGE_KEY = dir && dir !== "/" ? `repotown-city-sound@${dir}` : "repotown-city-sound";',
  ]);
  patch("issue-form",
    ['import { ENGINE_NAMES } from "./catalog.js";', 'import { AVATAR_NAMES, ENGINE_NAMES } from "./catalog.js";'],
    ['["mona", "Mona"], ["ducky", "Ducky"]', "...Object.entries(AVATAR_NAMES)"]);
  patch("source",
    [String.raw`const KEY = /^(\s*)("((?:[^"\\]|\\.)*)"|'((?:[^']|'')*)'|[^\s#'":[\]{},-](?:[^:#]*[^\s:#])?)[ \t]*:(?=[ \t]|$)(.*)$/;`,
      String.raw`const KEY = /^(\s*)("((?:[^"\\]|\\.)*)"|'((?:[^']|'')*)'(?!')|[^\s#'":[\]{},-](?:[^:#]*[^\s:#])?)[ \t]*:(?=[ \t]|$)(.*)$/;`],
    [String.raw`  if (v[0] === "'") { const m = /^'((?:[^']|'')*)'\s*(#.*)?$/.exec(v); return m ? m[1].replace(/''/g, "'") : null; }`,
      String.raw`  if (v[0] === "'") {
    let value = "";
    for (let i = 1; i < v.length; i++) {
      if (v[i] !== "'") { value += v[i]; continue; }
      if (v[i + 1] === "'") { value += "'"; i++; continue; }
      return /^\s*(?:#.*)?$/.test(v.slice(i + 1)) ? value : null;
    }
    return null;
  }`],
    [String.raw`const FLOW = /^\s*\[((?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\]"'])*)\](?:\s+#.*)?\s*$/;`,
      String.raw`function flowInner(raw) {
  let i = 0;
  while (/\s/.test(raw[i] ?? "")) i++;
  if (raw[i++] !== "[") return null;
  const start = i;
  let quote = "";
  for (; i < raw.length; i++) {
    const char = raw[i];
    if (quote === '"') {
      if (char === "\\") { i++; continue; }
      if (char === '"') quote = "";
    } else if (quote === "'") {
      if (char === "'" && raw[i + 1] === "'") { i++; continue; }
      if (char === "'") quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "]") return /^\s*(?:#.*)?$/.test(raw.slice(i + 1)) ? raw.slice(start, i) : null;
  }
  return null;
}`],
    [String.raw`function flowTokens(raw) {
  const m = FLOW.exec(raw);
  if (!m) return null;
  const inner = m[1].trim(), tokens = [], token = /("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^,'"[\]{}]+)\s*(?:,\s*|$)/y;
  while (token.lastIndex < inner.length) {
    const part = token.exec(inner);
    if (!part || !part[1].trim() || scalar(part[1]) == null || (!/^['"]/.test(part[1]) && /(?:^|\s)#|:\s/.test(part[1]))) return null;
    tokens.push(part[1].trim());
  }
  return tokens;
}`,
      String.raw`function flowTokens(raw) {
  const content = flowInner(raw);
  if (content == null) return null;
  const inner = content.trim(), tokens = [];
  if (!inner) return tokens;
  let start = 0, quote = "", closedQuote = false;
  for (let i = 0; i <= inner.length; i++) {
    const char = inner[i];
    if (quote === '"') {
      if (char === "\\") { i++; continue; }
      if (char === '"') { quote = ""; closedQuote = true; }
      continue;
    }
    if (quote === "'") {
      if (char === "'" && inner[i + 1] === "'") { i++; continue; }
      if (char === "'") { quote = ""; closedQuote = true; }
      continue;
    }
    if (char === '"' || char === "'") {
      if (inner.slice(start, i).trim()) return null;
      quote = char;
      continue;
    }
    if (char === "," || i === inner.length) {
      const token = inner.slice(start, i).trim();
      if (!token || scalar(token) == null || (!/^['"]/.test(token) && /(?:^|\s)#|:\s/.test(token))) return null;
      tokens.push(token);
      start = i + 1;
      closedQuote = false;
      continue;
    }
    if ("[]{}".includes(char) || (closedQuote && !/\s/.test(char))) return null;
  }
  return quote ? null : tokens;
}`],
    [String.raw`  const list = FLOW.exec(old);
  const token = list ? \`[\${list[1]}]\` : /^(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|.*?)(?=\s+#|\s*$)/.exec(old)[0];`.replaceAll("\\`", "`").replaceAll("\\${", "${"),
      String.raw`  const list = flowInner(old);
  const token = list != null ? \`[\${list}]\` : /^(?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'(?!')|.*?)(?=\s+#|\s*$)/.exec(old)[0];`.replaceAll("\\`", "`").replaceAll("\\${", "${")]);
}

export async function vendor({ archive, source, check = false } = {}) {
  const bytes = archive ? await readFile(archive) : await (async () => {
    const response = await fetch(RELEASE_URL);
    if (!response.ok) throw new Error(`Repotown download: HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  })();
  verifyArchive(bytes);
  const work = await mkdtemp(join(tmpdir(), "cracktro-repotown-"));
  try {
    const tar = join(work, RELEASE.asset);
    await writeFile(tar, bytes);
    execFileSync("tar", ["-xzf", tar, "-C", work]);
    const engine = join(work, "public/engine");
    const phone = await import(pathToFileURL(join(work, "src/room/phone/page.mjs")).href);
    const files = {
      "repotown.js": await readFile(join(engine, "city.js")),
      "load.js": Buffer.from('import RepoTown from "./repotown.js";\nglobalThis.RepoTown = RepoTown;\n'),
      "LICENSE.txt": await readFile(join(work, "LICENSE")),
      "fictional.html": await readFile(join(engine, "fictional.html")),
      "fictional.js": await readFile(join(engine, "fictional.js")),
      "phone.html": Buffer.from(phone.HTML.replaceAll('"/phone.', '"/repotown/phone.')
        .replace('<main id="app"', '<nav><a href="/">Back to the presentation</a></nav>\n<main id="app"')),
      "phone.css": Buffer.from(phone.CSS),
      // Reuse the participant credential, not a second join or a presenter token.
      "phone.js": Buffer.from(`"use strict";\nconst token = sessionStorage.getItem("cracktro.room.token");\nif (token) sessionStorage.setItem("repotown.room.token", token);\nelse sessionStorage.removeItem("repotown.room.token");\n${phone.JS}`),
    };
    // Preserve the module worker and asset paths, but not the standalone room or server.
    for (const dir of ["modules", "assets"]) {
      const entries = await readdir(join(engine, dir), { recursive: true, withFileTypes: true });
      for (const entry of entries.filter(e => e.isFile())) {
        const path = join(entry.parentPath, entry.name);
        files[relative(engine, path).split(sep).join("/")] = await readFile(path);
      }
    }
    if (!source) {
      source = join(work, "upstream");
      execFileSync("git", ["init", "--quiet", source]);
      execFileSync("git", ["-C", source, "fetch", "--quiet", "--no-tags", "--depth=1", UPSTREAM, RESIDENTS_COMMIT]);
    }
    addResidents(files, source);
    const sorted = Object.keys(files).sort();
    const manifest = { ...RELEASE, url: RELEASE_URL, residentsCommit: RESIDENTS_COMMIT,
      files: Object.fromEntries(sorted.map(name => [name, digest(files[name])])) };
    files["release.json"] = Buffer.from(JSON.stringify(manifest, null, 2) + "\n");
    if (!check) await mkdir(OUT, { recursive: true });
    for (const [name, body] of Object.entries(files)) {
      const path = new URL(name, OUT);
      if (check) {
        if (!(await readFile(path)).equals(body)) throw new Error(`Repotown artifact differs: ${name}`);
      } else {
        await mkdir(new URL(".", path), { recursive: true });
        await writeFile(path, body);
      }
    }
    return manifest;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--check-latest")) {
    if (args.length !== 1) throw new Error("Use --check-latest on its own");
    await checkLatestRelease();
    console.log(`Repotown ${RELEASE.tag}: pin matches upstream latest release`);
  } else if (args.includes("--check-main")) {
    if (args.length !== 1) throw new Error("Use --check-main on its own");
    const [commit] = execFileSync("git", ["ls-remote", "--exit-code", UPSTREAM, "refs/heads/main"], { encoding: "utf8" }).trim().split("\t");
    if (commit !== RESIDENTS_COMMIT) throw new Error(`RepoTown main is at ${commit}; review its NPC changes before updating the resident pin ${RESIDENTS_COMMIT}`);
    console.log(`RepoTown residents: pin matches main (${commit})`);
  } else {
    const option = flag => {
      const at = args.indexOf(flag);
      if (at === -1) return undefined;
      const value = args[at + 1];
      if (!value || value.startsWith("--")) throw new Error(`Missing path after ${flag}`);
      return value;
    };
    const check = args.includes("--check");
    await vendor({ check, archive: option("--archive"), source: option("--source") });
    console.log(`Repotown ${RELEASE.tag}: release artifacts ${check ? "verified" : "updated"}`);
  }
}
