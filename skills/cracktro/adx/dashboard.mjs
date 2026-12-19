#!/usr/bin/env node
// Read-only Azure Data Explorer dashboard resolver (../adx-dashboard.md). It reads an exported
// dashboard JSON file, joins pages, tiles, queries, base queries, parameters and data sources, and
// composes one self-contained KQL query per tile. It never contacts a cluster and never runs code.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const list = value => (Array.isArray(value) ? value : []);
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
const mentions = (text, name) => new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(name)}([^A-Za-z0-9_]|$)`, "u").test(text);
const sha256 = text => createHash("sha256").update(text).digest("hex");

/** Page id from a raw id or a dashboard URL whose fragment selects the page. */
export function selectedPage(pageOrUrl) {
  if (!pageOrUrl) return undefined;
  const hash = pageOrUrl.indexOf("#");
  if (hash < 0) return pageOrUrl.includes("://") ? undefined : pageOrUrl;
  return decodeURIComponent(pageOrUrl.slice(hash + 1).split(/[?&]/u)[0]) || undefined;
}

/** `p-<variable>` values from a dashboard URL, unparsed. */
export function urlParameters(url) {
  if (!url || !url.includes("://")) return {};
  const parsed = new URL(url);
  const params = new URLSearchParams(parsed.search);
  const fragmentQuery = parsed.hash.indexOf("?");
  if (fragmentQuery >= 0) new URLSearchParams(parsed.hash.slice(fragmentQuery + 1)).forEach((v, k) => params.append(k, v));
  const out = {};
  for (const [key, value] of params) if (key.startsWith("p-")) out[key.slice(2)] = value;
  return out;
}

/** True when a KQL text contains a management (control) command line. */
export const hasControlCommand = text => text.split(/\r?\n/u).some(line => /^\s*\.[A-Za-z]/u.test(line));
const hasDatatable = text => /\bdatatable\s*\(/iu.test(text);
const looksBounded = text => /\|\s*(summarize|count|take|limit|top|top-nested|distinct)\b/iu.test(text) || /^\s*(print|datatable)\b/imu.test(text);

/** Declared parameter variables: name → { parameter, role }. */
function parameterVariables(dashboard) {
  const out = new Map();
  for (const parameter of list(dashboard.parameters)) {
    if (parameter.beginVariableName) out.set(parameter.beginVariableName, { parameter, role: "begin" });
    if (parameter.endVariableName) out.set(parameter.endVariableName, { parameter, role: "end" });
    if (parameter.variableName) out.set(parameter.variableName, { parameter, role: "value" });
  }
  return out;
}

function queryFor(dashboard, tile) {
  const ref = tile.queryRef;
  if (isRecord(ref) && ref.kind === "query") {
    const query = list(dashboard.queries).find(q => q.id === ref.queryId);
    if (!query) throw new Error(`Tile ${tile.id}: queryRef.queryId ${ref.queryId} is not in queries[]`);
    return { id: query.id, text: String(query.text ?? ""), usedVariables: list(query.usedVariables), dataSource: query.dataSource };
  }
  if (typeof tile.query === "string") {
    return { id: undefined, text: tile.query, usedVariables: list(tile.usedParamVariables ?? tile.usedVariables), dataSource: tile.dataSourceId ? { kind: "inline", dataSourceId: tile.dataSourceId } : undefined };
  }
  return undefined;
}

/** Resolve a query's data source to { dataSourceId, clusterUri, database, via }. */
export function resolveSource(dashboard, dataSource, override) {
  if (!isRecord(dataSource)) return undefined;
  let dataSourceId;
  let via = dataSource.kind;
  if (override) {
    dataSourceId = override;
    via = `${via}:override`;
  } else if (dataSource.kind === "inline" || dataSource.dataSourceId) {
    dataSourceId = dataSource.dataSourceId;
  } else if (dataSource.kind === "parameter") {
    const parameter = list(dashboard.parameters).find(p => p.id === dataSource.parameterId);
    if (!parameter) throw new Error(`Data source parameter ${dataSource.parameterId} is not in parameters[]`);
    const selected = parameter.defaultValue;
    dataSourceId = isRecord(selected) ? selected.dataSourceId ?? selected.value : undefined;
    via = `parameter:${parameter.id}`;
  }
  const source = list(dashboard.dataSources).find(s => s.id === dataSourceId);
  return { dataSourceId, clusterUri: source?.clusterUri, database: source?.database, via, resolved: Boolean(source) };
}

/** Base queries this text depends on, transitively, dependencies first. */
export function baseQueryOrder(dashboard, text) {
  const bases = list(dashboard.baseQueries).map(base => {
    const query = list(dashboard.queries).find(q => q.id === base.queryId);
    if (!query) throw new Error(`Base query ${base.variableName}: queryId ${base.queryId} is not in queries[]`);
    return { variableName: base.variableName, queryId: base.queryId, text: String(query.text ?? ""), usedVariables: list(query.usedVariables) };
  });
  const order = [];
  const state = new Map();
  const visit = (base, path) => {
    if (state.get(base.variableName) === "done") return;
    if (state.get(base.variableName) === "visiting") throw new Error(`Base query cycle: ${[...path, base.variableName].join(" → ")}`);
    state.set(base.variableName, "visiting");
    for (const dep of bases) if (dep !== base && mentions(base.text, dep.variableName)) visit(dep, [...path, base.variableName]);
    state.set(base.variableName, "done");
    order.push(base);
  };
  for (const base of bases) if (mentions(text, base.variableName)) visit(base, []);
  return order;
}

/** Describe every tile, optionally only those on one page. */
export function describe(dashboard, { page, url, redact = false } = {}) {
  const pages = list(dashboard.pages).map(p => ({ id: p.id, name: p.name }));
  if (page && pages.length && !pages.some(p => p.id === page)) throw new Error(`Page ${page} is not in pages[]`);
  const aliases = new Map();
  const alias = id => {
    if (!aliases.has(id)) aliases.set(id, `source-${aliases.size + 1}`);
    return aliases.get(id);
  };
  const tiles = list(dashboard.tiles)
    .filter(tile => !page || tile.pageId === page)
    .map(tile => {
      const query = queryFor(dashboard, tile);
      const base = { id: tile.id, title: tile.title, pageId: tile.pageId, visualType: tile.visualType };
      if (!query) return { ...base, kind: /markdown/iu.test(String(tile.visualType ?? "")) || tile.queryRef?.kind === "markdown" ? "markdown" : "other" };
      const source = resolveSource(dashboard, query.dataSource);
      const bases = baseQueryOrder(dashboard, query.text);
      const all = [query.text, ...bases.map(b => b.text)].join("\n");
      return {
        ...base,
        kind: "query",
        queryId: query.id,
        source: source && redact ? { dataSourceId: alias(source.dataSourceId), via: source.via, resolved: source.resolved } : source,
        usedVariables: [...new Set([...query.usedVariables, ...bases.flatMap(b => b.usedVariables)])].filter(v => !bases.some(b => b.variableName === v)),
        baseQueries: bases.map(b => b.variableName),
        datatable: hasDatatable(all),
        controlCommand: hasControlCommand(all),
        bounded: looksBounded(query.text),
        textSha256: sha256(all),
      };
    });
  const parameters = list(dashboard.parameters).map(p => ({
    id: p.id, kind: p.kind, displayName: p.displayName, variableName: p.variableName,
    beginVariableName: p.beginVariableName, endVariableName: p.endVariableName,
    selectionType: p.selectionType, defaultValue: p.kind === "dataSource" && redact ? "[redacted]" : p.defaultValue,
  }));
  return {
    schemaVersion: dashboard.schema_version ?? dashboard.$schema,
    selectedPage: page,
    pages,
    tiles,
    parameters,
    urlParameters: urlParameters(url),
  };
}

const quote = value => `"${String(value).replace(/\\/gu, "\\\\").replace(/"/gu, '\\"').replace(/\r?\n/gu, "\\n")}"`;
const DATETIME = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z?)?$/u;
const NUMBER = /^-?\d+(\.\d+)?$/u;

