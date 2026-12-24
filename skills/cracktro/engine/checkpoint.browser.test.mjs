import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { stageDeck } from "../scaffold.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "../verify/shoot.mjs";

test("checkpoints: band-end questions with score, streak, re-queued misses, review links and never-blocked navigation", async t => {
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
    { ...ok, id: "step", label: "Next step", type: "Action", slides: ["next-step"] },
  ], edges: [{ ...ok, source: "idea", target: "case", type: "is shown by" }, { ...ok, source: "case", target: "step", type: "leads to" }] }));
  await stageDeck({ root, dir, slidesFile: join(dir, "slides.md"), stageDir: "preview" });
  const output = join(root, "preview/talk");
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
  assert.deepEqual(await page.evaluate(() => CracktroDeck.deck().list().map(s => s.id)),
    ["title", "your-story", "first-idea", "checkpoint-story", "next-step", "checkpoint-finale", "ontology"]);

  await page.goto(`${url}#first-idea`);
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#checkpoint-story");
  const checkpoint = page.getByRole("group", { name: "Checkpoint: Your story" });
  await checkpoint.waitFor();
  const status = checkpoint.locator(".ck-status");
  const feedback = checkpoint.locator(".ck-feedback");
  assert.equal(await status.textContent(), "Question 1 of 2 · Score 0 · Streak 0");
  assert.equal(await checkpoint.locator(".ck-q").textContent(), "Main idea is shown by …?");
  assert.ok(requests.includes(`${url}checkpoint.js`));
  // The band's theme: no backdrop over the band background, the deck's type family, the band header's accent.
  const look = await checkpoint.evaluate(ck => {
    const section = ck.closest(".cr-checkpoint"), probe = document.createElement("i");
    const header = CracktroDeck.deck().slides.find(s => s.id === "your-story").el;
    probe.style.cssText = "font-family:var(--sans);color:var(--ck-ac)";
    section.append(probe);
    const want = getComputedStyle(probe), got = getComputedStyle(ck), accent = section.style.getPropertyValue("--ck-ac");
    const result = { backdrop: got.backgroundColor, font: got.fontFamily === want.fontFamily,
      kicker: getComputedStyle(ck.querySelector(".ck-kicker")).color === want.color,
      accent: accent !== "" && accent === header.style.getPropertyValue("--bh") };
    probe.remove();
    return result;
  });
  assert.deepEqual(look, { backdrop: "rgba(0, 0, 0, 0)", font: true, kicker: true, accent: true });

  await checkpoint.getByRole("button", { name: "Main idea", exact: true }).click();
  assert.equal(await feedback.textContent(), "Not quite. Main idea is shown by Concrete case.");
  assert.equal(await status.textContent(), "Question 1 of 3 · Score 0 · Streak 0");
  const review = checkpoint.locator(".ck-review");
  await review.getByRole("link", { name: "One clear idea" }).waitFor();
  await review.getByRole("link", { name: "Open in Ontology" }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Next question");

  await page.keyboard.press("Enter");
  await status.getByText("Question 2 of 3", { exact: false }).waitFor();
  await checkpoint.getByRole("button", { name: "Main idea", exact: true }).click();
  assert.equal(await feedback.textContent(), "Correct. Main idea: The single claim the talk defends.");
  await page.keyboard.press("Enter");
  await status.getByText("Question 3 of 3", { exact: false }).waitFor();
  await checkpoint.getByRole("button", { name: "Concrete case", exact: true }).click();
  await checkpoint.getByRole("button", { name: "See result" }).waitFor();
  await page.keyboard.press("Enter");
  await checkpoint.getByText("1 of 2 on the first try").waitFor();
  assert.equal(await status.textContent(), "Done · Score 1 of 2");

  await checkpoint.getByRole("button", { name: "Play again" }).click();
  assert.equal(await status.textContent(), "Question 1 of 2 · Score 0 · Streak 0");
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#next-step");
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#checkpoint-finale");
  const finale = page.locator(".active .ck");
  await finale.locator(".ck-q").getByText("Concrete case leads to …?").waitFor();
  await finale.getByRole("group", { name: "Answers: Concrete case leads to …?" }).getByRole("button", { name: "Next step", exact: true }).waitFor();

  await page.keyboard.press("g");
  const story = page.getByRole("dialog", { name: "Slide map" }).getByRole("region", { name: /Your story/ });
  await story.waitFor();
  assert.ok((await story.getByRole("button").locator("span").allTextContents()).includes("Checkpoint: Your story"));

  await page.goto(`${url}?view=reading#checkpoint-story`);
  const table = page.locator("table").filter({ has: page.getByText("Relationships in this checkpoint") });
  await table.waitFor();
  for (const cell of ["Main idea", "is shown by", "Concrete case"]) await table.getByRole("cell", { name: cell, exact: true }).waitFor();

  // Search indexes the checkpoint by its own summary, never another slide's metadata (#next-step's "presentation").
  await page.goto(`${url}?view=slides#checkpoint-story`);
  await page.getByRole("group", { name: "Checkpoint: Your story" }).waitFor();
  await page.keyboard.press("/");
  const search = page.getByRole("dialog", { name: "Search slides" });
  const matches = async query => {
    await search.getByRole("combobox", { name: "Search slides" }).fill(query);
    return search.getByRole("listbox", { name: "Matching slides" }).getByRole("option").allTextContents();
  };
  assert.ok((await matches("recall")).some(text => text.includes("Checkpoint: Your story")));
  assert.ok(!(await matches("presentation")).some(text => text.includes("Checkpoint")));
  await page.keyboard.press("Escape");

  // An export's worksheet gives way to the round exactly as it was, an answered question included.
  const round = page.locator(".active .ck");
  await round.getByRole("button", { name: "Main idea", exact: true }).click();
  const before = await round.locator(".ck-status").textContent();
  await page.evaluate(() => CracktroDeck.deck().slides.find(s => s.id === "checkpoint-story").still());
  assert.equal(await page.locator(".active .ck-sheet li").count(), 2);
  await page.evaluate(() => CracktroDeck.deck().slides.find(s => s.id === "checkpoint-story").enter(1));
  await round.getByText("Not quite. Main idea is shown by Concrete case.").waitFor();
  assert.equal(await round.locator(".ck-status").textContent(), before);
  await round.getByRole("button", { name: "Next question" }).waitFor();

  // Checkpoints stay silent: captions (and speech, which reads the same lines) show nothing for them.
  await page.evaluate(() => CracktroDeck.deck().captions(true));
  await page.keyboard.press("ArrowLeft");
  await page.waitForURL("**#first-idea");
  await page.waitForFunction(() => document.querySelector(".cr-cc-box").textContent.trim().length > 0);
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**#checkpoint-story");
  await page.waitForTimeout(2500);
  assert.doesNotMatch(await page.locator(".cr-cc-box").textContent(), /checkpoint/i);
  await page.evaluate(() => CracktroDeck.deck().captions(false));

  blockCheckpoint = true;
  await page.goto(`${url}?failed-checkpoint#title`);
  await page.locator(".active").first().waitFor();
  await assert.rejects(page.evaluate(() => CracktroDeck.deck().capture("checkpoint-story", { image: false })),
    /Questions unavailable: could not load checkpoint\.js/);
  blockCheckpoint = false;

  const hosted = await startPreview({ dir: output, serve: output, port: 0, room: { host: "127.0.0.1", port: 0 } });
  t.after(() => hosted.server.close());
  const room = hosted.room.room;
  const audience = await browser.newPage({ reducedMotion: "reduce" });
  audience.on("pageerror", error => errors.push(error.message));
  await audience.goto(hosted.presenter);
  await audience.waitForFunction(() => CracktroRoom.status() === "live");
  await audience.evaluate(() => CracktroDeck.deck().go("checkpoint-story"));
  await audience.waitForFunction(() => CracktroRoom.state()?.activity?.id === "checkpoint-story");
  assert.equal(room.state().activity.phase, "ready");
  assert.equal(room.state().activity.timer, null);
  assert.equal(await audience.locator(".active .cq-q").textContent(), "Main idea is shown by …?");

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await phone.goto(`${hosted.room.join}#k=${room.joinKey()}`);
  await phone.locator('input[name="login"]').fill("ducky");
  await phone.locator("form").evaluate(form => form.requestSubmit());
  await phone.locator(".follow").waitFor();

  const operator = await browser.newPage({ reducedMotion: "reduce" });
  operator.on("pageerror", error => errors.push(error.message));
  await operator.goto(`${hosted.url}#checkpoint-story&presenter=s1&room=${room.hostToken}`);
  await operator.locator('.crr-ops [data-action="start"]:enabled').waitFor();
  await audience.keyboard.press("ArrowRight");
  await phone.getByRole("button", { name: /Concrete case/ }).click();
  await operator.locator(".crr-ops-status").getByText(/1\/1 answered/).waitFor();
  await operator.locator('.crr-ops [data-action="reveal"]').click();
  await phone.locator(".result").waitFor();
  await audience.locator(".active .cq[data-phase=revealed]").waitFor();
  assert.equal(room.state().leaders[0].score, 1000);

  const capture = await audience.evaluate(() => CracktroDeck.deck().capture("checkpoint-finale", { image: false }));
  assert.match(capture.text, /Concrete case leads to/);
  assert.equal(room.state().activity.id, "checkpoint-story", "export must not register another room quiz");
  await audience.locator(".active .cq[data-phase=revealed]").waitFor();
  await audience.keyboard.press("ArrowRight");
  await audience.waitForURL("**#next-step");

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
