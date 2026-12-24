import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

const limit = 48 * 1024;
const text = value => typeof value === "string" && value.trim().length > 0;
const unique = rows => Array.isArray(rows) && rows.every(row => text(row?.id)) &&
  new Set(rows.map(row => row.id)).size === rows.length;
const stem = page => String(page).padStart(3, "0");
const crop = (page, i) => `${stem(page)}-${String(i + 1).padStart(2, "0")}`;

function checkPages(pages) {
  if (!Array.isArray(pages) || !pages.length || pages.length > 4 ||
      pages.some((n, i) => !Number.isInteger(n) || n < 1 || n > 250 || (i && n <= pages[i - 1]))) {
    throw new Error("Select 1-4 distinct PDF pages in ascending order");
  }
}

export function checkPacket(packet) {
  const { sourceDigest, pages } = packet;
  checkPages(pages.map(p => p.page));
  if (!/^[a-f0-9]{64}$/.test(sourceDigest) || Buffer.byteLength(JSON.stringify(packet)) > limit) {
    throw new Error("Expected a pinned packet of at most 48 KiB");
  }
  for (const page of pages) {
    if (!text(page.text) || !Number.isInteger(page.warningCount) || page.warningCount < 0 ||
        !Array.isArray(page.visuals) || page.visuals.length > 32 || page.visuals.some((v, i) => v.id !== crop(page.page, i) ||
          !text(v.method) || typeof v.caption !== "string" || typeof v.layout !== "string" ||
          !Array.isArray(v.rows) || !v.rows.every(row => Array.isArray(row) && row.every(cell => typeof cell === "string")))) {
      throw new Error(`Incomplete PDF page ${page.page}; inspect manually`);
    }
  }
}

export function preparePaper(directory, selected) {
  checkPages(selected);
  const root = realpathSync(directory);
  function read(path, max = limit) {
    const file = join(root, path);
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.size > max || realpathSync(file) !== file) throw new Error(`Invalid dump file: ${path}`);
    return readFileSync(file);
  }
  const index = JSON.parse(read("index.json", 8 * 1024 * 1024).toString());
  if (index.document?.format !== "pdf" || !/^https:\/\//i.test(index.document.location)) {
    throw new Error("Rig extraction requires a public PDF; keep local papers offline");
  }
  const sourceDigest = createHash("sha256").update(read("source.pdf", 32 * 1024 * 1024)).digest("hex");
  if (sourceDigest !== index.document.sha256) throw new Error("PDF digest mismatch");
  const pages = selected.map(page => {
    const entry = index.pages[page - 1];
    const path = `pages/${stem(page)}.txt`;
    if (entry?.page !== page || entry.text !== path || !Array.isArray(entry.warnings) ||
        !Array.isArray(entry.visuals) || entry.visuals.length > 32) throw new Error(`Invalid dump page ${page}`);
    const visuals = entry.visuals.map((v, i) => {
      const id = crop(page, i);
      const base = `visuals/${id}`;
      if (v.image !== `${base}.png` || (v.layout !== undefined && v.layout !== `${base}.txt`)) {
        throw new Error(`Invalid visual ${id}`);
      }
      return { id, method: v.method, caption: v.caption ?? "", rows: v.rows ?? [],
        layout: v.layout ? read(`${base}.txt`).toString() : "" };
    });
    return { page, text: read(path).toString(), warningCount: entry.warnings.length, visuals };
  });
  const packet = { sourceDigest, pages };
  checkPacket(packet);
  return packet;
}

export function paperReport({ sourceDigest, pages }, reply) {
  const blocked = { blocked: "Missing or unsupported paper extraction; inspect the selected pages manually" };
  if (!reply || !unique(reply.findings) || !unique(reply.figures) ||
      !Array.isArray(reply.limitations) || !reply.limitations.length || !reply.limitations.every(text)) return blocked;
  const { findings, figures, limitations } = reply;
  const visuals = new Map(pages.flatMap(p => p.visuals.map(v => [v.id, { ...v, page: p.page }])));
  if (!findings.length || findings.some(f => !text(f.statement) || !text(f.locator) || !text(f.quote) ||
      !pages.some(p => p.page === f.page && p.text.includes(f.quote)))) return blocked;
  if (figures.length !== visuals.size || figures.some(f => !visuals.has(f.id) || !unique(f.panels) ||
      (!f.panels.length && !text(f.unresolved)) || f.panels.some(panel => !text(panel.takeaway) ||
        !Array.isArray(panel.evidence) || !panel.evidence.length ||
        panel.evidence.some(id => !findings.some(item => item.id === id && item.page === visuals.get(f.id).page))))) {
    return blocked;
  }
  return {
    sourceDigest, reviewRequired: "Text leads only; verify passages, page renders, crops and missing panels independently",
    pages: pages.map(({ page, warningCount }) => ({ page, warningCount })),
    findings: findings.map(({ id, statement, locator, page, quote }) =>
      ({ id, statement, locator, page, quote, provenance: "reported" })),
    figures: figures.map(({ id, panels, unresolved }) => {
      const { page, caption, method } = visuals.get(id);
      return { id, page, caption, method, image: `visuals/${id}.png`, unresolved,
        panels: panels.map(({ id, evidence, takeaway }) => ({ id, evidence, takeaway })) };
    }),
    limitations,
  };
}

if (import.meta.main) {
  const [directory, ...pages] = process.argv.slice(2);
  console.log(JSON.stringify(preparePaper(directory, pages.map(Number))));
}
