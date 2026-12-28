import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readTable } from "./table.mjs";

const CLI = fileURLToPath(new URL("./evidence.mjs", import.meta.url));

const fixture = t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-evidence-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  mkdirSync(join(root, "public", "talk"), { recursive: true });
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: public/talk\nserve: public\ntests: test/smoke.js\n---\n");
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  git("init");
  writeFileSync(join(root, "source.md"), "A reproducible claim.\n");
  git("add", "source.md");
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "fixture");
  const sha = git("rev-parse", "HEAD");
  const href = `https://github.com/example/project/blob/${sha}/source.md?plain=1#L1-L1`;
  const deck = line => writeFileSync(join(root, "public", "talk", "deck.js"), `const slide = { evidence: {
    kind: "markdown", title: "Claim", file: "source.md", first: 1,
    lines: [${JSON.stringify(line)}], href: ${JSON.stringify(href)}
  } };`);
  const env = { ...process.env, REPO: "example/project" };
  const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: root, encoding: "utf8", env });
  return { root, git, deck, run, href, env };
};

test("evidence reads the host layout and summarizes checks, with JSON opt-in", t => {
  const f = fixture(t);
  f.deck("A reproducible claim.");
  const result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /ok: Claim/);
  assert.match(result.stdout, /evidence check: 1 passed, 0 failed, 1 checked/);
  const json = f.run("--json");
  assert.equal(json.status, 0, json.stderr);
  assert.equal(JSON.parse(json.stdout)[0].status, "ok");
  assert.match(json.stderr, /1 passed, 0 failed/);
});

test("evidence ignores ANSI highlighting codes when comparing lines with the source", t => {
  const f = fixture(t);
  f.deck("\x1b[1;35mA\x1b[0m reproducible \x1b[38;2;121;192;255mclaim\x1b[39m.");
  const result = f.run();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 passed, 0 failed, 1 checked/);
});

test("pinned code after a deck grammar is checked and re-pinned without rewriting the grammar or language", t => {
  const f = fixture(t);
  const file = join(f.root, "public", "talk", "deck.js");
  const grammar = `CracktroDeck.registerGrammar("claims", { tokenizer: { root: [[/"/, 'string']] } });`;
  writeFileSync(file, `${grammar}
CracktroDeck.evidence({ kind: "code", language: "claims", title: "Claim",
  first: 1, mark: [1], lines: ["A reproducible claim."], href: "${f.href}" });`);
  assert.match(f.run().stdout, /1 passed, 0 failed, 1 checked/);
  writeFileSync(join(f.root, "source.md"), "Intro\nA reproducible claim.\n");
  f.git("add", "source.md");
  f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "move");
  const result = f.run("repin", "HEAD");
  assert.equal(result.status, 0, result.stderr);
  const updated = readFileSync(file, "utf8");
  assert.ok(updated.startsWith(grammar));
  assert.match(updated, /language: "claims"/);
  assert.match(updated, /#L2-L2/);
});

test("repin changes only parsed fields, not identical-looking code in standalone or nested excerpts",
  { skip: process.platform === "win32" && "stub uses POSIX sh" }, t => {
  const f = fixture(t);
  const file = join(f.root, "public", "talk", "deck.js");
  const line = "const link = { href: 'docs', first: 7, mark: [7] };";
  const excerpt = (n, href) => `{ kind: "code", title: "Link", language: "js",
    lines: [${JSON.stringify(line)}], /* first: 42 */ "first": ${n}, mark: [${n}], 'href': "${href}" }`;
  const deck = (n, href, issueLine) => `CracktroDeck.evidence(${excerpt(n, href)});
CracktroDeck.evidence({ kind: "issue", title: "Issue", source: ${excerpt(n, href)},
  lines: ["first: 9, mark: [9]"], first: ${issueLine}, mark: [${issueLine}], href: "https://github.com/example/project/issues/1" });`;
  writeFileSync(file, deck(1, f.href, 1));
  writeFileSync(join(f.root, "source.md"), `Intro\n${line}\n`);
  f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-am", "move");
  const href = `https://github.com/example/project/blob/${f.git("rev-parse", "HEAD")}/source.md?plain=1#L2-L2`;
  writeFileSync(join(f.root, "gh"), `#!/bin/sh
printf '%s\\n' Intro More 'first: 9, mark: [9]'
`, { mode: 0o755 });
  f.env.PATH = `${f.root}:${f.env.PATH}`;
  const result = f.run("repin", "HEAD", "--json");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).map(r => r.status), ["repinned", "repinned"]);
  assert.equal(readFileSync(file, "utf8"), deck(2, href, 3));
  const check = f.run("check");
  assert.equal(check.status, 0, check.stdout + check.stderr);
});

