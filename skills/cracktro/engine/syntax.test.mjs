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

test("literal definitions support comments, escapes, regex classes, grouped actions and keyword cases", async t => {
  const source = String.raw`export const language: languages.IMonarchLanguage = {
    /* punctuation inside strings and regexes is data */
    ignoreCase: true, keywords: ['s\x65t', "don't"], word: /[a-z']+/,
    tokenizer: {
      root: [
        { include: "common" }, // unprefixed include
        [/([/])(\d+)/, ['delimiter', 'number']],
        [/[()]/, '@brackets'],
      ],
      common: [[/@word/, { cases: { '@keywords': 'keyword.$0', '@default': 'identifier' } }]],
    },
  };`;
  t.mock.method(globalThis, "fetch", async () => new Response(source));
  const tokenize = await loadGrammar("fixture");
  const [runs] = tokenize(["SET(/42)"]);
  assert.equal(runs.map(r => r.text).join(""), "SET(/42)");
  assert.deepEqual(runs.map(r => r.token), [
    "keyword.SET.fixture", "delimiter.parenthesis.fixture", "delimiter.fixture", "number.fixture", "delimiter.parenthesis.fixture",
  ]);
});

test("captured state parameters and rematching preserve multiline source", async () => {
  const tokenize = await loadGrammar("blocks", { tokenizer: {
    root: [[/begin (\w+)/, "keyword", "@body.$1"], [/\w+/, "identifier"]],
    body: [[/(\w+)/, { cases: { "$1==$S2": { token: "@rematch", next: "@popall" }, "@default": "string" } }]],
  } });
  assert.deepEqual(tokenize(["begin stop", "other", "stop"]).flat(), [
    { text: "begin stop", token: "keyword.blocks" }, { text: "other", token: "string.blocks" },
    { text: "stop", token: "identifier.blocks" },
  ]);
});

test("bad grammars cannot loop or silently drop source", async () => {
  await assert.rejects(loadGrammar("loop", { tokenizer: { root: [{ include: "@root" }] } }), /Invalid Monarch state/);
  const stuck = await loadGrammar("stuck", { tokenizer: { root: [[/x/, "@rematch"]] } });
  assert.throws(() => stuck(["x"]), /no progress/);
  const partial = await loadGrammar("partial", { tokenizer: { root: [[/(a)b/, ["keyword"]]] } });
  assert.throws(() => partial(["ab"]), /captures must cover/);
  const rematch = await loadGrammar("partial", { tokenizer: { root: [[/(a)(b)/, ["@rematch", "keyword"]]] } });
  assert.throws(() => rematch(["ab"]), /partial capture/);
});

test("invalid IDs never fetch; unsupported source expressions and failed requests are rejected, not executed or cached", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => new Response("export const language = { tokenizer: run() };"));
  await assert.rejects(loadGrammar("../other"), /Invalid language/);
  assert.equal(network.mock.callCount(), 0);
  await assert.rejects(loadGrammar("other"), /Unsupported expression/);
  network.mock.mockImplementation(async () => new Response("export const language = { tokenizer: {} }.run();"));
  await assert.rejects(loadGrammar("other"), /Unsupported expression/);
  network.mock.mockImplementation(async () => new Response("", { status: 404 }));
  await assert.rejects(loadGrammar("other"), /HTTP 404/);
});
