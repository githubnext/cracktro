import { appendFileSync, closeSync, fstatSync, openSync, readFileSync, readSync } from "node:fs";
import { isMain } from "./is-main.mjs";

export function appendJsonLine(file, event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    throw new Error("Expected one JSON object");
  }
  const line = JSON.stringify(event) + "\n";
  const fd = openSync(file, "a+", 0o600);
  try {
    // Never join a new event to an interrupted write.
    const { size } = fstatSync(fd);
    if (size) {
      const last = Buffer.alloc(1);
      if (readSync(fd, last, 0, 1, size - 1) !== 1 || last[0] !== 10) {
        throw new Error(`Unterminated JSONL record in ${file}; inspect the tail before appending`);
      }
    }
    appendFileSync(fd, line, "utf8");
  } finally {
    closeSync(fd);
  }
}

if (isMain(import.meta.url)) {
  const [file, ...rest] = process.argv.slice(2);
  if (!file?.endsWith(".jsonl") || rest.length) throw new Error("Usage: node append-jsonl.mjs FILE.jsonl < event.json");
  appendJsonLine(file, JSON.parse(readFileSync(0, "utf8")));
}
