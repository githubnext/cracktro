import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintDeck } from "../build/lint.js";
import { parseSlides } from "../build/slides.js";
import { checkDossier } from "./check.mjs";
import { buildStarterDossier, main, renderSlideMarkdown, vocabularyCatalog } from "./dossier.mjs";

const CLI = fileURLToPath(new URL("./dossier.mjs", import.meta.url));

test("dossier CLI prints help and canonical vocabulary", () => {
  const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /vocab/);

  const lines = [];
  assert.equal(main(["vocab", "--json"], s => lines.push(s)), 0);
  const parsed = JSON.parse(lines.join("\n"));
  const expected = vocabularyCatalog();
  assert.deepEqual(parsed.dossier.narrativePatterns, expected.dossier.narrativePatterns);
  assert.deepEqual(parsed.slidesMd.fieldOrder[0], "Frozen");
  assert.ok(parsed.slidesMd.fieldOrder.indexOf("Captions") < parsed.slidesMd.fieldOrder.indexOf("Steps"));
});

test("buildStarterDossier emits schema-valid measured, illustrative, and non-visual dossiers", () => {
  for (const opts of [
    { id: "budget-guardrails", status: "measured", visual: true },
    { id: "sandbox-isolation", status: "illustrative", visual: true },
    { id: "plain-concept", status: "illustrative", visual: false },
  ]) {
    const dossier = buildStarterDossier(opts);
    assert.deepEqual(checkDossier(dossier, opts.id), []);
    dossier.review.stage = "slide";
    assert.match(checkDossier(dossier, opts.id, { publish: true }).join(), /spatial decision placeholder/);
  }
  assert.throws(() => buildStarterDossier({ id: "Bad_ID" }), /kebab-case/);
});

test("renderSlideMarkdown produces canonical slides.md sections that pass parseSlides and lintDeck", t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-dossier-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const section = renderSlideMarkdown({
    id: "policy-gate",
    title: "Policy gates quarantine unverified outputs",
    steps: 2,
    illustrative: true,
  });
  const doc = `# Talk\n\n## Safety {#safety}\n\n${section}`;
  const slidesFile = join(root, "slides.md");
  writeFileSync(slidesFile, doc);

  const parsed = parseSlides(doc, slidesFile);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, "policy-gate");
  assert.equal(parsed[0].steps.length, 2);
  assert.equal(parsed[0].illustrative, true);

  // Pair with a matching modular slide; the single-slide band should be the only warning.
  const deckDir = join(root, "deck");
  const modDir = join(deckDir, "deck");
  spawnSync("mkdir", ["-p", modDir]);
  writeFileSync(join(deckDir, "deck.js"), `CracktroDeck.create({ kit: () => ({}) });\n`);
  writeFileSync(join(modDir, "policy-gate.js"), `
CracktroDeck.slide({
  id: "policy-gate",
  scope: true,
  css: \`h2 { color: var(--ac); }\`,
  build: ({ h, stepper }) => {
    const step = stepper(2);
    return {
      group: "safety",
      notes: "What: Policy gates quarantine unverified outputs (illustrative).\\nWhy: Prevents unsafe merges.\\nWhen: Step through both gates.",
      el: h("section", {}, h("h2", {}, "Policy gates"), h("span", { class: "pill" }, "Illustrative")),
      ...step,
    };
  },
});
`);
  const report = lintDeck(deckDir, undefined, { slidesFile });
  assert.deepEqual(report.findings, [{
    rule: "deck/band-size",
    severity: "warning",
    file: join(deckDir, "slides.md"),
    line: 1,
    message: "band safety has 1 slide(s) without a documented arc; check its question, progression and payoff, not its length",
  }]);
});
