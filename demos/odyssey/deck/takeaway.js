window.CracktroDeck.slide({
  id: "takeaway",
  scope: true,
  notes: "What: A live call and a map face a tighter shared link.\nWhy: The OS can estimate bandwidth, but only each app knows what to give up.\nWhen: Ask the room who estimates and who chooses, then reveal both hypothetical responses.",
  experience: {
    soundtrack: {
      return: { instrument: "bloom", motif: ["echo", "route"], transpose: -12, beats: 2,
        everyBars: 3, gain: .067, cutoff: 800 },
    },
  },
  css: `
    .takeaway-close, [data-step="1"] .takeaway-prompt { display: none; }
    [data-step="1"] .takeaway-close {
      display: inline; color: var(--ink); font: 700 28px/1.1 Georgia, serif;
      letter-spacing: normal; text-transform: none;
    }
    .takeaway-gate, .takeaway-detail { transition: transform .48s ease, opacity .48s ease; }
    [data-step="1"] .takeaway-gate-left { transform: translateX(17px); }
    [data-step="1"] .takeaway-gate-right { transform: translateX(-17px); }
    [data-step="1"] .takeaway-detail { opacity: 0; transform: translateY(18px); }
    .cr-still :is(.takeaway-gate,.takeaway-detail), .motion-off :is(.takeaway-gate,.takeaway-detail) {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      :is(.takeaway-gate,.takeaway-detail) { transition: none; }
    }
  `,
  build({ h, art, text, mono, rect, path, disc, g, see, frame }) {
    const tile = (x, y) => [
      rect(x, y, 65, 53, "cream", 3, { stroke: "var(--rule)", "stroke-width": 2 }),
      path(`M${x + 7} ${y + 40}l16-15 12 4 22-18m-43 1 11 8 21-7 11 4`, "thin"),
    ];
    const visual = art("A live audio call and a map with detailed tiles share one link. Predict who should estimate bandwidth and who should decide what to trim.", [
      text(720, 30, "One shared link", "", "middle"),
      path("M720 50v74", "teal-line"),
      path("M687 50v74", "line takeaway-gate takeaway-gate-left"),
      path("M753 50v74", "line takeaway-gate takeaway-gate-right"),
      disc(720, 146, 7, "teal"),
      path("M720 146H371q-28 0-28 28v21M720 146h349q28 0 28 28v21", "teal-line"),
      rect(104, 200, 478, 215, "cream", 12),
      rect(858, 200, 478, 215, "cream", 12),
      text(343, 240, "Live audio call", "", "middle"),
      text(1097, 240, "Map", "", "middle"),
      path("M143 307h60l27-23 24 48 30-25h72l28-28 29 57 30-29h100", "teal-line"),
      rect(170, 353, 346, 42, "mint", 6),
      g({ class: "takeaway-detail", "aria-hidden": "true" },
        path("M181 380l16-15m1 18 18-18m1 19 18-18m216 16 17-17m1 18 18-18m0 18 17-17", "thin")),
      see(0, mono(343, 380, "FULLER AUDIO ENCODING", "middle"), 0),
      see(1, mono(343, 380, "LEANER AUDIO ENCODING", "middle", "teal-text")),
      rect(894, 271, 406, 108, "mint", 6),
      path("M907 351q77-51 136-12t147-24l93-28M948 369l41-62 36-25m128 85-22-27 21-58", "teal-line"),
      disc(1043, 339, 7, "teal"), disc(1190, 315, 7, "teal"),
      g({ class: "takeaway-detail", "aria-hidden": "true" },
        tile(905, 280), tile(1075, 283), tile(1222, 307)),
      see(0, mono(780, 96, "WHO ESTIMATES BANDWIDTH?"), 0),
      see(1, [
        mono(780, 96, "OS SHARES A BANDWIDTH ESTIMATE", "start", "teal-text"),
        text(343, 460, "Keep the call live", "label", "middle"),
        text(343, 497, "Lower the audio bitrate", "", "middle"),
        text(1097, 460, "Keep the map overview", "label", "middle"),
        text(1097, 497, "Defer detailed tiles", "", "middle"),
      ]),
    ], { "data-ody-summary": "In this hypothetical design, the OS shares an estimate, not a bandwidth reservation. The audio call chooses to lower its bitrate to stay live. The map chooses to defer detailed tiles while keeping the overview." });
    const footer = h("span", {},
      h("span", { class: "takeaway-prompt" }, "Room prompt: Who estimates, and who decides what to trim?"),
      h("span", { class: "takeaway-close" }, "Share the bandwidth estimate. Let each app choose what to trim."));
    return frame("The shared link", "Hypothetical design exercise", "One tight link, two choices",
      "A live call and a map share a link. Then the link tightens.", visual, footer, 1);
  },
});
