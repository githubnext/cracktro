#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

/** Check one saved Kusto MCP result; never print or return its rows. */
export function checkResult(result, columns, maxRows = 1000) {
  if (!columns.length || columns.some(column => !column.trim())) throw new Error("Specify at least one expected column");
  if (!Number.isInteger(maxRows) || maxRows < 1 || maxRows > 1000) throw new Error("Expected max rows to be an integer from 1 to 1000");
  if (!isRecord(result) || !Array.isArray(result.value)) throw new Error("Missing Kusto dataset: expected a JSON object with a value array");
  if ("error" in result || "ErrorCode" in result || "ErrorReason" in result || "ErrorMessage" in result) {
    throw new Error("Kusto response contains an error alongside the dataset");
  }
  const rows = result.value;
  if (!rows.length) throw new Error("Empty Kusto dataset: verify zero with an ungrouped count");
  if (rows.length > maxRows) throw new Error("Kusto dataset exceeds the expected row limit");
  for (const [index, row] of rows.entries()) {
    if (!isRecord(row) || columns.some(column => !Object.hasOwn(row, column))) {
      throw new Error(`Kusto dataset row ${index + 1} does not have all expected columns`);
    }
  }
  return { rows: rows.length };
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { column: { type: "string", multiple: true }, "max-rows": { type: "string" }, help: { type: "boolean" } },
  });
  if (values.help || positionals.length !== 1 || !values.column) {
    process.stderr.write("Usage: check-result.mjs <result.json> --column <name> [--column <name> ...] [--max-rows <n>]\n");
    return values.help ? 0 : 2;
  }
  let result;
  try {
    result = JSON.parse(readFileSync(positionals[0], "utf8"));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error("Kusto result is not valid JSON");
  }
  process.stdout.write(`${JSON.stringify(checkResult(result, values.column, Number(values["max-rows"] ?? 1000)))}\n`);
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
