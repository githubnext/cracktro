const types = {
  "article-journal": "article", "paper-conference": "inproceedings",
  book: "book", chapter: "incollection", report: "techreport", thesis: "phdthesis",
};

const escapes = { "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
function escape(value) {
  return String(value).replace(/\s+/g, " ").replace(/[\\{}$&#_%~^]/g, char => escapes[char] ?? `\\${char}`);
}

function names(list) {
  return list?.map(name => name.literal
    ? `{${escape(name.literal)}}`
    : [name.family, name.given].filter(Boolean).map(escape).join(", ")).join(" and ");
}

export function bibtex(records) {
  return records.map(record => {
    const type = types[record.type] ?? "misc";
    const fields = [];
    function add(key, value) {
      if (value != null && value !== "") fields.push(`  ${key} = {${value}}`);
    }
    add("author", names(record.author));
    add("editor", names(record.editor));
    add("title", `{${escape(record.title)}}`);
    add("year", record.issued?.["date-parts"][0][0]);
    const mapping = {
      "container-title": type === "article" ? "journal" : "booktitle",
      publisher: type === "techreport" ? "institution" : type === "phdthesis" ? "school" : "publisher",
      "publisher-place": "address", issue: "number", page: "pages", genre: "type",
      archive: "archivePrefix", archive_location: "eprint",
    };
    for (const key of ["container-title", "publisher", "publisher-place", "genre", "edition",
      "volume", record.issue ? "issue" : "number", "page", "version", "DOI", "ISBN", "ISSN",
      "URL", "language", "archive", "archive_location"]) {
      if (record[key] != null) add(mapping[key] ?? key.toLowerCase(), escape(record[key]));
    }
    add("urldate", record.accessed?.["date-parts"][0].map(n => String(n).padStart(2, "0")).join("-"));
    return `@${type}{${record.id},\n${fields.join(",\n")}\n}\n`;
  }).join("\n");
}

const entries = new Map(Object.entries(types).map(([csl, bib]) => [bib, csl]));
for (const [key, type] of Object.entries({
  misc: "document", online: "webpage", software: "software", dataset: "dataset",
  conference: "paper-conference", inbook: "chapter", mastersthesis: "thesis",
})) entries.set(key, type);

const fields = new Map(Object.entries({
  title: "title", journal: "container-title", booktitle: "container-title", publisher: "publisher",
  institution: "publisher", school: "publisher", address: "publisher-place", type: "genre",
  edition: "edition", volume: "volume", number: "number", pages: "page", version: "version",
  doi: "DOI", isbn: "ISBN", issn: "ISSN", url: "URL", language: "language",
  archiveprefix: "archive", eprint: "archive_location", author: "author", editor: "editor",
  year: "issued", urldate: "accessed",
}));

function decode(raw) {
  const text = raw.replace(/\\(?:text(?:backslash|asciitilde|asciicircum)\{\}|[{}$&#_%"]|.)|[{}]/gs, token => {
    if (!token.startsWith("\\")) return "";
    if (token.length === 2 && '{}$&#_%"'.includes(token[1])) return token[1];
    for (const [char, code] of Object.entries(escapes)) if (token === code) return char;
    throw new Error("unsupported BibTeX escape; use UTF-8 plain text");
  });
  return text.replace(/\s+/g, " ").trim();
}

function parseNames(raw) {
  const people = [];
  let depth = 0, start = 0;
  function person(part) {
    const text = decode(part);
    if (part.trim().startsWith("{") && part.trim().endsWith("}")) return { literal: text };
    const pieces = text.split(/\s*,\s*/);
    if (pieces.length > 2) throw new Error("unsupported BibTeX name; use Family, Given");
    if (pieces.length === 2) return { family: pieces[0], given: pieces[1] };
    const tokens = text.split(" ");
    const family = tokens.pop();
    return tokens.length ? { family, given: tokens.join(" ") } : { family };
  }
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "\\") i++;
    else if (raw[i] === "{") depth++;
    else if (raw[i] === "}") depth--;
    else if (!depth && /\s/.test(raw[i]) && /^and\s/i.test(raw.slice(i + 1, i + 5))) {
      people.push(person(raw.slice(start, i)));
      start = i + 5;
      i += 4;
    }
  }
  people.push(person(raw.slice(start)));
  return people;
}

function fieldValue(key, raw) {
  if (key === "author" || key === "editor") return parseNames(raw);
  const value = decode(raw);
  if (key === "issued" || key === "accessed") {
    if (!/^\d{4}(?:-\d\d){0,2}$/.test(value)) throw new Error("invalid BibTeX date");
    return { "date-parts": [value.split("-").map(Number)] };
  }
  return value;
}

// Scan balanced groups rather than splitting on commas, quotes or entry markers in titles.
export function parseBibtex(text) {
  const records = [];
  let i = 0;
  function fail() { throw new Error(`unsupported or malformed BibTeX at offset ${i}`); }
  function space() {
    while (i < text.length && /\s/.test(text[i])) i++;
  }
  function token(pattern) {
    pattern.lastIndex = i;
    const match = pattern.exec(text);
    if (!match) fail();
    i += match[0].length;
    space();
    return match[0];
  }
  function value() {
    if (/\d/.test(text[i])) return token(/\d+/y);
    const open = text[i++];
    if (open !== "{" && open !== '"') fail();
    const start = i;
    let depth = 0;
    while (i < text.length) {
      const char = text[i++];
      if (char === "\\") i++;
      else if (char === "{") depth++;
      else if (!depth && char === (open === "{" ? "}" : '"')) return text.slice(start, i - 1);
      else if (char === "}" && --depth < 0) fail();
    }
    fail();
  }
  space();
  while (i < text.length) {
    const type = entries.get(token(/@[a-z]+/iy).slice(1).toLowerCase());
    if (!type) fail();
    token(/\{/y);
    const record = { type, id: token(/[a-z0-9][a-z0-9._:-]*/iy) };
    token(/,/y);
    while (text[i] !== "}") {
      const name = token(/[a-z]+/iy).toLowerCase();
      const key = name === "number" && type === "article-journal" ? "issue" : fields.get(name);
      if (!key || Object.hasOwn(record, key)) fail();
      token(/=/y);
      record[key] = fieldValue(key, value());
      space();
      if (text[i] !== "}") token(/,/y);
    }
    token(/\}/y);
    records.push(record);
  }
  if (!records.length) fail();
  return records;
}
