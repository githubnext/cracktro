// Free-space preflight for recorded voice, so installs and model downloads never fill the drive.
import { existsSync, statSync, statfsSync } from "node:fs";
import { dirname, resolve } from "node:path";

export const GB = 1024 ** 3;
// Space always left free after the voice tooling has written its estimate.
export const RESERVE = 2 * GB;
// Exit code for a deliberately skipped voice step, distinct from a failure (1).
export const SKIP_EXIT = 2;

export class VoiceSkipped extends Error {
  constructor(message) {
    super(message);
    this.name = "VoiceSkipped";
  }
}

const fmt = bytes => `${(bytes / GB).toFixed(1)} GB`;

// Nearest existing ancestor, so a cache directory that does not exist yet is measured on the volume it will use.
function existing(path) {
  let dir = resolve(path);
  while (!existsSync(dir) && dirname(dir) !== dir) dir = dirname(dir);
  return dir;
}

export function freeBytes(path, statfs = statfsSync) {
  const s = statfs(existing(path), { bigint: true });
  return Number(s.bavail * s.bsize);
}

// needs: [{ path, bytes, what }]. Needs on the same volume are summed. Returns problems; empty means enough space.
export function shortfalls(needs, { statfs = statfsSync, device = dir => statSync(dir).dev, reserve = RESERVE } = {}) {
  const volumes = new Map();
  for (const need of needs.filter(n => n.bytes > 0)) {
    const dir = existing(need.path);
    const key = device(dir);
    const volume = volumes.get(key) ?? { free: freeBytes(dir, statfs), bytes: 0, what: [], paths: new Set() };
    volume.bytes += need.bytes;
    volume.what.push(`${need.what} (~${fmt(need.bytes)})`);
    volume.paths.add(resolve(need.path));
    volumes.set(key, volume);
  }
  return [...volumes.values()]
    .filter(v => v.free < v.bytes + reserve)
    .map(v => `${fmt(v.free)} free for ${[...v.paths].join(", ")}; need ${fmt(v.bytes + reserve)} for ${v.what.join(" + ")} plus ${fmt(reserve)} reserve`);
}

export function ensureSpace(needs, options) {
  const problems = shortfalls(needs, options);
  if (problems.length)
    throw new VoiceSkipped(
      `voice skipped: not enough disk space (${problems.join("; ")}). ` +
        "Nothing was downloaded or installed. Do not delete files to make room; report recorded voice as blocked by disk space. " +
        "The deck keeps speaking captions through browser speech synthesis."
    );
}
