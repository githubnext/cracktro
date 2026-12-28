import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { discover } from "./discover.mjs";

const sha = "abcdef0123".repeat(4);

test("paper downloads use the configured HTTPS proxy", async t => {
  const tunnels = [];
  const proxy = createServer();
  proxy.on("connect", (request, socket) => {
    tunnels.push(request.url);
    socket.end("HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n");
  });
  await new Promise((resolve, reject) => {
    proxy.once("error", reject);
    proxy.listen(0, "127.0.0.1", resolve);
  });

  const previous = { HTTPS_PROXY: process.env.HTTPS_PROXY, https_proxy: process.env.https_proxy };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    return new Promise(resolve => proxy.close(resolve));
  });

  for (const key of Object.keys(previous)) {
    delete process.env.HTTPS_PROXY;
    delete process.env.https_proxy;
    process.env[key] = `http://127.0.0.1:${proxy.address().port}`;
    await assert.rejects(discover("https://arxiv.org/pdf/1706.03762v1", { resolve: false }));
  }
  assert.deepEqual(tunnels, ["arxiv.org:443", "arxiv.org:443"]);
});

test("pins the latest submission before scanning both the abstract and PDF", async () => {
  const requests = [];
  const pdf = Buffer.concat([
    Buffer.from("%PDF-1.5\n<< /Type /ObjStm /Filter /FlateDecode >>\nstream\n"),
    deflateSync(Buffer.from(`/URI(https://github.com/test/paper/tree/${sha})`)),
    Buffer.from("\nendstream\n%%EOF"),
  ]);
  const result = await discover("https://arxiv.org/pdf/1706.03762?utm_source=chatgpt.com&utm_medium=referral", {
    async fetchPaper(url) {
      requests.push(url);
      if (url.endsWith("/1706.03762")) return Buffer.from("<h2>Submission history</h2>[v1] [v7]");
      if (url.includes("/pdf/")) return pdf;
      return Buffer.from(`<meta name="citation_title" content="Attention Is All You Need">
        <a href="https://github.com/Test/paper/commit/${sha}">software</a>`);
    },
    async getMetadata(url) {
      requests.push(url);
      if (url.endsWith(".cff")) throw Object.assign(new Error(), { statusCode: 404 });
      return JSON.stringify({ sha });
    },
  });
  assert.deepEqual(requests, [
    "https://arxiv.org/abs/1706.03762", "https://arxiv.org/abs/1706.03762v7",
    "https://arxiv.org/pdf/1706.03762v7", `https://api.github.com/repos/Test/paper/commits/${sha}`,
    `https://raw.githubusercontent.com/Test/paper/${sha}/CITATION.cff`,
  ]);
  assert.equal(result.record.version, "v7");
  assert.equal(result.source, "arXiv:1706.03762v7");
  assert.equal(result.documents[1].sha256, createHash("sha256").update(pdf).digest("hex"));
  assert.equal(result.candidates.length, 1);
  assert.deepEqual(result.candidates[0].foundIn, requests.slice(1, 3));
  assert.equal(result.candidates[0].source, `github:Test/paper@${sha}`);
});

test("only arXiv tracking queries are stripped before enforcing public URL restrictions", async () => {
  for (const url of [
    "https://arxiv.org/pdf/1706.03762?utm_source=test&token=private",
    "https://arxiv.org/pdf/1706.03762?utm_source=test#page=3",
    "https://user:secret@arxiv.org/pdf/1706.03762?utm_source=test",
    "https://example.org/paper.pdf?utm_source=test",
  ]) {
    await assert.rejects(discover(url, { fetchPaper: () => assert.fail("must reject before fetching") }), /without credentials, ports, query or fragment/);
  }
});

test("versioned PDF URL: report partial evidence and unresolvable candidates honestly", async () => {
  const result = await discover("https://arxiv.org/pdf/1706.03762v1.pdf", {
    async fetchPaper(url) {
      if (url.includes("/pdf/")) throw new Error("offline");
      return Buffer.from("<title>Example</title> https://github.com/example/project.git.");
    },
    async getMetadata() { throw new Error("not found"); },
  });
  assert.equal(result.source, "arXiv:1706.03762v1");
  assert.match(result.warnings.join(" "), /Abstract only.*offline.*Unresolved example\/project: not found/);
  assert.equal(result.candidates[0].source, undefined);
});

