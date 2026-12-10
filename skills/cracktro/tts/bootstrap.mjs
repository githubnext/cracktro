#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { SKIP_EXIT, VENV_SIZE, VoiceSkipped, ensureSpace } from "./disk.mjs";

export const HELP = `Usage: node <skill-dir>/tts/bootstrap.mjs [--python <python3.12>]

Explicit, once-per-environment setup for recorded voice (macOS/Linux/WSL).
Requires Python 3.12 and npm already installed. Creates a fresh private venv in
the system temporary directory; installs the configured qwen-tts runtime,
soundfile and ffmpeg-static@5.3.0 there. Refuses, installing nothing (exit 2),
when the temporary directory's volume lacks room for the venv plus a reserve. Prints the trusted interpreter and an
explicit build command. Does not download model weights or generate any voice.
No preview, smoke check or voice check invokes this command automatically.

  --python <command-or-path>  Python used only to create the venv (default: python3.12)
  --help                     Show help without installing anything
`;

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { help: { type: "boolean" }, python: { type: "string", default: "python3.12" } },
  });
  if (values.help) return { help: true };
  if (positionals.length || !values.python.trim()) throw new Error("Use --python <command-or-path> or --help.");
  return { python: values.python };
}

export function bootstrap({ python = "python3.12", tempDir = tmpdir(), run = execFileSync, log = console.log, statfs, device } = {}) {
  if (process.platform === "win32") throw new Error("Run voice bootstrap in WSL with Python 3.12 and npm installed.");
  ensureSpace([{ path: tempDir, bytes: VENV_SIZE, what: "voice venv (torch, qwen-tts, ffmpeg)" }], { statfs, device });
  const venv = mkdtempSync(join(resolve(tempDir), "qwen-tts-venv-"));
  const interpreter = join(venv, "bin", "python"), deps = join(venv, "ffmpeg");
  const config = JSON.parse(readFileSync(new URL("./voice.json", import.meta.url), "utf8"));
  log(`Creating private voice environment: ${venv}`);
  const install = (command, args) => run(command, args, { stdio: "inherit" });
  try {
    install(python, ["-m", "venv", venv]);
    install(interpreter, ["-m", "pip", "install", config.engine.runtime, "soundfile"]);
    install("npm", ["install", "--prefix", deps, "--no-audit", "--no-fund", "ffmpeg-static@5.3.0"]);
  } catch (error) {
    throw new Error(`Voice bootstrap failed in ${venv}; the partial environment was retained for diagnosis. ${error.message}`);
  }
  log(`Trusted Python: ${interpreter}`);
  log(`FFmpeg dependencies: ${deps}`);
  // Single quotes preserve literal paths in the POSIX shells supported by this recipe.
  const quote = value => `'${value.replaceAll("'", "'\\''")}'`;
  log(`Build only when requested:\nnode ${quote(fileURLToPath(new URL("./voice.mjs", import.meta.url)))} build --python ${quote(interpreter)} --deps ${quote(deps)} --jobs 3`);
  return { venv, python: interpreter, deps };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const options = parseCLI(process.argv.slice(2));
    if (options.help) console.log(HELP);
    else bootstrap(options);
  } catch (error) {
    console.error(`cracktro voice bootstrap: ${error.message}`);
    process.exitCode = error instanceof VoiceSkipped ? SKIP_EXIT : 1;
  }
}
