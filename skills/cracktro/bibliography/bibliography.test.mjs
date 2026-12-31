import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { provenanceDirectory, run } from "../bibliography.mjs";
import { loadSlides, renderCaptions } from "../build/slides.js";
import { aggregateBibliography, checkBibliography, loadRegistry, normalizeRecord, parseBibliography, writeBibliography } from "../build/bibliography.js";
import { acquire } from "./acquire.mjs";
import { migrateLinks } from "./migrate.mjs";
import { dedupeCredits, HELP as LINT_HELP, parseCLI as parseBibLintCLI, resolveAuditTarget, writeDedupedSlides } from "./lint.mjs";
import { publicURL } from "./public.mjs";
import { bibtex, parseBibtex } from "../build/bibtex.js";

function fixture(t) {
  const dir = join(import.meta.dirname, `.test-${randomUUID()}`);
  mkdirSync(join(dir, ".github"), { recursive: true });
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, ".github", "cracktro.md"), "---\ndeck: deck\n---\n");
  mkdirSync(join(dir, "deck"));
  const slides = join(dir, "deck", "slides.md");
  writeFileSync(slides, ["one", "two"].map(id =>
    `### Slide ${id} {#${id}}\n\n#### Summary\n\nSummary ${id}.\n\n#### Keywords\n\nslide, ${id}\n\n` +
    `#### Captions\n\n- First turn\n- Second turn\n\n#### Bibliography\n\n- ref: ${id}\n  role: further-reading\n`
  ).join("\n"));
  const cli = (args, get = () => assert.fail("unexpected network request")) => run(["--slides", slides, ...args], get);
  return { dir, slides, cli };
}

const book = { id: "one", type: "book", title: "A & B {C}", author: [{ literal: "A and B" }], ISBN: "978-0-306-40615-7" };
const site = { id: "two", type: "webpage", title: "Guide", URL: "https://example.org/" };

test("deduplication keeps the persistent credit even when the reveal comes first in source", () => {
  const credit = { ref: "one", text: "Book" }, quote = { ref: "one", text: "Author" };
  const source = `h("cite", {}, [hbib("one", 'Author'), ", p. 8"]), h("footer", {}, CracktroDeck.hbib("one", "Book"))`;
  const frames = [[credit], [quote, credit]];
  const after = dedupeCredits(source, frames);
  assert.equal(after, `h("cite", {}, ['Author', ", p. 8"]), h("footer", {}, CracktroDeck.hbib("one", "Book"))`);
  assert.equal(dedupeCredits(after, frames), after);
  assert.equal(dedupeCredits(source, [[credit], [credit, quote], [quote]]), source);
  assert.equal(dedupeCredits(source, [[credit, credit]]), source);
  const dynamic = source.replace("'Author'", "author");
  assert.equal(dedupeCredits(dynamic, frames), dynamic);
});

test("bulk migration previews before writing and respects slide-local references", t => {
  const decks = [fixture(t), fixture(t)].map(({ dir }) => join(dir, "deck"));
  const source = `h("a", { href: "https://example.org/" }, "Guide")`;
  for (const deck of decks) {
    mkdirSync(join(deck, "references"));
    writeFileSync(join(deck, "references", "works.json"), JSON.stringify([book, site]));
    mkdirSync(join(deck, "deck"));
    const index = join(deck, "slides.md");
    const slides = readFileSync(index, "utf8");
    const header = slides.split("### Slide two")[0].replace("Slide one {#one}", "Overview {#intro}")
      .replace("Summary one.", "Band header (intro): Overview.");
    writeFileSync(index, header + slides);
    for (const id of ["one", "two"]) writeFileSync(join(deck, "deck", `${id}.js`), source);
  }
  const script = fileURLToPath(new URL("./migrate.mjs", import.meta.url));
  const migrate = (...args) => execFileSync(process.execPath, [script, ...args, ...decks], { encoding: "utf8" });
  assert.equal(migrate().trim().split("\n").length, 2);
  for (const deck of decks) assert.equal(readFileSync(join(deck, "deck/two.js"), "utf8"), source);
  migrate("--write");
  for (const deck of decks) {
    assert.equal(readFileSync(join(deck, "deck/one.js"), "utf8"), source);
    assert.equal(readFileSync(join(deck, "deck/two.js"), "utf8"), `CracktroDeck.hbib("two", "Guide")`);
  }
  assert.equal(migrate(), "");
});

