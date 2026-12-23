import { existsSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";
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