test("evidence reports a dynamic run without losing other checks or misclassifying snapshots", t => {
  const f = fixture(t);
  const deck = join(f.root, "public", "talk", "deck.js");
  const pin = (title, href) => `CracktroDeck.evidence({
  kind: "markdown", title: "${title}", file: "source.md", first: 1,
  lines: ["A reproducible claim."], href: ${JSON.stringify(href)}
});`;
  const snapshot = (kind, lines) => `CracktroDeck.evidence({
  kind: "${kind}", title: "Daily totals", file: "snapshot", first: 1,
  lines: ${lines}, href: "https://github.com/example/project/issues/1"
});`;
  const valid = [snapshot("run", '["Runs: 3"]'), snapshot("diff", '["+Runs: 3"]'), pin("Claim", f.href)].join("\n");
  mkdirSync(join(f.root, "public", "talk", "deck"));
  writeFileSync(join(f.root, "public", "talk", "deck", "extra.js"), pin("Extra claim", f.href));
  writeFileSync(deck, ["const count = 3;", snapshot("run", '[`Runs: ${count}`]'), pin("Invalid pin", "https://github.com/example/project"), valid].join("\n"));
  const mixed = f.run("check", "--json");
  assert.equal(mixed.status, 1, mixed.stdout + mixed.stderr);
  const report = JSON.parse(mixed.stdout);
  assert.deepEqual(report.map(({ status, deckLine }) => [status, deckLine]), [
    ["unverifiable", "deck.js:4"],
    ["invalid-pin", "deck.js:6"],
    ["skipped", "deck.js:10"],
    ["skipped", "deck.js:14"],
    ["ok", "deck.js:18"],
    ["ok", "deck/extra.js:1"],
  ]);
  assert.match(report[0].note, /template expression in lines/);
  assert.match(report[1].note, /not a pinned .*blob permalink/);
  assert.match(mixed.stderr, /2 passed, 2 failed, 6 checked \(2 skipped\)/);
  const human = f.run("check");
  assert.equal(human.status, 1);
  assert.match(human.stderr, /deck\.js:4: .*template expression in lines.*\(unverifiable\)/);
  assert.match(human.stdout, /ok: Claim \(deck\.js:18\)/);

  writeFileSync(deck, valid);
  const clean = f.run("check", "--json");
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);
  assert.deepEqual(JSON.parse(clean.stdout).map(r => r.status), ["skipped", "skipped", "ok", "ok"]);
});

test("evidence drift fails in both human and JSON modes", t => {
  const f = fixture(t);
  f.deck("A changed claim.");
  for (const args of [[], ["check", "--json"]]) {
    const result = f.run(...args);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout + result.stderr, /0 passed, 1 failed, 1 checked/);
    if (args.length) assert.equal(JSON.parse(result.stdout)[0].status, "drift");
    else assert.match(result.stdout, /L1: deck/);
  }
});

test("evidence reports a confirmed missing file as drift", t => {
  const f = fixture(t);
  f.deck("A reproducible claim.");
  const deck = join(f.root, "public", "talk", "deck.js");
  writeFileSync(deck, readFileSync(deck, "utf8").replaceAll("source.md", "missing.md"));
  const result = f.run("check", "--json");
  assert.equal(result.status, 1, result.stderr);
  const [entry] = JSON.parse(result.stdout);
  assert.equal(entry.status, "drift");
  assert.deepEqual(entry.drift, ["file at pin missing"]);
});

