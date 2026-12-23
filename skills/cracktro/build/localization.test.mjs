import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { compileLocalization, correctPositions, sourceTranslator, syncLocalization } from "./localization.js";
import { acceptLocalizations, checkLocalizations, loadLocalization } from "./localization-files.js";

export const manifest = {
  version: 1, defaultLocale: "en",
  locales: {
    en: { label: "English", file: "locales/en.json" },
    de: { label: "Deutsch", file: "locales/de.json" },
    ar: { label: "Arabic", file: "locales/ar.json", dir: "rtl" },
  },
  layouts: {
    intro: { width: 800, height: 600, gap: 16, boxes: [
      { id: "title", key: "intro.title", x: 40, y: 40, width: 400, height: 60, fontSize: 40 },
      { id: "body", key: "intro.body", x: 40, y: 120, width: 400, height: 50, fontSize: 24 },
    ] },
  },
};
export const resources = {
  en: { "intro.title": "Welcome", "intro.body": "Build a deck.", "image.alt": "A diagram" },
  de: { "intro.title": "Willkommen zu einer ausfuehrlichen Einfuehrung in unsere Praesentation",
    "intro.body": "Eine Praesentation erstellen.", "image.alt": "<img src=x onerror=alert(1)>" },
  ar: { "intro.title": "Welcome", "intro.body": "Build a deck." },
};

test("compiler precomputes locale-specific corrections, deterministic fallback and explicit overflow", () => {
  const compiled = compileLocalization(manifest, resources);
  const en = compiled.layouts.intro.plans.en;
  const de = compiled.layouts.intro.plans.de;
  assert.equal(en.boxes[1].y, 120);
  assert.ok(de.boxes[0].height > en.boxes[0].height);
  assert.ok(de.boxes[1].y >= de.boxes[0].y + de.boxes[0].height + 16);
  assert.deepEqual(de.overflow, []);
  assert.equal(compiled.locales.ar.messages["image.alt"], "A diagram");
  assert.match(compiled.warnings[0], /ar is missing "image.alt"/);
  const huge = structuredClone(resources);
  huge.de["intro.title"] = "Long ".repeat(600);
  const overflowing = compileLocalization(manifest, huge);
  assert.deepEqual(overflowing.layouts.intro.plans.de.overflow, ["title", "body"]);
  assert.ok(overflowing.warnings.some(warning => warning.includes("may overflow")));
  assert.deepEqual(resources.ar, { "intro.title": "Welcome", "intro.body": "Build a deck." });
});

test("the initial language can differ from the source language", () => {
  const data = compileLocalization({ ...manifest, defaultLocale: "de", sourceLocale: "en", detectBrowserLanguage: false }, resources);
  assert.equal(data.defaultLocale, "de");
  assert.equal(data.sourceLocale, "en");
  assert.equal(data.detectBrowserLanguage, false);
  assert.equal(sourceTranslator(data, "de")("Welcome"), resources.de["intro.title"]);
  assert.throws(() => compileLocalization({ ...manifest, sourceLocale: "fr" }, resources), /sourceLocale must be a listed locale/);
  assert.throws(() => compileLocalization({ ...manifest, detectBrowserLanguage: "false" }, resources), /detectBrowserLanguage must be boolean/);
});

test("collision correction handles cascades, columns and cannot silently clip content", () => {
  const plan = correctPositions([
    { id: "a", x: 0, y: 0, width: 100, height: 100 },
    { id: "b", x: 150, y: 0, width: 100, height: 40 },
    { id: "c", x: 0, y: 50, width: 100, height: 40 },
    { id: "d", x: 0, y: 80, width: 100, height: 40 },
  ], 300, 180, 10);
  assert.deepEqual(plan.boxes.map(box => [box.id, box.y]), [["a", 0], ["b", 0], ["c", 110], ["d", 160]]);
  assert.deepEqual(plan.overflow, ["d"]);
  assert.deepEqual(correctPositions(plan.boxes, 300, 180, 10), plan, "corrections do not accumulate");
});

