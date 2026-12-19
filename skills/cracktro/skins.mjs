#!/usr/bin/env node
// Built-in skins (CracktroDeck.skins): one JSON file per skin in engine/skins/<name>.json. The scaffold copies them
// beside a deck's runtime.js, which fetches the ones a deck lists when create() runs. Validate them with:
//   node skills/cracktro/skins.mjs
// A skin file is the runtime's Skin shape (runtime.d.ts) without `builtin`. Top-level keys starting with "$"
// ("$comment", "$schema") are ignored, and `css` may be an array of lines (the runtime joins them with newlines).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./is-main.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const SKINS_DIR = join(HERE, "engine", "skins");

const THEME_KEYS = new Set(["base", "pal", "grid", "ang", "cell", "accent", "prog", "music", "red", "light", "blend", "pattern", "glow", "drift", "fixed", "wash"]);
const TYPE_KEYS = new Set(["sans", "display", "mono", "width", "weight", "tracking", "features", "adjust", "faces"]);
const SOUND_KEYS = new Set(["wave", "bell", "detune", "transpose", "music", "echo", "volume", "ui"]);
const SKIN_KEYS = new Set(["title", "summary", "scheme", "band", "dark", "light", "bands", "tokens", "lightTokens", "type", "sound", "loader", "css"]);
const NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
const isRgb = v => Array.isArray(v) && v.length === 3 && v.every(c => Number.isInteger(c) && c >= 0 && c <= 255);

function checkKeys(where, value, allowed) {
  if (!isObject(value)) throw new Error(`${where} must be an object`);
  for (const key of Object.keys(value)) if (!allowed.has(key)) throw new Error(`${where} has unknown key ${JSON.stringify(key)}; allowed: ${[...allowed].join(", ")}`);
}

function checkTheme(where, theme) {
  checkKeys(where, theme, THEME_KEYS);
  if ("light" in theme) throw new Error(`${where}.light is the band's own flag; skins never change it`);
  if ("base" in theme && !isRgb(theme.base)) throw new Error(`${where}.base must be [r, g, b] with 0..255 integers`);
  if ("pattern" in theme && !["grid", "lines", "dots", "cross", "none"].includes(theme.pattern)) throw new Error(`${where}.pattern must be grid, lines, dots, cross or none`);
  if ("blend" in theme && !["lighter", "multiply"].includes(theme.blend)) throw new Error(`${where}.blend must be "lighter" or "multiply"`);
}

function checkTokens(where, tokens, prefix = "--") {
  if (!isObject(tokens)) throw new Error(`${where} must be an object`);
  for (const [key, value] of Object.entries(tokens)) {
    if (!key.startsWith(prefix)) throw new Error(`${where} key ${JSON.stringify(key)} must start with ${prefix}`);
    if (typeof value !== "string" && typeof value !== "number") throw new Error(`${where}.${key} must be a string or number`);
  }
}

// Validates one skin file's parsed JSON and returns it as the runtime applies it: "$" keys dropped, a css array joined.
export function normalizeSkin(name, data) {
  if (!NAME.test(name)) throw new Error(`skin name ${JSON.stringify(name)} must be lowercase kebab-case (the file name, used in ?skin=<name>)`);
  const where = `skin ${name}`;
  if (!isObject(data)) throw new Error(`${where} must be a JSON object`);
  const skin = Object.fromEntries(Object.entries(data).filter(([key]) => !key.startsWith("$")));
  checkKeys(where, skin, SKIN_KEYS);
  for (const key of ["title", "summary"]) if (key in skin && typeof skin[key] !== "string") throw new Error(`${where}.${key} must be a string`);
  if ("scheme" in skin && skin.scheme !== "dark" && skin.scheme !== "light") throw new Error(`${where}.scheme must be "dark" or "light"`);
  for (const key of ["band", "dark", "light"]) if (key in skin) checkTheme(`${where}.${key}`, skin[key]);
  if ("bands" in skin) {
    if (!isObject(skin.bands)) throw new Error(`${where}.bands must map band groups to theme overlays`);
    for (const [group, theme] of Object.entries(skin.bands)) checkTheme(`${where}.bands.${group}`, theme);
  }
  for (const key of ["tokens", "lightTokens"]) if (key in skin) checkTokens(`${where}.${key}`, skin[key]);
  if ("loader" in skin) checkTokens(`${where}.loader`, skin.loader, "--ld-");
  if ("type" in skin) checkKeys(`${where}.type`, skin.type, TYPE_KEYS);
  if ("sound" in skin) checkKeys(`${where}.sound`, skin.sound, SOUND_KEYS);
  if ("css" in skin) {
    if (Array.isArray(skin.css) && skin.css.every(line => typeof line === "string")) skin.css = skin.css.join("\n");
    else if (typeof skin.css !== "string") throw new Error(`${where}.css must be a string or an array of lines`);
  }
  return skin;
}

// Every engine/skins/*.json skin by name, in file-name order.
export function readSkins(dir = SKINS_DIR) {
  const files = readdirSync(dir).filter(file => file.endsWith(".json")).sort();
  return Object.fromEntries(files.map(file => {
    const name = file.slice(0, -".json".length);
    let data;
    try {
      data = JSON.parse(readFileSync(join(dir, file), "utf8"));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
    return [name, normalizeSkin(name, data)];
  }));
}

if (isMain(import.meta.url)) {
  try {
    const names = Object.keys(readSkins());
    console.log(`skins: ${names.length} valid (${names.join(", ")})`);
  } catch (error) {
    console.error(`skins: ${error.message}`);
    process.exit(1);
  }
}
