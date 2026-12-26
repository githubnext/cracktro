// Synthetic inputs shared by the presentation, replay tests and layout benchmark.
export default (() => {
  /** @template {CracktroViz.Engine} K
   * @typedef {{ engine: K, topic: string, question: string, source: string,
   * control: [string, number, number, number, number],
   * views(value: number): { title: string, result: string, reading: string, config: CracktroViz.Config<K> }[] }} Study */
  /** @template {CracktroViz.Config<CracktroViz.Engine>} T
   * @param {string} title @param {string} result @param {string} reading @param {T} config */
  const view = (title, result, reading, config) => ({ title, result, reading, config });
  /** @type {[string, number, number, number][]} */
  const profiles = [
    ["A", 32, 8, 80], ["B", 56, 5, 96], ["C", 88, 3, 70],
    ["D", 42, 6, 58], ["E", 74, 4, 88], ["F", 64, 7, 105],
  ];
  const pools = profiles.map(([id, ms, cost, jobs]) => ({ id, values: { ms, cost, jobs } }));
  const names = rows => rows.map(row => row.id).join(", ");
  /** @param {string} source @param {string} target @param {number} value */
  const link = (source, target, value) => ({ source, target, value });
  /** @param {number} pass */
  function deliveries(pass) {
    return [link("Fast", "Ship", pass - 20), link("Fast", "Hold", 85 - pass),
      link("Full", "Ship", 20), link("Full", "Hold", 15)];
  }

  /** @type {Study<"flow">} */
  const flow = {
    engine: "flow", topic: "Release engineering", question: "Where do the held builds come from?",
    source: "100 builds  /  ribbon width = builds", control: ["Builds shipped", 50, 80, 5, 70],
    views(pass) {
      const basic = { links: deliveries(pass), iterations: 0 };
      /** @type {CracktroViz.Config<"flow">} */
      const routed = { ...basic, conservation: "strict",
        links: [link("Queue", "Fast", 65), link("Queue", "Full", 35), ...deliveries(pass)] };
      return [
        view("Split", `${100 - pass} held`, `Of 100 builds, ${pass} ship. Follow the two ribbons into Hold to distinguish the test lanes.`, basic),
        view("Route", `${85 - pass} fast, 15 full`, "The queue sends 65 builds to fast tests and 35 to full tests. Change the fast pass count: every build must still exit once.", routed),
        view("Chord", `${pass} shipped`, "Read the same transfers around the ring. The arrows point to the receivers. Do not add the two hops as separate builds.", { ...routed, kind: "chord" }),
      ];
    },
  };
  /** @type {Study<"hierarchy">} */
  const hierarchy = {
    engine: "hierarchy", topic: "Release engineering", question: "How much of the fast lane ships?",
    source: "Same 100 builds  /  area or width = builds", control: flow.control,
    views(pass) {
      const links = deliveries(pass);
      const root = { id: "Queue", children: ["Fast", "Full"].map(id => ({ id,
        children: links.filter(d => d.source === id).map(d =>
          ({ id: `${id}:${d.target}`, label: `${d.target} ${d.value}`, value: d.value })) })) };
      return [
        view("Map", "65 of 100", "The larger branch is Fast. Rectangles partition each lane by outcome without counting a build twice.", { root }),
        view("Zoom", `${pass - 20} of 65`, "Keep only Fast. Its area now fills the frame, but the denominator is 65, not the entire queue.", { root, focus: "Fast" }),
        view("Icicle", `${pass} of 100`, "Roll up to the queue. Read down a branch for ownership and across the bottom row for both lanes' outcomes.", { root, view: "icicle" }),
      ];
    },
  };
  /** @type {Study<"matrix">} */
  const matrix = {
    engine: "matrix", topic: "Service architecture", question: "Which services depend on each other?",
    source: "6 services  /  row calls column", control: ["Return links", 0, 3, 1, 2],
    views(n) {
      const rows = ["Web", "SQL", "Log", "API", "Job", "Auth"];
      /** @type {[string, string][]} */
      const back = [["SQL", "Job"], ["Auth", "API"], ["Log", "SQL"]];
      /** @satisfies {CracktroViz.Config<"matrix">} */
      const graph = { kind: "dependency", rows, entries: [
        ["Web", "API"], ["API", "SQL"], ["Job", "SQL"], ["API", "Auth"], ["Job", "Log"], ["SQL", "Log"], ...back.slice(0, n),
      ] };
      return [
        view("Links", `${graph.entries.length} calls`, "Follow arrowheads. Add return links to turn a one-way call chain into a cycle.", { ...graph, view: "network" }),
        view("Cells", `${n} returns`, "Each arrow becomes one cell. A mirrored pair on opposite sides of the diagonal means two services call each other.", graph),
        view("Blocks", ["No cycles", "SQL + Job", "Two cycles", "Two blocks"][n],
          ["Every service stands alone.", "SQL and Job reach each other.", "SQL and Job form one block; API and Auth form another.", "Log joins the SQL and Job block. API and Auth still form a separate pair."][n] +
          " Grouping by mutual reachability changes order, not calls.", { ...graph, order: "blocks" }),
      ];
    },
  };

  /** @type {Study<"plot">} */
  const plot = {
    engine: "plot", topic: "Runner experiments", question: "Is the slow tail coming from one pool?",
    source: "72 trials  /  latency in milliseconds", control: ["Extra wait in C (ms)", 0, 36, 4, 16],
    views(delay) {
      const data = pools.flatMap(({ id, values }) => [-12,-9,-7,-5,-2,0,0,1,3,5,8,14].map((offset, i) =>
        ({ id: `${id}:${i}`, value: values.ms + offset + (id === "C" ? delay : 0), group: `Pool ${id}` })));
      /** @satisfies {CracktroViz.Config<"plot">} */
      const sample = { data, domain: [0, 144] };
      return [
        view("Bins", `${data.filter(d => d.value >= 96).length} at 96 ms or more`, "Each bar counts a 12 ms interval across all six pools. A long tail alone cannot identify its source.", { ...sample, bins: 12 }),
        view("Ridges", `C peaks near ${88 + delay} ms`, "Separate the same runs by pool. Gaussian smoothing uses a 5 ms bandwidth and a common density scale.", { ...sample, view: "ridgeline", bandwidth: 5 }),
        view("Swarm", `Max ${102 + delay} ms`, "The rightmost dot is a trial in C. Each dot keeps its measured time; vertical offsets only separate collisions.", { ...sample, view: "beeswarm", radius: 7 }),
      ];
    },
  };
  /** @type {Study<"multivariate">} */
  const multivariate = {
    engine: "multivariate", topic: "Runner experiments", question: "Which profiles fit the hourly budget?",
    source: "6 pools  /  ms, USD per hour, jobs per second", control: ["Budget (USD/h)", 4, 8, 1, 6],
    views(limit) {
      /** @type {CracktroViz.Config<"multivariate">} */
      const base = { axes: [{ id: "ms", label: "Latency (ms)", domain: [0, 100] }, { id: "cost", label: "USD/h", domain: [0, 10] },
        { id: "jobs", label: "Jobs/s", domain: [0, 120] }], rows: pools, filters: { cost: [0, limit] } };
      const ok = pools.filter(p => p.values.cost <= limit);
      const c = pools.find(p => p.id === "C").values;
      return [
        view("Profiles", `${ok.length} qualify`, `Pools ${names(ok)} meet the budget. Each line connects latency, price and throughput. Lower is better on the first two axes only.`, base),
        view("Reorder", names(ok), "Move throughput beside latency. Trace pool C across the same axes in a different order. Its values stay fixed; the slopes change.", { ...base, order: ["ms", "jobs", "cost"] }),
        view("Pairs", "Cheapest: C", `Read x by column and y by row. C has the lowest price ($${c.cost}/h) and highest latency (${c.ms} ms). It handles ${c.jobs} jobs/s.`, { ...base, view: "matrix" }),
      ];
    },
  };
  /** @type {Study<"sets">} */
  const sets = {
    engine: "sets", topic: "Runner experiments", question: "Can one pool meet every requirement?",
    source: "6 pools  /  latency, cost and throughput gates", control: ["Minimum jobs/s", 60, 100, 5, 85],
    views(rate) {
      /** @param {(values: typeof pools[number]["values"]) => boolean} test */
      const members = test => pools.filter(p => test(p.values)).map(p => p.id);
      const sets = [{ id: "Fast", members: members(v => v.ms <= 60) }, { id: "Cheap", members: members(v => v.cost <= 6) },
        { id: "Busy", members: members(v => v.jobs >= rate) }];
      const all = members(v => v.ms <= 60 && v.cost <= 6 && v.jobs >= rate);
      return [
        view("Members", `${sets[2].members.length} busy`, "Fast means at most 60 ms. Cheap means at most $6/h. Busy means meeting the adjustable throughput target.", { sets, view: "matrix" }),
        view("UpSet", all.length ? "One meets all three" : "None meet all three", "Each bar counts one exact combination. Read the connected dots below it, not the sum of overlapping set sizes.", { sets }),
        view("Venn", all.length ? "Only B" : "No match", "The middle region requires all three gates. Read the printed counts: these circles show membership, not proportional area.", { sets, view: "venn" }),
      ];
    },
  };
  /** @type {Study<"decision">} */
  const decision = {
    engine: "decision", topic: "Runner experiments", question: "Is faster throughput worth the price?",
    source: "6 pools  /  minimize x, maximize jobs per second", control: ["Latency ceiling (ms)", 50, 90, 5, 70],
    views(limit) {
      const options = pools.filter(p => p.values.ms <= limit);
      /** @param {typeof pools} rows @param {"cost" | "ms"} axis @returns {CracktroViz.Config<"decision">} */
      const project = (rows, axis) => ({ xLabel: axis === "cost" ? "USD/h" : "ms", yLabel: "Jobs/s",
        xDomain: [0, axis === "cost" ? 10 : 100], yDomain: [0, 120],
        points: rows.map(({ id, values }) => ({ id, x: values[axis], y: values.jobs })) });
      return [
        view("Cost", "B beats D", "At baseline B delivers 96 jobs/s for $5/h. D costs more and delivers less. Filled dots form the Pareto frontier.", project(pools, "cost")),
        view("Constrain", `${options.length} candidates`, "Apply the latency ceiling before finding the frontier. A formerly dominated option can become efficient if its rival is excluded.", project(options, "cost")),
        view("Latency", `Fastest: A`, "Keep the candidates but replace price with latency. The steps connect observed options; points in between are not offers.", project(options, "ms")),
      ];
    },
  };

  const axis = radius => Array.from({ length: radius * 2 + 1 }, (_, i) => (i - radius) / 4);
  const x = axis(10), y = axis(6);
  /** @type {Study<"field">} */
  const field = {
    engine: "field", topic: "Thermal design", question: "Where does heat leave the chip?",
    source: "21 by 13 samples  /  temperature above ambient", control: ["Power (%)", 60, 140, 10, 100],
    views(power) {
      const g = power / 100;
      /** @type {CracktroViz.Point[]} */
      const seeds = [[-1,.49], [-1,.01], [-.76,.25], [-1.24,.25], [1,-.01], [1,-.49], [1.24,-.25]];
      /** @type {CracktroViz.Config<"field">} */
      const base = { x, y, peaks: [{ at: [-1,.25], amplitude: g, sigma: .5 }, { at: [1,-.25], amplitude: .68*g, sigma: .5 }],
        glyphs: false, levels: [.1,.25,.4,.55,.7,.85,1,1.15,1.3],
        summary: `At ${power}% power, the left peak reaches about ${g.toFixed(2)} above ambient; the right peak reaches ${(g * .68).toFixed(2)}.` };
      return [
        view("Contours", "Two hot spots", "Each loop joins equal temperatures. The left source runs hotter. Increase power to expand the area above each fixed threshold.", { ...base, filled: false }),
        view("Flux", "Outward flow", "Arrows follow the negative temperature gradient. White streamlines trace the steady field; dots show particles after 0.5 time units.", {
          ...base, glyphs: true, stride: 2, streamlines: { seeds }, particles: { seeds, dt: .05, steps: 10 } }),
        view("Relief", `Peak near ${g.toFixed(1)}`, "Lift the same samples into a surface. Height represents temperature, not chip thickness. Use the contours for positions.", base),
      ];
    },
  };
  /** @type {Study<"dynamics">} */
  const dynamics = {
    engine: "dynamics", topic: "Nonlinear mechanics", question: "Which well captures the oscillator?",
    source: "Unforced Duffing  /  position and velocity", control: ["Well parameter", .5, 1.5, .1, 1],
    views(parameter) {
      const model = "unforced-duffing";
      /** @type {CracktroViz.Config<"dynamics">} */
      const phase = { model, parameter, seeds: [[-.35, 1.1], [-.35, -.4]], steps: 320, dt: .05 };
      return [
        view("Paths", "Two launches", "Start at the same position with different velocities. Follow the numerical paths for 16 time units toward the stable wells.", { ...phase, field: 0, nullclines: 0 }),
        view("Basins", "361 trials", "Each cell estimates a destination by numerical integration. The curved boundary separates initial conditions, not physical walls.", { ...phase, view: "basins", grid: 19, field: 9 }),
        view("Branches", `Wells at ±${Math.sqrt(parameter).toFixed(2)}`, "Sweep the parameter from -1 to the chosen value. For positive values two stable branches emerge. These positions are analytical, unlike the paths.", { model, view: "bifurcation", range: [-1, parameter] }),
      ];
    },
  };
  /** @type {Study<"math">} */
  const math = {
    engine: "math", topic: "Harmonic motion", question: "Can a closed orbit tell time?",
    source: "Ideal oscillator  /  two periods, time in radians", control: ["Amplitude", .6, 1.4, .1, 1],
    views(amplitude) {
      const f = /** @type {const} */ (["*", amplitude, ["sin", "x"]]);
      const wave = /** @type {const} */ ({ id: "position", kind: "function", f });
      const plane = /** @type {const} */ ({ xDomain: [0, 4 * Math.PI], yDomain: [-1.6, 1.6] });
      return [
        view("Signal", "Two cycles", "Position is amplitude times the sine of time. Increasing amplitude changes the height, not the period.", { ...plane, plots: [wave] }),
        view("Slope", `Initial speed ${amplitude}`, "The second curve estimates velocity by differentiating position. Speed peaks at the center, and vanishes at the turning points.", {
          ...plane, plots: [wave, { id: "velocity", kind: "derivative", f, at: 0 }] }),
        view("Orbit", "One footprint", "Plot position against velocity. Two turns share a circle. Adding elapsed time as depth separates the turns of the numerical trajectory.", {
          xDomain: [-2.56, 2.56], yDomain: [-1.6, 1.6], plots: [{ id: "orbit", kind: "parametric",
            x: ["*", amplitude, ["sin", "t"]], y: ["*", amplitude, ["cos", "t"]], domain: plane.xDomain }] }),
      ];
    },
  };

  return [flow, hierarchy, matrix, plot, multivariate, sets, decision, field, dynamics, math];
})();
