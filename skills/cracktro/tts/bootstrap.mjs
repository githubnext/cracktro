#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { accessSync, existsSync, lstatSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "../is-main.mjs";
import { ensureSpace, GB, SKIP_EXIT, VoiceSkipped } from "./disk.mjs";

const packages = ["@huggingface/transformers@3.8.1", "phonemizer@1.2.1", "ffmpeg-static@5.3.0", "esbuild@0.25.12"];
export const voiceHome = (home = homedir()) => join(home, ".cracktro-voice");
export const voiceDeps = home => join(voiceHome(home), "webgpu-3.8.1-1.2.1-5.3.0-bundle1");

const HELP = `Usage: node <skill-dir>/tts/bootstrap.mjs

Install or reuse the shared WebGPU voice tools under ~/.cracktro-voice.
Requires npm and Chrome/Chromium. Does not download model weights or generate any voice.`;

function privateDirectory(path) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return false;
  if (!stat.isDirectory() || (process.getuid && (stat.uid !== process.getuid() || (stat.mode & 0o077)))) {
    throw new Error(`Not a private voice directory owned by the current user: ${path}`);
  }
  return true;
}

function bundleRuntime(deps) {
  const require = createRequire(join(deps, "package.json"));
  require("esbuild").buildSync({
    absWorkingDir: deps,
    entryPoints: ["node_modules/@huggingface/transformers/dist/transformers.web.js"],
    outfile: "transformers.web.js", bundle: true, platform: "browser", format: "esm",
    alias: { "onnxruntime-web": "onnxruntime-web/webgpu" },
  });
}

export function bootstrap({ home = homedir(), run = execFileSync, bundle = bundleRuntime, log = console.log, statfs, device } = {}) {
  if (process.platform === "win32") throw new Error("Run voice bootstrap on macOS, Linux or WSL with hardware WebGPU access.");
  const root = voiceHome(home);
  const deps = voiceDeps(home);
  const ready = join(deps, ".ready");
  if (privateDirectory(root) && privateDirectory(deps)) {
    if (!existsSync(ready)) throw new Error(`Voice setup is running or incomplete in ${deps}. Once it stops, move that directory aside before retrying.`);
    accessSync(join(deps, "transformers.web.js"));
    log(`Reusing shared WebGPU voice tools: ${deps}`);
  } else {
    ensureSpace([{ path: deps, bytes: 2 * GB, what: "WebGPU voice dependencies" }], { statfs, device });
    mkdirSync(root, { recursive: true, mode: 0o700 });
    privateDirectory(root);
    mkdirSync(deps, { mode: 0o700 });
    log(`Installing shared WebGPU voice tools: ${deps}`);
    try {
      run("npm", ["install", "--no-audit", "--no-fund", ...packages], { cwd: deps, stdio: "inherit" });
      bundle(deps);
      writeFileSync(ready, "", { flag: "wx", mode: 0o600 });
    } catch (error) {
      throw new Error(`Voice setup failed in ${deps}; the partial install was retained. ${error.message}`);
    }
  }
  const script = fileURLToPath(new URL("./voice.mjs", import.meta.url)).replaceAll("'", "'\\''");
  log(`Build only when requested, from the deck repository:\nnode '${script}' build`);
  return { deps };
}

if (isMain(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === "--help") console.log(HELP);
    else if (args.length) throw new Error(HELP);
    else bootstrap();
  } catch (error) {
    console.error(`cracktro voice bootstrap: ${error.message}`);
    process.exitCode = error instanceof VoiceSkipped ? SKIP_EXIT : 1;
  }
}