test("evidence reports API authorization failures as unverifiable and continues", { skip: process.platform === "win32" && "stub uses POSIX sh" }, t => {
  const f = fixture(t);
  const bin = join(f.root, "bin");
  mkdirSync(bin);
  const gh = join(bin, "gh");
  writeFileSync(gh, `#!/bin/sh
case "$2" in
  */commits/*) echo ${"a".repeat(40)}; exit 0 ;;
  */issues/1) if [ -z "$GH_ITEM_FAIL" ]; then echo "Generated claim."; exit 0; fi ;;
esac
printf '%s\\n' "gh: access denied (HTTP \${GH_STUB_STATUS:-403})" >&2
exit 1
`);
  chmodSync(gh, 0o755);
  f.env.PATH = `${bin}:${f.env.PATH}`;
  f.deck("A reproducible claim.");
  const deck = join(f.root, "public", "talk", "deck.js");
  const valid = readFileSync(deck, "utf8");
  writeFileSync(deck, `${valid.replace(f.href, f.href.replace(/\/blob\/[0-9a-f]{40}\//, `/blob/${"a".repeat(40)}/`))}\n${valid}`);
  const json = f.run("check", "--json");
  assert.equal(json.status, 1, json.stderr);
  const report = JSON.parse(json.stdout);
  assert.deepEqual(report.map(r => r.status), ["unverifiable", "ok"]);
  assert.match(report[0].note, /HTTP 403/);
  assert.doesNotMatch(json.stdout, /file at pin missing/);
  const human = f.run("check");
  assert.equal(human.status, 1);
  assert.match(human.stderr, /HTTP 403.*unverifiable/);
  assert.doesNotMatch(human.stdout + human.stderr, /file at pin missing/);

  f.env.GH_STUB_STATUS = "404";
  const notFound = f.run("check", "--json");
  assert.equal(notFound.status, 1);
  assert.equal(JSON.parse(notFound.stdout)[0].status, "unverifiable");
  assert.match(JSON.parse(notFound.stdout)[0].note, /HTTP 404/);

  f.env.GH_STUB_STATUS = "403";
  const repin = f.run("repin", "remote-ref", "--json");
  assert.equal(repin.status, 1, repin.stderr);
  assert.deepEqual(JSON.parse(repin.stdout).map(r => r.status), ["unverifiable", "unverifiable"]);
  assert.match(repin.stdout, /HTTP 403/);
  assert.equal(readFileSync(deck, "utf8"), `${valid.replace(f.href, f.href.replace(/\/blob\/[0-9a-f]{40}\//, `/blob/${"a".repeat(40)}/`))}\n${valid}`);

  writeFileSync(deck, `CracktroDeck.evidence({
    kind: "issue", title: "Generated", file: "Issue #1", first: 1,
    lines: ["Generated claim."], href: "https://github.com/example/project/issues/1",
    source: { kind: "markdown", file: "source.md", first: 1,
      lines: ["A reproducible claim."], href: ${JSON.stringify(f.href.replace(/\/blob\/[0-9a-f]{40}\//, `/blob/${"a".repeat(40)}/`))} }
  });`);
  const nested = f.run("check", "--json");
  assert.equal(nested.status, 1);
  assert.equal(JSON.parse(nested.stdout)[0].status, "unverifiable");
  assert.match(JSON.parse(nested.stdout)[0].note, /HTTP 403/);
  f.env.GH_ITEM_FAIL = "1";
  for (const args of [["check", "--json"], ["repin", "remote-ref", "--json"]]) {
    const failed = f.run(...args);
    assert.equal(failed.status, 1, failed.stderr);
    const [entry] = JSON.parse(failed.stdout);
    assert.equal(entry.status, "unverifiable");
    assert.match(entry.note, /issue example\/project#1.*HTTP 403/);
  }
});

test("evidence checks both table pins, not unrelated commits, alongside deck excerpts", t => {
  const f = fixture(t);
  f.deck("A reproducible claim.");
  const commit = (...files) => {
    f.git("add", ...files);
    f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "update");
    return f.git("rev-parse", "HEAD");
  };
  writeFileSync(join(f.root, "base.tsv"), "id\tvalue\na\t1\n");
  writeFileSync(join(f.root, "latest.tsv"), "id\tvalue\na\t2\n");
  const pin = commit("base.tsv", "latest.tsv");
  const measurement = readTable("base.tsv", { root: f.root, join: "latest.tsv:id" });
  writeFileSync(join(f.root, "stats.json"), JSON.stringify(measurement));
  commit("stats.json");
  const check = () => f.run("check", "--measurement", "stats.json", "--json");
  const ok = check();
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.deepEqual(JSON.parse(ok.stdout).map(r => r.status), ["ok", "ok"]);
  assert.doesNotMatch(ok.stderr, /--measurement/);

  writeFileSync(join(f.root, "latest.tsv"), "id\tvalue\na\t3\n");
  const dirty = check();
  assert.equal(dirty.status, 1);
  assert.match(dirty.stdout, /uncommitted file/);
  const next = commit("latest.tsv");
  const changed = check();
  assert.equal(changed.status, 1);
  const [excerpt, result] = JSON.parse(changed.stdout);
  assert.equal(excerpt.status, "ok");
  assert.equal(result.status, "drift");
  assert.deepEqual(result.drift, [`latest.tsv: source commit ${pin} != ${next}`]);

  writeFileSync(join(f.root, "base.tsv"), "id\tvalue\na\t4\n");
  commit("base.tsv");
  const human = f.run("--measurement", "stats.json");
  assert.equal(human.status, 1);
  assert.match(human.stdout, /drift: Measurement \(stats\.json\)[\s\S]*base\.tsv: source commit/);
});

