import { readFileSync } from "node:fs";
import { isMain } from "../is-main.mjs";
import { compile } from "./worker/validate.js";

export function validate(graph, tracks) {
  const { errors, applied } = compile(graph, tracks);
  return { errors, applied };
}

if (isMain(import.meta.url)) {
  const files = process.argv.slice(2);
  let result;
  try {
    if (files.length !== 2) throw new Error("Usage: engine:validate graph.json tracks.json");
    const [graph, tracks] = files.map(file => JSON.parse(readFileSync(file, "utf8")));
    result = validate(graph, tracks);
  } catch (error) {
    result = { errors: [{ path: "input", message: error.message }], applied: [] };
  }
  console.log(JSON.stringify(result));
  if (result.errors.length) process.exitCode = 1;
}
