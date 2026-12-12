// Built-in NPC scripts. A script is a generator coroutine run(npc, api) or a hooks object { init, update, on, run };
// see city.md "Game files" for the api and the yield protocol. Every game can use them; a game file adds its own.
// Data and clients choose scripts by name and never supply code.
"use strict";

const { HALL } = require("./catalog.js");

const stopsOf = npc => [HALL, ...npc.person.visits.filter(v => v !== HALL)];

// The default: walk a loop from the town hall through every lot the person visits, pausing at each stop.
function* patrol(npc, api) {
  let i = Math.floor(api.random() * stopsOf(npc).length);
  api.place(stopsOf(npc)[i]);
  for (;;) {
    yield api.wait(0.4 + api.random() * 0.8);
    const stops = stopsOf(npc);
    i = (i + 1) % stops.length;
    yield api.walkTo(stops[i]);
  }
}

// Stroll between random buildings anywhere in the city.
function* wander(npc, api) {
  api.place(api.pick(stopsOf(npc)));
  for (;;) {
    const e = api.pick(api.find());
    if (e) yield api.walkTo(e.id);
    yield 0.5 + api.random() * 1.5;
  }
}

// Stand at the first visited lot (or the town hall).
const idle = { init(npc, api) { api.place(npc.person.visits[0] || HALL); } };

// Review open pull requests: walk to one, give a verdict from its checks, head back to the branch, repeat.
const reviewer = {
  *run(npc, api) {
    api.place("branch");
    for (;;) {
      const pr = api.pick(api.find({ kind: "pull", state: "open" }));
      if (pr) {
        yield api.walkTo(pr.id);
        api.say(pr.checks === "failure" ? "Checks are red" : "LGTM");
        yield 1.5;
      }
      yield api.walkTo("branch");
      yield 1;
    }
  },
  on: {
    "entity:changed"(npc, e, api) {
      if (e.kind === "pull" && e.changed.includes("state") && api.get(e.id)?.state === "merged") api.say("Shipped!");
    },
  },
};

// Patrol, and greet whoever sends a "wave" event (a client's emit carries its client id).
const greeter = {
  run: patrol,
  on: { wave(npc, e, api) { api.say(`hi ${String(e.client ?? "there").slice(0, 40)}`); } },
};

module.exports = { patrol, wander, idle, reviewer, greeter };
