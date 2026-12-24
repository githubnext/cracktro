import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { workspace } from "../../skills/cracktro/workspace.mjs";

test("workspace preview serves Waterloo's language manifest and catalogs", async t => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const { server, url } = await workspace(["--root", root, "preview", "demos/waterloo", "--port", "0"]);
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));

  const manifestResponse = await fetch(new URL("localization.json", url));
  assert.equal(manifestResponse.status, 200);
  const manifest = await manifestResponse.json();
  assert.equal(manifest.defaultLocale, "fr");
  for (const locale of ["en", "fr"]) {
    const file = manifest.locales[locale].file;
    const response = await fetch(new URL(file, url));
    assert.equal(response.status, 200, file);
    const expected = JSON.parse(await readFile(new URL(file, import.meta.url), "utf8"));
    assert.deepEqual(await response.json(), expected);
  }
});
