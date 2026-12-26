import { existsSync, realpathSync, statSync } from "node:fs";
import { basename, delimiter, join, resolve, sep } from "node:path";

const NPM_ENTRY = join("typescript", "bin", "tsc");

/** @param {string | undefined} prefix */
export function installedTsc(prefix) {
  const bin = prefix && resolve(prefix, "node_modules", NPM_ENTRY);
  return bin && existsSync(bin) ? bin : null;
}

/** @param {string} dir */
export function tscIn(dir) {
  if (!dir) return null;
  const bin = resolve(dir, process.platform === "win32" ? "tsc.exe" : "tsc");
  if (statSync(bin, { throwIfNoEntry: false })?.isFile()) return bin;
  if (process.platform !== "win32" || !existsSync(resolve(dir, "tsc.cmd"))) return null;
  // Use the npm entry point directly rather than passing arguments through cmd.exe.
  return installedTsc(basename(dir).toLowerCase() === ".bin" ? resolve(dir, "../..") : dir);
}

export function tscOnPath() {
  for (const dir of (process.env.PATH ?? "").split(delimiter)) {
    const bin = tscIn(dir);
    if (bin) return bin;
  }
  return null;
}

/** @param {string} bin @param {string[]} args */
export function tscCommand(bin, args) {
  const entry = realpathSync(bin);
  return entry.endsWith(sep + NPM_ENTRY)
    ? { command: process.execPath, args: [entry, ...args] }
    : { command: bin, args };
}
