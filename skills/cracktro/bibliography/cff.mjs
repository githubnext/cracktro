// Read only top-level software metadata and the authors sequence. Unrelated
// sections (including preferred-citation) must not replace the software itself.
function scalar(raw) {
  const value = raw.trim();
  if (/^"(?:[^"\\]|\\.)*"$/.test(value)) return JSON.parse(value);
  if (/^'(?:[^']|'')*'$/.test(value)) return value.slice(1, -1).replace(/''/g, "'");
  if (!value || /^["'!&*|>{[]/.test(value) || /:\s/.test(value)) throw new Error("unsupported CFF scalar");
  return value.replace(/\s+#.*$/, "").trim();
}

export function citationCff(text) {
  const record = {}, authors = [];
  let authorsIndent, inAuthors = false, author;
  for (const line of text.split(/\r?\n/)) {
    if (/^(?:\s*(?:#.*)?|---|\.\.\.)$/.test(line)) continue;
    const top = /^([a-z-]+):(?:\s+(.*))?$/.exec(line);
    if (top) {
      const [, key, raw] = top;
      inAuthors = key === "authors";
      if (inAuthors && (raw || authors.length)) throw new Error("expected a CFF authors list");
      if (!["title", "version", "doi", "date-released"].includes(key)) continue;
      const value = scalar(raw ?? "");
      const field = key === "doi" ? "DOI" : key === "date-released" ? "issued" : key;
      if (Object.hasOwn(record, field)) throw new Error("duplicate CFF field");
      if (field === "issued") {
        if (!/^\d{4}-\d\d-\d\d$/.test(value)) throw new Error("invalid CFF date");
        record.issued = { "date-parts": [value.split("-").map(Number)] };
      } else record[field] = value;
      continue;
    }
    if (!inAuthors) continue;
    const match = /^( *)(- )?([a-z-]+):\s+(.*)$/.exec(line);
    if (!match) throw new Error("unsupported CFF author format");
    const [, indent, dash, key, raw] = match;
    authorsIndent ??= indent.length;
    if (indent.length !== authorsIndent + (dash ? 0 : 2)) throw new Error("unsupported CFF indentation");
    if (dash) {
      author = {};
      authors.push(author);
    }
    const field = { "family-names": "family", "given-names": "given", name: "literal" }[key];
    if (typeof field !== "string") continue;
    if (!author || Object.hasOwn(author, field)) throw new Error("invalid CFF author");
    author[field] = scalar(raw);
  }
  if (!record.title || !authors.length) throw new Error("CITATION.cff requires title and authors");
  return { ...record, author: authors };
}