/** Format bound values as a KQL literal for a declared parameter variable. */
export function literal(variable, values, declared) {
  const parameter = declared?.parameter;
  const kind = String(parameter?.kind ?? "string").toLowerCase();
  const multi = /multi/iu.test(String(parameter?.selectionType ?? "")) || values.length > 1;
  const one = value => {
    if (kind === "duration" || kind === "datetime") {
      if (!DATETIME.test(value)) throw new Error(`${variable}: expected an ISO UTC datetime, got ${quote(value)}`);
      return `datetime(${value})`;
    }
    if (["int", "long", "decimal", "real", "double"].includes(kind)) {
      if (!NUMBER.test(value)) throw new Error(`${variable}: expected a number, got ${quote(value)}`);
      return kind === "decimal" ? `decimal(${value})` : kind === "real" || kind === "double" ? `real(${value})` : kind === "long" ? `long(${value})` : `int(${value})`;
    }
    if (kind === "bool") {
      if (value !== "true" && value !== "false") throw new Error(`${variable}: expected true or false`);
      return value;
    }
    return quote(value);
  };
  return multi ? `dynamic([${values.map(one).join(", ")}])` : one(values[0]);
}

/** Compose a self-contained read-only KQL query for one tile. */
export function compose(dashboard, tileId, { bind = {}, source: override } = {}) {
  const tile = list(dashboard.tiles).find(t => t.id === tileId);
  if (!tile) throw new Error(`Tile ${tileId} is not in tiles[]`);
  const query = queryFor(dashboard, tile);
  if (!query) throw new Error(`Tile ${tileId} has no query (Markdown or other non-query tile)`);
  const bases = baseQueryOrder(dashboard, query.text);
  const texts = [query.text, ...bases.map(b => b.text)];
  if (texts.some(hasControlCommand)) throw new Error(`Tile ${tileId} contains a management command; refusing to compose it`);
  const declared = parameterVariables(dashboard);
  const used = new Set([...query.usedVariables, ...bases.flatMap(b => b.usedVariables)]);
  for (const name of declared.keys()) if (texts.some(t => mentions(t, name))) used.add(name);
  for (const b of bases) used.delete(b.variableName);
  const missing = [...used].filter(name => !(name in bind));
  if (missing.length) throw new Error(`Tile ${tileId}: bind ${missing.join(", ")} (use --bind name=value)`);
  const lets = [...used].sort().map(name => `let ${name} = ${literal(name, [].concat(bind[name]), declared.get(name))};`);
  const views = bases.map(b => `let ${b.variableName} = view () { ${b.text.trim().replace(/;+$/u, "")} };`);
  const source = resolveSource(dashboard, query.dataSource, override);
  return {
    tileId,
    title: tile.title,
    cluster: source?.clusterUri,
    database: source?.database,
    csl: [...lets, ...views, query.text.trim()].join("\n"),
    textSha256: sha256(texts.join("\n")),
    datatable: texts.some(hasDatatable),
    bounded: looksBounded(query.text),
  };
}

