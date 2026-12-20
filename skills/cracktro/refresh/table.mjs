#!/usr/bin/env node
// Read measurement tables as data, preserving the original cell text and source pins.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { extname, isAbsolute, join as joinPath, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { repoRoot } from "./repo.mjs";

const normalize = text => text.replace(/\r\n/g, "\n");

// Pin the file, not HEAD: committing the measurement itself must not invalidate it.
function fileCommit(root, file, text) {
  if (!existsSync(joinPath(root, ".git"))) return null;
  const git = (...args) => execFileSync("git", ["--literal-pathspecs", ...args], {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26,
  });
  let blob;
  try {
    blob = git("rev-parse", "--verify", "--quiet", `HEAD:${file}`).trim();
  } catch (error) {
    if (error.status === 1) return null; // Untracked file or a repository with no commits yet.
    throw error;
  }
  if (normalize(git("cat-file", "blob", blob)) !== text) return null;
  return git("log", "-1", "--format=%H", "--", file).trim();
}

function cells(line, width = 0) {
  const parts = line.trim().split(/(?<!\\)\|/);
  if (parts.length > width && parts[0] === "") parts.shift();
  if (parts.length > width && parts.at(-1) === "") parts.pop();
  return parts.map(cell => cell.trim().replaceAll("\\|", "|"));
}

function markdown(lines, table) {
  let count = 0, fence;
  for (let i = 0; i + 1 < lines.length; i++) {
    const line = lines[i];
    if (fence) {
      if (fence.test(line)) fence = null;
      continue;
    }
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      fence = new RegExp(`^ {0,3}${marker[0]}{${marker.length},}\\s*$`);
      continue;
    }
    if (!line.includes("|") || !lines[i + 1].includes("|")) continue;
    const divider = cells(lines[i + 1]);
    if (!divider.length || !divider.every(cell => /^:?-+:?$/.test(cell))) continue;
    const header = cells(line);
    if (header.length !== divider.length) throw new Error(`Header and divider widths differ at line ${i + 1}`);
    const start = i + 2;
    i++;
    while (i + 1 < lines.length && lines[i + 1].includes("|")) i++;
    if (++count === table) return [header, ...lines.slice(start, i + 1).map(row => cells(row, header.length))];
  }
  throw new Error(`Markdown table ${table} not found (${count} available)`);
}

function load(root, path, table) {
  if (!Number.isSafeInteger(table) || table < 1) throw new Error("Table index must be a positive integer");
  const absolute = realpathSync(resolve(root, path));
  const file = relative(root, absolute).split(sep).join("/");
  if (isAbsolute(file) || file.startsWith("../")) throw new Error("Table must be inside the source checkout");
  const ext = extname(file).toLowerCase();
  if (ext !== ".md" && ext !== ".tsv") throw new Error("Expected a .md or .tsv table");
  if (ext === ".tsv" && table !== 1) throw new Error("TSV has only table 1");
  const text = normalize(readFileSync(absolute, "utf8"));
  const lines = text.replace(/^\uFEFF/, "").split("\n");
  const [header, ...data] = ext === ".md" ? markdown(lines, table) : lines.filter(Boolean).map(line => line.split("\t"));
  if (!header?.length || header.some(key => !key.trim()) || new Set(header).size !== header.length)
    throw new Error(`${file}: expected non-empty, unique column names`);
  const rows = data.map((values, i) => {
    if (values.length !== header.length) throw new Error(`${file}: data row ${i + 1} has ${values.length} cells, expected ${header.length}`);
    return Object.fromEntries(header.map((key, j) => [key, values[j]]));
  });
  const source = { file, commit: fileCommit(root, file, text), table, rowCount: rows.length };
  return { header, rows, source };
}

export function readTable(file, { root = repoRoot(), table = 1, groupBy, join } = {}) {
  root = realpathSync(root);
  const { header, rows, source } = load(root, file, table);
  if (join !== undefined) {
    const split = join.lastIndexOf(":");
    if (split < 1 || split === join.length - 1) throw new Error("Expected --join FILE:COL");
    const key = join.slice(split + 1);
    const right = load(root, join.slice(0, split), 1);
    if (!header.includes(key) || !right.header.includes(key)) throw new Error(`Missing join column: ${key}`);
    if (header.includes("joined")) throw new Error("Join would overwrite the joined column");
    const index = new Map();
    for (const row of right.rows) {
      if (!row[key] || index.has(row[key])) throw new Error(`Expected unique, non-empty ${key} keys in ${right.source.file}`);
      index.set(row[key], row);
    }
    for (const row of rows) {
      if (!index.has(row[key])) throw new Error(`No matching ${key} in ${right.source.file}`);
      row.joined = index.get(row[key]);
    }
    source.join = { ...right.source, column: key };
  }
  if (groupBy === undefined) return { source, rows };
  if (!header.includes(groupBy)) throw new Error(`Missing group column: ${groupBy}`);
  return { source, groupBy, rows: Object.groupBy(rows, row => row[groupBy]) };
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      table: { type: "string" }, "group-by": { type: "string" }, join: { type: "string" },
    } });
    if (positionals.length !== 1) throw new Error("Usage: table.mjs FILE.md|FILE.tsv [--table N] [--group-by COL] [--join FILE:COL]");
    const result = readTable(positionals[0], {
      table: Number(values.table ?? 1), groupBy: values["group-by"], join: values.join,
    });
    for (const pin of [result.source, result.source.join]) {
      if (pin && !pin.commit) console.error(`table: ${pin.file} has no matching commit; this measurement cannot be verified`);
    }
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`table: ${error.message}`);
    process.exitCode = 1;
  }
}
