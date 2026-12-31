import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { starterIndex } from "../scaffold.mjs";
import { lintPageMetadata } from "./page-metadata.mjs";

const layout = {
  url: "https://example.test/talk/",
  "social-title": "A & B",
  "social-description": "A <brief> talk",
  "social-image": "https://example.test/talk/og.png",
  "social-image-alt": 'A "cover"',
};
const page = () => starterIndex("Page title", "mascots", "workflow", layout.url, [], "auto", false, layout);

test("page metadata checks source contracts and ignores commented and body tags", () => {
  const html = page().replace("<head>", '<head><!-- <meta property="og:title" content="bad"> -->')
    .replace('type="application/ld+json"', "type = 'application/ld+json'")
    .replace("</body>", '<meta property="og:title" content="bad"></body>');
  assert.deepEqual(lintPageMetadata(html, layout), []);
  const variants = [
    [html.replace(/<link rel="canonical"[^>]+>/, ""), /canonical/],
    [html.replace('property="og:title" content="A &amp; B"', 'property="wrong" content="A &amp; B"'), /og:title/],
    [html.replace('name="twitter:title"', 'name="wrong"'), /twitter:title/],
    [html.replace('name="twitter:description" content="A &lt;brief&gt; talk"', 'name="twitter:description" content="stale"'), /twitter:description/],
    [html.replace('property="og:url" content="https://example.test/talk/"', 'property="og:url" content="https://example.test/old/"'), /og:url/],
    [html.replace('"url":"https://example.test/talk/"', '"url":"https://example.test/old/"'), /JSON-LD url/],
    [html.replace('"@type":"PresentationDigitalDocument"', '"@type":"Other"'), /PresentationDigitalDocument/],
    [html.replace('name="twitter:image:alt" content="A &quot;cover&quot;"', 'name="twitter:image:alt" content="wrong"'), /twitter:image:alt/],
    [html.replace("</head>", '<meta property="og:image:url" content="https://example.test/old.png"></head>'), /og:image:url/],
    [html.replace("</head>", '<meta property="og:title" content="duplicate"></head>'), /og:title/],
  ];
  for (const [input, expected] of variants) assert.match(lintPageMetadata(input, layout).join("\n"), expected);
});

test("page metadata permits a text-only opt-out and checks malformed JSON-LD", () => {
  const config = { url: layout.url, thumbnailGeneration: "off" };
  const html = starterIndex("Trace", "mascots", "workflow", config.url);
  assert.deepEqual(lintPageMetadata(html, config), []);
  assert.match(lintPageMetadata(html.replace('"@context":', '"@context" invalid:'), config).join("\n"), /not valid JSON/);
  assert.match(lintPageMetadata(html.replace('name="twitter:card" content="summary"', 'name="twitter:card" content="summary_large_image"'), config).join("\n"), /twitter:card/);
  assert.throws(() => lintPageMetadata(html, {}), /published url/);
});

test("metadata CLI reports source errors and exits nonzero", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-page-metadata-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  mkdirSync(join(root, "talk"));
  writeFileSync(join(root, ".github/cracktro.md"), `---\ndeck: talk\nurl: ${layout.url}\nthumbnailGeneration: off\n---\n`);
  const index = join(root, "talk/index.html");
  const html = starterIndex("Trace", "mascots", "workflow", layout.url);
  writeFileSync(index, html);
  const cli = fileURLToPath(new URL("./page-metadata.mjs", import.meta.url));
  const run = () => spawnSync(process.execPath, [cli, "--root", root], { encoding: "utf8" });
  assert.equal(run().status, 0);
  writeFileSync(index, html.replace("<title>Trace</title>", "<title></title>"));
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /title: expected exactly one non-empty value/);
});
