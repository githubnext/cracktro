import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMain } from "../is-main.mjs";
import { bundle, emit, prepare } from "./export.mjs";
import { compose } from "./story.mjs";

// Fictional fixtures only. Never reuse these keys for a real snapshot.
export function fixture(subject = "ExampleMaker") {
  const events = [];
  const coverage = Array.from({ length: 24 }, (_, i) => ({
    month: new Date(Date.UTC(2024, i)).toISOString().slice(0, 7), status: "complete",
  }));
  function add(month, kind, fields = {}) {
    const id = `${fields.repo ?? "example/lantern"}:${kind}:${events.length}`;
    events.push({ id, date: new Date(Date.UTC(2025, month - 1, 2)).toISOString(), kind,
      repo: "example/lantern", public: true, actor: subject, actorType: "human", source: "synthetic", ...fields });
    return id;
  }
  return { add, raw: { subject, year: 2025, events, coverage, provenance: { synthetic: true } } };
}

export function examples() {
  const maker = fixture(), operator = fixture("ExamplePilot"), steward = fixture("ExampleGuide");
  const issue = maker.add(1, "issue");
  const pr = maker.add(4, "pr", { durationDays: 3, links: [issue], labels: ["feature"] });
  maker.add(7, "release", { actor: "Team", links: [pr] });
  for (let month = 1; month <= 12; month++) {
    maker.add(month - 12, "commit", { files: ["index.js"] });
    maker.add(month, "commit", { files: ["src/lib.rs", "tests/lib.rs", "docs/guide.md"] });
    for (let i = 0; i < (month <= 6 ? 1 : 4); i++)
      steward.add(month, "review", { peer: "ExampleFriend", peerType: "human", repo: i % 2 ? "example/comet" : "example/lantern" });
    steward.add(month, "commit");
    if (month % 2) {
      const agent = { actor: "copilot-swe-agent[bot]", actorType: "agent" };
      const links = [operator.add(month, "pr", agent)];
      const peer = { peer: agent.actor, peerType: "agent", links };
      operator.add(month, "comment", peer);
      operator.add(month, "review", { ...peer, changesRequested: true });
      operator.add(month, "revision", { ...agent, links, date: new Date(Date.UTC(2025, month - 1, 3)).toISOString() });
      if (month < 9) operator.add(month, "comment", { ...peer, date: new Date(Date.UTC(2025, month - 1, 4)).toISOString() });
    }
  }
  return [
    ["maker", maker.raw, ["technology", "craft", "feature"]],
    ["operator", operator.raw, ["agents", "steering", "iteration"]],
    ["steward", steward.raw, ["shift", "stewardship", "bridge", "collaboration"]],
  ].map(([name, raw, plan], i) => {
    const report = prepare(raw, { publicNames: ["example/lantern", "example/comet"] }, Buffer.alloc(32, i));
    return { name, raw, plan, report, deck: compose(report, plan) };
  });
}

if (isMain(import.meta.url)) {
  const root = process.argv[2];
  if (!root) throw Error("Supply a new output directory for the examples");
  mkdirSync(root);
  for (const { name, report, plan, deck } of examples()) {
    emit(join(root, name), bundle(report, plan));
    writeFileSync(join(root, `${name}.json`), JSON.stringify(deck, null, 2) + "\n");
  }
}
