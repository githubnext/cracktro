import assert from "node:assert/strict";
import { test } from "node:test";
import { playback } from "./playback.mjs";

const report = {
  subject: "Example", year: 2025, mode: "shareable",
  stories: ["bars", "timeline", "journey", "bars"].map((chart, i) => ({
    id: `story-${i}`, band: [1, 2, 2, 1][i], headline: `Story ${i}`, chart,
    detail: "Selected observations", limitation: "Partial coverage", evidence: `E0${i}`,
    points: i === 0 ? [] : [{ label: "Jan", value: 0 }, { label: "Feb", value: null }, { label: "Mar", value: 5 }],
  })),
};

const data = files => files.get("index.html").match(/<template id="report">([^<]*)<\/template>/)[1];

test("offline deck is deterministic, projects only card fields and preserves literal text", () => {
  const input = structuredClone(report);
  input.subject = "$& </template><script>alert(1)</script> &amp;";
  input.stories[1].points[0].label = "<img src=outside>";
  const files = playback(input);
  assert.deepEqual(playback(input), files);
  assert.deepEqual(JSON.parse(data(files)), input);
  const extended = structuredClone(input);
  extended.raw = { secret: true };
  extended.stories[1].notes = "not for publication";
  extended.stories[1].points[0].url = "https://example.invalid";
  assert.deepEqual(playback(extended), files);
  const html = files.get("index.html");
  assert.doesNotMatch(html, /alert\(1\)<|<img/);
  for (const [, path] of html.matchAll(/(?:src|href)="(?!data:)([^"]+)"/g)) assert.ok(files.has(path), path);
});

test("Cracktro receives stable chapters, ordered reading equivalents and literal missing values", async t => {
  const files = playback(report);
  let slides;
  globalThis.document = { getElementById: () => ({ content: { textContent: data(files) } }) };
  globalThis.window = { CracktroDeck: {
    h: (tag, attrs, ...children) => ({ tag, attrs, children: children.flat() }),
    create: config => { slides = config.slides; },
  } };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  await import("./playback/deck.js");
  assert.deepEqual(slides.map(s => s.id), report.stories.map(s => s.id));
  assert.notEqual(slides[0].group, slides[1].group);
  assert.equal(slides[1].group, slides[2].group);
  assert.notEqual(slides[3].group, slides[0].group);
  assert.ok(!slides[0].reading.blocks.some(b => b.type === "table"));
  const [table, note] = slides[1].reading.blocks;
  assert.deepEqual(table.rows, [["Jan", "0"], ["Feb", "Missing"], ["Mar", "5"]]);
  assert.match(note.text, /E01.*Partial coverage/);
  assert.match(slides[1].notes, /Partial coverage/);
  assert.match(JSON.stringify(slides[1].el), /Missing/);
});
