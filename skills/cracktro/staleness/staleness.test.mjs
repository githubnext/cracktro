import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";
import { parseSlides, splitSlidesFile } from "../build/slides.js";
import { DEFAULTS, ageDays, dependencyDrift, formatEvidence, resolveConfig, scoreSlide, temporalDecay } from "../build/staleness.js";
import { evidenceChanges, inferKind, inferManifest, main, rebaseline, select, writeEvidence } from "./staleness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dirs = [];
after(() => dirs.forEach(dir => rmSync(dir, { recursive: true, force: true })));

// A throwaway git repository with deterministic commits.
function repo() {
  const root = mkdtempSync(join(tmpdir(), "cracktro-staleness-"));
  dirs.push(root);
  const env = { ...process.env, GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z", GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z" };
  const git = (...args) => execFileSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=t", "-c", "commit.gpgsign=false", ...args], { cwd: root, env, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const commit = message => {
    git("add", "-A");
    git("commit", "-q", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  };
  return { root, git, write, commit };
}

const lines = n => Array.from({ length: n }, (_, i) => `line ${i}`).join("\n") + "\n";

const slide = (id, evidence = "", extra = "") => `### ${id} heading {#${id}}

${extra}#### Summary

Summary of ${id}.

#### Keywords

${id}

#### Captions

- First turn.
- Second turn.
${evidence ? `\n#### Evidence\n\n${evidence}\n` : ""}`;

const rank = "#### Rank\n\nscores: thesis 1, arc 1, focus 1, encoding 1, evidence -, voice 1, memorability 1\nfingerprint: 0123456789ab\nrubric: 1\nranked: 2026-01-01\n";
const field = (text, at = 0) => text.split("\n").map((line, index) => ({ index: at + index, text: line }));
const fail = (index, message) => {
  throw new Error(`${index + 1}: ${message}`);
};

describe("Evidence field", () => {
  it("verification tracks only a slide's own bibliography, including removal", () => {
    const { root, write, commit } = repo();
    const file = join(root, "slides.md");
    const ref = { id: "manual", title: "Manual", type: "webpage", URL: "https://example.org/" };
    const cite = "\n#### Bibliography\n- ref: manual\n  role: implementation\n";
    write("slides.md", slide("a") + cite + "\n" + slide("b"));
    write("references/manual.json", JSON.stringify(ref));
    commit("sources");
    const run = args => {
      const output = [];
      assert.equal(main([...args, "--slides", file, "--root", root, "--deck", root, "--now", "2026-01-01"], line => output.push(line)), 0);
      return output.join("\n");
    };
    run(["verify", "--ids", "a,b", "--date", "2026-01-01"]);
    const verified = readFileSync(file, "utf8");
    assert.match(verified, /bibliography: [a-f0-9]{12}/);
    const scores = () => JSON.parse(run(["score", "--json"])).map(row => row.score);
    write("slides.md", verified.replace(cite, cite + "  display: footer\n"));
    assert.deepEqual(scores(), [0, 0]);
    write("references/manual.json", JSON.stringify({ ...ref, version: "2" }));
    assert.deepEqual(scores(), [1, 0]);
    write("slides.md", verified.replace(cite, ""));
    assert.deepEqual(scores(), [1, 0]);
  });

  it("parses verified and dependencies, and round-trips through formatEvidence", () => {
    const [s] = parseSlides(slide("a", `verified: ${"a".repeat(40)} 2026-01-01\ndocs: README.md\ncode: ./src/ weight=5`));
    assert.deepEqual(s.evidence, { verified: { rev: "a".repeat(40), date: "2026-01-01" }, dependencies: [{ kind: "docs", path: "README.md" }, { kind: "code", path: "src", weight: 5 }] });
    assert.equal(formatEvidence(s.evidence), `verified: ${"a".repeat(40)} 2026-01-01\ncode: src weight=5\ndocs: README.md`);
  });

  it("rejects malformed manifests with line numbers", () => {
    for (const [body, message] of [
      ["verified: abc 2026-01-01", /full commit sha/],
      ["tests: a.js", /unknown Evidence key "tests"/],
      ["code: a.js\ncode: ./a.js", /duplicate Evidence path "a.js"/],
      ["code: ../x.js", /repository-relative/],
      ["code: a.js big", /expected weight=N/],
    ]) {
      assert.throws(() => parseSlides(slide("a", body)), message);
    }
  });

  it("must come before Rank", () => {
    assert.throws(() => parseSlides(slide("a", "code: a.js").replace("#### Evidence", `${rank}\n#### Evidence`)), /must come before "Rank"/);
  });
});