test("unverifiable measurements do not hide other checks or silently pass", t => {
  const f = fixture(t);
  f.deck("A reproducible claim.");
  writeFileSync(join(f.root, "raw.tsv"), "id\tvalue\na\t1\n");
  const data = readTable("raw.tsv", { root: f.root });
  writeFileSync(join(f.root, "untracked.json"), JSON.stringify(data));
  const result = f.run("check", "--measurement", "missing.json", "--measurement", "untracked.json", "--json");
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).map(r => r.status), ["ok", "unverifiable", "invalid-pin"]);
});

test("evidence repins the optional host test file, not a guessed docs spec", t => {
  const f = fixture(t);
  f.deck("A reproducible claim.");
  mkdirSync(join(f.root, "test"));
  const spec = join(f.root, "test", "smoke.js");
  writeFileSync(spec, JSON.stringify(f.href));
  writeFileSync(join(f.root, "source.md"), "New preamble.\nA reproducible claim.\n");
  f.git("add", "source.md");
  f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "move claim");
  const result = f.run("repin", "HEAD");
  assert.equal(result.status, 0, result.stderr);
  assert.match(readFileSync(spec, "utf8"), /#L2-L2/);
  assert.doesNotMatch(readFileSync(spec, "utf8"), new RegExp(f.href.split("/blob/")[1].split("/")[0]));
});

test("evidence repin leaves every file unchanged on discovery errors or stale excerpts", t => {
  const f = fixture(t);
  const deck = join(f.root, "public", "talk", "deck.js");
  f.deck("A reproducible claim.");
  const valid = readFileSync(deck, "utf8");
  mkdirSync(join(f.root, "test"));
  const spec = join(f.root, "test", "smoke.js");
  const specText = JSON.stringify(f.href);
  writeFileSync(spec, specText);
  writeFileSync(join(f.root, "source.md"), "New preamble.\nA reproducible claim.\n");
  f.git("add", "source.md");
  f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "move claim");
  const cases = [
    ['CracktroDeck.evidence({kind: "run", lines: makeLines()});', ["unverifiable"]],
    [valid.replace("const slide", "const stale").replace("A reproducible claim.", "Old claim."), ["stale", "skipped"]],
  ];
  for (const [blocking, statuses] of cases) {
    const text = `${blocking}\n${valid}`;
    writeFileSync(deck, text);
    const result = f.run("repin", "HEAD", "--json");
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).map(r => r.status), statuses);
    assert.equal(readFileSync(deck, "utf8"), text);
    assert.equal(readFileSync(spec, "utf8"), specText);
  }
});

