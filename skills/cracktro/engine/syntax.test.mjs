import assert from "node:assert/strict";
import { test } from "node:test";
import { loadGrammar } from "./syntax-worker.js";

// Compare Monaco's line-relative UTF-16 offsets and token types, including unstyled runs.
function expectTokens(tokenize, lines, expected) {
  const actual = tokenize(lines);
  assert.deepEqual(actual.map(runs => runs.map(r => r.text).join("")), lines);
  assert.deepEqual(actual.map(runs => {
    let offset = 0;
    return runs.map(({ text, token }) => {
      const start = offset;
      offset += text.length;
      return [start, token];
    });
  }), expected);
}

test("on-demand literal grammars match Monaco 0.58 tokens; JavaScript shares TypeScript rules", async t => {
  const requests = [];
  // Small standalone fixtures for the rules exercised by the reference listings.
  const sources = {
    typescript: String.raw`export const language = {
      tokenPostfix: '.ts', keywords: ['interface', 'number'], word: /[a-z]+/,
      tokenizer: {
        root: [[/@word/, { cases: { '@keywords': 'keyword', '@default': 'identifier' } }],
          [/[A-Z]\w*/, 'type.identifier'], [/\s+/, ''], [/[{}]/, 'delimiter.bracket'],
          [/\d+/, 'number'], [/\/\*/, 'comment', '@comment'], [/[:;=]/, 'delimiter']],
        comment: [[/\*\//, 'comment', '@pop'], [/./, 'comment']]
      }
    };`,
    javascript: `export const language = <languages.IMonarchLanguage>{
      tokenPostfix: '.js', keywords: ['const', 'return'], word: tsLanguage.word, tokenizer: tsLanguage.tokenizer
    };`,
    python: String.raw`export const language = <languages.IMonarchLanguage>{ tokenizer: {
      root: [[/def/, 'keyword'], [/\s+/, 'white'], [/\w+/, 'identifier'], [/[()]/, '@brackets'],
        [/:/, 'delimiter'], [/"""/, 'string', '@doc']],
      doc: [[/"""/, 'string', '@pop'], [/./, 'string']]
    } };`,
    sql: String.raw`export const language = { ignoreCase: true, tokenizer: {
      root: [[/SELECT|FROM/, 'keyword'], [/\s+/, 'white'], [/COUNT/, 'predefined'], [/[()]/, '@brackets'],
        [/\*/, 'operator'], [/(\[)(\w+)(\])/, ['identifier.quote', 'identifier', 'identifier.quote']], [/--.*/, 'comment']]
    } };`,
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
  expectTokens(js, ["/* note", "", "*/ return 1;"], [
    [[0, "comment.js"]], [], [[0, "comment.js"], [2, ""], [3, "keyword.js"], [9, ""], [10, "number.js"], [11, "delimiter.js"]],
  ]);
  expectTokens(ts, ["interface A { n: number }"], [
    [[0, "keyword.ts"], [9, ""], [10, "type.identifier.ts"], [11, ""], [12, "delimiter.bracket.ts"], [13, ""],
      [14, "identifier.ts"], [15, "delimiter.ts"], [16, ""], [17, "keyword.ts"], [23, ""], [24, "delimiter.bracket.ts"]],
  ]);
  expectTokens(await loadGrammar("python"), ["def f(x):", '    """doc', "", '    end"""'], [
    [[0, "keyword.python"], [3, "white.python"], [4, "identifier.python"], [5, "delimiter.parenthesis.python"],
      [6, "identifier.python"], [7, "delimiter.parenthesis.python"], [8, "delimiter.python"]],
    [[0, "white.python"], [4, "string.python"]], [], [[0, "string.python"]],
  ]);
  expectTokens(await loadGrammar("sql"), ["select COUNT(*)", "FROM [items] -- ok"], [
    [[0, "keyword.sql"], [6, "white.sql"], [7, "predefined.sql"], [12, "delimiter.parenthesis.sql"], [13, "operator.sql"], [14, "delimiter.parenthesis.sql"]],
    [[0, "keyword.sql"], [4, "white.sql"], [5, "identifier.quote.sql"], [6, "identifier.sql"], [11, "identifier.quote.sql"], [12, "white.sql"], [13, "comment.sql"]],
  ]);
});

test("Monaco evaluates each empty line exactly once, without emitting a token", async () => {
  const tokenize = await loadGrammar("blocks", { tokenizer: {
    root: [[/^$/, "", "@body"], [/\w+/, "keyword"]],
    body: [[/^$/, "", "@pop"], [/.+/, "string"]],
  } });
  expectTokens(tokenize, ["", "abc", "", "END", "", "", "END"], [
    [], [[0, "string.blocks"]], [], [[0, "keyword.blocks"]], [], [], [[0, "keyword.blocks"]],
  ]);
});

test("local grammars carry state across lines but not excerpts; deck data stays unchanged", async t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected fetch"); });
  const lean = await loadGrammar("lean"), kql = await loadGrammar("kql");
  expectTokens(lean, ["/- outer /- nested -/", "", "def", "-/ def n : Nat := 1"], [
    [[0, "comment.lean"]], [], [[0, "comment.lean"]],
    [[0, "comment.lean"], [2, "source.lean"], [3, "keyword.lean"], [6, "source.lean"], [7, "identifier.lean"],
      [8, "source.lean"], [9, "operator.lean"], [10, "source.lean"], [11, "type.lean"], [14, "source.lean"],
      [15, "operator.lean"], [17, "source.lean"], [18, "number.lean"]],
  ]);
  assert.equal(lean(["def"])[0][0].token, "keyword.lean");
  expectTokens(kql, ["Events|WHERE t>ago(1d)"], [
    [[0, "identifier.kql"], [6, "operator.kql"], [7, "keyword.kql"], [12, "source.kql"], [13, "identifier.kql"],
      [14, "operator.kql"], [15, "identifier.kql"], [18, "source.kql"], [19, "number.kql"], [21, "source.kql"]],
  ]);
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
  const cycle = await loadGrammar("cycle", { tokenizer: { root: [[/^/, "", "@other"]], other: [[/^/, "", "@pop"]] } });
  assert.deepEqual(cycle(["", ""]), [[], []]);
  assert.throws(() => cycle(["x"]), /no progress/);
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