describe("scoring", () => {
  const verified = { rev: "a".repeat(40), date: "2026-01-01" };
  const evidence = { verified, dependencies: [{ kind: "code", path: "a.js" }, { kind: "docs", path: "b.md" }] };

  it("is 0 for unchanged evidence verified today", () => {
    const r = scoreSlide({ evidence, changes: { "a.js": { status: "unchanged" }, "b.md": { status: "unchanged" } }, now: "2026-01-01" });
    assert.equal(r.score, 0);
    assert.equal(r.drift, 0);
    assert.equal(r.decay, 0);
  });

  it("is 1 when never verified or the baseline is missing", () => {
    assert.equal(scoreSlide({ now: "2026-01-01" }).score, 1);
    assert.equal(scoreSlide({ evidence: { dependencies: evidence.dependencies }, now: "2026-01-01" }).score, 1);
    const missing = scoreSlide({ evidence, now: "2026-01-01", baseline: false });
    assert.equal(missing.score, 1);
    assert.match(missing.reasons[0], /not in the local history/);
  });

  it("gives deleted and added-since-verification dependencies full drift", () => {
    assert.equal(dependencyDrift({ status: "deleted" }, DEFAULTS), 1);
    assert.equal(dependencyDrift({ status: "added" }, DEFAULTS), 1);
    const r = scoreSlide({ evidence, changes: { "a.js": { status: "deleted" }, "b.md": { status: "unchanged" } }, now: "2026-01-01" });
    assert.equal(r.drift, 0.75);
    assert.equal(r.score, 0.563);
  });

  it("weights drift by dependency importance and change magnitude", () => {
    const docsOnly = scoreSlide({ evidence, changes: { "a.js": { status: "unchanged" }, "b.md": { status: "modified", added: 10, deleted: 10, baseLines: 100 } }, now: "2026-01-01" });
    const codeOnly = scoreSlide({ evidence, changes: { "a.js": { status: "modified", added: 10, deleted: 10, baseLines: 100 }, "b.md": { status: "unchanged" } }, now: "2026-01-01" });
    assert.ok(codeOnly.drift > docsOnly.drift);
    assert.equal(codeOnly.dependencies[0].drift, 0.4);
    assert.equal(dependencyDrift({ status: "renamed", added: 0, baseLines: 50 }, DEFAULTS), DEFAULTS.renamePenalty);
  });

  it("decays monotonically with age, reaching one half at the half-life", () => {
    assert.equal(temporalDecay(0, DEFAULTS), 0);
    assert.equal(temporalDecay(180, DEFAULTS), 0.5);
    assert.ok(temporalDecay(30, DEFAULTS) < temporalDecay(60, DEFAULTS));
    assert.equal(ageDays("2026-01-01", "2026-07-01"), 181);
    assert.equal(ageDays("2026-07-01", "2026-01-01"), 0);
    const unchanged = { "a.js": { status: "unchanged" }, "b.md": { status: "unchanged" } };
    assert.equal(scoreSlide({ evidence, changes: unchanged, now: "2026-06-30" }).score, 0.125);
    assert.equal(scoreSlide({ evidence, changes: unchanged, now: "2026-06-30", config: resolveConfig({ halfLifeDays: 30 }) }).score > 0.2, true);
  });

  it("stays within [0, 1] for extreme inputs and configurations", () => {
    const configs = [resolveConfig(), resolveConfig({ weights: { drift: 0, decay: 1 } }), resolveConfig({ weights: { drift: 1, decay: 0 }, saturation: 0.0001, renamePenalty: 1 }), resolveConfig({ halfLifeDays: 1e-9 })];
    const changes = [{ status: "modified", added: 1e12, deleted: 1e12, baseLines: 0 }, { status: "renamed", added: -5, baseLines: 3 }, { status: "unchanged" }, undefined];
    for (const config of configs)
      for (const a of changes)
        for (const now of ["2026-01-01", "2126-01-01"]) {
          const r = scoreSlide({ evidence: { verified, dependencies: [{ kind: "code", path: "a.js", weight: 0 }, { kind: "data", path: "b.csv" }] }, changes: a ? { "a.js": a, "b.csv": a } : {}, now, config });
          assert.ok(r.score >= 0 && r.score <= 1, JSON.stringify({ config, a, r }));
          for (const d of r.dependencies) assert.ok(d.drift >= 0 && d.drift <= 1);
        }
    assert.throws(() => resolveConfig({ weights: { drift: 0, decay: 0 } }), /must be positive/);
    assert.throws(() => resolveConfig({ halfLifeDays: -1 }), /non-negative/);
  });

  it("scores slides with no dependencies on decay alone", () => {
    const r = scoreSlide({ evidence: { verified, dependencies: [] }, now: "2026-06-30" });
    assert.equal(r.drift, 0);
    assert.match(r.reasons[0], /no evidence dependencies/);
  });
});

