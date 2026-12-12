// slide(): a Cracktro deck slide that mounts a city viewer on enter and parks it on leave.
"use strict";

const { fail } = require("./util.js");
const { view, ui } = require("./view.js");

function slide(options) {
  if (!options?.id || (options.data == null) === (options.world == null)) fail("slide requires id and either data or world");
  const { h } = ui();
  const el = h(options.embed ? "div" : "section", { class: options.embed ? "ccity-embed" : "slide ccity-slide", style: "position:relative;width:100%;height:100%;" });
  let viewer = null;
  return {
    id: options.id, group: options.group || "city", el, notes: options.notes, reading: options.reading,
    get viewer() { return viewer; },
    enter() {
      if (viewer) viewer.resume();
      else viewer = view(el, typeof options.data === "function" ? options.data() : options.data ?? null, { ...options, screen: false, label: options.title });
      if (options.screen) viewer.fullscreen(true);
    },
    leave() { viewer?.fullscreen(false); viewer?.cancel(); },
    destroy() { viewer?.destroy(); viewer = null; },
  };
}

module.exports = { slide };
