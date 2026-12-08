#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const VERSION = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;

export const RUNTIME_BUNDLE_FILES = [
  "LICENSE",
  "skills/cracktro/LICENSE",
  "skills/cracktro/engine/runtime.js",
  "skills/cracktro/engine/runtime.d.ts",
  "skills/cracktro/engine/pdf.js",
  "skills/cracktro/engine/brand-grid.js",
  "skills/cracktro/engine/fonts/MonaspaceNeonVF.woff",
  "skills/cracktro/engine/fonts/Monaspace-LICENSE.txt",
  "skills/cracktro/engine/fonts/MonaSansVF.woff2",
  "skills/cracktro/engine/fonts/MonaSans-LICENSE.txt",
  "skills/cracktro/engine/assets/avatars/mona.jpg",
  "skills/cracktro/engine/assets/avatars/ducky.jpg",
];

function assertRuntimeFilesExist() {
  for (const file of RUNTIME_BUNDLE_FILES) {
    if (!existsSync(join(ROOT, file))) throw new Error(`Runtime bundle file is missing: ${file}`);
  }
}

export function createRuntimeArchive(tag) {
  if (!VERSION.test(tag)) throw new Error(`Invalid release tag "${tag}"; expected vMAJOR.MINOR.PATCH`);
  assertRuntimeFilesExist();

  const archiveName = `cracktro-runtime-${tag}.tar.gz`;
  const tarArgs = [
    "-czf",
    "-",
    "--sort=name",
    "--mtime=@0",
    "--owner=0",
    "--group=0",
    "--numeric-owner",
    "--transform=s,^skills/cracktro/engine/,engine/,",
    "--transform=s,^skills/cracktro/LICENSE$,LICENSES/cracktro.txt,",
    "--transform=s,^LICENSE$,LICENSES/repository.txt,",
    `--transform=s,^,cracktro-runtime-${tag}/,`,
    "--",
    ...RUNTIME_BUNDLE_FILES,
  ];
  const tar = spawnSync("tar", tarArgs, { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 });
  if (tar.error || tar.status !== 0) {
    throw new Error(`Could not create runtime bundle with tar: ${tar.error?.message ?? tar.stderr.toString().trim()}`);
  }

  const archive = tar.stdout;
  const digest = createHash("sha256").update(archive).digest("hex");
  return { archive, archiveName, digest };
}

export function createRuntimeBundle(tag, outputDir = join(ROOT, "dist/releases")) {
  const { archive, archiveName, digest } = createRuntimeArchive(tag);
  const archivePath = join(resolve(outputDir), archiveName);
  const checksumPath = `${archivePath}.sha256`;
  mkdirSync(dirname(archivePath), { recursive: true });

  try {
    writeFileSync(archivePath, archive);
    writeFileSync(checksumPath, `${digest}  ${archiveName}\n`);
  } catch (error) {
    rmSync(archivePath, { force: true });
    rmSync(checksumPath, { force: true });
    throw error;
  }
  return { archivePath, checksumPath, digest };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [, , tag, outputDir] = process.argv;
    if (!tag) throw new Error("Usage: node .github/scripts/create-runtime-bundle.mjs vMAJOR.MINOR.PATCH [output-dir]");
    const { archivePath, checksumPath } = createRuntimeBundle(tag, outputDir);
    console.log(`${archivePath}\n${checksumPath}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
