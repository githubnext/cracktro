import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const runtime = read("./engine/runtime.js");
const declarations = read("./engine/runtime.d.ts");
const starter = read("./starter/deck.js");
const lightStarter = read("./starter/light/deck.js");
const docs = read("./theme-skins.md");

function skinSource(name) {
  const start = runtime.indexOf(`    ${name}: {`, runtime.indexOf("const PRESENTATION_SKINS"));
  assert.notEqual(start, -1, `${name}: skin source`);
  const rest = runtime.slice(start);
  const next = rest.slice(1).search(/\n    [a-z-]+: \{\n      title:/);
  return rest.slice(0, next < 0 ? rest.indexOf("\n  };") : next + 1);
}

function tokensFrom(source, property) {
  const block = source.match(new RegExp(`${property}: \\{([^}]+)\\}`));
  assert.ok(block, `${property} token block`);
  return Object.fromEntries([...block[1].matchAll(/"(--[^"]+)":\s*"(#[0-9a-f]{6})"/gi)].map(([, name, value]) => [name, value]));
}

function contrast(a, b) {
  const luminance = color => {
    const [r, g, blue] = color.match(/[0-9a-f]{2}/gi).map(value => {
      const channel = parseInt(value, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test("community skins are documented, typed and available in both starters", () => {
  const skins = {
    broadcast: ["Broadcast", "broadcast-scorebug", "broadcast-replay", "broadcast-replay-enter"],
    courtroom: ["Courtroom", "courtroom-exhibit", "courtroom-citation"],
    weather: ["Weather", "weather-alert", "weather-uncertain"],
    flightdeck: ["Flightdeck", "flightdeck-instrument", "flightdeck-checklist"],
    playbill: ["Playbill", "playbill-credits", "playbill-act-break"],
    labpaper: ["Lab Paper", "labpaper-figure", "labpaper-grid", "labpaper-output"],
  };

  for (const [name, [title, ...hooks]] of Object.entries(skins)) {
    const source = skinSource(name);
    assert.match(source, new RegExp(`^    ${name}: \\{\\n      title: "${title}",\\n      summary: "[^"]+",\\n      imageStyle: "[^"]+",`), `${name}: built-in data and image direction`);
    for (const hook of hooks) assert.ok(runtime.includes(`.${hook}`), `${name}: ${hook} styling`);
    assert.match(declarations, new RegExp(`^      ${name}: Readonly<Skin>;$`, "m"), `${name}: public type`);
    for (const source of [starter, lightStarter]) {
      assert.ok(source.includes(`${name}: window.CracktroDeck.skins.${name}`), `${name}: starter registration`);
    }
    assert.match(docs, new RegExp(`\\| \`${name}\` \\|`), `${name}: skin catalog entry`);
    assert.match(docs, new RegExp(`\\| \`${name}\` \\|[^\\n]*\\.${hooks[0]}`), `${name}: documented author-facing styling`);
  }
});

test("Lab Paper keeps scientific labels and readouts legible on their own surfaces", () => {
  const colors = tokensFrom(skinSource("labpaper"), "lightTokens");
  for (const [ink, surface, floor] of [
    ["--labpaper-ink", "--surface", 7],
    ["--labpaper-muted", "--labpaper-caption", 4.5],
    ["--ui-accent", "--labpaper-caption", 4.5],
    ["--labpaper-code-ink", "--labpaper-code-bg", 7],
  ]) {
    assert.ok(contrast(colors[ink], colors[surface]) >= floor, `${ink} on ${surface}`);
  }
});

test("community skin text and status tokens meet 4.5:1 contrast", () => {
  const textTokens = {
    broadcast: ["--broadcast-ink", "--broadcast-muted", "--ui-accent", "--broadcast-live", "--broadcast-alert"],
    courtroom: ["--courtroom-ink", "--courtroom-muted", "--courtroom-citation", "--courtroom-navy", "--ui-accent"],
    weather: ["--weather-ink", "--weather-muted", "--ui-accent", "--weather-alert", "--weather-watch", "--weather-uncertain"],
    flightdeck: ["--flightdeck-ink", "--flightdeck-muted", "--ui-accent", "--flightdeck-safe", "--flightdeck-caution", "--flightdeck-danger"],
    playbill: ["--playbill-ink", "--playbill-muted", "--ui-accent", "--playbill-red", "--playbill-gold"],
  };

  for (const [name, keys] of Object.entries(textTokens)) {
    const source = skinSource(name);
    const properties = name === "courtroom" ? ["lightTokens"] : ["tokens", "lightTokens"];
    for (const property of properties) {
      const colors = tokensFrom(source, property);
      for (const key of keys) {
        assert.ok(colors[key], `${name} ${property}: ${key}`);
        assert.ok(contrast(colors[key], colors["--surface"]) >= 4.5, `${name} ${property}: ${key} on --surface`);
      }
      if (name === "weather") {
        assert.ok(contrast(colors["--weather-alert"], colors["--weather-alert-bg"]) >= 4.5, `${property}: alert`);
        assert.ok(contrast(colors["--weather-watch"], colors["--weather-watch-bg"]) >= 4.5, `${property}: watch`);
        assert.ok(contrast(colors["--weather-ink"], colors["--weather-alert-bg"]) >= 4.5, `${property}: alert text`);
        assert.ok(contrast(colors["--weather-ink"], colors["--weather-watch-bg"]) >= 4.5, `${property}: watch text`);
      }
    }
  }
});

test("creative community skins are available in both starters with readable accents", () => {
  for (const name of ["tabletop", "comics", "recipe", "pattern", "chalkboard"]) {
    const source = skinSource(name);
    assert.match(source, /imageStyle: "[^"]+"/, `${name}: image guidance`);
    assert.match(declarations, new RegExp(`^      ${name}: Readonly<Skin>;$`, "m"));
    for (const deck of [starter, lightStarter]) {
      assert.ok(deck.includes(`${name}: window.CracktroDeck.skins.${name}`), `${name}: starter registration`);
    }
    assert.match(docs, new RegExp(`\\| \`${name}\` \\|`), `${name}: skin catalog entry`);
    for (const property of name === "chalkboard" ? ["tokens", "lightTokens"] : ["lightTokens"]) {
      const colors = tokensFrom(source, property);
      assert.ok(contrast(colors["--ui-accent"], colors["--surface"]) >= 4.5, `${name}: ${property} contrast`);
    }
  }
});

test("presentation skin display families remain distinct", () => {
  const names = [
    "editorial", "fieldbook", "workshop", "poster", "gallery", "circuit", "folio", "tempo", "transit", "storybook",
    "broadcast", "courtroom", "weather", "flightdeck", "playbill", "tabletop", "comics", "recipe", "pattern", "chalkboard",
  ];
  const families = names.map(name => {
    const match = skinSource(name).match(/type: \{\s*display: '([^']+)'/);
    assert.ok(match, `${name}: display family`);
    return match[1];
  });
  assert.equal(new Set(families).size, names.length);
});
