// Usage: node pipeline.mjs acquire [--repin] | verify
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SOURCES } from "./sources.mjs";
import { TRANSFORM_VERSION, transformLosAngeles, transformWorldBank } from "./transforms.mjs";

const DEFAULT_DIR = fileURLToPath(new URL("./snapshots/", import.meta.url));

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const serialize = value => `${JSON.stringify(value, null, 2)}\n`;

function derive(raw) {
  const text = id => new TextDecoder("utf-8", { fatal: true }).decode(raw[id]);
  return {
    "wdi-container-port-traffic": transformWorldBank(text("wdi-container-port-traffic"), text("wdi-countries")),
    "la-port-historical-teu": transformLosAngeles(text("la-port-historical-teu")),
  };
}

export async function replaceSnapshotDirectory(staging, target, {
  makeTemp = mkdtemp,
  move = rename,
  remove = rm,
} = {}) {
  const absoluteTarget = resolve(target);
  const backup = await makeTemp(join(dirname(absoluteTarget), `.${basename(absoluteTarget)}.backup-`));
  await remove(backup, { recursive: true, force: true });

  let hasPrevious = false;
  try {
    await move(absoluteTarget, backup);
    hasPrevious = true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  try {
    await move(resolve(staging), absoluteTarget);
  } catch (error) {
    if (hasPrevious) {
      try {
        await move(backup, absoluteTarget);
      } catch (restoreError) {
        throw new AggregateError(
          [error, restoreError],
          `snapshot install failed; previous snapshot remains at ${backup}`,
        );
      }
    }
    throw error;
  }

  if (hasPrevious) await remove(backup, { recursive: true, force: true });
}

async function readManifest(dir) {
  try {
    return JSON.parse(await readFile(join(dir, "manifest.json"), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function download(id, fetchImpl) {
  const { url } = SOURCES[id];
  let response;
  let bytes;
  try {
    response = await fetchImpl(url, { signal: AbortSignal.timeout(60_000) });
    bytes = Buffer.from(await response.arrayBuffer());
  } catch (error) {
    throw new Error(`${id}: source unavailable (${error.cause?.code ?? error.message}): ${url}`, { cause: error });
  }
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}: ${url}`);
  if (!bytes.length) throw new Error(`${id}: empty response: ${url}`);
  return bytes;
}

export async function acquire({ dir = DEFAULT_DIR, fetch: injected, now = () => new Date(), repin = false } = {}) {
  const previous = await readManifest(dir);
  const raw = {};
  for (const id of Object.keys(SOURCES)) {
    raw[id] = await download(id, injected ?? globalThis.fetch);
    const pinned = previous?.sources[id]?.sha256;
    if (pinned && pinned !== sha256(raw[id]) && !repin) {
      throw new Error(`${id}: content differs from pinned SHA-256; review the change, then use --repin`);
    }
  }
  const derived = derive(raw);
  const retrievedAt = now().toISOString();
  const manifest = {
    transformVersion: TRANSFORM_VERSION,
    transport: injected ? "injected" : "network",
    sources: Object.fromEntries(Object.entries(SOURCES).map(([id, { period, ...source }]) => {
      const { rows, ...summary } = derived[id] ?? {};
      return [id, {
        ...source,
        sha256: sha256(raw[id]),
        bytes: raw[id].length,
        retrievedAt,
        requestedPeriod: period,
        ...summary,
        ...(derived[id] && { derived: { file: `${id}.derived.json`, sha256: sha256(serialize(derived[id])) } }),
      }];
    })),
  };
  // Stage beside the target so a failed write never leaves a partial snapshot.
  const staging = `${resolve(dir)}.staging`;
  await rm(staging, { recursive: true, force: true });
  await mkdir(staging, { recursive: true });
  for (const [id, bytes] of Object.entries(raw)) await writeFile(join(staging, SOURCES[id].file), bytes);
  for (const [id, data] of Object.entries(derived)) await writeFile(join(staging, `${id}.derived.json`), serialize(data));
  await writeFile(join(staging, "manifest.json"), serialize(manifest));
  await replaceSnapshotDirectory(staging, dir);
  return manifest;
}

export async function verify({ dir = DEFAULT_DIR } = {}) {
  const manifest = await readManifest(dir);
  if (!manifest) throw new Error(`no manifest in ${dir}: snapshots have not been acquired`);
  if (manifest.transformVersion !== TRANSFORM_VERSION) {
    throw new Error(`transform version ${manifest.transformVersion} differs from ${TRANSFORM_VERSION}`);
  }
  const check = async (file, expected) => {
    const bytes = await readFile(join(dir, file));
    if (sha256(bytes) !== expected) throw new Error(`SHA-256 mismatch: ${file}`);
    return bytes;
  };
  const raw = {};
  for (const [id, source] of Object.entries(SOURCES)) {
    const entry = manifest.sources[id];
    if (entry?.url !== source.url) throw new Error(`${id}: manifest is missing or has a different source URL`);
    raw[id] = await check(source.file, entry.sha256);
  }
  for (const [id, data] of Object.entries(derive(raw))) {
    const { file, sha256: expected } = manifest.sources[id].derived;
    await check(file, expected);
    if (sha256(serialize(data)) !== expected) throw new Error(`${id}: transform no longer reproduces ${file}`);
  }
  return manifest;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...flags] = process.argv.slice(2);
  let run;
  if (command === "acquire" && flags.every(flag => flag === "--repin")) run = () => acquire({ repin: flags.length > 0 });
  else if (command === "verify" && !flags.length) run = () => verify();
  if (!run) {
    console.error("usage: node pipeline.mjs acquire [--repin] | verify");
    process.exitCode = 2;
  } else {
    try {
      const manifest = await run();
      console.log(`${command} ok: ${Object.keys(manifest.sources).length} sources, transform ${manifest.transformVersion}`);
    } catch (error) {
      console.error(`${command} failed: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
