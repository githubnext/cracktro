// CracktroCity public API. Pure data and simulation functions (normalize, layout, route, summarize, defineMap,
// defineGame, createWorld) and the networked server and client (createServer, connect, worker, and the room bridge
// hostRoom and roomEndpoint) run in Node; view() and slide() need engine/runtime.js and a browser with WebGL, and
// spawn() needs Web Workers. Games are predefined and chosen by id (games); the engine never runs caller code.
"use strict";

const { HALL, ENGINES, AVATARS } = require("./catalog.js");
const { normalize, summarize } = require("./model.js");
const { layout, route } = require("./layout.js");
const { defineMap, mapInput } = require("./map.js");
const { parseRef, resolveRef } = require("./refs.js");
const { createWorld, defineGame } = require("./world.js");
const BUILTIN = require("./scripts.js");
const { GAMES } = require("./games.js");
const { view } = require("./view.js");
const { slide } = require("./slide.js");
const { Code, CityError, portEndpoint } = require("./net/rpc.js");
const { createServer, SERVICE, METHODS } = require("./net/server.js");
const { connect } = require("./net/client.js");
const net = require("./net/worker.js");
const { hostRoom, roomEndpoint } = require("./net/room.js");

const api = {
  normalize, layout, route, summarize, view, slide,
  defineMap, mapInput, defineGame, createWorld, parseRef, resolveRef,
  createServer, connect, spawn: net.spawn, hostRoom, roomEndpoint, worker: net.worker,
  Code, CityError, portEndpoint, protocol: Object.freeze({ service: SERVICE, methods: METHODS }),
  HALL, engines: ENGINES, avatars: AVATARS, scripts: Object.keys(BUILTIN), games: Object.keys(GAMES),
};
module.exports = api;