test("resource validation rejects typos, executable values, invalid geometry and paths", () => {
  for (const edit of [
    m => { m.locales.en.file = "../private.json"; },
    m => { m.locales.en.file = "https://example.test/en.json"; },
    m => { m.locales.en.dir = "sideways"; },
    m => { m.layouts.intro.boxes[1].id = "title"; },
    m => { m.layouts.intro.boxes[0].key = "typo"; },
    m => { m.layouts.intro.boxes[0].width = -1; },
    m => { m.layouts.intro.boxes[0].fontSize = Infinity; },
  ]) {
    const changed = structuredClone(manifest);
    edit(changed);
    assert.throws(() => compileLocalization(changed, resources), /localization:/);
  }
  assert.throws(() => compileLocalization(manifest, { ...resources, de: { typo: "Wrong" } }), /unknown message key/);
  assert.throws(() => compileLocalization(manifest, { ...resources, de: { "intro.title": {} } }), /flat object/);
});

test("compiled resources round trip as inert metadata and stale projections are replaced or removed", () => {
  const data = compileLocalization(manifest, resources);
  const html = syncLocalization("<html><head></head><body></body></html>", data);
  const encoded = /name="cracktro-localization" content="([^"]*)"/.exec(html)[1];
  assert.deepEqual(JSON.parse(decodeURIComponent(encoded)), data);
  assert.doesNotMatch(html, /<img/);
  assert.equal(syncLocalization(html, data), html);
  assert.equal(syncLocalization(html), "<html><head></head><body></body></html>");
});

test("source matching translates named data placeholders and preserves surrounding whitespace", () => {
  const config = { version: 1, defaultLocale: "en", sourceMatching: true,
    locales: { en: { label: "English", file: "en.json" }, fr: { label: "Français", file: "fr.json" } } };
  const en = { play: "Play {call}", call: "March", count: "{count} men", spaced: " in one day", literal: "A (small) $1" };
  const fr = { play: "Jouer {call}", call: "Marche", count: "{count} hommes", spaced: " en un jour", literal: "<b>$1</b>" };
  const data = compileLocalization(config, { en, fr });
  const translate = sourceTranslator(data, "fr");
  assert.equal(translate("  Play March \n"), "  Jouer Marche \n");
  assert.equal(translate("17 men"), "17 hommes");
  assert.equal(translate(" in one day"), " en un jour");
  assert.equal(translate(" \n "), " \n ");
  assert.equal(translate("A (small) $1"), "<b>$1</b>");
  assert.equal(translate("Unmatched text"), "Unmatched text");
  assert.equal(sourceTranslator(data, "en")(" in one day"), " in one day");
  assert.throws(() => compileLocalization(config, { en, fr: { ...fr, play: "Jouer {typo}" } }), /mismatched placeholders/);
  assert.throws(() => compileLocalization({ ...config, sourceMatching: "yes" }, { en, fr }), /sourceMatching must be boolean/);
});

test("resource files load fresh and symlinks cannot escape the deck", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-localization-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const deck = join(dir, "deck");
  mkdirSync(join(deck, "locales"), { recursive: true });
  assert.equal(loadLocalization(deck), undefined);
  writeFileSync(join(deck, "localization.json"), JSON.stringify(manifest));
  for (const [locale, data] of Object.entries(resources)) writeFileSync(join(deck, `locales/${locale}.json`), JSON.stringify(data));
  assert.equal(loadLocalization(deck).locales.en.messages["intro.title"], "Welcome");
  writeFileSync(join(deck, "locales/en.json"), JSON.stringify({ ...resources.en, "intro.title": "Changed" }));
  assert.equal(loadLocalization(deck).locales.en.messages["intro.title"], "Changed");
  writeFileSync(join(dir, "outside.json"), "{}");
  rmSync(join(deck, "locales/en.json"));
  try { symlinkSync(join(dir, "outside.json"), join(deck, "locales/en.json")); }
  catch (error) { if (error.code === "EPERM") return t.skip("cannot create symlinks"); throw error; }
  assert.throws(() => loadLocalization(deck), /stay inside the deck/);
});

test("independently reviewed neighboring slides and messages merge without renewing reviews", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-review-merge-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const write = (name, text) => writeFileSync(join(dir, name), text);
  write("localization.json", JSON.stringify({ version: 1, defaultLocale: "en", locales: {
    en: { label: "English", file: "en.json" }, fr: { label: "French", file: "fr.json" },
  } }));
  write("deck.js", "// deck");
  mkdirSync(join(dir, "deck"));
  const edit = (a, b) => {
    write("deck/a.js", `// ${a}`);
    write("deck/b.js", `// ${b}`);
    write("en.json", JSON.stringify({ a: `One ${a}`, b: `Two ${b}` }));
    write("fr.json", JSON.stringify({ a: `Un ${a}`, b: `Deux ${b}` }));
  };
  const lock = "localization.lock.json";
  for (const [name, a, b] of [["base", 0, 0], ["left", 1, 0], ["right", 0, 1]]) {
    edit(a, b);
    acceptLocalizations(dir, ["en", "fr"]);
    write(name, readFileSync(join(dir, lock)));
  }
  edit(1, 1);
  write(lock, execFileSync("git", ["merge-file", "-p", "left", "base", "right"], { cwd: dir }));
  checkLocalizations(dir);
  edit(1, 2);
  assert.throws(() => checkLocalizations(dir), /stale or unreviewed locales: en, fr/);
});

