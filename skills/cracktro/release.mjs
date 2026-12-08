// Release identity of this skill and the runtime it ships (SKILL.md "Version and source").
// githubnext/cracktro is the canonical upstream; any other copy (vendored, mirrored) is unversioned unless the
// installer recorded upstream provenance. Sources are authoritative inputs only: `gh skill install` front matter
// (`metadata.github-repo`, `metadata.github-ref`) for an installed skill, the release tag for the runtime bundle.
// A source checkout or a copy without that metadata is unversioned; never guess from HEAD or the latest release.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const CANONICAL_REPO = "githubnext/cracktro";
export const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const SKILL_FILE = join(dirname(fileURLToPath(import.meta.url)), "SKILL.md");

// The one runtime.js line a release stamps; unversioned sources keep `(null)`.
const MARKER = /\(null\); \/\/ cracktro-release$/m;

const unquote = value => /^(["'])(.*)\1$/.exec(value.trim())?.[2] ?? value.trim();

// The front matter's `metadata:` block as { key: value }, as `gh skill install` writes it.
export const skillMetadata = text => {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
  const lines = fm.split(/\r?\n/);
  const start = lines.findIndex(line => /^metadata:\s*$/.test(line));
  if (start < 0) return {};
  const meta = {};
  for (const line of lines.slice(start + 1)) {
    const m = /^\s+([\w-]+):(.*)$/.exec(line);
    if (!m) break;
    meta[m[1]] = unquote(m[2]);
  }
  return meta;
};

const repoName = url => /^(?:https:\/\/github\.com\/)?([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(url ?? "")?.[1] ?? "";

// { repo, ref, path, treeSha, tag }: tag is the immutable vMAJOR.MINOR.PATCH release only when the installer
// recorded the canonical repository and a release tag ref; otherwise null (unversioned).
export const skillRelease = text => {
  const meta = skillMetadata(text);
  const repo = repoName(meta["github-repo"]);
  const ref = meta["github-ref"] ?? "";
  const name = ref.replace(/^refs\/tags\//, "");
  const tag = repo.toLowerCase() === CANONICAL_REPO && RELEASE_TAG.test(name) ? name : null;
  return { repo: repo || null, ref: ref || null, path: meta["github-path"] ?? null, treeSha: meta["github-tree-sha"] ?? null, tag };
};

export const installedRelease = (file = SKILL_FILE) => skillRelease(existsSync(file) ? readFileSync(file, "utf8") : "");

// runtime.js with its release marker set to { repo, tag }, which the runtime exposes as CracktroDeck.release.
export const stampRuntime = (source, tag) => {
  if (!RELEASE_TAG.test(tag)) throw new Error(`Expected a vMAJOR.MINOR.PATCH tag, got "${tag}"`);
  if (!MARKER.test(source)) throw new Error("runtime.js has no unstamped cracktro-release marker");
  return source.replace(MARKER, `(${JSON.stringify({ repo: CANONICAL_REPO, tag })}); // cracktro-release`);
};

// The stamped release of a runtime.js, or null when unversioned.
export const runtimeRelease = source => {
  const m = /\((\{[^\n]*\}|null)\); \/\/ cracktro-release$/m.exec(source);
  return m ? JSON.parse(m[1]) : null;
};

export const describeRelease = release =>
  release.tag
    ? `cracktro ${release.tag} (${CANONICAL_REPO})`
    : `cracktro unversioned (${release.repo ? `installed from ${release.repo}${release.ref ? ` at ${release.ref}` : ""}, not a ${CANONICAL_REPO} release tag` : "no gh skill install metadata; a source checkout or vendored copy"}); canonical releases: https://github.com/${CANONICAL_REPO}/releases`;
