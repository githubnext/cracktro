import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { cueTracks } from "./loop.js";
import { validate } from "./validate.mjs";

export const starterIntro = new URL("../starter/intro.json", import.meta.url);

/** The title's DOM, interaction and narration remain owned by its accessible host. */
export function introDocuments({ content, kicker, reveal }) {
  if (!Array.isArray(content?.cues) || content.cues.length !== 4)
    throw new Error("Expected the opening cue and three title step cues");
  for (const key of ["theme", "music", "kicker", "slogan", "repo", "href", "snapshot", "command", "copy", "install", "generate", "present", "notes"])
    if (!content[key]) throw new Error(`Missing content.${key}`);
  if (content.href !== `https://github.com/${content.repo}`) throw new Error("Expected the repository HTTPS link");
  const { tracks } = cueTracks({ kicker, reveal });
  const graph = {
    version: 1, content,
    stillMs: (kicker.delay ?? 0) + kicker.duration,
    stepMs: (reveal.delay ?? 0) + reveal.duration,
    operators: {
      title: { op: "StepRise", version: 1, params: { count: content.cues.length - 1 }, context: { "--kicker": "track:kicker" } },
    },
    slides: [{ id: "title", root: "title", start: 0, duration: Number.MAX_VALUE }],
    transitions: [],
  };
  const { errors } = validate(graph, tracks);
  if (errors.length) throw new Error(JSON.stringify(errors));
  return { graph, tracks };
}

export function migrateIntro(source, out) {
  const text = readFileSync(source, "utf8");
  const todo = [];
  const note = (key, message) => {
    const line = text.split("\n").findIndex(row => row.includes(JSON.stringify(key))) + 1;
    todo.push(`- [ ] ${source}:${line || 1} — ${message}`);
  };
  let docs;
  try {
    const input = JSON.parse(text);
    for (const key of Object.keys(input))
      if (!["content", "kicker", "reveal"].includes(key)) note(key, `Unconverted field: ${key}`);
    for (const name of ["kicker", "reveal"])
      for (const key of Object.keys(input[name] ?? {}))
        if (!["delay", "duration", "bezier"].includes(key)) note(key, `Unconverted timing: ${name}.${key}`);
    docs = introDocuments(input);
  } catch (error) {
    const field = /(?:cue "|content\.)([\w-]+)/.exec(error.message)?.[1];
    note(field ?? "content", error.message);
  }
  mkdirSync(out, { recursive: true });
  const report = ["# Intro migration", "", ...(todo.length ? todo : ["No outstanding conversions."]), ""];
  writeFileSync(join(out, "migration-report.md"), report.join("\n"));
  if (todo.length) throw new Error(todo.join("\n"));
  for (const [name, doc] of Object.entries(docs))
    writeFileSync(join(out, `${name}.json`), JSON.stringify(doc, null, 2) + "\n");
}

if (isMain(import.meta.url)) {
  const { values } = parseArgs({ options: { source: { type: "string" }, out: { type: "string", default: "starter/content" } } });
  try {
    migrateIntro(values.source ?? starterIntro, values.out);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
