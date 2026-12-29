import { access, cp, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { RANK_TARGET_SHARE } from "../../skills/cracktro/build/rank.js";
import { isMain } from "../../skills/cracktro/is-main.mjs";
import { paperInputFingerprint } from "../../skills/cracktro/paper/finish.mjs";
import { installedRelease } from "../../skills/cracktro/release.mjs";
import { pagesMembers, workspace } from "../../skills/cracktro/workspace.mjs";
import { assemble } from "../../skills/cracktro/workspace/build.mjs";
import { discover } from "../../skills/cracktro/workspace/discover.mjs";

const repository = join(import.meta.dirname, "../..");

async function paperFinishIssue(root) {
  const path = join(root, ".github", "paper-finish.json");
  let report;
  try {
    report = JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return "missing .github/paper-finish.json";
    if (error instanceof SyntaxError) return ".github/paper-finish.json is not valid JSON";
    throw error;
  }
  if (!report || typeof report !== "object" || Array.isArray(report))
    return ".github/paper-finish.json must contain a completion report object";
  const reviewers = Array.isArray(report.reviewers) && report.reviewers.every(handle => typeof handle === "string")
    ? report.reviewers.map(handle => handle.trim().replace(/^@/, "").toLowerCase()) : [];
  const author = typeof report.author === "string" ? report.author.trim().replace(/^@/, "").toLowerCase() : "";
  const valid = report.pass === true && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(report.revision || "") &&
    typeof report.author === "string" && report.author.trim() &&
    reviewers.length >= 2 && new Set(reviewers).size >= 2 &&
    reviewers.every(handle => handle && handle !== author) && Number.isSafeInteger(report.ranked) && report.ranked > 0 &&
    Array.isArray(report.below) && report.below.length === 0 &&
    report.distributionPass === true && Number.isSafeInteger(report.targetCount) &&
    report.targetCount <= report.ranked && Number.isSafeInteger(report.targetRequired) &&
    report.targetRequired === Math.ceil(report.ranked * RANK_TARGET_SHARE) &&
    report.targetCount >= report.targetRequired &&
    report.targetShare === Math.round((report.targetCount / report.ranked) * 1000) / 1000 &&
    Array.isArray(report.boringnessFailures) && report.boringnessFailures.length === 0 &&
    Array.isArray(report.missing) && report.missing.length === 0 &&
    Array.isArray(report.errors) && report.errors.length === 0 &&
    typeof report.finale?.id === "string" && report.finale.id.trim() &&
    Number.isFinite(report.finale.score) && report.finale.score >= 90 && report.finale.score <= 100 &&
    report.liveness?.complete === true && report.liveness.pass === true &&
    Array.isArray(report.liveness.chartFailures) && report.liveness.chartFailures.length === 0;
  if (!valid) return "paper finish evidence is incomplete";
  if (report.inputFingerprint !== paperInputFingerprint(root)) return "paper finish evidence is stale";
}

async function hasPaperBibliography(root) {
  for (const file of ["bibliography.bib", "bibliography.csl.json", "bibliography.json"]) {
    try {
      await access(join(root, file));
      return true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return false;
}

async function reviewPapers(talks) {
  for (const { root, layout } of talks) {
    if (layout.paper === "on" || await hasPaperBibliography(root)) {
      const issue = await paperFinishIssue(root);
      if (issue) console.warn(`${basename(root)}: Pages staging without verified paper completion: ${issue}; rerun paper/finish.mjs for these inputs`);
    }
  }
}

// Browser and fixture tests use the same staging path with the checkout engine.
export async function stagePages(site, sourceRoot) {
  const root = sourceRoot ? dirname(sourceRoot) : repository;
  const config = sourceRoot ? { roots: [basename(sourceRoot)] } : JSON.parse(await readFile(join(root, "cracktro.workspace.json"), "utf8"));
  const { talks: members, shared } = discover(root, config);
  const talks = pagesMembers(members);
  await reviewPapers(talks);
  const result = await assemble({ root, talks, shared, config, release: installedRelease(), force: true });
  try {
    await cp(result.site, site, { recursive: true });
  } finally {
    result.cleanup();
  }
}

if (isMain(import.meta.url)) {
  await reviewPapers(pagesMembers((await workspace(["list"])).talks));
  console.log((await workspace(["build", "--thumbnails"])).message);
}
