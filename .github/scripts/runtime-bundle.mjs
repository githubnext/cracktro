// Builds the runtime-only release asset: cracktro-runtime-<tag>.tar.gz plus SHA256SUMS.
// The archive has no top-level folder; its paths match a scaffolded deck directory, so a host can unpack it straight
// into its static folder. Output is byte-for-byte reproducible for the same sources, tag and Node.js zlib.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { stampRuntime } from "../../skills/cracktro/release.mjs";
import { ENGINE, ENGINE_DIR } from "../../skills/cracktro/scaffold.mjs";

const SKILL_DIR = fileURLToPath(new URL("../../skills/cracktro/", import.meta.url));
const VERSION_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

// Archive path -> source path. Engine files keep the layout the scaffold copies into a deck directory.
export const RUNTIME_FILES = [
  ...ENGINE.map(file => [file, join(ENGINE_DIR, file)]),
  // Brand Grid is opt-in and never scaffolded; hosts load it after runtime.js when a deck uses it.
  ["brand-grid.js", join(ENGINE_DIR, "brand-grid.js")],
  // Micro-simulators are opt-in too: hosts load sim.js after runtime.js on decks that attach simulators.
  ["sim.js", join(ENGINE_DIR, "sim.js")],
  ["LICENSE", join(SKILL_DIR, "LICENSE")],
].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

export const MANIFEST = "manifest.json";

const sha256 = data => createHash("sha256").update(data).digest("hex");

function octal(value, width) {
  return value.toString(8).padStart(width - 1, "0") + "\0";
}

function header(name, size, mtime) {
  if (Buffer.byteLength(name) > 100) throw new Error(`Archive path too long for ustar: ${name}`);
  const block = Buffer.alloc(512);
  block.write(name, 0, "utf8");
  block.write(octal(0o644, 8), 100);
  block.write(octal(0, 8), 108);
  block.write(octal(0, 8), 116);
  block.write(octal(size, 12), 124);
  block.write(octal(mtime, 12), 136);
  block.fill(" ", 148, 156);
  block.write("0", 156);
  block.write("ustar\0" + "00", 257);
  let sum = 0;
  for (const byte of block) sum += byte;
  block.write(octal(sum, 7) + " ", 148);
  return block;
}

export function tar(entries, mtime = 0) {
  const parts = [];
  for (const [name, data] of entries) {
    parts.push(header(name, data.length, mtime), data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return Buffer.concat(parts);
}

export function buildRuntimeBundle(tag, { mtime = 0 } = {}) {
  if (!VERSION_TAG.test(tag)) throw new Error(`Expected a vMAJOR.MINOR.PATCH tag, got "${tag}"`);
  // runtime.js carries its release tag (CracktroDeck.release), so a runtime-only install can report its version.
  const files = RUNTIME_FILES.map(([path, source]) => [path, path === "runtime.js" ? Buffer.from(stampRuntime(readFileSync(source, "utf8"), tag)) : readFileSync(source)]);
  const manifest = {
    name: "cracktro-runtime",
    version: tag.slice(1),
    tag,
    files: files.map(([path, data]) => ({ path, size: data.length, sha256: sha256(data) })),
  };
  const entries = [...files, [MANIFEST, Buffer.from(JSON.stringify(manifest, null, 2) + "\n")]];
  const archive = gzipSync(tar(entries, mtime), { level: 9 });
  archive[9] = 3; // gzip OS byte: zlib writes a platform-specific value; pin Unix for reproducibility.
  const name = `cracktro-runtime-${tag}.tar.gz`;
  return { name, archive, manifest, checksums: `${sha256(archive)}  ${name}\n` };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [tag, out = "dist"] = process.argv.slice(2);
  const mtime = Number(process.env.SOURCE_DATE_EPOCH ?? 0);
  if (!Number.isSafeInteger(mtime) || mtime < 0) throw new Error("SOURCE_DATE_EPOCH must be a non-negative integer");
  const bundle = buildRuntimeBundle(tag, { mtime });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, bundle.name), bundle.archive);
  writeFileSync(join(out, "SHA256SUMS"), bundle.checksums);
  console.log(join(out, bundle.name));
  console.log(join(out, "SHA256SUMS"));
}
