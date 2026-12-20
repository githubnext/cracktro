import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { get } from "node:https";
import { inflateSync } from "node:zlib";
import { acquire } from "../bibliography/acquire.mjs";
import { publicLookup, publicURL } from "../bibliography/public.mjs";
import { isMain } from "../is-main.mjs";

const limit = 32 * 1024 * 1024;
const identifier = /^(?:arxiv:\s*)?((?:\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7})(?:v[1-9]\d*)?)(?:\.pdf)?$/i;

async function read(stream) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > limit) throw new Error("paper exceeds 32 MiB");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Bibliography metadata requests decode UTF-8 and cap at 1 MiB. Papers
// need the original bytes, but use the same URL and socket address checks.
async function download(location, hops = 4) {
  const url = publicURL(location);
  const response = await new Promise((resolve, reject) => {
    get(url, {
      agent: false, family: 4, lookup: publicLookup, signal: AbortSignal.timeout(30000),
      headers: { "User-Agent": "Cracktro-Paper/1.0" },
    }, resolve).once("error", reject);
  });
  const { statusCode, headers } = response;
  if (statusCode === 200) return read(response);
  response.destroy();
  if (hops && headers.location && [301, 302, 303, 307, 308].includes(statusCode)) {
    return download(new URL(headers.location, url), hops - 1);
  }
  throw new Error(`paper request returned HTTP ${statusCode}`);
}

// PDF URI actions may be plain or inside compressed object streams. This
// is a bounded link scan, not a renderer, text extractor or PDF interpreter.
function* pdfStrings(bytes) {
  const raw = bytes.toString("latin1");
  yield raw;
  let remaining = limit;
  let attempts = 0;
  for (const match of raw.matchAll(/\bstream\r?\n/g)) {
    const header = raw.slice(Math.max(0, match.index - 512), match.index);
    if (!header.includes("/FlateDecode") || !header.includes("/ObjStm")) continue;
    if (!remaining || ++attempts > 256) break;
    const start = match.index + match[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) break;
    try {
      const inflated = inflateSync(bytes.subarray(start, end), { maxOutputLength: remaining });
      remaining -= inflated.length;
      yield inflated.toString("latin1");
    } catch {
      // Ignore unsupported or damaged streams.
    }
  }
}

// Scan disjoint spans so ignored markup cannot join fragments into a URL.
function* htmlSpans(text) {
  let start = 0;
  for (const block of text.matchAll(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi)) {
    yield text.slice(start, block.index);
    start = block.index + block[0].length;
  }
  yield text.slice(start);
}

function scan(bytes, location, result) {
  if (!bytes.length) throw new Error("empty paper");
  const pdf = bytes.subarray(0, 5).toString() === "%PDF-";
  const text = pdf ? "" : bytes.toString("utf8");
  if (text.includes("\0") || text.startsWith("version https://git-lfs.github.com/spec/")) {
    throw new Error("expected PDF or UTF-8 paper, not binary data or a Git LFS pointer");
  }
  const html = /<(?:!doctype html|html|meta|title)\b/i.test(text);
  const format = pdf ? "pdf" : html ? "html" : "text";
  result.documents.push({ location, format, sha256: createHash("sha256").update(bytes).digest("hex") });
  if (pdf) result.warnings.push("PDF link scan only; check unlinked text, scans and unsupported encodings manually.");
  const parts = pdf ? pdfStrings(bytes) : html ? htmlSpans(text) : [text];
  for (const part of parts) {
    for (const match of part.matchAll(/\bhttps?:\/\/(?:www\.)?(github\.com|gitlab\.com|bitbucket\.org|codeberg\.org|code\.google\.com)\/([\w-]+\/[\w-][\w.-]*)(?:\/(?:tree|blob|commit)\/([a-f\d]{40})\b)?/gi)) {
      const host = match[1].toLowerCase();
      const repo = match[2].replace(/\.+$/, "").replace(/\.git$/i, "");
      const revision = match[3]?.toLowerCase();
      const prior = result.candidates.find(c => c.host === host && c.repo.toLowerCase() === repo.toLowerCase() && c.revision === revision);
      if (prior) {
        if (!prior.foundIn.includes(location)) prior.foundIn.push(location);
      } else if (result.candidates.length < 32) {
        result.candidates.push({ host, repo, link: match[0].replace(/\.+$/, ""), foundIn: [location], revision });
      } else {
        result.warnings.push("Stopped after 32 distinct repository links.");
        return text;
      }
    }
  }
  return text;
}

export async function discover(input, { resolve, fetchPaper = download, getMetadata } = {}) {
  const url = /^[a-z][\w+.-]*:\/\//i.test(input) ? publicURL(input) : null;
  const arxiv = url && /^(?:www\.)?arxiv\.org$/i.test(url.hostname);
  let id = identifier.exec(arxiv ? url.pathname.replace(/^\/(?:abs|pdf|html)\//, "") : input)?.[1];
  if (!id && (arxiv || /^arxiv:/i.test(input))) throw new Error("expected an arXiv identifier");
  const result = { input, documents: [], candidates: [], warnings: [] };
  if (id) {
    if (!/v\d+$/.test(id)) {
      const page = (await fetchPaper(`https://arxiv.org/abs/${id}`)).toString("utf8");
      const history = page.split(/Submission history/i)[1];
      const versions = history?.match(/\[v[1-9]\d*\]/g);
      if (!versions) throw new Error("cannot determine arXiv version; supply a versioned ID");
      id += versions.at(-1).slice(1, -1);
    }
    const location = `https://arxiv.org/abs/${id}`;
    const page = scan(await fetchPaper(location), location, result);
    Object.assign(result, await acquire(`arXiv:${id}`, async () => page));
    const pdf = `https://arxiv.org/pdf/${id}`;
    try {
      const bytes = await fetchPaper(pdf);
      if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error("not a PDF");
      scan(bytes, pdf, result);
    } catch (error) {
      result.warnings.push(`Abstract only; ${pdf}: ${error.message}`);
    }
  } else {
    const location = url?.href ?? input;
    const text = scan(url ? await fetchPaper(location) : await read(createReadStream(input)), location, result);
    result.source = location;
    if (url && result.documents[0].format === "html") {
      try {
        const metadata = await acquire(location, async () => text);
        result.record = metadata.record;
      } catch {
        result.warnings.push("Review page metadata manually.");
      }
    }
  }
  if (resolve ?? Boolean(id || url)) {
    const github = result.candidates.filter(c => c.host === "github.com");
    for (const candidate of github.slice(0, 5)) {
      const { repo, revision } = candidate;
      try {
        Object.assign(candidate, await acquire(`github:${repo}${revision ? `@${revision}` : ""}`, getMetadata));
      } catch (error) {
        result.warnings.push(`Unresolved ${repo}: ${error.message}`);
      }
    }
    if (github.length > 5) result.warnings.push("Only the first five GitHub links were resolved.");
  }
  return result;
}

if (isMain(import.meta.url)) {
  const [input, flag, ...extra] = process.argv.slice(2);
  if (!input || input.startsWith("--") || extra.length || ![undefined, "--resolve", "--no-resolve"].includes(flag)) {
    console.error("Usage: node discover.mjs <arXiv ID | public HTTPS URL | local paper> [--resolve | --no-resolve]");
    process.exitCode = 1;
  } else {
    try {
      const result = await discover(input, { resolve: flag && flag === "--resolve" });
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
