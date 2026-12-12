#!/usr/bin/env node
// Copies release artifacts, never builds or patches the game implementation.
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
export const OUT = new URL("../engine/repotown/", import.meta.url);
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export function verifyArchive(bytes) {
  if (digest(bytes) !== RELEASE.sha256) throw new Error("Repotown release SHA-256 mismatch");
}

export async function vendor({ archive, check = false } = {}) {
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
    const sorted = Object.keys(files).sort();
    const manifest = { ...RELEASE, url: RELEASE_URL, files: Object.fromEntries(sorted.map(name => [name, digest(files[name])])) };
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
  const at = args.indexOf("--archive");
  await vendor({ check: args.includes("--check"), archive: at < 0 ? undefined : args[at + 1] });
  console.log(`Repotown ${RELEASE.tag}: release artifacts ${args.includes("--check") ? "verified" : "updated"}`);
}
