import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { extractBrand } from "./brand.mjs";

const cli = fileURLToPath(new URL("./brand.mjs", import.meta.url));
const run = (...files) => spawnSync(process.execPath, [cli, "--image", ...files], { encoding: "utf8" });

test("brand --image ranks PNG colours, combines images and treats SVG as image data", { skip: !findChrome() && "Chrome required" }, t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro images "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const png = join(dir, "two colours.png");
  // Four pixels: two blue, one red, one transparent.
  writeFileSync(png, "iVBORw0KGgoAAAANSUhEUgAAAAQAAAABCAYAAAD5PA/NAAAAF0lEQVR4nGOQz3/9H4Sf6qr/d/nPwAAATQIIbIGmoV0AAAAASUVORK5CYII=", "base64");
  const result = run(png);
  assert.equal(result.status, 0, result.stderr);
  const brand = JSON.parse(result.stdout);
  assert.deepEqual(Object.keys(brand), Object.keys(extractBrand({})));
  assert.deepEqual(brand.colors.map(({ hex, n }) => [hex, n]), [["#1f6feb", 2], ["#e52d27", 1]]);
  assert.equal(brand.primary, "#1f6feb");

  const svg = join(dir, "avatar.svg");
  writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" width="2" height="1">
    <rect width="2" height="1" fill="#e52d27"/></svg>`);
  const combined = run(png, svg);
  assert.equal(combined.status, 0, combined.stderr);
  assert.deepEqual(JSON.parse(combined.stdout).colors.map(({ hex, n }) => [hex, n]), [["#e52d27", 3], ["#1f6feb", 2]]);

  writeFileSync(svg, "not an image");
  const broken = run(png, svg);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /avatar\.svg: could not decode image/);
});