test("HTML scan ignores scripts, styles and comments without joining URL fragments", async () => {
  const result = await discover("https://example.org/paper", {
    resolve: false,
    async fetchPaper() {
      return Buffer.from(`<title>Example</title><script>throw Error("https://github.com/no/no")</script>
        https://git<!-- https://github.com/hidden/comment -->hub.com/not/a-link
        https://github.com/not/<style>/* https://github.com/hidden/style */</style>a-link
        https://github.com/<script></script>not/a-link
        <a href="https://gitlab.com/team/project/">Code</a> https://github.com/org/code.git`);
    },
  });
  assert.equal(result.record.title, "Example");
  assert.deepEqual(result.candidates.map(c => c.repo), ["team/project", "org/code"]);
  assert.deepEqual(result.warnings, []);
});

test("refuses unsafe URLs and unpinnable arXiv versions", async () => {
  await assert.rejects(discover("https://127.0.0.1/paper"), /public HTTPS/);
  await assert.rejects(discover("arXiv:1706.03762", { fetchPaper: async () => Buffer.from("unavailable") }), /version/);
});

test("local CLI reads bytes as data, hashes the file and leaves links offline by default", () => {
  const result = JSON.parse(execFileSync(process.execPath, [
    fileURLToPath(new URL("discover.mjs", import.meta.url)), import.meta.filename,
  ]));
  assert.equal(result.documents[0].sha256, createHash("sha256").update(readFileSync(import.meta.filename)).digest("hex"));
  assert.ok(result.candidates.some(c => c.repo === "example/project"));
  assert.ok(result.candidates.every(c => !c.source));
  assert.deepEqual(result.warnings, []);
});

test("an explicit dump never substitutes the abstract for a missing PDF", async t => {
  const dir = mkdtempSync(join(tmpdir(), "paper-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dump = join(dir, "missing");
  await assert.rejects(discover("1706.03762v1", {
    dump, resolve: false,
    async fetchPaper(url) {
      if (url.includes("/pdf/")) throw new Error("offline");
      return Buffer.from("<title>Example</title>");
    },
  }), /requires a PDF.*Abstract only.*offline/);
  assert.equal(existsSync(dump), false);
});

// Small, offline PDF with native text and vector paths, not page screenshots.
function fixturePdf(streams, { toUnicode, zeroWidth } = {}) {
  const kids = streams.map((_, i) => `${5 + i * 2} 0 R`).join(" ");
  const panel = "0 0 140 45 re S 20 0 30 25 re f BT /F 10 Tf 60 10 Td (42%) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${streams.length} >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica${toUnicode ? ` /ToUnicode ${5 + 2 * streams.length} 0 R` : ""} >>`,
    `<< /Type /XObject /Subtype /Form /BBox [0 0 140 45] /Resources << /Font << /F 3 0 R >> >>
        /Length ${panel.length} >>\nstream\n${panel}\nendstream`,
    ...streams.flatMap((stream, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300]
          /Resources << /Font << /F 3 0 R${zeroWidth ? ` /Z ${5 + 2 * streams.length + (toUnicode ? 1 : 0)} 0 R` : ""} >> /XObject << /Panel 4 0 R >> >>
          /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ]),
  ];
  if (toUnicode) objects.push(`<< /Length ${toUnicode.length} >>\nstream\n${toUnicode}\nendstream`);
  // A TeX-style overlay font whose "6" glyph advances by zero, drawn over "=" to make ≠.
  if (zeroWidth) objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /CMSY10 /FirstChar 54 /LastChar 54 /Widths [0] >>");
  let pdf = "%PDF-1.4\n", offsets = "0000000000 65535 f \n";
  for (const [i, object] of objects.entries()) {
    offsets += `${String(pdf.length).padStart(10, "0")} 00000 n \n`;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
  }
  return Buffer.from(`${pdf}xref\n0 ${objects.length + 1}\n${offsets}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`);
}

