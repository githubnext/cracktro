// Pure transforms: no I/O, no filling, no interpolation, no unit conversion.
import { SOURCES } from "./sources.mjs";

export const TRANSFORM_VERSION = "1.0.0";

function fail(message) {
  throw new Error(message);
}

function years({ start, end }) {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function observedPeriod(rows, field, label) {
  const observed = rows.filter(row => row[field] !== null).map(row => row.year);
  if (!observed.length) fail(`${label}: no observed values`);
  return { start: Math.min(...observed), end: Math.max(...observed) };
}

function worldBankRows(text, label) {
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    fail(`${label}: response is not JSON`);
  }
  const [meta, rows] = Array.isArray(body) ? body : [];
  if (!meta || meta.message || !Array.isArray(rows) || !rows.length) fail(`${label}: unavailable or empty response`);
  if (Number(meta.pages) !== 1 || Number(meta.total) !== rows.length) fail(`${label}: truncated or paginated response`);
  return { meta, rows };
}

export function transformWorldBank(seriesText, countriesText) {
  const source = SOURCES["wdi-container-port-traffic"];
  const byIso3 = new Map();
  const byIso2 = new Map();
  for (const entry of worldBankRows(countriesText, "wdi-countries").rows) {
    if (!entry?.id || !entry.iso2Code || !entry.region?.id) fail("wdi-countries: invalid country entry");
    byIso3.set(entry.id, entry);
    byIso2.set(entry.iso2Code, entry);
  }
  const countries = [...byIso3.values()].filter(entry => entry.region.id !== "NA");
  const { meta, rows } = worldBankRows(seriesText, "wdi-series");
  const seen = new Set();
  const out = [];
  let excludedAggregateRows = 0;
  for (const row of rows) {
    if (row?.indicator?.id !== source.indicator) fail(`wdi-series: unexpected indicator ${row?.indicator?.id}`);
    const entry = byIso3.get(row.countryiso3code) ?? byIso2.get(row.country?.id);
    if (!entry) fail(`wdi-series: unknown country or aggregate ${row.countryiso3code || row.country?.id}`);
    if (entry.region.id === "NA") {
      excludedAggregateRows++;
      continue;
    }
    const year = /^\d{4}$/.test(row.date) ? Number(row.date) : NaN;
    if (!(year >= source.period.start && year <= source.period.end)) fail(`wdi-series: year outside requested period: ${row.date}`);
    const { value } = row;
    if (value !== null && !(Number.isFinite(value) && value >= 0)) fail(`wdi-series: invalid value for ${entry.id} ${year}`);
    const key = `${entry.id}:${year}`;
    if (seen.has(key)) fail(`wdi-series: duplicate ${key}`);
    seen.add(key);
    out.push({ iso3: entry.id, country: entry.name, year, teu: value });
  }
  out.sort((a, b) => a.iso3.localeCompare(b.iso3) || a.year - b.year);
  const absentCountryYears = countries.flatMap(({ id }) =>
    years(source.period).filter(year => !seen.has(`${id}:${year}`)).map(year => `${id}:${year}`)).sort();
  return {
    unit: source.unit,
    requestedPeriod: { ...source.period },
    observedPeriod: observedPeriod(out, "teu", "wdi-series"),
    sourceLastUpdated: meta.lastupdated ?? null,
    missingness: { rows: out.length, nullValues: out.filter(row => row.teu === null).length, absentCountryYears },
    excludedAggregateRows,
    rows: out,
  };
}

function csvRecords(text) {
  const records = [];
  let record = [];
  let field = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (input[i + 1] === '"') field += input[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n") {
      records.push([...record, field]);
      record = [];
      field = "";
    } else if (char !== "\r") field += char;
  }
  if (quoted) fail("la-port: unterminated quoted field");
  if (field || record.length) records.push([...record, field]);
  return records.filter(cells => cells.some(cell => cell.trim()));
}

export function transformLosAngeles(text) {
  const source = SOURCES["la-port-historical-teu"];
  const [header, ...records] = csvRecords(text);
  const headerKey = header?.map(cell => cell.trim().toLowerCase()).join("|");
  if (headerKey !== "year|teus in million" && headerKey !== "year|teus_in_million") {
    fail("la-port: unexpected header (expected Year,TEUs in Million or year,teus_in_million)");
  }
  const seen = new Set();
  const rows = records.map(cells => {
    if (cells.length !== 2) fail("la-port: malformed row");
    const [yearText, valueText] = cells.map(cell => cell.trim());
    const year = /^\d{4}$/.test(yearText) ? Number(yearText) : NaN;
    if (!(year >= source.period.start && year <= source.period.end)) fail(`la-port: year outside 1980-2015: ${yearText}`);
    if (seen.has(year)) fail(`la-port: duplicate year ${year}`);
    seen.add(year);
    if (valueText !== "" && !/^\d+(\.\d+)?$/.test(valueText)) fail(`la-port: invalid value for ${year}: ${valueText}`);
    return { year, teuMillions: valueText === "" ? null : Number(valueText) };
  }).sort((a, b) => a.year - b.year);
  return {
    unit: source.unit,
    requestedPeriod: { ...source.period },
    observedPeriod: observedPeriod(rows, "teuMillions", "la-port"),
    missingness: {
      rows: rows.length,
      nullValues: rows.filter(row => row.teuMillions === null).length,
      absentYears: years(source.period).filter(year => !seen.has(year)),
    },
    rows,
  };
}
