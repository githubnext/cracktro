window.CracktroDeck.slide({
  id: "takeaway",
  scope: true,
  notes: "What: A live call and a map both get a lower estimate for their share of a link.\nWhy: Keeping a conversation live and keeping a map useful are different jobs, so the applications make different cuts.\nWhen: Ask what each app should protect, then reveal the two hypothetical choices and hold.",
  graph: {
    soundtrack: {
      return: { instrument: "bloom", motif: ["echo", "route"], transpose: -12, beats: 2,
        everyBars: 3, sync: "deck", gain: .023, cutoff: 800 },
    },
  },
  css: `
    svg .takeaway-motion { --cr-tween: transform .68s cubic-bezier(.22,.7,.25,1), opacity .68s ease; }
    svg .takeaway-packet { transform-box: fill-box; transform-origin: center; }
    [data-step="1"] svg .takeaway-packet { transform: scaleX(.55); }
    [data-step="1"] svg .takeaway-tile { transform: translate(var(--tile-x), var(--tile-y)); }
    svg .takeaway-pop { animation: takeaway-arrive .48s ease-out both paused; }
    svg .takeaway-heavy { stroke-width: 6px; }
    svg .takeaway-tag { font-size: 20px; }
    .takeaway-footer { display: grid; align-items: center; }
    .takeaway-footer > span { grid-area: 1 / 1; }
    .takeaway-close { color: var(--ink); font: 700 31px/1.1 Georgia, serif; text-transform: none; letter-spacing: normal; }
    .takeaway-close[aria-hidden="false"] { animation: takeaway-arrive .48s ease-out both paused; }
    .ody-show[aria-hidden="true"] .takeaway-pop,
    .cr-still :is(.takeaway-pop,.takeaway-close[aria-hidden="false"]),
    html.motion-off :is(.takeaway-pop,.takeaway-close[aria-hidden="false"]) { animation: none; }
    .cr-still svg .takeaway-motion, html.motion-off svg .takeaway-motion { --cr-tween: none; }
    @media (prefers-reduced-motion: reduce) {
      svg .takeaway-pop, .takeaway-close[aria-hidden="false"] { animation: none; }
      svg .takeaway-motion { --cr-tween: none; }
    }
    @keyframes takeaway-arrive { from { opacity: 0; transform: translateY(-14px); } to { opacity: 1; transform: none; } }
  `,
  build({ h, art, text, mono, rect, path, disc, g, see, range, frame }) {
    const tile = (x, y, i) => g({ class: "takeaway-tile takeaway-motion",
      style: `--tile-x:${1105 + i * 87 - x}px;--tile-y:${382 - y}px` },
      rect(x, y, 72, 60, "cream", 3, { stroke: "var(--ink)", "stroke-width": 2 }),
      path(`M${x + 7} ${y + 45}l17-18 17 4 23-19m-52 2 17 10 18-7 13 8m-43 26 20-16 24 6`, "thin"),
      disc(x + 24, y + 27, 4, "teal"));
    const waveform = "M406 190h29l8-10 9 20 10-10h22l12-22 12 44 12-22h25l8-10 9 20 10-10h24l10-17 11 34 11-17h20l8-10 9 20 10-10h22l12-22 12 44 12-22h24l8-10 9 20 10-10h24l10-17 11 34 11-17h22l7-10 9 20 10-10h21";
    const visual = art("Hypothetical design exercise. The live call and map are both running before the link tightens. What should each app keep?", [
      path("M15 135H1425M15 302H1425M15 475H1425", "thin"),
      path("M401 135V475", "warm-line dash"),
      see(0, [
        mono(400, 113, "THE LINK TIGHTENS", "middle", "warm-text"),
        path("M410 427H939", "thin"),
      ], 0),
      see(1, g({ class: "takeaway-pop" },
        rect(400, 16, 556, 96, "mint", 6),
        path("M400 80v55", "teal-line"),
        mono(425, 51, "THE OS SHARES A LOWER BANDWIDTH ESTIMATE"),
        text(425, 85, "An estimate, not a reservation."))),

      mono(19, 170, "LIVE AUDIO CALL"),
      text(19, 212, "Keep talking", "label"),
      path("M314 190h15l8-10 9 20 10-10h50", "teal-line takeaway-heavy"),
      path(waveform, "teal-line takeaway-heavy"),
      Array.from({ length: 9 }, (_, i) =>
        rect(410 + 62 * i, 235, 27, 16, "teal takeaway-motion takeaway-packet", 3, { "data-call-packet": "" })),
      path("M410 261v8H933v-8", "thin"),
      mono(671, 291, "SAME TIME WINDOW", "middle"),
      see(1, [
        mono(1085, 185, "CALL CHOOSES", "start", "teal-text takeaway-tag"),
        text(1085, 225, "Lower the bitrate", "label"),
      ]),

      mono(19, 336, "MAP"),
      text(19, 379, "Keep the overview", "label"),
      rect(410, 318, 529, 145, "mint", 6),
      path("M425 437q64-48 114-27t99 9q48-25 91-8t72-25l118-49M467 456l36-63 65-61m121 120-22-29 12-33m175 59-42-67 42-50", "thin"),
      path("M427 429q62-44 133-22t124-13q36-29 89 0t149-44", "teal-line takeaway-heavy"),
      disc(427, 429, 7, "teal"), disc(922, 350, 7, "teal"),
      see(1, [
        mono(1085, 337, "MAP CHOOSES", "start", "teal-text takeaway-tag"),
        text(1085, 369, "Defer detailed tiles", "label"),
        rect(1085, 377, 310, 71, "paper", 5, { stroke: "var(--teal)", "stroke-width": 2, "stroke-dasharray": "6 7" }),
      ]),
      [tile(471, 323, 0), tile(635, 327, 1), tile(810, 397, 2)],
    ], { "data-ody-summary": "The OS shares an estimate, not a reservation. The audio app lowers its bitrate, reducing bytes sent over the same time without breaking the call. The map keeps its overview and moves detailed tiles to a later queue. These are hypothetical choices, not measured outcomes." },
    "0 0 1440 489");
    const footer = h("span", { class: "takeaway-footer" },
      h("span", range(0, 0), "Room prompt: The link tightens. What should each app keep?"),
      h("span", { ...range(1, 1), class: "ody-show takeaway-close" }, "Share the estimate. Leave the cuts to the apps."));
    return { group: "The shared link", ...frame("Hypothetical design exercise", "The OS estimates; apps decide",
      "A live call protects time. A map protects the overview.", visual, footer, 1) };
  },
});
