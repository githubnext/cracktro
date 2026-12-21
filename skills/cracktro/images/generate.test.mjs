import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { checkImages } from "../build/images.js";
import { createImageSession, mcpProvider } from "./generate.mjs";

const data = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const png = { bytes: Buffer.from(data, "base64"), mimeType: "image/png" };
const request = {
  id: "lamp", slides: ["opener"], brief: "A point of light guides the viewer; no lettering.",
  alt: "A distant light", approved: true, display: { width: 1, height: 1 }
};
const provider = { generator: "fixture", model: "v1", capabilities: { operations: ["generate"] }, run: () => [png] };
const review = () => ({ safety: "approved", quality: "approved", origin: "Fixture", rights: "Authorized for tests" });

function fixture(t) {
  const root = mkdtempSync(".image-author-");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const deck = join(root, "deck");
  mkdirSync(deck);
  mkdirSync(join(root, ".github"));
  const layout = mode => writeFileSync(join(root, ".github/cracktro.md"), `---\ndeck: deck\nimageGeneration: ${mode}\n---\n`);
  layout("auto");
  const session = options => createImageSession({ root, review, discover: () => provider, ...options });
  return { deck, layout, session };
}

test("repo and per-request off precede discovery, including edits and templates; unsafe or unapproved briefs stop too", async t => {
  const { session, layout, deck } = fixture(t);
  let calls = 0;
  const generate = session({ discover: () => { calls++; } });
  for (const mode of ["off", "auto"]) {
    layout(mode);
    for (const operation of ["brand", "generate", "edit", "inpaint", "outpaint", "variation"]) {
      const imageGeneration = mode === "off" ? "auto" : "off";
      assert.equal((await generate({ ...request, operation, imageGeneration })).reason, "disabled");
    }
  }
  for (const override of [{ approved: false }, { brief: "" }, { brief: "Private: draft" }, { id: "../../file" }, { references: ["missing"] }])
    assert.equal((await generate({ ...request, ...override })).status, "fallback");
  assert.equal(calls, 0);
  assert.equal(checkImages(deck), null);
});

test("MCP discovery negotiates size, sends only mapped fields and saves only a reviewed candidate; reuse costs nothing", async t => {
  const { session, deck } = fixture(t);
  const pages = [], calls = [];
  const client = {
    listTools({ cursor }) {
      pages.push(cursor);
      return cursor ? { tools: [{ name: "paint", inputSchema: { type: "object", required: ["prompt"] } }] }
        : { tools: [], nextCursor: "more" };
    },
    callTool(args) {
      calls.push(args);
      return { content: [1, 2].map(() => ({ type: "image", mimeType: png.mimeType, data })) };
    }
  };
  const capabilities = {
    operations: ["generate"], maxCandidates: 2, transparent: true, compression: true, formats: ["png"], qualities: ["high"],
    sizes: [{ width: 2, height: 1 }, { width: 1, height: 1 }]
  };
  const discover = mcpProvider(client, {
    tool: "paint", model: "v2", capabilities,
    inputs: (schema, job) => ({ prompt: job.brief, aspect: job.aspect, n: job.candidates, compression: job.compression })
  });
  let reviews = 0;
  const generate = session({ discover, budget: 2, review: () => ++reviews === 1 ? { ...review(), safety: "rejected" } : review() });
  const result = await generate({ ...request, candidates: 2, transparent: true, quality: "high", compression: 80, format: "png" });
  assert.equal(result.status, "created");
  assert.deepEqual(result.asset.requested, { width: 1, height: 1 });
  assert.equal(result.asset.width, 1);
  assert.deepEqual(readFileSync(join(deck, result.asset.path)), png.bytes);
  assert.equal((await generate({ ...request, slides: ["return"] })).status, "reused");
  assert.equal((await generate({ ...request, id: "other" })).reason, "budget exhausted");
  assert.deepEqual(checkImages(deck).assets[0].slides, ["opener", "return"]);
  assert.deepEqual(pages, [undefined, "more"]);
  assert.deepEqual(calls, [{ name: "paint", arguments: { prompt: request.brief, aspect: 1, n: 2, compression: 80 } }]);
});

