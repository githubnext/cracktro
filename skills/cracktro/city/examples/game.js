// An example game file, and the template for a new game. A game file is deck source, written and reviewed like a
// slide: load it with <script src="game.js"> after engine/city.js, then pick the game by id, for example
// CracktroCity.slide({ id: "city", data, game: "standup" }) or CracktroCity.spawn({ data, game: "standup" }).
// The city worker loads this same file by its URL. See city.md "Game files".
"use strict";

CracktroCity.registerGame("standup", {
  defaultScript: "attendee",
  scripts: {
    // Everyone meets at the town hall, reports the open pull requests, then goes back to their own lots.
    *attendee(npc, api) {
      yield api.walkTo("branch");
      const open = api.find({ kind: "pull", state: "open" }).length;
      api.say(`${open} open pull request${open === 1 ? "" : "s"}`, 3);
      yield 3;
      for (;;) {
        yield api.walkTo(api.pick(npc.person.visits) || "branch");
        yield 1;
      }
    },
  },
});