describe("git evidence drift", () => {
  it("is zero for unchanged evidence and accumulates across commits", () => {
    const { root, write, commit } = repo();
    write("src/a.js", lines(100));
    write("docs/b.md", lines(10));
    const base = commit("base");
    write("other.txt", "unrelated\n");
    const unrelated = commit("unrelated");
    assert.deepEqual(evidenceChanges(root, base, unrelated, ["src/a.js", "docs/b.md"]), {
      "src/a.js": { status: "unchanged", added: 0, deleted: 0, baseLines: 100 },
      "docs/b.md": { status: "unchanged", added: 0, deleted: 0, baseLines: 10 },
    });
    write("src/a.js", lines(110));
    const first = commit("first");
    write("src/a.js", lines(130));
    const second = commit("second");
    const one = evidenceChanges(root, base, first, ["src/a.js"])["src/a.js"];
    const two = evidenceChanges(root, base, second, ["src/a.js"])["src/a.js"];
    assert.equal(one.added, 10);
    assert.equal(two.added, 30);
    const score = changes => scoreSlide({ evidence: { verified: { rev: base, date: "2026-01-01" }, dependencies: [{ kind: "code", path: "src/a.js" }] }, changes, now: "2026-01-01" });
    assert.ok(score({ "src/a.js": two }).drift > score({ "src/a.js": one }).drift);
  });

  it("detects deleted, renamed and added files and aggregates directories", () => {
    const { root, git, write, commit } = repo();
    write("src/a.js", lines(20));
    write("src/b.js", lines(20));
    write("data/x.csv", lines(5));
    const base = commit("base");
    mkdirSync(join(root, "lib"));
    git("mv", "src/a.js", "lib/a.js");
    git("rm", "-q", "data/x.csv");
    write("src/b.js", lines(25));
    write("new.js", "x\n");
    const head = commit("change");
    const c = evidenceChanges(root, base, head, ["lib/a.js", "src/a.js", "src", "data/x.csv", "new.js"]);
    assert.equal(c["src/a.js"].status, "renamed");
    assert.equal(c["src/a.js"].renamedTo, "lib/a.js");
    assert.equal(c["data/x.csv"].status, "deleted");
    assert.equal(c["new.js"].status, "added");
    assert.equal(c.src.status, "modified");
    assert.equal(c.src.baseLines, 40);
  });
});

