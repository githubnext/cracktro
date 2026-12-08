import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { END, START, parseCLI, pickSlides, renderBlock, replaceBlock, upload } from "./gallery.mjs";

const images = ["a", "b", "c", "d", "e"].map(id => ({ id, url: `https://github.com/user-attachments/assets/${id}`, alt: `Slide: ${id}` }));

test("CLI help works without a browser", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./gallery.mjs", import.meta.url)), "--help"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /cracktro-gallery:start/);
});

test("CLI takes exactly five distinct ids or none", () => {
  assert.deepEqual(parseCLI(["a,b", "c,d,e", "--dry-run"]).ids, ["a", "b", "c", "d", "e"]);
  assert.deepEqual(parseCLI([]).ids, []);
  assert.throws(() => parseCLI(["a,b"]), /exactly 5/);
  assert.throws(() => parseCLI(["a,a,b,c,d"]), /exactly 5/);
  assert.throws(() => parseCLI(["--timeout", "0"]), /positive integer/);
});

test("block puts the first slide full width, the rest two per row, linked and escaped", () => {
  const block = renderBlock([{ ...images[0], alt: 'Slide: "x" <y>' }, ...images.slice(1)], "https://example.test/deck/");
  assert.ok(block.startsWith(START) && block.endsWith(END));
  assert.equal((block.match(/width="100%"/g) || []).length, 1);
  assert.equal((block.match(/width="49%"/g) || []).length, 4);
  assert.equal((block.match(/<p align="center">/g) || []).length, 3);
  assert.match(block, /<a href="https:\/\/example.test\/deck\/#c">/);
  assert.match(block, /alt="Slide: &quot;x&quot; &lt;y&gt;"/);
  assert.doesNotMatch(renderBlock(images), /<a /);
});

test("replacement keeps text around the markers and requires them", () => {
  const readme = `# T\n\n${START}\nold\n${END}\n\nrest\n`;
  assert.equal(replaceBlock(readme, "NEW"), "# T\n\nNEW\n\nrest\n");
  assert.throws(() => replaceBlock("# T\n", "NEW"), /markers/);
});

test("default selection skips band headers and needs five slides", () => {
  const slides = [{ index: 0, id: "h", header: true }, ...["a", "b", "c", "d", "e", "f"].map((id, i) => ({ index: i + 1, id }))];
  assert.deepEqual(pickSlides(slides).map(s => s.id), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(pickSlides(slides, ["f", "a"]).map(s => s.id), ["f", "a"]);
  assert.throws(() => pickSlides(slides.slice(0, 3)), /needs 5/);
});

test("upload posts raw bytes and requires an https asset URL", async () => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-gallery-"));
  try {
    const file = join(dir, "1 title.png");
    writeFileSync(file, "png");
    let seen;
    const ok = async (url, init) => { seen = { url, init }; return new Response(JSON.stringify({ url: "https://github.com/user-attachments/assets/x" }), { status: 201 }); };
    assert.equal(await upload({ file, repoId: 7, token: "t", fetch: ok }), "https://github.com/user-attachments/assets/x");
    assert.equal(seen.url.searchParams.get("name"), "1 title.png");
    assert.equal(seen.url.searchParams.get("repository_id"), "7");
    assert.equal(seen.init.headers.authorization, "Bearer t");
    assert.equal(String(seen.init.body), "png");
    const denied = async () => new Response('{"message":"Bad credentials"}', { status: 401 });
    await assert.rejects(upload({ file, repoId: 7, token: "t", fetch: denied }), /HTTP 401/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
