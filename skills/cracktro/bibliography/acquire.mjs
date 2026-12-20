import { publicURL, request } from "./public.mjs";
import { normalizeRecord } from "../build/bibliography.js";
import { citationCff } from "./cff.mjs";

const csl = "application/vnd.citationstyles.csl+json";
const fields = ["type", "title", "DOI", "ISBN", "URL", "publisher", "container-title",
  "version", "number", "volume", "issue", "page", "genre", "publisher-place", "ISSN",
  "archive", "archive_location", "language", "edition"];

function json(text) {
  try { return JSON.parse(text); }
  catch { throw new Error("expected JSON metadata; check the identifier or import a reviewed CSL record"); }
}

function doiRecord(data, doi) {
  if (data.DOI?.toLowerCase() !== doi.toLowerCase()) throw new Error("unexpected DOI in response");
  const record = {};
  for (const key of fields) {
    const value = Array.isArray(data[key]) ? data[key][0] : data[key];
    if (value != null && value !== "") record[key] = String(value);
  }

  for (const key of ["author", "editor"]) {
    if (data[key]?.length) record[key] = data[key].map(({ family, given, literal, name }) =>
      family ? { family, ...(given ? { given } : {}) } : { literal: literal || name });
  }
  if (data.issued) record.issued = { "date-parts": data.issued["date-parts"] };
  record.URL = `https://doi.org/${doi}`;
  return record;
}

async function resolveDoi(doi, get) {
  const path = doi.split("/").map(encodeURIComponent).join("/");
  let data;
  try {
    data = json(await get(`https://api.crossref.org/works/${path}/transform/${csl}`, csl));
  } catch (error) {
    if (![404, 406].includes(error.statusCode)) throw error;
    const { attributes } = json(await get(`https://api.datacite.org/dois/${path}`, "application/vnd.api+json")).data;
    const type = { Dataset: "dataset", Software: "software", Book: "book", JournalArticle: "article-journal",
      ConferencePaper: "paper-conference", Report: "report", Preprint: "article" }[attributes.types?.resourceTypeGeneral];
    data = {
      DOI: attributes.doi, type: type || "document", title: attributes.titles?.[0]?.title,
      author: attributes.creators?.map(person => ({
        family: person.familyName, given: person.givenName, literal: person.name,
      })),
      issued: date(String(attributes.publicationYear)), publisher: attributes.publisher, version: attributes.version,
    };
  }
  return { source: `doi:${doi}`, record: doiRecord(data, doi) };
}

