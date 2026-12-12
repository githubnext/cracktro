// CracktroCity public API. Pure data and simulation functions (normalize, layout, route, summarize, defineMap,
// defineGame, createWorld) run in Node; view() and slide() need engine/runtime.js and a browser with WebGL.
"use strict";

const { HALL, ENGINES, AVATARS } = require("./catalog.js");
const { normalize, summarize } = require("./model.js");
const { layout, route } = require("./layout.js");
const { defineMap } = require("./map.js");
const { parseRef, resolveRef } = require("./refs.js");
const { createWorld, defineGame } = require("./world.js");
const BUILTIN = require("./scripts.js");
const { view } = require("./view.js");
const { slide } = require("./slide.js");

module.exports = {
  normalize, layout, route, summarize, view, slide,
  defineMap, defineGame, createWorld, parseRef, resolveRef,
  HALL, engines: ENGINES, avatars: AVATARS, scripts: Object.keys(BUILTIN),
};