function parseBinds(values = []) {
  const out = {};
  for (const entry of values) {
    const eq = entry.indexOf("=");
    if (eq < 1) throw new Error(`--bind expects name=value, got ${quote(entry)}`);
    const name = entry.slice(0, eq);
    (out[name] ??= []).push(entry.slice(eq + 1));
  }
  return out;
}

const USAGE = `Usage:
  dashboard.mjs tiles <dashboard.json> [--page <pageId|dashboard URL>] [--redact]
  dashboard.mjs kql <dashboard.json> --tile <tileId> [--bind name=value ...] [--source <dataSourceId>]`;

export function main(argv = process.argv.slice(2)) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { page: { type: "string" }, tile: { type: "string" }, bind: { type: "string", multiple: true }, source: { type: "string" }, redact: { type: "boolean" }, help: { type: "boolean" } },
  });
  const [command, file] = positionals;
  if (values.help || !file || !["tiles", "kql"].includes(command)) {
    process.stderr.write(`${USAGE}\n`);
    return values.help ? 0 : 2;
  }
  const dashboard = JSON.parse(readFileSync(file, "utf8"));
  const result = command === "tiles"
    ? describe(dashboard, { page: selectedPage(values.page), url: values.page, redact: values.redact })
    : compose(dashboard, values.tile, { bind: parseBinds(values.bind), source: values.source });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  return 0;
}

if (isMain(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