describe("selection and baselines", () => {
  const row = (id, score, position, frozen = null) => ({ id, score, position, frozen });

  it("selects the stalest unfrozen slides within the budget", () => {
    const rows = [row("a", 0.9, 1, "keynote"), row("b", 0.5, 2), row("c", 0.8, 3), row("d", 0.5, 4), row("e", 0.1, 5)];
    assert.deepEqual(select(rows, { budget: 2, threshold: 0.3 }).map(r => r.id), ["c", "b"]);
    assert.deepEqual(select(rows, { budget: 10, threshold: 0.3 }).map(r => r.id), ["c", "b", "d"]);
    assert.deepEqual(select(rows, { budget: 0, threshold: 0 }), []);
  });

  it("follows renames and refuses deleted dependencies unless pruned", () => {
    const evidence = { verified: { rev: "a".repeat(40), date: "2026-01-01" }, dependencies: [{ kind: "code", path: "old.js" }, { kind: "data", path: "gone.csv" }] };
    const changes = { "old.js": { status: "renamed", renamedTo: "new.js" }, "gone.csv": { status: "deleted" } };
    assert.throws(() => rebaseline({ id: "s", evidence, changes, rev: "b".repeat(40), date: "2026-02-01" }), /gone.csv was deleted/);
    const { evidence: next } = rebaseline({ id: "s", evidence, changes, rev: "b".repeat(40), date: "2026-02-01", prune: true });
    assert.deepEqual(next, { verified: { rev: "b".repeat(40), date: "2026-02-01" }, dependencies: [{ kind: "code", path: "new.js" }] });
  });

  it("writes Evidence in place, before Rank, or at the section end", () => {
    const text = `# Slides\n\n${slide("a", "code: x.js")}\n${slide("b")}\n${rank}\n${slide("c")}`;
    const evidence = { verified: { rev: "c".repeat(40), date: "2026-03-01" }, dependencies: [{ kind: "docs", path: "y.md" }] };
    const next = writeEvidence(text, new Map(["a", "b", "c"].map(id => [id, evidence])));
    const slides = parseSlides(next);
    for (const s of slides) assert.deepEqual(s.evidence, evidence);
    assert.equal(slides[1].rank.fingerprint, "0123456789ab");
    assert.ok(next.indexOf("#### Evidence", next.indexOf("{#b}")) < next.indexOf("#### Rank"));
    assert.equal(writeEvidence(next, new Map([["a", evidence]])), next);
  });

  it("infers manifests from tracked paths only, adding without removing", () => {
    const [s] = parseSlides(slide("a", "docs: README.md").replace("Summary of a.", "The src/build.js step reads config/app.yml and data."));
    const evidence = inferManifest({ slide: s, tracked: ["README.md", "src/build.js", "config/app.yml", "data/x.csv"], source: "import './data/x.csv'; fetch('missing/file.js')" });
    assert.deepEqual(evidence.dependencies, [
      { kind: "docs", path: "README.md" },
      { kind: "config", path: "config/app.yml" },
      { kind: "data", path: "data/x.csv" },
      { kind: "code", path: "src/build.js" },
    ]);
    assert.equal(inferKind("docs/guide.html"), "docs");
    assert.equal(inferKind(".github/workflows/ci.yml"), "config");
  });
});