function plain(text) {
  const decoded = text.replace(/&(?:amp|quot|apos|lt|gt|#39);/g,
    entity => ({ "&amp;": "&", "&quot;": '"', "&apos;": "'", "&lt;": "<", "&gt;": ">", "&#39;": "'" })[entity])
    .replace(/\s+/g, " ").trim();
  if (/<[a-z!/?]/i.test(decoded)) throw new Error("expected plain text page metadata; import a reviewed CSL record instead");
  return decoded;
}

function meta(html, key) {
  const values = [];
  for (const [tag] of html.matchAll(/<meta\s+[^>]*>/gi)) {
    const attrs = Object.fromEntries(Array.from(tag.matchAll(/\s+([\w:-]+)\s*=\s*(["'])(.*?)\2/gs),
      ([, name, , value]) => [name.toLowerCase(), value]));
    if ((attrs.name || attrs.property)?.toLowerCase() === key && attrs.content) values.push(plain(attrs.content));
  }
  return values;
}

function date(text) {
  const parts = /^(\d{4})(?:[-/](\d\d?)(?:[-/](\d\d?))?)?/.exec(text);
  return parts ? { "date-parts": [parts.slice(1).filter(Boolean).map(Number)] } : undefined;
}

function pageRecord(html, URL, arxiv) {
  const title = meta(html, "citation_title")[0] || meta(html, "og:title")[0] ||
    plain(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || "");
  if (!title) throw new Error("no title metadata; import a reviewed CSL record instead");
  const authors = meta(html, "citation_author");
  if (!authors.length) authors.push(...meta(html, "author"));
  const issued = date(meta(html, "citation_publication_date")[0] || meta(html, "article:published_time")[0]);
  return {
    type: arxiv ? "article" : "webpage", title, URL,
    ...(authors.length ? { author: authors.map(literal => ({ literal })) } : {}),
    ...(issued ? { issued } : {}),
    ...(arxiv ? { archive: "arXiv", archive_location: arxiv, version: arxiv.match(/v\d+$/)[0] } : {}),
  };
}

async function bookRecord(input, get) {
  const { ISBN } = normalizeRecord({ id: "book", type: "book", title: "ISBN lookup", ISBN: input });
  const URL = `https://openlibrary.org/isbn/${ISBN}`;
  const book = json(await get(`${URL}.json`, "application/json"));
  if (!book[`isbn_${ISBN.length}`]?.includes(ISBN)) throw new Error("Open Library returned a different ISBN");
  const author = [];
  if (book.authors?.length > 10) throw new Error("too many author lookups; import reviewed CSL instead");
  for (const { key } of book.authors ?? []) {
    if (!/^\/authors\/OL\d+A$/.test(key)) throw new Error("unexpected Open Library author id");
    const { name } = json(await get(`https://openlibrary.org${key}.json`, "application/json"));
    author.push({ literal: name });
  }
  const issued = date(book.publish_date?.match(/\b\d{4}\b/)?.[0]);
  return {
    source: `isbn:${ISBN}`,
    record: {
      type: "book", ISBN, URL, title: book.title,
      ...(author.length ? { author } : {}), ...(issued ? { issued } : {}),
      ...(book.publishers?.length ? { publisher: book.publishers.join("; ") } : {}),
      ...(book.edition_name ? { edition: book.edition_name } : {}),
    },
  };
}

async function githubRecord(repo, revision, get) {
  if (revision && !/^[a-f\d]{40}$/i.test(revision)) throw new Error("pin GitHub software to a full commit SHA");
  const data = json(await get(`https://api.github.com/repos/${repo}/commits/${revision ?? "HEAD"}`, "application/vnd.github+json"));
  const sha = data.sha;
  if (!/^[a-f\d]{40}$/.test(sha) || (revision && sha !== revision.toLowerCase())) throw new Error("unexpected GitHub revision");
  const issued = date(data.commit?.committer?.date);
  let citation;
  try {
    citation = citationCff(await get(`https://raw.githubusercontent.com/${repo}/${sha}/CITATION.cff`, "text/plain"));
  } catch (error) {
    if (error.statusCode !== 404) throw error;
  }
  return {
    source: `github:${repo}@${sha}`,
    record: {
      type: "software", title: repo, archive: "GitHub", archive_location: sha,
      URL: `https://github.com/${repo}/tree/${sha}`, ...(issued ? { issued } : {}), ...citation,
    },
  };
}

// A checked-in sidecar is data, not permission to contact an arbitrary host
// or switch a pinned repository back to HEAD during refresh.
export function matchesSource(source, record) {
  if (typeof source !== "string") return false;
  if (record.archive === "GitHub") {
    const repo = /^https:\/\/github\.com\/([\w-]+\/[\w.-]+)\/tree\/([a-f\d]{40})$/.exec(record.URL);
    return Boolean(repo && repo[2] === record.archive_location && source === `github:${repo[1]}@${repo[2]}`);
  }
  if (record.archive === "arXiv") return source === `arXiv:${record.archive_location}`;
  if (record.DOI) return source.toLowerCase() === `doi:${record.DOI}`;
  if (record.ISBN) return source === `isbn:${record.ISBN}`;
  return record.type === "webpage" && record.URL === source;
}

export async function acquire(input, get = request) {
  const isbn = /^(?:isbn:\s*)?([\d -]{9,}[\dx])$/i.exec(input)?.[1];
  if (isbn) return bookRecord(isbn, get);
  const github = /^(?:github:|https:\/\/github\.com\/)([\w-]+\/[\w-][\w.-]*)(?:(?:@|\/(?:tree|commit)\/)([a-f\d]+))?\/?$/i.exec(input);
  if (github) return githubRecord(github[1].replace(/\.git$/i, ""), github[2], get);
  const doi = /^(?:doi:\s*|https:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:a-z0-9]+)$/i.exec(input)?.[1];
  if (doi) return resolveDoi(doi, get);
  const arxiv = /^(?:arxiv:\s*|https:\/\/arxiv\.org\/(?:abs|pdf)\/)?((?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?)(?:\.pdf)?$/i.exec(input)?.[1];
  if (arxiv) {
    if (!/v[1-9]\d*$/.test(arxiv)) throw new Error("pin the arXiv version, e.g. arXiv:2401.12345v1");
    const url = `https://arxiv.org/abs/${arxiv}`;
    return { source: `arXiv:${arxiv}`, record: pageRecord(await get(url, "text/html"), url, arxiv) };
  }
  const url = publicURL(input);
  if (/^(?:www\.)?github\.com$/i.test(url.hostname)) throw new Error("use github:owner/repo@<full commit SHA>");
  if (/^(?:www\.)?arxiv\.org$/i.test(url.hostname)) throw new Error("use a versioned arXiv identifier");
  return { source: url.href, record: pageRecord(await get(url.href, "text/html"), url.href) };
}
