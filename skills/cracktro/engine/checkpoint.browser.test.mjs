import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { writePlacement } from "../build/placement.js";
import { stageDeck } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("deck-wide checkpoint: topology-independent questions, practice, reading, export and live quiz", async t => {
  let chromium;
  try { chromium = await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const root = mkdtempSync(join(tmpdir(), "cracktro-checkpoint-")), dir = join(root, "talk");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".github"));
  const layout = mode => writeFileSync(join(root, ".github/cracktro.md"),
    `---\ndeck: talk\nurl: https://example.org/talk/\nontology: on\ncheckpoints: ${mode}\n---\n`);
  layout("on");
  const scaffold = (...args) => execFileSync(process.execPath, [fileURLToPath(new URL("../scaffold.mjs", import.meta.url)),
    "--root", root, ...args], { stdio: "pipe" });
  scaffold("--minimal", "--title", "Concepts");
  const ok = { reviewed: true, publish: true };
  writeFileSync(join(root, ".github/cracktro-ontology.json"), JSON.stringify({ ...ok, version: 1, nodes: [
    { ...ok, id: "idea", label: "Main idea", type: "Theory", summary: "The single claim the talk defends.", slides: ["first-idea"] },
    { ...ok, id: "case", label: "Concrete case", type: "Example", slides: ["first-idea"] },
    { ...ok, id: "step", label: "Next step", type: "Action" },
  ], edges: [{ ...ok, source: "idea", target: "case", type: "is shown by" }, { ...ok, source: "case", target: "step", type: "leads to" }] }));
  const { stagedDeck: output, html } = await stageDeck({ root, dir, slidesFile: join(dir, "slides.md"), stageDir: "preview" });
  writeFileSync(join(output, "reordered.html"), writePlacement(html, {
    bands: ["story", "title"],
    slides: [["next-step", { group: "story", parent: "first-idea" }]],
  }));
  const { server, url } = await startPreview({ dir: output, serve: output, port: 0 });
  t.after(() => server.close());
  const browser = await launchBrowser(chromium);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce", colorScheme: "dark" });
  page.setDefaultTimeout(6000);
  const errors = [], requests = [];
  let blockCheckpoint = false;
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const address = route.request().url();
    requests.push(address);
    return address.startsWith(url) && !(blockCheckpoint && address.endsWith("/checkpoint.js")) ? route.continue() : route.abort();
  });
  const engine = () => requests.some(path => path.endsWith("/checkpoint.js"));

  await page.goto(`${url}#title`);
  await page.locator(".active").first().waitFor();
  assert.equal(engine(), false, "the engine loads only on a checkpoint");
  const slideIds = () => page.evaluate(() => CracktroDeck.deck().list().map(s => s.id));
  assert.deepEqual(await slideIds(), ["title", "your-story", "first-idea", "next-step", "checkpoint", "ontology"]);
  const worksheet = () => page.evaluate(() => CracktroDeck.deck().capture("checkpoint", { image: false }));

  await page.goto(`${url}reordered.html#checkpoint`);
  const checkpoint = page.getByRole("group", { name: "Checkpoint: Deck review" });
  await checkpoint.waitFor();
  assert.deepEqual(await slideIds(), ["your-story", "first-idea", "next-step", "title", "checkpoint", "ontology"]);
  assert.equal(await page.evaluate(() => CracktroDeck.deck().list().find(s => s.id === "next-step").parent), "first-idea");
  const reordered = await worksheet();
  assert.match(reordered.text, /Concrete case.*Next step/);
  await page.goto(`${url}#next-step`);
  await page.keyboard.press("Alt+ArrowRight");
  await page.waitForURL("**#checkpoint");
  await checkpoint.waitFor();
  assert.equal((await worksheet()).text, reordered.text);
  const status = checkpoint.locator(".ck-status");
  const feedback = checkpoint.locator(".ck-feedback");
  const promptMark = checkpoint.locator(".ck-q svg.ck-icon");
  const iconPath = () => promptMark.locator("path").first().getAttribute("d");
  const firstIcon = await iconPath();
  assert.ok(firstIcon);
  assert.equal(await promptMark.getAttribute("aria-hidden"), "true");
  assert.equal(await promptMark.getAttribute("focusable"), "false");
  const optionIcons = () => checkpoint.locator(".ck-options button").evaluateAll(buttons => buttons.map(button =>
    [...button.querySelectorAll("svg")].map(svg => [svg.getAttribute("aria-hidden"), svg.getAttribute("focusable"), svg.querySelector("path")?.getAttribute("d")])));
  async function distinctOptionIcons(promptPath) {
    const groups = await optionIcons();
    assert.ok(groups.length >= 2);
    const marks = groups.map(icons => {
      assert.equal(icons.length, 1, "each answer button has exactly one icon");
      const [[hidden, focusable, path]] = icons;
      assert.deepEqual([hidden, focusable], ["true", "false"]);
      assert.ok(path);
      return path;
    });
    assert.equal(new Set([promptPath, ...marks]).size, marks.length + 1);
    return groups;
  }
  const firstOptions = await distinctOptionIcons(firstIcon);
  assert.equal(await status.textContent(), "Question 1 of 3 · Score 0 · Streak 0");
  assert.equal(await checkpoint.locator(".ck-q").textContent(), "Main idea is shown by …?");
  assert.ok(requests.includes(`${url}checkpoint.js`));
  // The review keeps the deck's type and its own theme accent, not a band's card.
  const look = await checkpoint.evaluate(ck => {
    const section = ck.closest(".cr-checkpoint"), probe = document.createElement("i");
    probe.style.cssText = "font-family:var(--sans);color:var(--ck-ac)";
    section.append(probe);
    const want = getComputedStyle(probe), got = getComputedStyle(ck), accent = section.style.getPropertyValue("--ck-ac");
    const result = { backdrop: got.backgroundColor, font: got.fontFamily === want.fontFamily,
      kicker: getComputedStyle(ck.querySelector(".ck-kicker")).color === want.color,
      accent: accent !== "" };
    probe.remove();
    return result;
  });
  assert.deepEqual(look, { backdrop: "rgba(0, 0, 0, 0)", font: true, kicker: true, accent: true });

  await checkpoint.getByRole("button", { name: "Main idea", exact: true }).click();
  assert.deepEqual(await optionIcons(), firstOptions, "feedback keeps the answer icons");
  assert.equal(await feedback.textContent(), "Not quite. Main idea is shown by Concrete case.");
  assert.equal(await status.textContent(), "Question 1 of 4 · Score 0 · Streak 0");
  const review = checkpoint.locator(".ck-review");
  await review.getByRole("link", { name: "One clear idea" }).waitFor();
  await review.getByRole("link", { name: "Open in Ontology" }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Next question");

  await page.keyboard.press("Enter");
  await status.getByText("Question 2 of 4", { exact: false }).waitFor();
  const secondIcon = await iconPath();
  assert.notEqual(secondIcon, firstIcon);
  await distinctOptionIcons(secondIcon);
  await checkpoint.getByRole("button", { name: "leads to", exact: true }).click();
  assert.equal(await iconPath(), secondIcon, "filling the blank retains the prompt icon");
  assert.equal(await feedback.textContent(), "Correct. Concrete case leads to Next step.");
  await page.keyboard.press("Enter");
  await status.getByText("Question 3 of 4", { exact: false }).waitFor();
  await checkpoint.getByRole("button", { name: "Main idea", exact: true }).click();
  assert.equal(await feedback.textContent(), "Correct. Main idea: The single claim the talk defends.");
  await page.keyboard.press("Enter");
  await status.getByText("Question 4 of 4", { exact: false }).waitFor();
  assert.equal(await iconPath(), firstIcon, "a missed question keeps its icon when it comes back");
  assert.deepEqual(await optionIcons(), firstOptions, "a missed question keeps its answer icons on retry");
  await checkpoint.getByRole("button", { name: "Concrete case", exact: true }).click();
  await checkpoint.getByRole("button", { name: "See result" }).waitFor();
  await page.keyboard.press("Enter");
  await checkpoint.getByText("2 of 3 on the first try").waitFor();
  assert.equal(await status.textContent(), "Done · Score 2 of 3");

  await checkpoint.getByRole("button", { name: "Play again" }).click();
  assert.equal(await status.textContent(), "Question 1 of 3 · Score 0 · Streak 0");
  await page.keyboard.press("Alt+ArrowRight");
  await page.waitForURL("**#ontology");

  await page.keyboard.press("g");
  const map = page.getByRole("dialog", { name: "Slide map" });
  await map.getByRole("region", { name: /^Checkpoint/ }).getByRole("button", { name: /Checkpoint: Deck review/ }).waitFor();
  assert.equal(await map.getByRole("region", { name: /Your story/ }).getByRole("button", { name: /Checkpoint/ }).count(), 0);

  await page.goto(`${url}?view=reading#checkpoint`);
  const table = page.locator("table").filter({ has: page.getByText("Relationships in this checkpoint") });
  await table.waitFor();
  for (const cell of ["Main idea", "is shown by", "leads to", "Next step"]) await table.getByRole("cell", { name: cell, exact: true }).waitFor();
  await page.locator("table").filter({ has: page.getByText("Concepts in this checkpoint") })
    .getByRole("cell", { name: "The single claim the talk defends." }).waitFor();

  // Search indexes the checkpoint by its own summary, never another slide's metadata (#next-step's "presentation").
  await page.goto(`${url}?view=slides#checkpoint`);
  await checkpoint.waitFor();
  await page.keyboard.press("/");
  const search = page.getByRole("dialog", { name: "Search slides" });
  const matches = async query => {
    await search.getByRole("combobox", { name: "Search slides" }).fill(query);
    return search.getByRole("listbox", { name: "Matching slides" }).getByRole("option").allTextContents();
  };
  assert.ok((await matches("recall")).some(text => text.includes("Checkpoint: Deck review")));
  assert.ok(!(await matches("presentation")).some(text => text.includes("Checkpoint")));
  await page.keyboard.press("Escape");

  // An export's worksheet gives way to the round exactly as it was, an answered question included.
  const round = page.locator(".active .ck");
  await round.getByRole("button", { name: "Main idea", exact: true }).click();
  const before = await round.locator(".ck-status").textContent();
  await page.evaluate(() => CracktroDeck.deck().slides.find(s => s.id === "checkpoint").still());
  const worksheetIcons = await page.locator(".active .ck-sheet li .ck-icon path:first-child").evaluateAll(paths =>
    paths.map(path => path.getAttribute("d")));
  assert.equal(new Set(worksheetIcons).size, 3);
  assert.equal(worksheetIcons[0], firstIcon);
  await page.evaluate(() => CracktroDeck.deck().slides.find(s => s.id === "checkpoint").enter(1));
  await round.getByText("Not quite. Main idea is shown by Concrete case.").waitFor();
  assert.equal(await round.locator(".ck-status").textContent(), before);
  await round.getByRole("button", { name: "Next question" }).waitFor();

  // Checkpoints stay silent: captions (and speech, which reads the same lines) show nothing for them.
  await page.evaluate(() => CracktroDeck.deck().captions(true));
  await page.keyboard.press("Alt+ArrowLeft");
  await page.waitForURL("**#next-step");
  await page.waitForFunction(() => document.querySelector(".cr-cc-box").textContent.trim().length > 0);
  await page.keyboard.press("Alt+ArrowRight");
  await page.waitForURL("**#checkpoint");
  await page.waitForTimeout(2500);
  assert.doesNotMatch(await page.locator(".cr-cc-box").textContent(), /checkpoint/i);
  await page.evaluate(() => CracktroDeck.deck().captions(false));

  blockCheckpoint = true;
  await page.goto(`${url}?failed-checkpoint#title`);
  await page.locator(".active").first().waitFor();
  await assert.rejects(worksheet(),
    /Questions unavailable: could not load checkpoint\.js/);
  blockCheckpoint = false;

  const hosted = await startPreview({ dir: output, serve: output, port: 0, room: { host: "127.0.0.1", port: 0 } });
  t.after(() => hosted.server.close());
  const room = hosted.room.room;
  const audience = await browser.newPage({ reducedMotion: "reduce" });
  audience.on("pageerror", error => errors.push(error.message));
  await audience.goto(hosted.presenter);
  await audience.waitForFunction(() => CracktroRoom.status() === "live");
  await audience.evaluate(() => CracktroDeck.deck().go("checkpoint"));
  await audience.waitForFunction(() => CracktroRoom.state()?.activity?.id === "checkpoint");
  assert.equal(room.state().activity.phase, "ready");
  assert.equal(room.state().activity.timer, null);
  assert.equal(await audience.locator(".active .cq-q").textContent(), "Main idea is shown by …?");
  assert.equal(await audience.locator(".active .cq-q .ck-icon path").first().getAttribute("d"), firstIcon);

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await phone.goto(`${hosted.room.join}#k=${room.joinKey()}`);
  await phone.locator('input[name="login"]').fill("ducky");
  await phone.locator("form").evaluate(form => form.requestSubmit());
  await phone.locator(".follow").waitFor();

  const operator = await browser.newPage({ reducedMotion: "reduce" });
  operator.on("pageerror", error => errors.push(error.message));
  await operator.goto(`${hosted.url}#checkpoint&presenter=s1&room=${room.hostToken}`);
  await operator.locator('.crr-ops [data-action="start"]:enabled').waitFor();
  await audience.keyboard.press("ArrowRight");
  await phone.getByRole("button", { name: /Concrete case/ }).click();
  await operator.locator(".crr-ops-status").getByText(/1\/1 answered/).waitFor();
  await operator.locator('.crr-ops [data-action="reveal"]').click();
  await phone.locator(".result").waitFor();
  await audience.locator(".active .cq[data-phase=revealed]").waitFor();
  assert.equal(room.state().leaders[0].score, 1000);

  const capture = await audience.evaluate(() => CracktroDeck.deck().capture("checkpoint", { image: false }));
  assert.equal(capture.text, reordered.text);
  assert.equal(room.state().activity.phase, "revealed", "export must not reset the room quiz");
  await audience.locator(".active .cq[data-phase=revealed]").waitFor();
  await audience.keyboard.press("Alt+ArrowRight");
  await audience.waitForURL("**#ontology");

  // Like the people and engines metas, the page meta is scaffold's: a rerun updates the source, a new stage publishes it.
  layout("off");
  scaffold();
  rmSync(join(root, "preview"), { recursive: true });
  await stageDeck({ root, dir, slidesFile: join(dir, "slides.md"), stageDir: "preview" });
  await page.goto(`${url}?off#title`);
  await page.locator(".active").first().waitFor();
  assert.equal(await page.locator(".cr-checkpoint").count(), 0);
  assert.deepEqual(errors, []);
  assert.ok(requests.every(path => path.startsWith(url)), requests.join("\n"));
});
