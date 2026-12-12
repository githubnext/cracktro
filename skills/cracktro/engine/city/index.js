// CracktroCity public API. Pure data and simulation functions (normalize, layout, route, summarize, defineMap,
// defineGame, createWorld, defineWorkflow, toMarkdown, toState) run in Node; view() and slide() need engine/runtime.js and a browser with WebGL.
"use strict";

const { HALL, ENGINES, AVATARS, TRIGGERS, TOOLS, OUTPUTS } = require("./catalog.js");
const { defineWorkflow, toMarkdown, toState } = require("./workflow.js");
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
  defineMap, defineGame, createWorld, parseRef, resolveRef, defineWorkflow, toMarkdown, toState,
  triggers: Object.keys(TRIGGERS), tools: Object.keys(TOOLS), outputs: Object.keys(OUTPUTS),
  HALL, engines: ENGINES, avatars: AVATARS, scripts: Object.keys(BUILTIN),
};