test("freshness checks per-locale review but warns during translation gaps", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-localization-review-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const config = { version: 1, defaultLocale: "en", locales: {
    en: { label: "English", file: "en.json" }, fr: { label: "Français", file: "fr.json" },
  }, sources: ["stage.js"] };
  writeFileSync(join(dir, "localization.json"), JSON.stringify(config));
  writeFileSync(join(dir, "deck.js"), "// reviewed\n");
  writeFileSync(join(dir, "stage.js"), "// shared text\n");
  writeFileSync(join(dir, "en.json"), '{"title":"Welcome"}');
  writeFileSync(join(dir, "fr.json"), '{"title":"Bienvenue"}');
  assert.throws(() => checkLocalizations(dir), /stale or unreviewed locales: en, fr/);
  const sourceHash = "e63e283b7c105d66338909298937690f29d20661e27a0b4d5649448caf4d960c";
  const lock = join(dir, "localization.lock.json");
  writeFileSync(lock, JSON.stringify({ version: 1, locales: {
    en: { sourceHash, messagesHash: "d273a25d36f21f2bf831ad8e2c013ad252cc893ba19a3fcc32320eb21cb43511" },
    fr: { sourceHash, messagesHash: "fd6ec621912ea155475cfdb6afcf5f47463790c71a620b24f034ea1d0fbcb790" },
  } }));
  checkLocalizations(dir);
  assert.equal(JSON.parse(readFileSync(lock, "utf8")).version, 1, "checking does not rewrite a legacy lock");
  writeFileSync(join(dir, "fr.json"), '{"title":"Salut"}');
  acceptLocalizations(dir, ["en"]);
  assert.equal(JSON.parse(readFileSync(lock, "utf8")).version, 2);
  assert.throws(() => checkLocalizations(dir), /locales: fr\./, "upgrading cannot approve a changed translation");
  writeFileSync(join(dir, "fr.json"), '{"title":"Bienvenue"}');
  assert.doesNotThrow(() => checkLocalizations(dir));
  writeFileSync(join(dir, "deck.js"), "// reviewed\r\n");
  assert.doesNotThrow(() => checkLocalizations(dir), "CRLF checkout does not stale the review");
  mkdirSync(join(dir, "deck"));
  writeFileSync(join(dir, "deck/new.js"), "// new slide\n");
  assert.throws(() => checkLocalizations(dir), /stale or unreviewed/);
  acceptLocalizations(dir, ["en"]);
  assert.throws(() => checkLocalizations(dir), /locales: fr\./);
  acceptLocalizations(dir, ["fr"]);
  writeFileSync(join(dir, "stage.js"), "// changed shared text\n");
  assert.throws(() => checkLocalizations(dir), /stale or unreviewed/);
  acceptLocalizations(dir, ["en", "fr"]);
  writeFileSync(join(dir, "en.json"), '{"title":"A new heading"}');
  assert.throws(() => checkLocalizations(dir), /stale or unreviewed/);
  acceptLocalizations(dir, ["en", "fr"]);
  writeFileSync(join(dir, "fr.json"), '{"title":"Un nouveau titre"}');
  assert.throws(() => checkLocalizations(dir), /locales: fr\./);
  acceptLocalizations(dir, ["fr"]);
  assert.doesNotThrow(() => checkLocalizations(dir));
  writeFileSync(join(dir, "en.json"), '{"title":"A new heading","body":"New message"}');
  const warnings = [];
  t.mock.method(console, "warn", message => warnings.push(message));
  checkLocalizations(dir);
  assert.match(warnings[0], /missing translations: fr: body; using en/);
  assert.match(warnings[1], /stale or unreviewed locales: en, fr/);
  assert.equal(loadLocalization(dir).locales.fr.messages.body, "New message");
  acceptLocalizations(dir, ["en", "fr"]);
  warnings.length = 0;
  checkLocalizations(dir);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /missing translations: fr: body/);
});
