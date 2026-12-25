import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readLayout } from "./build/layout.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SKILL = fileURLToPath(new URL("./", import.meta.url));
const setup = ["install", "discover", "layout", "publish", "build", "verify"]
  .map(part => readFileSync(new URL(`./setup-${part}.md`, import.meta.url), "utf8")).join("\n");
const workflow = setup.match(/```yaml\n(name: Publish cracktro to Pages[\s\S]*?)```/)?.[1];
const preparation = setup.match(/- name: Prepare cracktro\n\s+run: \|\n((?: {10}.+\n)+)/)?.[1]
  .replace(/^ {10}/gm, "");

test("slide PR guides agree on inline screenshots and the no-upload fallback", () => {
  for (const path of ["SKILL.md", "update.md", "readme-gallery.md"]) {
    const text = readFileSync(join(SKILL, path), "utf8").replace(/\s+/g, " ");
    assert.match(text, /PR description/i, path);
    assert.match(text, /before (?:and|\/|\|) after/i, path);
    assert.match(text, /unavailable, (?:skip|omit)/i, path);
    assert.doesNotMatch(text, /gh pr comment .*--attach|list local capture paths/i, path);
  }
});

test("generation checks Rig before research and installs a missing copy before Cracktro", () => {
  const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
  const installRig = /if \[ ! -f \.agents\/skills\/rig\/SKILL\.md \]; then\s+gh skill install githubnext\/rig rig --agent universal --pin v0\.1\.13\b/;
  assert.match(read("setup-install.md"), installRig);
  for (const path of ["../../README.md", "README.md", "../cracktro-setup/SKILL.md"]) {
    const beforeCracktro = read(path).split("gh skill install githubnext/cracktro")[0];
    assert.match(beforeCracktro, installRig, path);
  }
  for (const path of ["SKILL.md", "coordinator-card.md"]) {
    assert.match(read(path).split("creative-direction.md")[0], /setup-install\.md#rig-for-child-sessions/, path);
  }
});

test("Rig preflight prepares isolated ESM programs and publishes no path on typecheck failure", t => {
  const dir = mkdtempSync(join(tmpdir(), "rig setup "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const rig = join(dir, ".agents/skills/rig");
  const modules = join(rig, "node_modules");
  for (const path of ["eslint", "node_modules/@types/node", "node_modules/@microsoft/copilot-sdk", "node_modules/typescript/bin"]) {
    mkdirSync(join(rig, path), { recursive: true });
  }
  const run = () => spawnSync(process.execPath, [join(SKILL, "rig/setup.mjs")], {
    cwd: dir, encoding: "utf8", env: { ...process.env, TMPDIR: dir, TEMP: dir, TMP: dir },
  });
  writeFileSync(join(rig, "SKILL.md"), "");
  writeFileSync(join(rig, "package.json"), '{"type":"module","main":"rig.ts"}');
  writeFileSync(join(rig, "rig.ts"), `
    export const defineTool = (name, options) => ({ name, ...options });
    export const s = { object: fields => fields, enum: (...values) => values, optional: field => field, nonEmptyString: "string" };
  `);
  writeFileSync(join(rig, "eslint/lint.js"), "");
  writeFileSync(join(modules, "@types/node/package.json"), "{}");
  writeFileSync(join(modules, "@microsoft/copilot-sdk/package.json"), '{"type":"module","main":"index.js"}');
  writeFileSync(join(modules, "@microsoft/copilot-sdk/index.js"),
    "export class CopilotClient { createSession(options) { return options; } }");
  writeFileSync(join(rig, "run.mjs"), `
    import { CopilotClient } from "@microsoft/copilot-sdk";
    const options = new CopilotClient().createSession({
      model: "same-model", inference: { providers: ["local"] },
      tools: { definitions: [{ name: "read_cracktro_guide", handler: () => "fake" }] },
      permissions: { onRequest: () => ({ kind: "approved" }) }
    });
    console.log(JSON.stringify({ ...options, permissions: options.permissions.onRequest() }));
  `);
  const compiler = join(modules, "typescript/bin/tsc");
  assert.match(run().stderr, /Missing .*typescript/);
  writeFileSync(compiler, "process.exit(1)");
  const failed = run();
  assert.notEqual(failed.status, 0);
  assert.equal(failed.stdout, "");
  assert.deepEqual(readdirSync(dir), [".agents"]);
  writeFileSync(compiler, "");
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const work = result.stdout.trim();
  assert.equal(JSON.parse(readFileSync(join(work, "package.json"))).type, "module");
  assert.equal(JSON.parse(readFileSync(join(work, "tsconfig.json"))).compilerOptions.module, "NodeNext");
  for (const path of ["node_modules/rig/rig.ts", "node_modules/@types/node/package.json",
    "rig/paper.ts", "rig/paper-packet.mjs", "paper/dump.md",
    "rig/branding.ts", "default-deck-theme.md",
    "rig/pitches.ts", "rig/synthesis.ts", "rig/story-schema.ts", "rig/routes.mjs", "rig/models.mjs", "rig/packets.mjs", "story/model-routing.mjs"]) {
    assert.ok(existsSync(join(work, path)), path);
  }
  writeFileSync(join(work, "env.sh"), "export CRACKTRO_RIG_STORY_PITCHER=first,second\n");
  writeFileSync(join(work, "private.md"), "private-scratch-only");
  const routed = execFileSync(process.execPath, ["--input-type=module", "-e", `
    import { route } from "./rig/routes.mjs";
    import assert from "node:assert/strict";
    assert.throws(() => route("Editor"), /No configured model/);
    console.log(route("Story pitcher", 1).model);
  `], { cwd: work, encoding: "utf8" });
  assert.equal(routed.trim(), "second");
  for (const [program, reasoningEffort] of [["ready", "low"], ["review", "high"]]) {
    const output = spawnSync(process.execPath,
      ["--import", "./readonly.mjs", "node_modules/rig/run.mjs", `rig/${program}.ts`], { cwd: work, encoding: "utf8" });
    assert.equal(output.status, 0, output.stderr);
    if (program === "review") {
      const { elapsedMs, ...stage } = JSON.parse(output.stderr.replace(/^Rig stage: /, ""));
      assert.ok(Number.isInteger(elapsedMs) && elapsedMs >= 0);
      assert.deepEqual(stage, { stage: "review", exitCode: 0, targetEffort: "high", sessionAttempts: { "same-model": 1 } });
    } else assert.equal(output.stderr, "");
    assert.deepEqual(JSON.parse(output.stdout), {
      model: "same-model", inference: { providers: ["local"], reasoningEffort },
      tools: { availableTools: [], excludedTools: ["builtin:*", "mcp:*", "custom:*"] },
      permissions: { kind: "denied-by-rules" },
    });
  }
  writeFileSync(join(work, "check-reader.mjs"), `
    import assert from "node:assert/strict";
    import { CopilotClient } from "@microsoft/copilot-sdk";
    import { guidance } from "./rig/guidance.ts";
    const { systemMessage, tools: definitions } = guidance("design");
    assert.match(systemMessage, /Metaphor through mechanics/);
    assert.match(guidance("paper").systemMessage, /Read selectively/);
    assert.match(guidance("branding").systemMessage, /Ship branded/);
    assert.match(guidance("pitches").systemMessage, /Discover the story/);
    assert.match(guidance("review").systemMessage, /Legible boxes/);
    const session = new CopilotClient().createSession({
      systemMessage, tools: { definitions: [{ name: "other" }, ...definitions] }
    });
    assert.equal(session.permissions.onRequest().kind, "denied-by-rules");
    if (process.argv[2] === "rig/ready.ts") {
      assert.deepEqual(session.tools.availableTools, []);
      assert.equal(session.tools.definitions, undefined);
    } else {
      assert.deepEqual(session.tools.availableTools, ["custom:read_cracktro_guide", "custom:list_cracktro_keywords"]);
      const [reader, keywords] = session.tools.definitions;
      const index = keywords.handler({});
      assert.match(index, /^SKILL\\.md: Cracktro, talk deck,/m);
      assert.match(index, /^agents\\/cracktro-review\\.agent\\.md: cracktro-review,/m);
      assert.doesNotMatch(index, /private\\.md|^#|^starter\\/slides\\//m);
      assert.equal(keywords.handler({ filter: "STORY-CRAFT.MD" }), index.split("\\n").find(row => row.startsWith("story-craft.md:")));
      assert.match(keywords.handler({ filter: "VISUAL GRADING" }), /cracktro-review\\.agent\\.md:/);
      assert.equal(keywords.handler({ filter: "private-scratch-only" }), "No matching guide keywords.");
      for (const stage of ["paper", "branding", "pitches", "synthesis", "draft", "design", "challenge", "review", "repair"]) {
        const prompt = guidance(stage).systemMessage;
        const example = prompt.match(/\\{"grep":"[^"]+"\\}/)?.[0];
        assert.ok(example, stage);
        assert.match(reader.handler(JSON.parse(example)), /\\.md:\\d+:/, stage);
      }
      assert.match(reader.handler({ topic: "interaction" }), /Match the action to the question/);
      assert.throws(() => reader.handler({ topic: "../env.sh" }), /Unknown Cracktro topic/);
      assert.match(reader.handler({ grep: "COLOR CONTRAST" }), /a11y\\.md:\\d+: .*color contrast/);
      assert.match(reader.handler({ grep: "verify\\/ci.mjs --serve" }), /verify\\/smoke\\.md:\\d+:/);
      assert.match(reader.handler({ grep: "slide" }), /More matches/);
      assert.match(reader.handler({ grep: "private-scratch-only" }), /^No matching/);
      assert.match(reader.handler({ grep: "^.*$" }), /^No matching/);
      assert.throws(() => reader.handler({ grep: " " }), /search phrase/);
      assert.throws(() => reader.handler({ topic: "copy", grep: "copy" }), /exactly one/);
    }
  `);
  for (const program of ["ready", "design"]) {
    const check = spawnSync(process.execPath, ["--import", "./readonly.mjs", "check-reader.mjs", `rig/${program}.ts`], { cwd: work, encoding: "utf8" });
    assert.equal(check.status, 0, check.stderr);
    if (program === "design") {
      assert.match(check.stderr, /Rig guide: interaction/);
      assert.match(check.stderr, /Rig guide: grep/);
      assert.match(check.stderr, /Rig guide: keywords/);
      assert.doesNotMatch(check.stderr, /private-scratch-only|COLOR CONTRAST|VISUAL GRADING/);
    }
  }
});

test("documented skill installs close stdin in agent shells", () => {
  for (const path of [
    "../../README.md", "README.md", "../cracktro-setup/SKILL.md",
    "starter/README.md", "setup-install.md", "setup-layout.md", "setup-publish.md", "setup-build.md", "update.md", "staleness/slide-freshness.md",
  ]) {
    const text = readFileSync(new URL(path, import.meta.url), "utf8").replace(/\\\r?\n\s*/g, " ");
    const commands = text.split("\n").filter(line => /^\s*(?:run:\s*)?gh skill install /.test(line));
    assert.ok(commands.length > 0, `${path}: install examples exist`);
    for (const command of commands) assert.match(command, /<\/dev\/null\s*$/, `${path}: ${command}`);
  }
});

test("browser preflight is reusable, launch-validated and portable across isolated children", () => {
  const verify = readFileSync(join(SKILL, "setup-verify.md"), "utf8");
  const handoff = readFileSync(join(SKILL, "child-sessions-handoff.md"), "utf8").replace(/\s+/g, " ");
  const brief = readFileSync(join(SKILL, "child-sessions-roles.md"), "utf8");
  for (const text of [verify, handoff, brief]) {
    assert.match(text, /preflight\.mjs/);
  }
  assert.match(verify, /once on the host/);
  assert.match(verify, /Each child reruns the preflight once|each isolated child should run the same preflight once/);
  assert.match(verify, /never install|It never installs packages/);
  assert.match(verify, /never a sibling worktree/);
  assert.match(handoff, /Do not carry the parent's absolute `node_modules`/);
  assert.match(handoff, /No sibling dependencies|Never use sibling dependencies/);
  assert.match(brief, /Browser capability record/);
});

test("common skill guidance covers commit identity and early delegation", () => {
  const skill = readFileSync(new URL("./SKILL.md", import.meta.url), "utf8");
  assert.match(skill, /even in a single session, check `git config user\.name`\s+and `git config user\.email`/);
  assert.match(skill, /never borrow another author's identity from Git history/);
  assert.match(skill, /authenticated account is the intended author/);
  assert.match(skill, /Delegate research, graph\/layout precomputation and verification early/);
  assert.match(skill, /do not wait for compaction/);
});

test("setup mines and persists audience context in the documented layout", () => {
  const discovery = setup.match(/### Mine the audience\n([\s\S]*?)\n## 5\./)?.[1];
  assert.ok(discovery, "discover the audience before writing the layout");
  assert.match(discovery, /`audience` is missing, blank or still an example, mine it from the consuming repository/);
  assert.match(discovery, /even when `\.github\/cracktro\.md` already exists/);
  assert.match(discovery, /Do this without waiting for a user\s+answer/);
  assert.match(discovery, /README, docs landing page, tutorials, examples and CONTRIBUTING/);
  assert.match(discovery, /Separate evidence from assumptions/);
  assert.match(discovery, /explicit audience takes precedence/);
  assert.match(discovery, /Backfill the existing layout before\s+authoring or remaking slides; leave other layout settings alone/);
  const template = setup.match(/```markdown\n(---\n[\s\S]*?)```/)?.[1];
  assert.ok(template, "provide a layout template");
  const layout = readLayout(template);
  assert.match(layout.audience, /new to this project/);
  assert.match(layout.audience, /tone; conceptual overview with optional code detail/);
  assert.match(template, /^## Audience\n/m);
  assert.match(template, /evidence: repository path:line/);
});

test("all seven creative walkthroughs fit the host layout and hand off a complete storyboard", () => {
  const template = setup.match(/```markdown\n(---\n[\s\S]*?)```/)[1];
  const handoff = readFileSync(join(SKILL, "creative-direction.md"), "utf8").split("## Hand off to production\n")[1];
  const examples = readFileSync(join(SKILL, "creative-examples.md"), "utf8");
  const skins = readFileSync(join(SKILL, "theme-skins.md"), "utf8");
  const cases = [...examples.matchAll(/^### (.+)\n[\s\S]*?```markdown\n([\s\S]*?)```/gm)];
  assert.equal(new Set(cases.map(([, name]) => name)).size, 7);
  const section = /^## Audience\n[\s\S]*?(?=^## Skill$)/m;
  const fields = ["Brief", "Story", "Skin", "Cracktro-ness", "References", "Confirmed", "Inferred", "Acceptance", "Production"];
  const labels = text => [...text.matchAll(/^- ([A-Z][\w-]+): /gm)].map(m => m[1]);
  assert.deepEqual(labels(template.match(section)[0]), fields);
  assert.ok(handoff.replace(/\s+/g, " ").includes(fields.map(key => `\`${key}\``).join(", ")),
    "hand-off checklist must enumerate the layout labels in order");
  for (const [, name, body] of cases) {
    const audience = body.match(/^## Audience\n(.+)/)?.[1];
    assert.ok(audience, name);
    const host = template.replace(/^audience: .*$/m, `audience: "${audience}"`);
    const layout = host.replace(section, body);
    assert.deepEqual(readLayout(layout), { ...readLayout(template), audience }, name);
    assert.match(layout, /^## Creative direction\n/m, name);
    assert.deepEqual(labels(body), fields, `${name}: each decision field exactly once in template order`);
    for (const key of fields) assert.match(body, new RegExp(`^- ${key}: [^<\\s].+`, "m"), `${name}: ${key}`);
    const skin = body.match(/^- Skin: (\S+),/m)?.[1];
    assert.ok(skins.includes(`| \`${skin}\` |`), `${name}: unknown skin ${skin}`);
    const bands = body.split("Bands / storyboard:\n")[1].split("\n\n")[0].split("\n");
    const panels = bands.flatMap(band => {
      assert.match(band, /^- [^:]+: .*P\d+.*→.+/, name);
      return [...band.matchAll(/\bP(\d+)\b/g)].map(m => Number(m[1]));
    });
    assert.deepEqual(panels, panels.map((_, i) => i + 1), name);
    assert.match(body, new RegExp(`^- References: .*P1–P${panels.length}\\b`, "m"), name);
    if (body.includes("200 slides")) assert.ok(panels.length >= 12 && panels.length <= 20, name);
    assert.doesNotMatch(body, /(?:wait for|pending) (?:operator|approval|feedback)/i, name);
  }
});

test("audience guidance reaches authoring, child handoffs and review", () => {
  for (const path of [
    "SKILL.md", "default-deck.md", "child-sessions-roles.md", "storytelling.md",
    "story-review.md", "story-rank.md", "speaker-notes.md", "tts/personas.md", "update.md",
  ]) {
    const text = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(text, /audience.*summary|`audience`.*Audience section/, `${path}: use the layout audience`);
  }
  const skill = readFileSync(new URL("./SKILL.md", import.meta.url), "utf8");
  assert.match(skill, /Simplify the explanation, never the truth/);
  const children = readFileSync(new URL("./child-sessions-roles.md", import.meta.url), "utf8");
  assert.match(children, /## Context\nAudience:/, "include audience in the inline child brief");
  const rank = readFileSync(new URL("./story-rank.md", import.meta.url), "utf8");
  assert.match(rank, /audience changes, run `signals --fresh`/, "do not reuse ranks for a different audience");
});

test("Rig coordination continues past synthesis through per-slide production and review", () => {
  const card = readFileSync(join(SKILL, "coordinator-card.md"), "utf8");
  assert.match(card, /Keep `RIG_WORK` through final handoff/);
  assert.match(card, /draft\.ts[\s\S]*One producer per slide[\s\S]*Serial merges[\s\S]*review\.ts[\s\S]*repair\.ts/);
  const install = readFileSync(join(SKILL, "setup-install.md"), "utf8");
  assert.match(install, /Keep scratch through final handoff/);
});

test("minimal generation preserves audio and routes directly from theme to shell", () => {
  const read = file => readFileSync(join(SKILL, file), "utf8").replace(/\s+/g, " ");
  for (const path of ["SKILL.md", "coordinator-card.md", "default-deck-synth.md", "soundtrack.md"]) {
    assert.match(read(path), /--minimal`.{0,60}(?:audio|soundtrack).{0,35}unchanged/, path);
  }
  assert.match(read("default-deck.md"), /`--minimal`, skip this role/);
  assert.match(read("child-sessions-roles.md"), /Theme designer\] --> H\[Shell builder\]/);
});

test("deck workflows dispatch four independent producers but integrate serially", () => {
  for (const path of ["SKILL.md", "coordinator-card.md", "default-deck.md", "story-rank.md", "update.md"]) {
    const guide = readFileSync(join(SKILL, path), "utf8").replace(/\s+/g, " ");
    assert.match(guide, /up to four [^.]*in parallel.{0,150}--port 0/i, path);
  }
  const children = ["coordinate", "roles"].map(part => readFileSync(join(SKILL, `child-sessions-${part}.md`), "utf8")).join("\n");
  assert.match(children, /up to four independent slide producers in parallel, including their browser checks/);
  assert.match(children, /same committed deck SHA/);
  assert.match(children, /Merge finished producers \*\*one at a time\*\* in planned order/);
  assert.match(children, /Before the next batch, commit regenerated captions, archive integrated producers and refresh\s+source ranges, neighbours/);
  assert.match(children.replace(/\s+/g, " "), /keep four producers drafting .* queue only their `verify\/slide\.mjs` runs; never fall back to one producer at a time/);
  assert.match(children.replace(/\s+/g, " "), /Never run `story\/check\.mjs`, `verify\/\*`, rank extraction or captures yourself/);
});

test("slide migrations always run in per-slide child sessions, never in the coordinator", () => {
  const read = file => readFileSync(join(SKILL, file), "utf8").replace(/\s+/g, " ");
  const update = read("update.md");
  assert.match(update, /\*\*Slide migration is child-session work, always\*\*/);
  assert.match(update, /one Slide producer child per affected slide\*\* with a `Migration` brief/);
  assert.doesNotMatch(update, /apply migration by hand/);
  assert.match(read("coordinator-card.md"), /§§1–8 in order; migrations in children/);
  assert.match(read("SKILL.md"), /never produces or migrates slides inline/);
  assert.match(read("child-sessions-roles.md"), /\*\*Slide migration\*\* \(`update\.md` §6\.1\)/);
  assert.match(read("remake-card.md"), /`Migration`: same, for its rows plus their verify steps/);
});

test("rechecks reuse the reviewer and near misses get a targeted fix instead of a remake", () => {
  const read = file => readFileSync(join(SKILL, file), "utf8").replace(/\s+/g, " ");
  const review = read("child-sessions-review.md");
  assert.match(review, /"Fresh" means independent of the producer, not new per recheck/);
  assert.match(review, /never grade the same slides again in a separate pass/);
  const remake = read("story-rank-remake.md");
  assert.match(remake, /### Near misses: targeted fix, not a remake/);
  assert.match(remake, /\*\*75 to below 80\*\*.*keeps the selected concept.*skips concept exploration/);
  assert.match(remake, /Still below 80 after one targeted fix.*full remake.*The 85 target is not a hard gate/);
  assert.match(read("remake-card.md"), /`Targeted fix` brief: apply only its fix, keep the concept, skip step 4, rerun every check/);
  assert.match(read("coordinator-card.md"), /`story-rank-remake\.md` §Near misses/);
  const flow = read("child-sessions-roles.md");
  assert.match(flow, /N2 -->\|"below 75, or 75 to below 80 not eligible"\| P/, "ineligible near misses fall back to a remake");
  assert.match(flow, /N2 -->\|"75 to below 80, fix names at most two criteria, no prior targeted fix"\| T\[Targeted fix\]/);
});

test("both the inline kickoff and the producer's only preload require worker-local previews", () => {
  const brief = readFileSync(join(SKILL, "child-sessions-roles.md"), "utf8").split("## Brief template")[1].split("## Pipeline")[0];
  const card = readFileSync(join(SKILL, "remake-card.md"), "utf8");
  for (const text of [brief, card]) {
    assert.match(text, /distinct port per slide/i);
    assert.match(text, /omit the URL/i);
    assert.match(text, /serve\.mjs"? --port 0.*printed URL/s);
  }
  assert.match(card, /EADDRINUSE.*--port 0.*stop only your server/s);
});

test("isolated kickoffs require an exact startup preflight and fail closed", () => {
  const read = file => readFileSync(join(SKILL, file), "utf8").replace(/\s+/g, " ");
  const roles = read("child-sessions-roles.md");
  const handoff = read("child-sessions-handoff.md");
  const coordinator = read("child-sessions-coordinate.md");
  assert.match(roles, /expected full SHA/);
  assert.match(handoff, /story\/preflight\.mjs/);
  assert.match(handoff, /dirty.*missing.*diverged/s);
  assert.match(handoff, /never reset, stash or switch/);
  assert.match(handoff, /fresh isolated child only/);
  assert.match(handoff, /merge --ff-only/);
  assert.match(coordinator, /full expected integrated deck SHA/);
  assert.match(coordinator, /no shared checkout may be updated/);
});

test("the router table sends analysis-only GitHub and CAO mining past deck setup", () => {
  const router = new URL("./SKILL.md", import.meta.url);
  const skill = readFileSync(router, "utf8");
  for (const guide of ["github-usage-mining.md", "cao-mining.md"]) {
    const row = skill.split("\n").find(line => line.startsWith(`| \`${guide}\` |`));
    assert.ok(row, `list ${guide} in the reference table`);
    assert.match(row, /Analysis-only reports skip deck layout/);
    assert.ok(existsSync(new URL(guide, router)), `ship ${guide} with the skill`);
  }
});

test("layout release is shared by on-demand and CI installs", () => {
  assert.match(setup, /^release: vMAJOR\.MINOR\.PATCH$/m);
  assert.match(setup, /gh skill install githubnext\/cracktro skills\/cracktro@<release> --agent universal --force/);
  assert.match(setup, /CI pins the same `release`/);
  assert.match(setup, /cracktro-setup` skill; it installs `release`/);
});

test("Pages workflow uses slim runners for preparation and deployment", () => {
  assert.ok(workflow, "setup must provide a Pages workflow");
  for (const job of ["prepare-cracktro", "deploy"]) {
    const body = workflow.match(new RegExp(`^  ${job}:\\n([\\s\\S]*?)(?=^  [\\w-]+:|$(?![\\s\\S]))`, "m"))?.[1];
    assert.ok(body, `workflow includes ${job}`);
    assert.match(body, /^    runs-on: ubuntu-slim$/m);
  }
});

test("Pages preparation installs the pinned skill before using it", () => {
  assert.ok(workflow);
  const install = workflow.match(/- name: Install pinned Cracktro skill\n([\s\S]*?)(?=      - name: Prepare cracktro)/)?.[1];
  assert.ok(install, "install the skill before preparing the deck");
  assert.match(install, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(install, /gh skill install githubnext\/cracktro skills\/cracktro@v(?:X\.Y\.Z|\d+\.\d+\.\d+) \\\n\s+--agent universal --scope project --force/);
  assert.doesNotMatch(install, /--pin|@[a-f0-9]{40}/, "pin the immutable layout release tag");
  assert.doesNotMatch(install, /@v0\.1\.0(?:\s|$)/, "v0.1.0 does not support --validate-sources");
});

test("Pages preparation delegates source validation to scaffold before creating files", () => {
  assert.ok(preparation);
  const validation = preparation.indexOf("scaffold.mjs --validate-sources");
  const scaffold = preparation.indexOf("scaffold.mjs\n", validation);
  assert.ok(validation >= 0, "preflight source validation uses scaffold.mjs");
  assert.ok(scaffold > validation, "validate existing sources before scaffold can create missing files");
  assert.doesNotMatch(preparation, /for file in|find website\/static\/cracktro -type l/);
});

test("Pages publishing transfers the prepared artifact and limits deployment permissions", () => {
  assert.ok(workflow);
  const body = job => workflow.match(new RegExp(`^  ${job}:\\n([\\s\\S]*?)(?=^  [\\w-]+:|$(?![\\s\\S]))`, "m"))?.[1];
  const prepare = body("prepare-cracktro");
  const deploy = body("deploy");
  assert.ok(prepare && deploy);
  assert.equal(body("upload"), undefined, "preparation uploads the Pages artifact directly");
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.match(prepare, /permissions:\n      contents: read/);
  assert.match(prepare, /persist-credentials: false/);
  assert.doesNotMatch(prepare, /(?:pages|id-token|contents): write/);
  assert.match(prepare, /actions\/upload-pages-artifact@[\da-f]{40}[^\n]*\n        with:\n          path: _cracktro-site/);
  assert.doesNotMatch(workflow, /actions\/(?:upload|download)-artifact@/);
  assert.match(deploy, /needs: prepare-cracktro/);
  assert.match(deploy, /permissions:\n      pages: write[^\n]*\n      id-token: write/);
});

test("existing Pages publishers merge an intermediate artifact, not a second Pages artifact", () => {
  const existing = setup.match(/### Existing publisher: extend it\n([\s\S]*?)\n### No publisher/)?.[1];
  assert.ok(existing);
  assert.match(existing, /actions\/upload-artifact@[\da-f]{40}[^\n]*\n  with:\n    name: cracktro-static\n    path: _cracktro-site/);
  assert.match(existing, /actions\/download-artifact@[\da-f]{40}[^\n]*\n  with:\n    name: cracktro-static/);
  assert.doesNotMatch(existing, /uses: actions\/upload-pages-artifact@/);
});

test("Pages publishing runs for relevant default-branch changes", () => {
  assert.ok(workflow);
  assert.match(workflow, /push:\n    branches: \[main\][^\n]*\n    paths:/);
  for (const path of [".github/cracktro.md", ".github/workflows/cracktro-pages.yml", "website/static/cracktro/**"]) {
    assert.ok(workflow.includes(`- '${path}'`), `push filter includes ${path}`);
  }
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /if: github\.ref == 'refs\/heads\/main'/);
  assert.doesNotMatch(workflow, /pull_request_target:/);
});

test("Pages preparation refuses a pre-existing staging directory", t => {
  assert.ok(preparation);
  const dir = mkdtempSync(join(ROOT, ".cracktro-pages-staging-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const deck = join(dir, "website/static/cracktro");
  mkdirSync(deck, { recursive: true });
  for (const file of ["index.html", "deck.js", "slides.md"]) writeFileSync(join(deck, file), "source");
  mkdirSync(join(dir, "_cracktro-site"));
  writeFileSync(join(dir, "_cracktro-site/unrelated.txt"), "not part of the deck");
  const result = spawnSync("sh", ["-eu", "-c", preparation], { cwd: dir, encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /Cracktro staging path already exists/);
  assert.deepEqual(readdirSync(join(dir, "_cracktro-site")), ["unrelated.txt"]);
});

for (const layout of [
  { name: "host static folder", serve: "website/static", deck: "website/static/cracktro", slides: "website/static/cracktro/slides.md" },
  { name: "standalone with external slides", serve: ".", deck: "cracktro", slides: ".github/cracktro/slides.md" },
]) {
  test(`Pages setup preparation stages a refreshed deck: ${layout.name}`, t => {
    assert.ok(preparation, "setup must provide executable preparation commands");
    const root = mkdtempSync(join(ROOT, ".cracktro-pages-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    execFileSync("git", ["init", "--quiet", root]);
    const installed = join(root, ".agents/skills/cracktro");
    mkdirSync(join(installed, "refresh"), { recursive: true });
    mkdirSync(join(root, ".github"), { recursive: true });
    for (const path of ["scaffold.mjs", "release.mjs", "debug.mjs", "is-main.mjs", "build", "engine", "starter", "refresh/repo.mjs"]) {
      cpSync(join(SKILL, path), join(installed, path), {
        recursive: true,
        filter: source => source !== join(SKILL, "build/fixtures"),
      });
    }
    const url = "https://example.github.io/project/cracktro/";
    writeFileSync(join(root, ".github/cracktro.md"),
      `---\ndeck: ${layout.deck}\nslides: ${layout.slides}\nserve: ${layout.serve}\nurl: ${url}\n---\n`);
    execFileSync("node", [join(SKILL, "scaffold.mjs"), "--minimal", "--title", "An authored talk"], { cwd: root });
    const deck = join(root, layout.deck);
    const authored = readFileSync(join(deck, "deck.js"), "utf8") + "\n// Author's customization.\n";
    writeFileSync(join(deck, "deck.js"), authored);
    writeFileSync(join(deck, "runtime.js"), "// Outdated engine.\n");
    writeFileSync(join(deck, "captions.js"), "// Stale captions.\n");
    const sourceIndex = readFileSync(join(deck, "index.html"), "utf8");

    const commands = preparation.replaceAll("website/static/cracktro/slides.md", layout.slides)
      .replaceAll("website/static/cracktro", layout.deck);
    execFileSync("sh", ["-eu", "-c", commands],
      { cwd: root, encoding: "utf8", env: { ...process.env, REPO: "example/project" } });

    const output = join(root, "_cracktro-site");
    const published = join(output, "cracktro");
    assert.deepEqual(readdirSync(output), ["cracktro"], "do not publish repository or skill files");
    assert.equal(readFileSync(join(published, "deck.js"), "utf8"), authored);
    assert.equal(readFileSync(join(published, "runtime.js"), "utf8"), readFileSync(join(SKILL, "engine/runtime.js"), "utf8"));
    assert.doesNotMatch(readFileSync(join(published, "captions.js"), "utf8"), /Stale captions/);
    const html = readFileSync(join(published, "index.html"), "utf8");
    const metadata = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(metadata.url, url);
    assert.ok(metadata.hasPart.length > 0, "published metadata includes the slide inventory");
    for (const [, asset] of html.matchAll(/<script defer src="\.\/([^"]+)"/g)) {
      assert.ok(existsSync(join(published, asset)), `published script exists: ${asset}`);
    }
    assert.equal(readFileSync(join(deck, "index.html"), "utf8"), sourceIndex, "metadata enhancement does not rewrite source HTML");
    assert.equal(readFileSync(join(deck, "deck.js"), "utf8"), authored, "refresh preserves authored talk content");
  });
}
