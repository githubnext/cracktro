#!/usr/bin/env node
// Read-only reconciliation of a portable deck checkpoint against the current checkout.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findLayoutRoot, LAYOUT, loadLayout } from "../build/layout.js";
import { inspectDeck } from "../build/deck.js";
import { loadSlides, missingReading } from "../build/slides.js";
import { unloadedSlides } from "../scaffold.mjs";
import { isMain } from "../is-main.mjs";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;
const HELP = `Usage: node <skill-dir>/story/handoff.mjs --handoff FILE [options]

Compare a portable deck checkpoint with the current checkout. This command is read-only.

  --handoff FILE   JSON checkpoint copied from a user-visible handoff
  --root DIR       Repository root (default: nearest Cracktro layout, else cwd)
  --deck DIR       Deck directory, relative to root (default: layout deck)
  --slides FILE    Canonical slide list, relative to root (default: layout slides)
  --help           Show this help
`;

const nonemptyStrings = (value, name) => {
  if (!Array.isArray(value) || value.some(item => typeof item !== "string" || !item.trim())) {
    throw new Error(`${name} must be an array of non-empty strings`);
  }
};

export function validateHandoff(handoff) {
  if (!handoff || typeof handoff !== "object" || Array.isArray(handoff)) throw new Error("handoff must be a JSON object");
  if (handoff.version !== 1) throw new Error("handoff version must be 1");
  for (const key of ["lastIntegratedRevision"]) {
    if (typeof handoff[key] !== "string" || !SHA.test(handoff[key])) throw new Error(`${key} must be a full 40- or 64-character commit SHA`);
  }
  if (handoff.lastPushedRevision !== null &&
      (typeof handoff.lastPushedRevision !== "string" || !SHA.test(handoff.lastPushedRevision))) {
    throw new Error("lastPushedRevision must be null or a full 40- or 64-character commit SHA");
  }
  nonemptyStrings(handoff.plannedSlides, "plannedSlides");
  if (!handoff.plannedSlides.length || handoff.plannedSlides.some(id => !ID.test(id))) {
    throw new Error("plannedSlides must contain unique lowercase kebab-case slide ids");
  }
  if (new Set(handoff.plannedSlides).size !== handoff.plannedSlides.length) {
    throw new Error("plannedSlides must contain unique lowercase kebab-case slide ids");
  }
  if (handoff.activeSlide !== null && (typeof handoff.activeSlide !== "string" || !handoff.plannedSlides.includes(handoff.activeSlide))) {
    throw new Error("activeSlide must be null or an id from plannedSlides");
  }
  nonemptyStrings(handoff.unfinished, "unfinished");
  nonemptyStrings(handoff.checksOwed, "checksOwed");
  if (typeof handoff.partialSave !== "boolean") throw new Error("partialSave must be a boolean");
  if (!handoff.verified || typeof handoff.verified !== "object" || Array.isArray(handoff.verified)) {
    throw new Error("verified must be an object keyed by planned slide id");
  }
  for (const [id, check] of Object.entries(handoff.verified)) {
    if (!handoff.plannedSlides.includes(id)) throw new Error(`verified contains unplanned slide id "${id}"`);
    if (!check || typeof check !== "object" || Array.isArray(check)) throw new Error(`verified.${id} must be an object`);
    if (typeof check.revision !== "string" || !SHA.test(check.revision)) {
      throw new Error(`verified.${id}.revision must be a full 40- or 64-character commit SHA`);
    }
    if (!["pass", "fail", "skip"].includes(check.result)) throw new Error(`verified.${id}.result must be pass, fail or skip`);
    nonemptyStrings(check.checks, `verified.${id}.checks`);
  }
  return handoff;
}

const scriptCount = (html, path) =>
  [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].filter(match => match[1] === `./${path}`).length;