test("dump flags a bad math glyph on an otherwise readable page without changing the native text", t => {
  const dir = mkdtempSync(join(tmpdir(), "paper control "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "input.pdf"), out = join(dir, "dump");
  writeFileSync(input, fixturePdf(["~", "^"].map(symbol =>
    `BT /F 8 Tf 20 250 Td (This paragraph contains enough readable native text to avoid the sparse text warning.) Tj
     0 -25 Td (Exponent n${symbol}) Tj ET`),
  { toUnicode: `begincmap
   1 begincodespacerange <00> <FF> endcodespacerange
   2 beginbfchar <7E> <000F> <5E> <03B5> endbfchar
   endcmap` }));
  const result = spawnSync(process.execPath, [
    fileURLToPath(new URL("discover.mjs", import.meta.url)), input, "--dump", out,
  ], { encoding: "utf8", env: { ...process.env, PATH: dir } });
  if (result.stderr.includes("--dump requires the optional paper reader")) return t.skip(result.stderr.trim());
  assert.equal(result.status, 0, result.stderr);
  const [bad, good] = JSON.parse(readFileSync(JSON.parse(result.stdout).dump, "utf8")).pages;
  assert.ok(readFileSync(join(out, bad.text), "utf8").includes("n\u000f"));
  assert.match(bad.warnings.join(" "), /control characters.*verify visually.*No local Tesseract/);
  assert.ok(readFileSync(join(out, good.text), "utf8").includes("n\u03b5"));
  assert.deepEqual(good.warnings, []);
});

test("dump reports zero-width overlay glyphs that the text omits", t => {
  const dir = mkdtempSync(join(tmpdir(), "paper overlay "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "input.pdf"), out = join(dir, "dump");
  const prose = "BT /F 8 Tf 20 250 Td (This paragraph contains enough readable native text to avoid the sparse text warning.) Tj ET";
  writeFileSync(input, fixturePdf([
    `${prose} BT /F 10 Tf 20 200 Td (p ) Tj /Z 10 Tf (6) Tj /F 10 Tf (= q) Tj ET`,
    `${prose} BT /F 10 Tf 20 200 Td (p = q) Tj ET`,
  ], { zeroWidth: true }));
  const result = spawnSync(process.execPath, [
    fileURLToPath(new URL("discover.mjs", import.meta.url)), input, "--dump", out,
  ], { encoding: "utf8", env: { ...process.env, PATH: dir } });
  if (result.stderr.includes("--dump requires the optional paper reader")) return t.skip(result.stderr.trim());
  assert.equal(result.status, 0, result.stderr);
  const [overlay, plain] = JSON.parse(readFileSync(JSON.parse(result.stdout).dump, "utf8")).pages;
  assert.doesNotMatch(readFileSync(join(out, overlay.text), "utf8"), /6/);
  assert.match(overlay.warnings.join(" "), /1 zero-width overlay glyph.*≠/);
  assert.deepEqual(plain.warnings, []);
});

test("dump counts repeated PDF warnings on stderr without hiding distinct diagnostics or corrupting JSON", t => {
  const dir = mkdtempSync(join(tmpdir(), "paper warnings "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "input.pdf");
  writeFileSync(input, fixturePdf(["ZZ XX ".repeat(100) + "BT /F 10 Tf (Still readable) Tj ET"]));
  const result = spawnSync(process.execPath, [
    fileURLToPath(new URL("discover.mjs", import.meta.url)), input, "--dump", join(dir, "dump"),
  ], { encoding: "utf8", env: { ...process.env, PATH: dir } });
  if (result.stderr.includes("--dump requires the optional paper reader")) return t.skip(result.stderr.trim());
  assert.equal(result.status, 0, result.stderr);
  for (const command of ["ZZ", "XX"]) {
    const lines = result.stderr.split("\n").filter(line => line.includes(`Unknown command "${command}"`));
    assert.equal(lines.length, 1);
    assert.match(lines[0], /\(\d{3,} occurrences\)/);
  }
  const index = JSON.parse(readFileSync(JSON.parse(result.stdout).dump, "utf8"));
  assert.match(readFileSync(join(dir, "dump", index.pages[0].text), "utf8"), /Still readable/);
  assert.match(index.pages[0].warnings.join(" "), /verify visually/);
});

test("dump pairs adjacent vector plots, preserves table cells and flags textless pages without external tools", t => {
  const dir = mkdtempSync(join(tmpdir(), "paper dump "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "input.pdf"), out = join(dir, "dump");
  const pdf = fixturePdf([
    `q 1 0 0 1 20 155 cm /Panel Do 1 0 0 1 0 50 cm /Panel Do Q
     220 155 140 95 re S
     BT /F 10 Tf 20 135 Td (Fig. 1. Control) Tj 200 0 Td (Fig. 2. Treatment) Tj ET
     BT /F 10 Tf 20 80 Td (See the detailed example in) Tj 0 -12 Td (Figure 2. Although the rate is 96.8%, check the baseline.) Tj ET`,
    `BT /F 10 Tf 30 250 Td (Table 1: Results) Tj ET
     30 170 200 60 re S 130 170 m 130 230 l S 30 200 m 230 200 l S
     BT /F 10 Tf 40 210 Td (Group) Tj 100 0 Td (Rate) Tj -100 -30 Td (Control) Tj 100 0 Td (96.8%) Tj ET`,
    "0 0 1 rg 30 30 300 200 re f",
    `BT /F 10 Tf 30 250 Td (Table IV: Partial rules) Tj ET
     30 170 m 230 170 l S 30 200 m 230 200 l S 30 230 m 230 230 l S
     BT /F 10 Tf 40 210 Td (Group) Tj 100 0 Td (Rate) Tj -100 -30 Td (Control) Tj 100 0 Td (99.9%) Tj ET`,
    `BT /F 10 Tf 60 205 Td (Panel title) Tj ET
     q 140 0 0 100 30 100 cm BI /W 1 /H 1 /BPC 8 /CS /RGB /F /AHx ID 0080FF> EI Q
     BT /F 10 Tf 30 80 Td (Fig. 3. Bitmap) Tj ET`,
    `BT /F 10 Tf 210 260 Td (Table V: Results by group) Tj ET
     210 245 m 380 245 l S 210 225 m 380 225 l S 210 205 m 380 205 l S
     BT /F 10 Tf 210 230 Td (Group) Tj 125 0 Td (Rate) Tj -125 -20 Td (Control) Tj 125 0 Td (80%) Tj ET
     BT /F 7 Tf 210 197 Td (Rates exclude missing outcomes. A dash means) Tj
       0 -8 Td (there were no observations for that group.) Tj ET
     BT /F 10 Tf 20 210 Td (Other column: 40%) Tj ET
     BT /F 10 Tf 210 145 Td (Following section) Tj ET`,
    `BT /F 10 Tf 30 250 Td (Table VI: Totals) Tj ET
     30 230 m 125 230 l S 30 200 m 125 200 l S 30 170 m 125 170 l S
     BT /F 10 Tf 30 210 Td (Group and extended description) Tj 240 0 Td (Rate) Tj
       -240 -30 Td (Control) Tj 240 0 Td (72%) Tj ET`,
    `BT /F 10 Tf 30 250 Td (Table VII: Results) Tj ET
     30 230 m 125 230 l S 30 200 m 125 200 l S 30 170 m 125 170 l S
     BT /F 10 Tf 30 210 Td (Group) Tj ET BT /F 10 Tf 270 210 Td (Rate) Tj ET
     BT /F 10 Tf 30 180 Td (Control) Tj ET BT /F 10 Tf 270 180 Td (72%) Tj ET`,
    `BT /F 10 Tf 30 250 Td (Table VIII: Results) Tj ET
     30 230 m 230 230 l S 30 200 m 230 200 l S 30 170 m 230 170 l S
     BT /F 10 Tf 40 210 Td (Group) Tj 100 0 Td (Rate) Tj -100 -30 Td (Control) Tj 100 0 Td (96.8%) Tj ET
     BT /F 10 Tf 40 130 Td (Last row: 72%) Tj ET`,
    `BT /F 10 Tf 30 250 Td (Table IX: First results) Tj ET
     30 210 m 230 210 l S 30 190 m 230 190 l S 30 170 m 230 170 l S
     BT /F 10 Tf 40 200 Td (Group) Tj 100 0 Td (Rate) Tj -100 -20 Td (Control) Tj 100 0 Td (72%) Tj ET
     BT /F 10 Tf 30 145 Td (Table X: Unrelated results) Tj ET
     30 90 m 230 90 l S 30 70 m 230 70 l S 30 50 m 230 50 l S
     BT /F 10 Tf 40 80 Td (Group) Tj 100 0 Td (Rate) Tj -100 -20 Td (Treatment) Tj 100 0 Td (99%) Tj ET`,
  ]);
  writeFileSync(input, pdf);
  const args = [fileURLToPath(new URL("discover.mjs", import.meta.url)), input, "--dump", out];
  const result = spawnSync(process.execPath, args, { encoding: "utf8", env: { ...process.env, PATH: dir } });
  if (result.stderr.includes("--dump requires the optional paper reader")) return t.skip(result.stderr.trim());
  assert.equal(result.status, 0, result.stderr);
  const read = path => readFileSync(join(out, path), "utf8");
  const index = JSON.parse(readFileSync(JSON.parse(result.stdout).dump, "utf8"));
  assert.deepEqual(readFileSync(join(out, "source.pdf")), pdf);
  assert.equal(index.document.sha256, createHash("sha256").update(pdf).digest("hex"));
  assert.equal(index.pages.length, 10);
  const [plots, table, scan, partial, bitmap, columns, ambiguous, outsideColumn, trailingRow, separateTables] = index.pages;
  assert.match(read(plots.text), /96\.8%/);
  assert.deepEqual(plots.visuals.map(v => v.label), ["Fig. 1", "Fig. 2"]);
  const [left, right] = plots.visuals;
  assert.ok(left.bbox[2] < right.bbox[0], "independent left/right crops");
  assert.ok(left.bbox[1] < 50 && left.bbox[3] > 165, "both stacked panels and their caption");
  const labels = JSON.parse(read(plots.blocks)).filter(block => block.visual === left.image);
  assert.deepEqual(labels.map(block => block.text), ["42%", "42%"]);
  assert.ok(labels[0].bbox[1] < labels[1].bbox[1]);
  assert.deepEqual(table.visuals[0].rows, [["Group", "Rate"], ["Control", "96.8%"]]);
  assert.match(read(table.visuals[0].layout), /Control\s+96\.8%/);
  assert.match(scan.warnings.join(" "), /verify visually.*No local Tesseract/);
  assert.equal(read(scan.text).trim(), "");
  assert.equal(partial.visuals[0].method, "context");
  assert.equal(partial.visuals[0].rows, undefined);
  assert.match(read(partial.visuals[0].layout), /Control\s+99\.9%/);
  assert.match(partial.warnings.join(" "), /check context/);
  assert.equal(bitmap.visuals[0].method, "image");
  const title = JSON.parse(read(bitmap.blocks)).find(block => block.text === "Panel title");
  assert.ok(bitmap.visuals[0].bbox[1] < title.bbox[1], "keep the native panel title above the bitmap");
  const [column] = columns.visuals;
  assert.equal(column.method, "context");
  assert.equal(column.rows, undefined);
  assert.match(columns.warnings.join(" "), /check context/);
  assert.match(read(column.layout), /Control\s+80%[\s\S]*no observations for that group/);
  assert.doesNotMatch(read(column.layout), /Other column|Following section/);
  assert.ok(column.bbox[0] > 190 && column.bbox[3] < 145, "crop only the table column and its notes");
  assert.match(read(columns.text), /Other column: 40%/);
  assert.match(read(ambiguous.visuals[0].layout), /Control\s+72%/, "do not crop to rules crossed by table text");
  assert.equal(outsideColumn.visuals[0].method, "context");
  assert.match(read(outsideColumn.visuals[0].layout), /Group[\s\S]*Rate[\s\S]*Control[\s\S]*72%/,
    "retain the wider context when a same-row column lies beyond the partial rules");
  assert.ok(outsideColumn.visuals[0].bbox[2] > 300);
  assert.equal(trailingRow.visuals[0].method, "context");
  assert.match(read(trailingRow.visuals[0].layout), /Last row: 72%/,
    "retain trailing table text beyond the last apparent boundary");
  assert.match(read(separateTables.visuals[0].layout), /Control\s+72%/);
  assert.doesNotMatch(read(separateTables.visuals[0].layout), /Table X|Treatment|99%/,
    "keep a later table and its caption out of the earlier table's crop");
  for (const path of [...index.sheets, ...index.pages.flatMap(p => [p.image, ...p.visuals.map(v => v.image)])]) {
    assert.equal(readFileSync(join(out, path)).toString("ascii", 1, 4), "PNG");
  }
  assert.notEqual(spawnSync(process.execPath, args).status, 0, "never overwrite a reviewed dump");
});