test("edit passes verified local references only to a capable provider, preserves the original and records provenance", async t => {
  const { deck, session } = fixture(t);
  const original = await session()(request);
  const edit = { ...request, id: "wide", operation: "outpaint", references: ["lamp"], transformations: ["Extend sky"] };
  assert.equal((await session()(edit)).reason, "unsupported");
  let job;
  const generate = session({ discover: () => ({
    ...provider, capabilities: { operations: ["outpaint"], maxReferences: 1 },
    run(input) {
      job = input;
      return [{ bytes: readFileSync(new URL("./examples/assets/parcel.webp", import.meta.url)), mimeType: "image/webp" }];
    }
  }) });
  const result = await generate({ ...edit, width: 1024, height: 1024 });
  assert.deepEqual(job.references, [png.bytes]);
  assert.equal(result.asset.source, "ai-edited");
  assert.deepEqual(checkImages(deck).assets, [original.asset, result.asset]);
});

test("independent display and generation sizes reject provider drift and duplicate content", async t => {
  const { session } = fixture(t);
  const generate = session({ budget: 4 });
  const sized = { ...request, display: { width: 2, height: 2 }, minimum: { width: 1, height: 1 } };
  assert.equal((await generate({ ...sized, aspect: 2 })).status, "fallback");
  assert.equal((await generate({ ...sized, aspect: 1 })).status, "created");
  assert.match((await generate({ ...sized, id: "copy" })).reason, /identical to lamp/);
  assert.equal((await generate({ ...sized, width: 2, height: 2 })).status, "fallback");
});

test("MCP schema mismatch and provider errors stop without retries or exposing provider messages", async t => {
  const { session, deck } = fixture(t);
  let calls = 0;
  const client = {
    listTools: () => ({ tools: [{ name: "paint", inputSchema: { type: "object", required: ["prompt"] } }] }),
    callTool() { calls++; throw new Error("sensitive provider detail"); }
  };
  const settings = { capabilities: provider.capabilities, tool: "paint", model: "v1" };
  const unsupported = session({ discover: mcpProvider(client, { ...settings, inputs: () => ({}) }) });
  assert.equal((await unsupported(request)).status, "fallback");
  assert.equal(calls, 0);
  const generate = session({ budget: 1, discover: mcpProvider(client, { ...settings, inputs: (_, job) => ({ prompt: job.brief }) }) });
  assert.deepEqual(await generate(request), { status: "fallback", reason: "image authoring failed" });
  assert.equal((await generate(request)).reason, "budget exhausted");
  assert.equal(calls, 1);
  assert.equal(checkImages(deck), null);
});

test("unsupported size, invalid bytes, insufficient resolution, failed review and timeouts never publish", async t => {
  const { deck, session } = fixture(t);
  for (const [options, change] of [
    [{ discover: () => null }], [{ discover: () => ({ ...provider, capabilities: { operations: ["generate"], sizes: [] } }) }],
    [{ discover: () => ({ ...provider, run: () => [{ ...png, mimeType: "image/jpeg" }] }) }],
    [{ discover: () => ({ ...provider, run: () => [{ ...png, bytes: Buffer.from("<svg/>") }] }) }],
    [{ byteLimit: 1 }], [{}, { display: { width: 2, height: 1 } }],
    [{ review: () => ({ ...review(), quality: "rejected" }) }],
    [{ review: () => ({ ...review(), rights: "unknown" }) }],
    [{ timeout: 10, discover: () => new Promise(() => {}) }]
  ]) {
    assert.equal((await session(options)({ ...request, ...change })).status, "fallback");
    assert.equal(checkImages(deck), null);
    assert.equal(existsSync(join(deck, "assets/images/lamp.png")), false);
  }
});
