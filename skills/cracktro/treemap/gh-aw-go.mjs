#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Reproducible Go folder sizes from GitHub tree metadata, not dependency-graph estimates.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SNAPSHOT = fileURLToPath(new URL("gh-aw-go.json", import.meta.url));

export function fromTree(tree, revision, date) {
  if (tree.truncated) throw new Error("gh-aw Go treemap: GitHub returned a truncated tree");
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error("gh-aw Go treemap: expected an immutable commit SHA");
  const root = { id: ".", label: "github/gh-aw", icon: "repo", children: [] }, folders = new Map([[".", root]]);
  let files = 0, bytes = 0, tests = 0;
  for (const entry of [...tree.tree].sort((a, b) => a.path.localeCompare(b.path, "en"))) {
    if (entry.type !== "blob" || !entry.path.endsWith(".go")) continue;
    if (!Number.isSafeInteger(entry.size) || entry.size < 0) throw new Error(`Missing byte size for ${entry.path}`);
    const parts = entry.path.split("/");
    let parent = root, path = "";
    for (const part of parts.slice(0, -1)) {
      path = path ? `${path}/${part}` : part;
      if (!folders.has(path)) {
        const folder = { id: path, label: part, icon: "package", children: [] };
        folders.set(path, folder); parent.children.push(folder);
      }
      parent = folders.get(path);
    }
    parent.children.push({ id: entry.path, label: parts.at(-1), value: entry.size, icon: entry.path.endsWith("_test.go") ? "shieldCheck" : "file" });
    files++; bytes += entry.size;
    if (entry.path.endsWith("_test.go")) tests++;
  }
  if (!files) throw new Error("gh-aw Go treemap: no Go files in tree");
  return {
    source: { repo: "github/gh-aw", revision, date, url: `https://github.com/github/gh-aw/tree/${revision}`,
      metric: "Tracked .go file bytes from GitHub tree metadata; includes tests, fixtures and generated files.",
      files, bytes, tests, folders: folders.size },
    tree: root,
  };
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === "--check") {
    const data = JSON.parse(readFileSync(SNAPSHOT, "utf8"));
    const count = node => node.children ? node.children.reduce((sum, child) => {
      const part = count(child);
      return { bytes: sum.bytes + part.bytes, files: sum.files + part.files };
    }, { bytes: 0, files: 0 }) : { bytes: node.value, files: 1 };
    const totals = count(data.tree);
    if (totals.bytes !== data.source.bytes || totals.files !== data.source.files) throw new Error("Snapshot totals are stale");
    console.log(`${totals.files} Go files, ${totals.bytes} bytes at ${data.source.revision}`);
  } else {
    if (args.length && (args[0] !== "--ref" || args.length !== 2)) throw new Error("Usage: gh-aw-go.mjs [--ref <revision> | --check]");
    const api = path => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
    const commit = api(`repos/github/gh-aw/commits/${encodeURIComponent(args[1] || "HEAD")}`);
    const tree = api(`repos/github/gh-aw/git/trees/${commit.sha}?recursive=1`);
    const data = fromTree(tree, commit.sha, commit.commit.committer.date);
    writeFileSync(SNAPSHOT, JSON.stringify(data) + "\n");
    console.log(`${data.source.files} Go files in ${data.source.folders} folders; ${data.source.bytes} bytes at ${commit.sha}`);
  }
}