export function reconcileHandoff(handoffInput, { deck, slidesFile, head, dirty }) {
  const handoff = validateHandoff(handoffInput);
  const slides = loadSlides(slidesFile);
  const byId = new Map(slides.map(slide => [slide.id, slide]));
  const htmlFile = join(deck, "index.html");
  const hasHtml = existsSync(htmlFile);
  const html = hasHtml ? readFileSync(htmlFile, "utf8") : "";
  const split = existsSync(join(deck, "deck"));
  const requiredReading = new Set(missingReading(slides).map(slide => slide.id));
  const warnings = [];
  if (hasHtml) warnings.push(...unloadedSlides(html, slides.map(slide => slide.id)));
  else warnings.push(`${htmlFile}: missing; slide registration cannot be checked`);
  if (existsSync(join(deck, "deck.js"))) {
    warnings.push(...inspectDeck(deck, slides, slidesFile).warnings);
  } else {
    warnings.push(`${join(deck, "deck.js")}: missing; deck source diagnostics cannot be checked`);
  }
  const captionsStale = warnings.some(warning => /stale source captions\.js/.test(warning));

  const slideStates = handoff.plannedSlides.map(id => {
    const slide = byId.get(id);
    const moduleFile = join(deck, "deck", `${id}.js`);
    const modulePresent = existsSync(moduleFile);
    const moduleRegistrations = hasHtml ? scriptCount(html, `deck/${id}.js`) : 0;
    const mainRegistrations = hasHtml ? scriptCount(html, "deck.js") : 0;
    const moduleRegistered = moduleRegistrations === 1;
    const mainRegistered = mainRegistrations === 1;
    const readingMissing = !!slide && requiredReading.has(id);
    const missing = [];
    if (!slide) missing.push("canonical slides.md section");
    if (split) {
      if (!modulePresent) missing.push(`deck/${id}.js implementation`);
      if (!moduleRegistered) missing.push(`index.html registration for deck/${id}.js`);
      if (!mainRegistered) missing.push("index.html registration for deck.js");
    } else {
      if (slide) missing.push("per-slide implementation attribution (single-file deck; manual inspection required)");
      if (!mainRegistered) missing.push("index.html registration for deck.js");
    }
    if (moduleRegistrations > 1) warnings.push(`${htmlFile}: duplicate registration for deck/${id}.js`);
    if (mainRegistrations > 1) warnings.push(`${htmlFile}: duplicate registration for deck.js`);
    if (readingMissing) missing.push("Reading equivalent required by the declared visualization");

    let state;
    if (!split) {
      state = slide || mainRegistered ? "manual-review-required" : "planned-only";
    } else if (!slide && !modulePresent && !moduleRegistered) {
      state = "planned-only";
    } else if (slide && modulePresent && moduleRegistered && mainRegistered && !readingMissing) {
      state = "integrated-but-unverified";
    } else {
      state = "partially-integrated";
    }

    const check = handoff.verified[id];
    const verified = state === "integrated-but-unverified" &&
      !handoff.partialSave && !dirty && !captionsStale &&
      head.toLowerCase() === handoff.lastIntegratedRevision.toLowerCase() &&
      check?.result === "pass" &&
      check.revision.toLowerCase() === head.toLowerCase();
    const verificationReasons = [];
    if (state !== "integrated-but-unverified") verificationReasons.push("slide integration is incomplete or needs manual review");
    if (handoff.partialSave) verificationReasons.push("checkpoint is an explicit partial save");
    if (dirty) verificationReasons.push("working tree has uncommitted changes");
    if (captionsStale) verificationReasons.push("generated source captions are stale");
    if (head.toLowerCase() !== handoff.lastIntegratedRevision.toLowerCase()) verificationReasons.push("checkout HEAD differs from the last integrated revision");
    if (!check) verificationReasons.push("no per-slide check result was recorded");
    else if (check.result !== "pass") verificationReasons.push(`recorded checks did not pass (${check.result})`);
    else if (check.revision.toLowerCase() !== head.toLowerCase()) verificationReasons.push("recorded checks are for a different revision");
    if (verified) state = "integrated-and-verified";
    return {
      id,
      state,
      canonicalSection: !!slide,
      implementation: split ? (modulePresent ? "present" : "missing") : "not-attributable-in-single-file-deck",
      registration: split ? moduleRegistered : (mainRegistered ? "shared-deck-loaded" : "missing"),
      reading: readingMissing ? "required-but-missing" : (slide ? "present-or-not-required" : "unknown"),
      verification: verified ? "verified-at-current-checkpoint" : "unknown-or-stale",
      verificationReasons,
      missing,
    };
  });

  return {
    version: 1,
    checkpoint: {
      lastIntegratedRevision: handoff.lastIntegratedRevision,
      lastPushedRevision: handoff.lastPushedRevision,
      partialSave: handoff.partialSave,
      activeSlide: handoff.activeSlide,
      unfinished: handoff.unfinished,
      checksOwed: handoff.checksOwed,
    },
    checkout: {
      head,
      matchesLastIntegratedRevision: head.toLowerCase() === handoff.lastIntegratedRevision.toLowerCase(),
      workingTreeDirty: dirty,
      integratedRevisionConfirmedPushed: handoff.lastPushedRevision !== null &&
        handoff.lastPushedRevision.toLowerCase() === handoff.lastIntegratedRevision.toLowerCase(),
      localWorkNote: dirty
        ? "Uncommitted changes exist only in this checkout; a fresh checkout cannot see them."
        : handoff.lastPushedRevision === null
          ? "No pushed revision was recorded; remote visibility is unknown."
          : handoff.lastPushedRevision.toLowerCase() === handoff.lastIntegratedRevision.toLowerCase()
            ? "The integrated checkpoint matches the last confirmed pushed revision."
            : "The integrated checkpoint differs from the last confirmed pushed revision; do not assume it is remotely visible.",
    },
    plannedSlides: slideStates,
    unfinished: handoff.unfinished,
    checksOwed: handoff.checksOwed,
    warnings,
  };
}

function optionsFrom(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      help: { type: "boolean", short: "h" },
      handoff: { type: "string" },
      root: { type: "string" },
      deck: { type: "string" },
      slides: { type: "string" },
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
      if (!options.handoff) throw new Error("--handoff FILE is required");
      const cwd = process.cwd();
      const root = resolve(options.root ?? (findLayoutRoot(cwd) || cwd));
      const layout = existsSync(join(root, LAYOUT)) ? loadLayout(root) : null;
      const deck = resolve(root, options.deck ?? layout?.deck ?? "deck");
      const slidesFile = resolve(root, options.slides ?? layout?.slides ?? join(deck, "slides.md"));
      const handoffPath = resolve(root, options.handoff);
      const handoff = JSON.parse(readFileSync(handoffPath, "utf8"));
      const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
      const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: root, encoding: "utf8" }).trim().length > 0;
      const report = reconcileHandoff(handoff, { deck, slidesFile, head, dirty });
      console.log(JSON.stringify(report, null, 2));
    }
  } catch (error) {
    console.error(`cracktro: ${error.message}`);
    process.exitCode = 1;
  }
}
