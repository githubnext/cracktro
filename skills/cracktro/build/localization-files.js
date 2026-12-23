import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { isAbsolute, join, relative, sep } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { compileLocalization, resourcePath } from "./localization.js";

export function localizationFiles(deck) {
  const manifest = join(deck, "localization.json");
  if (!existsSync(manifest)) return [];
  const inside = file => {
    const path = relative(realpathSync(deck), realpathSync(file));
    if (isAbsolute(path) || path === ".." || path.startsWith(`..${sep}`))
      throw new Error("cracktro: localization: resource must stay inside the deck");
    return file;
  };
  inside(manifest);
  const data = JSON.parse(readFileSync(manifest, "utf8"));
  if (!data?.locales || typeof data.locales !== "object" || Array.isArray(data.locales))
    throw new Error("cracktro: localization: manifest needs locales");
  return [manifest, ...Object.values(data.locales).map(spec => {
    return inside(join(deck, resourcePath(spec?.file)));
  })];
}

export function loadLocalization(deck) {
  const files = localizationFiles(deck);
  if (!files.length) return undefined;
  const manifest = JSON.parse(readFileSync(files[0], "utf8"));
  const resources = Object.fromEntries(Object.keys(manifest.locales).map((locale, i) =>
    [locale, JSON.parse(readFileSync(files[i + 1], "utf8"))]));
  return compileLocalization(manifest, resources);
}

const digest = value => createHash("sha256").update(value).digest("hex");
const byKey = ([a], [b]) => a < b ? -1 : a > b ? 1 : 0;
const messagesDigest = messages => digest(JSON.stringify(Object.entries(messages).sort(byKey)));
const reviewFile = deck => join(deck, "localization.lock.json");

function localizationReview(deck) {
  const files = localizationFiles(deck);
  if (!files.length) return undefined;
  const manifest = JSON.parse(readFileSync(files[0], "utf8"));
  const compiled = loadLocalization(deck);
  const messages = Object.fromEntries(Object.keys(manifest.locales).map((locale, i) =>
    [locale, JSON.parse(readFileSync(files[i + 1], "utf8"))]));
  const missing = Object.entries(messages).flatMap(([locale, values]) =>
    Object.keys(messages[compiled.sourceLocale]).filter(key => !Object.hasOwn(values, key)).map(key => `${locale}: ${key}`));
  if (missing.length) console.warn(`cracktro: localization: warning: missing translations: ${missing.join(", ")}; using ${compiled.sourceLocale}`);
  if (manifest.sources !== undefined && (!Array.isArray(manifest.sources) || manifest.sources.some(file =>
    typeof file !== "string" || !/^(?:[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(file))))
    throw new Error("cracktro: localization: sources must be relative file or directory paths without traversal");
  const sources = new Map();
  const collect = file => {
    const path = join(deck, file), stat = lstatSync(path);
    if (stat.isSymbolicLink()) throw new Error(`cracktro: localization: source contains symbolic links: ${file}`);
    const rel = relative(realpathSync(deck), realpathSync(path));
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`))
      throw new Error("cracktro: localization: source must stay inside the deck");
    if (stat.isDirectory()) for (const entry of readdirSync(path).sort()) collect(`${file}/${entry}`);
    else if (stat.isFile()) sources.set(file, digest(readFileSync(path, "utf8").replace(/\r\n/g, "\n")));
    else throw new Error(`cracktro: localization: source is not a regular file: ${file}`);
  };
  for (const file of new Set(["deck.js", ...(existsSync(join(deck, "deck")) ? ["deck"] : []), ...(manifest.sources ?? [])])) collect(file);
  const { sourceLocale } = compiled;
  const source = messages[sourceLocale];
  const filesByPath = [...sources].sort(byKey);
  // Separate adjacent hashes with stable JSON lines so Git can merge neighboring edits.
  const reviewedFiles = Object.fromEntries(filesByPath.map(([path, hash]) => [path, { hash }]));
  const keys = Object.keys(source).sort();
  const locales = Object.fromEntries(Object.entries(messages).map(([locale, values]) => [locale, {
    sourceLocale, files: reviewedFiles,
    messages: Object.fromEntries(keys.map(key => [key, {
      hash: digest(JSON.stringify([source[key], Object.hasOwn(values, key) ? values[key] : null])),
    }])),
  }]));
  const legacy = () => {
    const sourceHash = digest(JSON.stringify([sourceLocale, messagesDigest(source), filesByPath]));
    return Object.fromEntries(Object.entries(messages).map(([locale, values]) =>
      [locale, { sourceHash, messagesHash: messagesDigest(values) }]));
  };
  return { missing, locales, legacy };
}

function readReview(deck, current) {
  const file = reviewFile(deck);
  if (!existsSync(file)) return { version: 2, locales: {} };
  if (lstatSync(file).isSymbolicLink()) throw new Error("cracktro: localization: review lock must not be a symbolic link");
  const lock = JSON.parse(readFileSync(file, "utf8"));
  if (![1, 2].includes(lock?.version) || !lock.locales || typeof lock.locales !== "object" || Array.isArray(lock.locales))
    throw new Error("cracktro: localization: invalid localization.lock.json");
  if (lock.version === 1 || Object.values(lock.locales).some(entry => entry?.sourceHash)) {
    // A stale aggregate cannot prove which individual entries were reviewed.
    const legacy = current.legacy();
    for (const [locale, entry] of Object.entries(legacy)) {
      if (isDeepStrictEqual(lock.locales[locale], entry)) lock.locales[locale] = current.locales[locale];
    }
    lock.version = 2;
  }
  return lock;
}

/** Conservative review evidence: any authored source change requires a translator to recheck the locale. */
export function checkLocalizations(deck) {
  const current = localizationReview(deck);
  if (!current) return;
  const lock = readReview(deck, current);
  const stale = Object.entries(current.locales).filter(([locale, value]) =>
    !isDeepStrictEqual(lock.locales[locale], value)).map(([locale]) => locale);
  if (!stale.length) return;
  const message = `stale or unreviewed locales: ${stale.join(", ")}. Update their resources, complete a second-session translation quality review, then run scaffold.mjs --accept-localization LOCALE for each reviewed locale.`;
  if (current.missing.length) console.warn(`cracktro: localization: warning: ${message}`);
  else throw new Error(`cracktro: localization: ${message}`);
}

/** Acknowledge only explicitly reviewed locales; never rewrite resources or bless other locales. */
export function acceptLocalizations(deck, locales) {
  const current = localizationReview(deck);
  if (!current) throw new Error("cracktro: localization: no localization.json to review");
  for (const locale of locales) if (!Object.hasOwn(current.locales, locale))
    throw new Error(`cracktro: localization: unknown language "${locale}"`);
  const lock = readReview(deck, current);
  for (const locale of locales) lock.locales[locale] = current.locales[locale];
  writeFileSync(reviewFile(deck), `${JSON.stringify(lock, null, 2)}\n`);
}