test("an empty host deck succeeds without bundled examples", t => {
  const f = fixture(t);
  writeFileSync(join(f.root, "public", "talk", "deck.js"), 'const slides = []; // evidence: ignored\nconst note = "CracktroDeck.evidence(config)";\n');
  const result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /0 passed, 0 failed, 0 checked/);
  assert.match(result.stderr, /--measurement FILE/);
  const json = f.run("check", "--json");
  assert.equal(json.status, 0, json.stderr);
  assert.deepEqual(JSON.parse(json.stdout), []);
  assert.match(json.stderr, /--measurement FILE/);
});

test("evidence fails with a file and line when a non-literal config is present", t => {
  const f = fixture(t);
  for (const source of [
    "CracktroDeck.evidence(config);\n",
    "const slide = { evidence: getEvidence() };\n",
    "const slide = { evidence: ev };\n",
    "const slide = { evidence: stage.ev };\n",
    "const slide = { evidence: stage.evidence() };\n",
  ]) {
    writeFileSync(join(f.root, "public", "talk", "deck.js"), source);
    const result = f.run();
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /evidence check: deck\.js:1: unparsed evidence reference/);
    assert.match(result.stderr, /must be inline object literals/);
  }
});

test("evidence ignores synth music track names but still rejects unverifiable citations", t => {
  const f = fixture(t);
  const deckPath = join(f.root, "public", "talk", "deck.js");
  f.deck("A reproducible claim.");
  const valid = readFileSync(deckPath, "utf8");
  const synth = [
    'CracktroDeck.synth({ music: { evidence: phrase(), "transition track": phrase() } });',
    'CracktroDeck.synth(kit => ({ music: { evidence: phrase(), "ambient track": phrase() } }));',
  ].join("\n") + "\n";
  writeFileSync(deckPath, synth + valid);

  const accepted = f.run();
  assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);
  assert.match(accepted.stdout, /ok: Claim/);
  assert.match(accepted.stdout, /1 passed, 0 failed, 1 checked/);

  const invalid = `CracktroDeck.synth(kit => ({
  music: {
    evidence: { evidence: getEvidence() },
    "transition track": phrase(),
    "another track": CracktroDeck.evidence(config),
  },
}));
`;
  writeFileSync(deckPath, `${invalid}${valid}`);
  const rejected = f.run();
  assert.equal(rejected.status, 1, rejected.stdout + rejected.stderr);
  assert.match(rejected.stderr, /deck\.js:3: unparsed evidence reference/);
  assert.match(rejected.stderr, /deck\.js:5: unparsed evidence reference/);
  assert.match(rejected.stdout, /1 passed, 2 failed, 3 checked/);
});

test("evidence ignores literal create band and theme names but checks their nested values", t => {
  const f = fixture(t);
  const deckPath = join(f.root, "public", "talk", "deck.js");
  f.deck("A reproducible claim.");
  const valid = readFileSync(deckPath, "utf8");
  for (const property of ["bands", '"bands"']) {
    writeFileSync(deckPath, `window.CracktroDeck.create({ themes: { evidence: theme }, ${property}: {
      evidence: ["Evidence", "A band", "evidence"],
      other: { evidence: { kind: "run", title: "Snapshot", first: 1, lines: ["ok"], href: "https://example.com" } }
    } });\n${valid}`);
    const result = f.run("check", "--json");
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).map(r => r.status), ["skipped", "ok"]);
  }
  for (const source of [
    "CracktroDeck.create({ bands: { evidence: [{ evidence: getEvidence() }] } });",
    "CracktroDeck.create({ bands: { evidence: [CracktroDeck.evidence(config)] } });",
    "CracktroDeck.create({ themes: { evidence: { nested: { evidence: getEvidence() } } } });",
    "CracktroDeck.create({ other: { evidence: getEvidence() } });",
    "other.create({ bands: { evidence: getEvidence() } });",
    "CracktroDeck.create({ bands: getBands(), evidence: getEvidence() });",
  ]) {
    writeFileSync(deckPath, `${source}\n${valid}`);
    const result = f.run("check", "--json");
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).map(r => r.status), ["unverifiable", "ok"]);
  }
});

