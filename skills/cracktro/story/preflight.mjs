#!/usr/bin/env node
// Deterministic isolated-checkout verification before deck reads or edits.
import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import createDebug from "../debug.mjs";
import { isMain } from "../is-main.mjs";

const log = createDebug("cracktro:preflight");

export const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;

export function validateExpectedRevision(expected) {
  if (typeof expected !== "string" || !SHA.test(expected)) {
    throw new Error("expected revision must be a full 40- or 64-character commit SHA");
  }
  return expected.toLowerCase();
}

function git(root, args) {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function gitStatus(root, args) {
  return spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
}

export function preflightCheckout(expected, { root = process.cwd(), fastForward = false } = {}) {
  const normalized = validateExpectedRevision(expected);
  const checkout = resolve(root);
  log("checkout %s expected %s fast-forward %s", checkout, normalized, fastForward);
  let head = git(checkout, ["rev-parse", "HEAD"]).toLowerCase();
  const dirty = git(checkout, ["status", "--porcelain", "--untracked-files=normal"]).length > 0;
  const exists = gitStatus(checkout, ["cat-file", "-e", `${normalized}^{commit}`]);
  const missing = exists.status !== 0;
  log("head %s dirty %s expected commit present %s", head, dirty, !missing);

  let status;
  let message;
  if (dirty) {
    status = "dirty";
    message = "working tree has uncommitted or untracked local work";
  } else if (missing) {
    status = "missing";
    message = "expected commit is not present in this checkout";
  } else if (head === normalized) {
    status = "match";
    message = "HEAD matches the expected deck commit";
  } else {
    const behind = gitStatus(checkout, ["merge-base", "--is-ancestor", head, normalized]);
    status = behind.status === 0 ? "behind" : "diverged";
    log("head is not the expected commit: merge-base --is-ancestor exit %s so %s", behind.status, status);
    message = status === "behind"
      ? "HEAD is a clean ancestor of the expected deck commit"
      : "HEAD has diverged from the expected deck commit";
  }

  let fastForwarded = false;
  if (status === "behind" && fastForward) {
    const merge = gitStatus(checkout, ["merge", "--ff-only", normalized]);
    log("merge --ff-only exit %s", merge.status);
    if (merge.status === 0) {
      const rechecked = git(checkout, ["rev-parse", "HEAD"]).toLowerCase();
      log("rechecked head %s", rechecked);
      if (rechecked === normalized) {
        fastForwarded = true;
        head = rechecked;
        status = "match";
        message = "fast-forwarded cleanly and rechecked HEAD";
      } else {
        status = "diverged";
        message = "fast-forward completed but HEAD did not recheck to the expected commit";
      }
    } else {
      status = "diverged";
      message = "authorized fast-forward failed";
    }
  }

  log("result %s%s", status, fastForwarded ? " (fast-forwarded)" : "");
  return {
    status,
    head,
    expected: normalized,
    dirty,
    missing,
    fastForwarded,
    authorizedFastForward: fastForward,
    message,
  };
}

const HELP = `Usage: node <skill-dir>/story/preflight.mjs --expected SHA [--root DIR] [--fast-forward]

Verify the checkout at isolated producer startup, before deck reads or edits.

  --expected SHA   Full 40- or 64-character expected deck commit
  --root DIR       Repository root (default: cwd)
  --fast-forward   Fresh isolated child only: authorize one clean ff-only update
  --help           Show this help
`;

function optionsFrom(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      expected: { type: "string" },
      root: { type: "string" },
      "fast-forward": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    allowPositionals: true,
  });
  if (positionals.length) throw new Error(`unexpected argument "${positionals[0]}"`);
  return values;
}

if (isMain(import.meta.url)) {
  try {
    const options = optionsFrom(process.argv.slice(2));
    if (options.help) {
      console.log(HELP);
    } else {
      if (!options.expected) throw new Error("--expected SHA is required");
      const report = preflightCheckout(options.expected, {
        root: options.root,
        fastForward: options["fast-forward"] === true,
      });
      console.log(JSON.stringify(report, null, 2));
      if (report.status !== "match") process.exitCode = 1;
    }
  } catch (error) {
    log("aborted: %s", error instanceof Error ? error.name : typeof error);
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