test("migration resolves static credits by slide, preserves labels and is idempotent", () => {
  const paper = { ref: "paper", record: { id: "paper", archive: "arXiv", archive_location: "1406.2661v1" } };
  const uses = [paper, paper, { ref: "two", record: site }];
  const before = `h("footer", { class: "source", "data-bibliography-refs": "two" }, "Guide"),
    h("a", { href: "https://arxiv.org/pdf/1406.2661v1#page=7", target: "_blank" }, 'Table 2'),
    h("a", { href: "#bibliography&ref=two" }, "More"), " · synthetic"`;
  const after = `h("footer", { class: "source" }, CracktroDeck.hbib("two", "Guide")),
    CracktroDeck.hbib("paper", 'Table 2'),
    CracktroDeck.hbib("two", "More"), " · synthetic"`;
  assert.equal(migrateLinks(before, uses), after);
  assert.equal(migrateLinks(after, uses), after);
});

test("migration leaves ambiguous, unrelated, dynamic and interactive links alone", () => {
  const uses = [site, { ...site, id: "other" }].map(record => ({ ref: record.id, record }));
  const source = `// h("a", { "data-bibliography-refs": "two" }, "Example")
    h("a", { href: "https://example.org/" }, "Ambiguous"),
    h("a", { href: "https://example.org/license" }, "License"),
    h("a", { href: url }, "Dynamic"),
    h("a", { href: "#bibliography&ref=two", onclick: show }, "Action"),
    h("p", { "data-bibliography-refs": "other two" }, "Both"),
    h("p", { "data-bibliography-refs": "missing" }, "Not cited")`;
  assert.equal(migrateLinks(source, uses), source);
});

test("bibliography validation handles long inputs and keeps metadata boundaries", () => {
  const long = "+".repeat(30000);
  assert.equal(normalizeRecord({ ...site, title: long }).title, long);
  assert.throws(() => normalizeRecord({ ...site, title: `${long}@example.org` }), /sensitive/);
  assert.throws(() => normalizeRecord({ ...site, title: "prefix a.b+c@example.org" }), /sensitive/);
  assert.equal(normalizeRecord({ ...site, title: "a@.b" }).title, "a@.b");

  const fail = (_index, message) => { throw new Error(message); };
  const field = text => ({ lines: [{ index: 1, text: "- ref: two" }, { index: 2, text }] });
  const slide = {};
  parseBibliography(field("  role:  further-reading  "), slide, fail);
  assert.equal(slide.bibliography[0].role, "further-reading");
  assert.throws(() => parseBibliography(field(`  role: ${" ".repeat(30000)}`), {}, fail), /expected/);
  assert.throws(() => parseBibliography(field(`  role: a${" ".repeat(30000)}`), {}, fail), /role/);

  checkBibliography([], "// generated\nwindow.CracktroReading = {} ; \n");
  assert.throws(() => checkBibliography([], `window.CracktroReading={{}}${" ".repeat(30000)}x`), /expected/);
  assert.throws(() => checkBibliography([], "window.CracktroReading = {}; extra"), /expected/);
});

