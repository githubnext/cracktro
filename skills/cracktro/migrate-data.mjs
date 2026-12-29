#!/usr/bin/env node
import { existsSync, lstatSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isDeepStrictEqual } from "node:util";
import { isMain } from "./is-main.mjs";
import { parseLegacyData, renderData } from "./build/data.js";
import { checkImages, renderImages } from "./build/images.js";

function regular(file) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) throw new Error(`${file}: expected a regular, unlinked file`);
}

// Inspect the whole plan before changing anything. Never execute source scripts.
export function migrateData({ deck, voice, write = false }) {
  const changes = [];
  const add = (script, json, global, data) => {
    if (!existsSync(script)) return;
    regular(script);
    const old = parseLegacyData(readFileSync(script, "utf8"), global);
    if (data && !isDeepStrictEqual(old, data)) throw new Error(`${script}: generated data differs from ${json}`);
    if (existsSync(json)) {
      regular(json);
      if (!data && !isDeepStrictEqual(old, JSON.parse(readFileSync(json, "utf8"))))
        throw new Error(`${json}: existing data differs from ${script}`);
    }
    changes.push({ script, json, data: data ?? old, create: !existsSync(json) });
  };
  if (deck) {
    deck = resolve(deck);
    if (!lstatSync(deck).isDirectory()) throw new Error(`${deck}: expected a directory, not a symlink`);
    add(join(deck, "captions.js"), join(deck, "captions.json"), "CracktroCaptions");
    add(join(deck, "reading.js"), join(deck, "reading.json"), "CracktroReading");
    const images = join(deck, "images.js");
    if (existsSync(images)) {
      const manifest = checkImages(deck);
      if (!manifest) throw new Error(`${images}: missing images.json`);
      add(images, join(deck, "images.json"), "CracktroImages",
        parseLegacyData(renderImages(manifest), "CracktroImages"));
    }
    voice ??= join(deck, "voice");
  }
  if (voice) {
    voice = resolve(voice);
    if (existsSync(voice) && !lstatSync(voice).isDirectory())
      throw new Error(`${voice}: expected a directory, not a symlink`);
    add(join(voice, "index.js"), join(voice, "index.json"), "CracktroVoice");
  }
  if (write) for (const change of changes) {
    if (change.create) writeFileSync(change.json, renderData(change.data), { flag: "wx" });
    unlinkSync(change.script);
  }
  return changes;
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({
      options: { dir: { type: "string" }, voice: { type: "string" }, write: { type: "boolean" } },
    });
    if (positionals.length || (!values.dir && !values.voice))
      throw new Error("Usage: node migrate-data.mjs [--dir DECK] [--voice VOICE_DIR] [--write]");
    const changes = migrateData({ deck: values.dir, voice: values.voice, write: values.write });
    for (const change of changes) console.log(`${values.write ? "migrated" : "would migrate"} ${change.script} -> ${change.json}`);
    if (!changes.length) console.log("No legacy data scripts found.");
  } catch (error) {
    console.error(`migrate-data: ${error.message}`);
    process.exitCode = 1;
  }
}
