(function (root) {
  const motif = "notched-strata";
  const stage = (id, caption, options) => ({ id, caption, ...options });
  const edge = (from, type, to) => ({ from, type, to });
  const heights = [1, 2, 3, 5, 4, 2, 1];
  const samples = heights.map((height, i) => ({
    id: `strip-${i}`, role: "evidence", visual: "field", position: [(i - 3) * 1.15, height / 2 - 2.5, 0],
    size: [1.04, height, 2.2], rect: [.11 + i * .11, .85 - height * .14, .1, height * .14],
  }));
  const groups = [3, 8, 5].map((n, i) => ({
    id: `bin-${i}`, role: "evidence", visual: "population",
    members: Array.from({ length: n }, (_, j) => `person-${i}-${j}`),
    rect: [.12 + .3 * i, .8 - .075 * n, .16, .075 * n],
  }));
  const studies = [
    {
      id: "loading-bay", title: "One bay sets the pace.", family: "technical-ink", accentRole: "evidence",
      question: "Where does work accumulate?", conclusion: "Five jobs wait at one loading bay. Sorting is not the bottleneck.",
      cast: [
        { id: "bay", role: "subject", visual: "barrier", position: [2.5, 1, 0], size: [1.6, .24, 2], rect: [.67, .28, .14, .42] },
        { id: "jamb", role: "boundary", visual: "barrier", position: [1.8, .16, 0], size: [.2, 1.5, 2] },
        { id: "post", role: "boundary", visual: "barrier", position: [3.2, .16, 0], size: [.2, 1.5, 2] },
        { id: "lane", role: "path", visual: "route", size: [8, .13, 1.7] },
        { id: "jobs", role: "evidence", count: 5, rect: [.17, .39, .45, .2] },
        { id: "roof", role: "boundary", visual: "enclosure", foreground: true, position: [-.8, .9, 0], size: [4.4, .14, 2], rect: [.14, .26, .49, .16] },
      ],
      relationships: [edge("jobs", "flows-to", "bay"), edge("bay", "blocks", "jobs"), edge("roof", "contains", "jobs")],
      composition: { pattern: "corridor-and-gate", focus: "jobs", depth: ["path", "evidence", "subject", "boundary"] },
      staging: [stage("establish", "Follow the lane to its single exit", { view: "structure" }),
        stage("reveal", "Lift the roof to expose the queue", { action: "peel", target: "roof" }),
        stage("inspect", "Count five waiting jobs", { action: "remove", target: "roof", view: "profile", reveals: "blocks" })],
    },
    {
      id: "risk-front", title: "One ridge crosses the line.", family: "data-topographic", accentRole: "hazard",
      question: "Which strip exceeds four metres?", conclusion: "Strip D rises to 5 m, one metre above the 4 m threshold. E meets it exactly.",
      cast: [...samples, { id: "limit", role: "hazard", visual: "barrier", position: [0, 1.5, 1.15], size: [8.6, .09, .12] }],
      relationships: [edge("strip-3", "compares-with", "limit")],
      composition: { pattern: "plan-depth-plan", focus: "strip-3", depth: ["field", "limit"], height: 7 },
      hybrid: { transition: "projection-ambiguity",
        keys: samples.map(({ id }, i) => ({ key: id, spatial: id, source: `#plan-${i}`, target: `#profile-${i}` })),
        phases: [stage("plan", "Locate strip D in plan", { medium: "2d", view: "overview" }),
          stage("tilt", "Tilt the field toward the threshold", { kind: "view", view: "orthographic-summary", reveals: "compares-with" }),
          stage("extrude", "Raise the same seven strips", { kind: "encoding", cameraLocked: true }),
          stage("profile", "Read height in metres", { medium: "2d", exact: true })] },
    },
    {
      id: "crowd", medium: "2d", title: "The middle holds half.", family: "editorial-toon", accentRole: "evidence",
      question: "How many chose the middle option?", conclusion: "8 of 16 people chose B. Each dot still represents one response.",
      cast: [...groups, { id: "base", role: "reference", visual: "surface" },
        ...["left", "right", "top"].map(id => ({ id, role: "atmosphere", dressing: true, motif }))],
      relationships: groups.map(x => edge("base", "supports", x.id)),
      composition: { pattern: "population-and-threshold", focus: "bin-1", depth: ["reference", "evidence"],
        regions: [[0, .8, 1, .2]] },
      staging: [stage("crowd", "Start with sixteen responses"), stage("group", "Sort by answer, keeping every dot"),
        stage("resolve", "Read each column against the same baseline", { hold: true })],
    },
    {
      id: "incident", title: "Clear the crossing.", family: "atmospheric-depth", accentRole: "hazard",
      question: "What stops the delivery?", conclusion: "A fallen barrier cuts the eastbound route. Moving it aside reconnects both stations.",
      cast: [
        { id: "west", role: "subject", position: [-3.1, 0, 0], size: [1.35, 1.6, 1.35], rect: [.12, .38, .17, .32] },
        { id: "east", role: "reference", position: [3.1, 0, 0], size: [1.35, 1.6, 1.35] },
        { id: "road", role: "path", size: [6.2, .18, .75], rect: [.2, .46, .61, .1] },
        { id: "block", role: "hazard", position: [.65, .45, 0], size: [.6, .9, 2.15], foreground: true, rect: [.48, .37, .13, .24] },
        { id: "sky", role: "atmosphere", visual: "landmark", position: [-2, -.55, -2.7], size: [1.2, 2.8, 1.2] },
        { id: "haze", role: "atmosphere", visual: "landmark", position: [-.6, -.55, -2.8], size: [1, 1.9, 1] },
      ],
      relationships: [edge("west", "connects", "east"), edge("block", "blocks", "road")],
      composition: { pattern: "guided-route", focus: "block", depth: ["atmosphere", "path", "hazard"] },
      staging: [stage("establish", "Trace the link between stations", { view: "track" }),
        stage("anchor", "Look down on the obstruction", { view: "overview", reveals: "blocks" }),
        stage("recover", "Move the barrier off the road", { action: "clear", target: "block" })],
    },
  ].map(({ title, family, accentRole, question, conclusion, ...s }) => ({
    ...s, seed: 42, intent: { claim: title, question, model: "explanatory" },
    composition: { copySafe: [0, 0, 1, .09], focusArea: [.08, .13, .84, .73], ...s.composition },
    style: { family, accentRole, motif, secondary: "paired-ticks", forbidden: ["gloss"] },
    accessibility: { conclusion, redundantCues: ["direct-label", "shape", "count"] },
    export: { stage: (s.staging ?? s.hybrid.phases).at(-1).id, ambient: "neutral" }, budget: "standard",
  }));
  if (typeof module === "object" && module.exports) module.exports = studies;
  else root.artStudies = studies;
})(globalThis);
