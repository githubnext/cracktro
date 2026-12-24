import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { socialCard } from "../verify/social-card.mjs";
import { applyBranding } from "./apply-branding.mjs";

const input = {
  title: 'Cost & "context"',
  theme: { direction: "Signal", base: "#09141f", accent: "#72f5ce" },
  slides: [{ id: "gap", summary: "Compare <tokens> & outcomes." }],
};
const choice = { slideId: "gap", motif: "bars" };

function fixture(t, flags = "") {
  const root = mkdtempSync(join(tmpdir(), "branding-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/cracktro.md"), `---\ndeck: talk\n${flags}---\n`);
  execFileSync(process.execPath, [fileURLToPath(new URL("../scaffold.mjs", import.meta.url)),
    "--root", root, "--minimal", "--title", "Trace"]);
  const file = name => join(root, "talk", name);
  return { root, file, read: name => readFileSync(file(name), "utf8") };
}

test("thumbnail opt-out still brands the tab and text-only head, without URLs or images", async t => {
  const { root, file, read } = fixture(t, "thumbnailGeneration: off\n");
  applyBranding(root, input, choice);
  await socialCard({ root, write: true, log() {} });
  await socialCard({ root, log() {} });
  const icon = read("favicon.svg");
  assert.match(icon, /viewBox="0 0 16 16"/);
  assert.match(icon, /#72f5ce/);
  assert.ok(Buffer.byteLength(icon) < 2048);
  for (const name of ["og.html", "og.png"]) assert.ok(!existsSync(file(name)));
  const html = read("index.html");
  assert.doesNotMatch(html, /rel="canonical"|(?:og|twitter):(?:url|image)/);
  for (const key of ["og", "twitter"]) {
    assert.ok(html.includes(`"${key}:title" content="Cost &amp; &quot;context&quot;"`));
    assert.ok(html.includes(`"${key}:description" content="Compare &lt;tokens&gt; &amp; outcomes."`));
  }
  assert.deepEqual(applyBranding(root, input, choice), []);
});

test("theme and selected copy carry to the starter card, but never overwrite artwork", t => {
  const { root, read, file } = fixture(t, "imageGeneration: off\n");
  applyBranding(root, input, choice);
  const card = read("og.html");
  assert.match(card, /--bg: #09141f/);
  assert.match(card, /Compare &lt;tokens&gt; &amp; outcomes/);
  assert.ok(card.includes(read("favicon.svg").match(/<path [^>]+>/)[0]));
  writeFileSync(file("favicon.svg"), "<svg/>");
  writeFileSync(file("og.html"), "custom");
  applyBranding(root, input, { ...choice, motif: "trace" });
  assert.equal(read("favicon.svg"), "<svg/>");
  assert.equal(read("og.html"), "custom");
});

test("published layout copy and configured cover take precedence", async t => {
  const { root, read } = fixture(t, `url: https://example.org/talk/
social-title: Approved
social-description: Public summary
social-image: https://images.example.org/art.png
social-image-alt: Approved bars
`);
  const original = read("og.html");
  applyBranding(root, input, choice);
  await socialCard({ root, write: true, log() {} });
  assert.equal(read("og.html"), original);
  assert.match(read("index.html"), /twitter:title" content="Approved"/);
  assert.match(read("index.html"), /og:description" content="Public summary"/);
  assert.match(read("index.html"), /og:image" content="https:\/\/images.example.org\/art.png"/);
});

test("invalid picks, unsafe colors and symlinks fail before writes; existing PNG suppresses card edits", t => {
  const { root, file, read } = fixture(t);
  const original = read("index.html");
  for (const bad of [{ motif: "constructor" }, { slideId: "other" }, { url: "https://example.org/" }]) {
    assert.throws(() => applyBranding(root, input, { ...choice, ...bad }), /approved slideId/);
  }
  for (const accent of ["#09141f", 'red" onload="alert()']) {
    assert.throws(() => applyBranding(root, { ...input, theme: { ...input.theme, accent } }, choice), /contrast/);
  }
  const card = read("og.html");
  rmSync(file("favicon.svg"));
  symlinkSync(file("index.html"), file("favicon.svg"));
  assert.throws(() => applyBranding(root, input, choice), /symbolic links/);
  assert.equal(read("index.html"), original);
  rmSync(file("favicon.svg"));
  writeFileSync(file("og.png"), "approved");
  applyBranding(root, input, choice);
  assert.equal(read("og.png"), "approved");
  assert.equal(read("og.html"), card);
});
