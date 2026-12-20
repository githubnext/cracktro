import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { discover } from "./discover.mjs";

const sha = "abcdef0123".repeat(4);

test("pins the latest submission before scanning both the abstract and PDF", async () => {
  const requests = [];
  const pdf = Buffer.concat([
    Buffer.from("%PDF-1.5\n<< /Type /ObjStm /Filter /FlateDecode >>\nstream\n"),
    deflateSync(Buffer.from(`/URI(https://github.com/test/paper/tree/${sha})`)),
    Buffer.from("\nendstream\n%%EOF"),
  ]);
  const result = await discover("1706.03762", {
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