test("evidence checks and repins excerpts in a split deck's slide files, leaving deck.js alone", t => {
  const f = fixture(t);
  writeFileSync(join(f.root, "public", "talk", "deck.js"), "const shared = 1;\n");
  mkdirSync(join(f.root, "public", "talk", "deck"));
  const slide = join(f.root, "public", "talk", "deck", "claim.js");
  writeFileSync(slide, `window.CracktroDeck.slide({ id: "claim", build: () => ({ id: "claim", evidence: {
    kind: "markdown", title: "Claim", file: "source.md", first: 1,
    lines: ["A reproducible claim."], href: ${JSON.stringify(f.href)}
  } }) });\n`);
  const check = f.run();
  assert.equal(check.status, 0, check.stderr);
  assert.match(check.stdout, /ok: Claim \(deck\/claim\.js:1\)/);
  writeFileSync(join(f.root, "source.md"), "New preamble.\nA reproducible claim.\n");
  f.git("add", "source.md");
  f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "move claim");
  const repin = f.run("repin", "HEAD");
  assert.equal(repin.status, 0, repin.stderr);
  assert.match(readFileSync(slide, "utf8"), /first: 2,[\s\S]*#L2-L2/);
  assert.equal(readFileSync(join(f.root, "public", "talk", "deck.js"), "utf8"), "const shared = 1;\n");
});

test("evidence accepts a shared helper forwarding stage.evidence and still checks the slide's literal", t => {
  const f = fixture(t);
  writeFileSync(join(f.root, "public", "talk", "deck.js"), `const pipeline = stages => stages.map(stage => [
    aw.agent({ label: stage.label, evidence: stage.evidence }),
    aw.box({ label: stage.label, evidence: stage?.evidence }),
  ]);\n`);
  mkdirSync(join(f.root, "public", "talk", "deck"));
  const slide = join(f.root, "public", "talk", "deck", "claim.js");
  const write = line => writeFileSync(slide, `window.CracktroDeck.slide({ id: "claim", build: () => pipeline([{ label: "Claim", evidence: {
    kind: "markdown", title: "Claim", file: "source.md", first: 1,
    lines: [${JSON.stringify(line)}], href: ${JSON.stringify(f.href)}
  } }]) });\n`);
  write("A reproducible claim.");
  const ok = f.run();
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /ok: Claim \(deck\/claim\.js:1\)/);
  assert.match(ok.stdout, /1 passed, 0 failed, 1 checked/);
  write("A changed claim.");
  const drift = f.run();
  assert.equal(drift.status, 1, drift.stdout + drift.stderr);
  assert.match(drift.stdout, /0 passed, 1 failed, 1 checked/);
});

test("evidence reads excerpt literals as data and never executes deck code", t => {
  const f = fixture(t);
  const marker = join(f.root, "executed.txt");
  writeFileSync(join(f.root, "public", "talk", "deck.js"), `const slide = { evidence: {
    kind: "markdown", title: (process.getBuiltinModule("fs").writeFileSync(${JSON.stringify(marker)}, "x"), "Claim"), file: "source.md", first: 1,
    lines: ["A reproducible claim."], href: ${JSON.stringify(f.href)}
  } };`);
  const result = f.run();
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /not plain data/);
  assert.equal(existsSync(marker), false, "deck code must not run");
});