test("offline import, slide-scoped CSL and escaped BibTeX; stale captions fail check", async t => {
  const { dir, slides, cli } = fixture(t);
  const path = join(dir, "input.json");
  writeFileSync(path, JSON.stringify([site, book, { ...site, id: "unused", URL: "https://example.org/unused" }]));
  await cli(["import", path]);
  await cli(["check"]);
  assert.deepEqual(JSON.parse(await cli(["list"])).map(record => record.id), ["one", "two", "unused"]);
  assert.deepEqual(JSON.parse(await cli(["usages", "one"])), ["one"]);
  assert.deepEqual(JSON.parse(await cli(["usages", "unused"])), []);
  await assert.rejects(cli(["usages", "absent"]), /unknown/);
  assert.deepEqual(JSON.parse(await cli(["export"])).map(record => record.id), ["one", "two"]);
  assert.deepEqual(JSON.parse(await cli(["export", "--slide", "two"])), [site]);
  const standalone = await cli(["export", "--slide", "two", "--format", "reading"]);
  assert.match(standalone, /"role":"further-reading","record":\{"URL":"https:\/\/example.org\/"/);
  assert.doesNotMatch(standalone, /"one"|unused|retrieved/);
  const bib = await cli(["export", "--format", "bibtex", "--slide", "one"]);
  assert.match(bib, /^@book\{one,/);
  assert.ok(bib.includes("title = {{A \\& B \\{C\\}}}"));
  assert.ok(bib.includes("author = {{A and B}}"));
  assert.doesNotMatch(bib, /Guide|unused/);
  const captions = join(dir, "deck", "captions.js");
  const text = renderCaptions(loadSlides(slides));
  writeFileSync(captions, text);
  await cli(["check"]);
  const published = join(dir, "deck");
  await assert.rejects(cli(["check", "--published", published]), /missing or stale bibliography export/);
  writeBibliography(published, aggregateBibliography(loadSlides(slides)));
  await cli(["check", "--published", published]);
  writeFileSync(join(published, "bibliography.csl.json"), "[]");
  await assert.rejects(cli(["check", "--published", published]), /missing or stale bibliography export/);
  writeFileSync(captions, text.replace("Guide", "Stale"));
  await assert.rejects(cli(["check"]), /stale/);
});

test("batch import validates all records before writing", async t => {
  const { dir, slides, cli } = fixture(t);
  const path = join(dir, "input.json");
  writeFileSync(path, JSON.stringify([book, { ...book, id: "another" }]));
  await assert.rejects(cli(["import", path]), /duplicate/);
  assert.equal(loadRegistry(slides).size, 0);
});

test("DOI acquisition strips provider extras; refresh applies only an explicitly previewed snapshot", async t => {
  const { slides, cli } = fixture(t);
  const DOI = "10.1234/abc";
  const provider = title => async (url, accept) => {
    assert.equal(url, `https://api.crossref.org/works/${DOI}/transform/application/vnd.citationstyles.csl+json`);
    assert.match(accept, /csl/);
    return JSON.stringify({ DOI, title, type: "article-journal", author: [{ family: "Li", ORCID: "not-public" }], note: "private" });
  };
  await cli(["add", DOI, "--id", "one"], provider("Initial"));
  assert.doesNotMatch(JSON.stringify(loadRegistry(slides).get("one")), /private|not-public/);
  const file = join(provenanceDirectory(slides), "one.json");
  assert.match(file, /\.github[/\\]cracktro-provenance/);
  assert.equal(JSON.parse(readFileSync(file)).source, `doi:${DOI}`);
  await assert.rejects(cli(["refresh", "one", "--apply"]), /preview/);
  const diff = await cli(["refresh", "one"], provider("Revised"));
  assert.match(diff, /Initial/);
  assert.match(diff, /Revised/);
  assert.equal(loadRegistry(slides).get("one").title, "Initial");
  await cli(["refresh", "one", "--apply"]);
  assert.equal(loadRegistry(slides).get("one").title, "Revised");
});

test("reject unsafe URLs and floating arXiv identifiers before requesting data", async () => {
  for (const input of ["http://example.org/", "https://127.1/", "https://[::1]/", "https://a.local/",
    "https://user:secret@example.org/", "https://example.org/?token=secret", "https://example.org:8443/"]) {
    assert.throws(() => publicURL(input), /public HTTPS/);
  }
  await assert.rejects(acquire("arXiv:2301.00001", () => assert.fail()), /version/);
  const { record } = await acquire("arXiv:2301.00001v2", async () =>
    '<meta name="citation_title" content="One &amp; Two"><meta name="citation_author" content="Li">');
  assert.equal(record.title, "One & Two");
  assert.equal(record.archive_location, "2301.00001v2");
});

test("page metadata rejects markup after entity decoding but retains comparisons", async () => {
  for (const html of ['<title>Guide <em>draft</em></title>', '<meta name="citation_title" content="Guide &lt;em&gt;">']) {
    await assert.rejects(acquire(site.URL, async () => html), /plain text/);
  }
  const { record } = await acquire(site.URL, async () => "<title>1 &lt; 2 &amp; 3 &gt; 2</title>");
  assert.equal(record.title, "1 < 2 & 3 > 2");
});

test("edition and revision lookups check identity and omit provider-only fields", async () => {
  const ISBN = "9780306406157";
  const edition = await acquire(`isbn:${ISBN}`, async url => {
    if (url === `https://openlibrary.org/isbn/${ISBN}.json`) return JSON.stringify({
      isbn_13: [ISBN], title: "Sample", publish_date: "June 1990", authors: [{ key: "/authors/OL123A" }],
    });
    assert.equal(url, "https://openlibrary.org/authors/OL123A.json");
    return JSON.stringify({ name: "A. Author" });
  });
  assert.deepEqual(edition.record.author, [{ literal: "A. Author" }]);
  assert.deepEqual(edition.record.issued, { "date-parts": [[1990]] });
  await assert.rejects(acquire(`isbn:${ISBN}`, async () => "{}"), /different ISBN/);
  const sha = "f".repeat(40);
  await assert.rejects(acquire("github:org/project@abcd", () => assert.fail()), /full commit/);
  const { record } = await acquire(`github:org/project@${sha}`, async url => {
    if (url.endsWith(".cff")) throw Object.assign(new Error("not found"), { statusCode: 404 });
    return JSON.stringify({ sha, commit: { committer: { email: "private@example.org", date: "2026-03-04T00:00:00Z" } } });
  });
  assert.equal(record.archive_location, sha);
  assert.doesNotMatch(JSON.stringify(record), /private/);
});

test("BibTeX import balances nested groups, quoted fields and organizational names; export round-trips", async t => {
  const { dir, cli } = fixture(t);
  const path = join(dir, "input.bib");
  writeFileSync(path, String.raw`@article{one, title="The {Big {API}}, \"quoted\"",
    author = {Li, Bo and {Research and Design} and Ada Lovelace},
    journal = {A \& B}, year = 2025, doi="10.1234/abc", number=2}
    @book{two, title = {An {Example} with "quotes"}, isbn = {9780306406157}}`);
  await cli(["import", path]);
  const records = JSON.parse(await cli(["list"]));
  assert.equal(records[0].title, 'The Big API, "quoted"');
  assert.equal(records[1].title, 'An Example with "quotes"');
  assert.deepEqual(records[0].author, [{ family: "Li", given: "Bo" }, { literal: "Research and Design" }, { family: "Lovelace", given: "Ada" }]);
  assert.deepEqual(parseBibtex(await cli(["export", "--format", "bibtex"])), records);
  assert.deepEqual(parseBibtex(bibtex([book])), [book]);
});

test("unsupported BibTeX constructs fail closed", () => {
  for (const input of [
    '@string{key="name"}', '@book{x,title="a" # "b"}', '@book{x,title=missing}',
    '@book{x,title={unclosed}', '@book{x,title={a}, title="b"}', '@book{x,title={a},note="private"}',
    String.raw`@book{x,title={\input{file}}}`,
  ]) assert.throws(() => parseBibtex(input), /BibTeX/);
});

test("DataCite fallback retains attribution and verifies the DOI", async () => {
  const doi = "10.1234/abc";
  const data = { doi, types: { resourceTypeGeneral: "Dataset" }, titles: [{ title: "Results" }],
    publicationYear: 2020, creators: [{ name: "Open Data" }], version: "2" };
  const provider = async url => {
    if (url === `https://api.crossref.org/works/${doi}/transform/application/vnd.citationstyles.csl+json`)
      throw Object.assign(new Error("not found"), { statusCode: 404 });
    assert.equal(url, `https://api.datacite.org/dois/${doi}`);
    return JSON.stringify({ data: { attributes: data } });
  };
  const { record } = await acquire(doi, provider);
  assert.equal(record.type, "dataset");
  assert.deepEqual(record.author, [{ literal: "Open Data" }]);
  data.doi = "10.1234/def";
  await assert.rejects(acquire(doi, provider), /unexpected DOI/);
});

test("GitHub URL pins HEAD once and reads only software CFF metadata at that commit", async t => {
  const { cli, slides } = fixture(t);
  const sha = "a".repeat(40);
  const calls = [];
  const get = async url => {
    calls.push(url);
    if (url.includes("/commits/")) return JSON.stringify({ sha });
    assert.equal(url, `https://raw.githubusercontent.com/org/project/${sha}/CITATION.cff`);
    return `cff-version: 1.2.0
title: "Original: Tool"
authors:
  - family-names: Li
    given-names: Bo
    email: private@example.org
  - name: 'A & B'
version: 1.2.3
date-released: 2024-03-12
doi: 10.1234/code
preferred-citation:
  title: Other title`;
  };
  await cli(["add", "https://github.com/org/project", "--id", "one"], get);
  const record = loadRegistry(slides).get("one");
  assert.equal(record.title, "Original: Tool");
  assert.deepEqual(record.author, [{ family: "Li", given: "Bo" }, { literal: "A & B" }]);
  assert.equal(record.archive_location, sha);
  assert.equal(record.version, "1.2.3");
  assert.equal(record.DOI, "10.1234/code");
  await cli(["refresh", "one"], get);
  assert.deepEqual(calls.filter(url => url.includes("/commits/")), ["HEAD", sha].map(ref => `https://api.github.com/repos/org/project/commits/${ref}`));
  await assert.rejects(acquire("https://github.com/org/project", async url =>
    url.endsWith(".cff") ? "title: !unsafe xyz\nauthors:\n  - name: A" : JSON.stringify({ sha })), /unsupported CFF/);
});

test("failed refresh preserves the active record and provenance; sidecars cannot redirect requests", async t => {
  const { cli, slides } = fixture(t);
  const path = join(provenanceDirectory(slides), "one.json");
  await cli(["add", "https://example.org/", "--id", "one"], async () => "<title>Original</title>");
  const initial = readFileSync(path, "utf8");
  await cli(["refresh", "one"], async () => "<title>Candidate</title>");
  await assert.rejects(cli(["refresh", "one"], async () => { throw new Error("offline"); }), /offline/);
  await assert.rejects(cli(["refresh", "one", "--apply"]), /preview/);
  assert.equal(loadRegistry(slides).get("one").title, "Original");
  assert.equal(readFileSync(path, "utf8"), initial);
  writeFileSync(path, JSON.stringify({ ...JSON.parse(initial), source: "https://127.0.0.1/" }));
  await assert.rejects(cli(["refresh", "one"]), /no matching/);
});

test("bibliography/lint.mjs supports --help, --root, and rejects unknown options without launching a browser", () => {
  assert.deepEqual(parseBibLintCLI(["--help"]), { help: true });
  assert.deepEqual(parseBibLintCLI(["-h"]), { help: true });
  assert.match(LINT_HELP, /--root <dir>/);
  assert.deepEqual(parseBibLintCLI(["--write", "--root", "demos/one", "demos/two"]), {
    help: false,
    write: true,
    dirs: ["demos/one", "demos/two"],
  });
  assert.throws(() => parseBibLintCLI([]), /at least one deck directory or --root/);
  assert.throws(() => parseBibLintCLI(["--unknown"]), /Unknown option '--unknown'/);

  const script = fileURLToPath(new URL("./lint.mjs", import.meta.url));
  const out = execFileSync(process.execPath, [script, "--help"], { encoding: "utf8" });
  assert.match(out, /Usage: node <skill-dir>\/bibliography\/lint\.mjs/);
  assert.throws(() => execFileSync(process.execPath, [script, "--bogus"], { stdio: "pipe" }), /Unknown option '--bogus'/);
});

test("bibliography/lint.mjs --write refuses slide symlinks for layouts with decks outside the layout root and retains layout-root checks", t => {
  const base = join(import.meta.dirname, `.test-${randomUUID()}`);
  t.after(() => rmSync(base, { recursive: true, force: true }));

  const repo = join(base, "repo");
  const site = join(base, "site");
  mkdirSync(join(repo, ".github"), { recursive: true });
  mkdirSync(join(site, "deck"), { recursive: true });
  writeFileSync(join(repo, ".github", "cracktro.md"), "---\ndeck: ../site\nserve: ..\n---\n");

  const dupSource = `h("cite", {}, [hbib("one", 'Author'), ", p. 8"]), h("footer", {}, CracktroDeck.hbib("one", "Book"))`;
  const expected = `h("cite", {}, ['Author', ", p. 8"]), h("footer", {}, CracktroDeck.hbib("one", "Book"))`;
  const sources = new Map([["one", { id: "one", bibliography: [{ ref: "one" }] }]]);
  const frames = new Map([["one", [[{ ref: "one", text: "Book" }], [{ ref: "one", text: "Author" }, { ref: "one", text: "Book" }]]]]);

  const outside = join(base, "outside.js");
  writeFileSync(outside, dupSource);
  const slideFile = join(site, "deck", "one.js");
  try { symlinkSync(outside, slideFile); }
  catch (error) { if (error.code === "EPERM") return t.skip("cannot create symlinks"); throw error; }

  const externalTarget = resolveAuditTarget(repo);
  assert.equal(externalTarget.root, repo);
  assert.equal(externalTarget.dir, site);
  assert.throws(() => writeDedupedSlides(externalTarget, sources, frames), /symbolic links/);
  assert.equal(readFileSync(outside, "utf8"), dupSource);

  rmSync(slideFile);
  writeFileSync(slideFile, dupSource);
  assert.equal(writeDedupedSlides(externalTarget, sources, frames), true);
  assert.equal(readFileSync(slideFile, "utf8"), expected);

  // Retain layout-root ancestor check when an intermediate directory inside the layout root is a symlink.
  const linkedRepo = join(base, "linked-repo");
  const realTarget = join(base, "real-target");
  mkdirSync(join(linkedRepo, ".github"), { recursive: true });
  mkdirSync(join(realTarget, "site", "deck"), { recursive: true });
  writeFileSync(join(linkedRepo, ".github", "cracktro.md"), "---\ndeck: linked/site\n---\n");
  const realSlide = join(realTarget, "site", "deck", "one.js");
  writeFileSync(realSlide, dupSource);
  symlinkSync(realTarget, join(linkedRepo, "linked"), "junction");

  const linkedTarget = resolveAuditTarget(linkedRepo);
  assert.throws(() => writeDedupedSlides(linkedTarget, sources, frames), /symbolic links/);
  assert.equal(readFileSync(realSlide, "utf8"), dupSource);
});
