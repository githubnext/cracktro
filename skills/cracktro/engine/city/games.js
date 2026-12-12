// Predefined games. A game is engine code: the NPC scripts it can run (scripts.js) and its ordered systems live in
// the engine and are chosen by id. Decks, repository data, clients and room participants only pick a game and script
// names; Cracktro never runs game code they supply (no eval, no Function, no loaded game scripts).
"use strict";

const GAMES = Object.freeze({
  // Everyone patrols the lots they visit; the default.
  town: Object.freeze({ defaultScript: "patrol" }),
  // Everyone strolls between random buildings.
  stroll: Object.freeze({ defaultScript: "wander" }),
  // Everyone patrols and says hi to the client that emits a "wave" event.
  greet: Object.freeze({ defaultScript: "greeter" }),
});
const DEFAULT_GAME = "town";

module.exports = { GAMES, DEFAULT_GAME };
