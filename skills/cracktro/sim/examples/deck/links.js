// Compare a rigid distance joint with an ideal taut rope over two fixed guides.
window.CracktroDeck.slide({
  id: "links",
  build({ experiment }) {
    const anchorA = { x: 300, y: 50 }, anchorB = { x: 700, y: 50 };
    return experiment({
      label: "03  /  JOINTS & PULLEYS",
      title: "When A goes down, which way does B go?",
      prompt: "A moves down at 60 px/s. Replace the rigid rod with a rope over two fixed guides.",
      option: "Use a pulley",
      config: pulley => ({
        bodies: [
          { x: pulley ? anchorA.x : 500, y: 110, radius: 32, vy: 60, kinematic: true },
          { x: pulley ? anchorB.x : 500, y: pulley ? 350 : 250, radius: 32, vy: 0 },
        ],
        joints: pulley ? [] : [{ a: 0, b: 1 }],
        pulleys: pulley ? [{ a: 0, b: 1, anchorA, anchorB }] : [],
      }),
      apparatus(s) {
        const line = s("path", { fill: "none", stroke: "#f3f7ef" });
        const guides = s("g", {}, ...[anchorA.x + 20, anchorB.x - 20].map(cx =>
          s("circle", { cx, cy: anchorA.y, r: 13, fill: "#102d35", stroke: "#96d9ca", "stroke-width": 7 })));
        return {
          el: s("g", {}, guides, line),
          draw([a, b], pulley) {
            guides.setAttribute("visibility", pulley ? "visible" : "hidden");
            line.setAttribute("stroke-width", pulley ? 5 : 14);
            line.setAttribute("d", pulley
              ? `M${a.x} ${a.y} V50 a20 20 0 0 1 20 -20 H680 a20 20 0 0 1 20 20 V${b.y}`
              : `M${a.x} ${a.y} L${b.x} ${b.y}`);
          },
        };
      },
      metric: "Downward velocity",
      read: b => `${Math.round(b.vy)} px/s`,
      takeaway: pulley => pulley
        ? "B rises. Each pixel added to A's side comes off B's side."
        : "B follows A down. The rod keeps their centers 140 px apart.",
      explain: (laws, pulley) => [
        pulley
          ? { text: "Only the hanging lengths change. With ratio 1, their sum stays 360 px. Down is positive on both sides.", math: [laws.rope.math, "60 + 300 = 180 + 180"] }
          : { text: "The rod stays vertical. The difference between the two center positions stays 140 px.", math: "250 - 110 = 370 - 230" },
        { text: "A is driven (freeA = 0). Only B can respond (freeB = 1). Project the length rate to a target of zero.", math: laws.project.math },
        { text: pulley ? "The two rates must cancel, so B moves up." : "The rates must match, so B moves down.",
          math: pulley ? ["v_A + v_B = 0", "v_B = -60"] : ["v_B - v_A = 0", "v_B = 60"] },
        { text: "Lean: `Links.direction` and `Links.travel` in `links.lean`. Both trials last 120 ticks, with no impacts or slack." },
      ],
    });
  },
});