describe("CLI", () => {
  it("keeps Evidence separators between inline slides and before Rank, not at split file ends", () => {
    const { root, write, commit } = repo();
    const file = join(root, "slides.md");
    const text = slide("a").replace("Summary of a.", "See docs/guide.md for details.") + "\n" + slide("b") + "\n" + rank + "\n" + slide("c");
    write("docs/guide.md", "Source\n");
    write("slides.md", text);
    const rev = commit("sources");
    const run = (...args) => assert.equal(main([...args, "--slides", file, "--root", root, "--deck", root], () => {}), 0);
    const verify = () => run("verify", "--ids", "a,b", "--date", "2026-01-01");
    verify();
    assert.match(readFileSync(file, "utf8"), /2026-01-01\n\n### b heading/);

    write("slides.md", text);
    splitSlidesFile(file);
    const read = id => readFileSync(join(root, "slides", `${id}.md`), "utf8");
    run("manifest", "--write", "--ids", "a");
    assert.ok(read("a").endsWith("docs: docs/guide.md\n"));
    verify();
    assert.ok(read("a").endsWith(`verified: ${rev} 2026-01-01\ndocs: docs/guide.md\n`));
    assert.ok(read("b").includes(`verified: ${rev} 2026-01-01\n\n${rank}`));
    assert.equal(read("c"), slide("c"));
  });

  it("scores, selects, verifies and resets the baseline end to end", () => {
    const { root, write, commit } = repo();
    write("src/a.js", lines(40));
    write("docs/guide.md", lines(10));
    const first = commit("base");
    const slidesFile = join(root, "slides.md");
    write(
      "slides.md",
      `# Slides\n\n${slide("fresh", `verified: ${first} 2026-01-01\ndocs: docs/guide.md`)}\n${slide("stale", `verified: ${first} 2026-01-01\ncode: src/a.js`)}\n${slide("locked", `verified: ${first} 2026-01-01\ncode: src/a.js`, "#### Frozen\n\nkeynote\n\n")}\n${slide("new")}`,
    );
    write("src/a.js", lines(80));
    commit("drift");
    const out = [];
    const run = (...argv) => {
      out.length = 0;
      const code = main([...argv, "--slides", slidesFile, "--root", root, "--deck", root, "--now", "2026-01-01"], line => out.push(line));
      return { code, text: out.join("\n") };
    };
    const scored = JSON.parse(run("score", "--json").text);
    assert.deepEqual(scored.map(r => r.id), ["new", "stale", "locked", "fresh"]);
    assert.equal(scored.find(r => r.id === "fresh").score, 0);
    assert.ok(scored.find(r => r.id === "stale").score > 0);
    assert.match(run("explain", "stale").text, /code src\/a\.js \(weight 3\): modified, 40 of 40 lines churned; drift 1\.00/);

    const selected = JSON.parse(run("select", "--budget", "2", "--threshold", "0.1", "--json").text);
    assert.deepEqual(selected.selected.map(r => r.id), ["new", "stale"]);
    assert.deepEqual(selected.frozen, ["locked"]);
    assert.match(selected.selected[1].review, new RegExp(`git diff -M ${first} [0-9a-f]{40} -- src/a.js`));

    assert.throws(() => run("verify", "--ids", "locked", "--date", "2026-01-02"), /frozen/);
    assert.equal(run("verify", "--ids", "stale", "--date", "2026-01-02").code, 0);
    const after = JSON.parse(run("score", "--ids", "stale", "--json").text)[0];
    assert.equal(after.drift, 0);
    assert.equal(after.verified.date, "2026-01-02");
    assert.equal(after.score, 0);
    assert.match(readFileSync(slidesFile, "utf8"), /#### Frozen\n\nkeynote/);
  });

  it("appears in the story/check.mjs --inventory diagnostics, on stderr under --json", () => {
    const { root, write, commit } = repo();
    write("slides.md", `# Slides\n\n${slide("a")}`);
    commit("base");
    const check = (...argv) => spawnSync(process.execPath, [join(here, "../story/check.mjs"), "--inventory", "--slides", "slides.md", "--no-rank", ...argv], { cwd: root, encoding: "utf8" });
    const plain = check();
    assert.equal(plain.status, 0);
    assert.match(plain.stdout, /## Slide staleness[\s\S]*\| 1 \| `#a` a heading \| 1\.00 \|[^\n]*never verified/);
    const json = check("--json");
    assert.equal(json.status, 0);
    assert.doesNotThrow(() => JSON.parse(json.stdout));
    assert.match(json.stderr, /## Slide staleness/);
  });
});
