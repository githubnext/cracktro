import assert from "node:assert/strict";
import { test } from "node:test";
import { loadGrammar } from "./syntax-worker.js";

test("Monaco definitions load as data on demand; JavaScript shares the TypeScript dependency", async t => {
  const requests = [];
  const sources = {
    typescript: String.raw`export const language = {
      keywords: ['interface'], word: /[a-z]+/,
      tokenizer: { root: [[/@word/, { cases: { '@keywords': 'keyword', '@default': 'identifier' } }]] }
    };`,
    javascript: `export const language = <languages.IMonarchLanguage>{
      keywords: ['const'], word: tsLanguage.word, tokenizer: tsLanguage.tokenizer
    };`,
    python: `export const language = <languages.IMonarchLanguage>{ tokenizer: { root: [[/def/, 'keyword']] } };`,
    sql: `export const language = { ignoreCase: true, tokenizer: { root: [[/SELECT/, 'keyword']] } };`,
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    const [, id] = /^https:\/\/raw\.githubusercontent\.com\/microsoft\/monaco-editor\/[0-9a-f]{40}\/src\/languages\/definitions\/(\w+)\/\1\.ts$/.exec(url);
    requests.push(id);
    return new Response(sources[id]);
  });
  const [js, ts] = await Promise.all([loadGrammar("javascript"), loadGrammar("typescript")]);
  assert.deepEqual(requests.sort(), ["javascript", "typescript"]);
  assert.equal(js(["const"])[0][0].token, "keyword.javascript");
  assert.equal(ts(["const"])[0][0].token, "identifier.typescript");
  assert.equal(ts(["interface"])[0][0].token, "keyword.typescript");
  assert.equal((await loadGrammar("python"))(["def"])[0][0].token, "keyword.python");
  assert.equal((await loadGrammar("sql"))(["select"])[0][0].token, "keyword.sql");
});

test("local grammars carry state across lines but not excerpts; deck data stays unchanged", async t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected fetch"); });
  const lean = await loadGrammar("lean"), kql = await loadGrammar("kql");
  assert.equal(lean(["/- outer /- nested -/", "def"])[1][0].token, "comment.lean");
  assert.equal(lean(["def"])[0][0].token, "keyword.lean");
  const query = 'Events | where t > ago(1d) and name == "ok"';
  const [tokens] = kql([query]);
  assert.equal(tokens.map(r => r.text).join(""), query);
  assert.deepEqual(tokens.filter(r => ["where", "1d", '"ok"'].includes(r.text)).map(r => r.token), ["keyword.kql", "number.kql", "string.kql"]);
  const custom = { tokenPostfix: ".ini", tokenizer: {
    root: [{ include: "@pair" }], pair: [[/(\w+)(=)(.*)/, ["key", "delimiter", "string"]]],
  } };
  const input = structuredClone(custom);
  assert.deepEqual((await loadGrammar("demo", custom))(["key=<x>"])[0].map(r => r.token), ["key.ini", "delimiter.ini", "string.ini"]);
  assert.deepEqual(custom, input);
  assert.equal(network.mock.callCount(), 0);
});

test("invalid IDs never fetch; unsupported source expressions and failed requests are rejected, not executed or cached", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => new Response("export const language = { tokenizer: run() };"));
  await assert.rejects(loadGrammar("../other"), /Invalid language/);
  assert.equal(network.mock.callCount(), 0);
  await assert.rejects(loadGrammar("other"), /Unsupported expression.*CallExpression/);
  network.mock.mockImplementation(async () => new Response("", { status: 404 }));
  await assert.rejects(loadGrammar("other"), /HTTP 404/);
});
