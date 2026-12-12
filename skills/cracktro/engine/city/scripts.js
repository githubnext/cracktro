// Built-in NPC scripts. A script is a generator coroutine run(npc, api) or a hooks object { init, update, on, run };
// see city.md "NPC scripts" for the api and the yield protocol. Decks can override any of these by name.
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

module.exports = { patrol, wander, idle };
