// Reusable CracktroD3 scientific authoring recipes for the five Test of Time papers.
// Each recipe is synchronous, deterministic, warning-free in strict mode, and compiles
// bounded algorithm/data states into portable CracktroViz scenes.

const W = 880, H = 520;
const NAVY = "#102a3d", BLUE = "#0072b2", AMBER = "#d55e00", TEAL = "#009e73", PURPLE = "#cc79a7", MUTED = "#4b6475", RULE = "#cbd8dc";

// ---------- 1. UpSet coordinated representations ----------
export function compileUpsetRecipe(C, data) {
  const states = [
    { step: "matrix", data, summary: `Membership matrix: ${data.total} services across 4 sets; ${data.queriedMembers.length} match ${data.queryLabel}.` },
    { step: "upset-count", data, summary: `UpSet (${data.mode}, sorted by ${data.sort}): ${data.intersections.length} intersections; ${data.queriedMembers.length} queried.` },
    { step: "upset-dev", data: { ...data, intersections: data.intersections.slice().sort((a, b) => b.deviation - a.deviation || b.count - a.count) },
      summary: `UpSet reordered by independence deviation: API+Auth shows positive co-occurrence excess.` },
    { step: "lattice", data, summary: `Inclusive intersection lattice: ${data.latticeNodes.length} closures from Union (${data.total}) down to multi-set subsets.` },
  ];
  return C.compile({
    width: W, height: H, strict: true,
    states,
    summary: s => s.summary,
    setup(root) {
      root.attr("viewBox", `0 0 ${W} ${H}`).attr("font-family", "sans-serif");
      root.append("g").attr("class", "frame");
      root.append("g").attr("class", "sets");
      root.append("g").attr("class", "cols");
      root.append("g").attr("class", "lattice");
    },
    draw(root, state, d3) {
      const { step, data: d } = state;
      const frame = root.select("g.frame");
      const setsG = root.select("g.sets");
      const colsG = root.select("g.cols");
      const latG = root.select("g.lattice");
      frame.selectAll("*").remove();
      setsG.selectAll("*").remove();
      colsG.selectAll("*").remove();
      latG.selectAll("*").remove();

      if (step === "matrix") {
        const x = d3.scaleBand().domain(d.specs.map(r => r[0])).range([150, 856]).padding(0.18);
        const y = d3.scaleBand().domain(d.setIds).range([70, 320]).padding(0.22);
        const latY = d3.scaleLinear().domain([0, 150]).range([484, 370]);
        const queried = new Set(d.queriedMembers);
        frame.append("text").attr("x", 24).attr("y", 34).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text(`Individual members (${d.total}) · Query: ${d.queryLabel}`);
        frame.append("text").attr("x", 24).attr("y", 360).attr("font-size", 13).attr("font-weight", 700).attr("fill", MUTED)
          .text("Linked p99 latency (ms)");
        setsG.selectAll("text.set-row").data(d.sets, s => s.id).join("text")
          .attr("class", "set-row").attr("x", 134).attr("y", s => y(s.id) + y.bandwidth() / 2)
          .attr("text-anchor", "end").attr("font-size", 14).attr("font-weight", 700).attr("fill", NAVY)
          .text(s => `${s.label} (${s.members.length})`);

        const cols = colsG.selectAll("g.member").data(d.specs, r => r[0]).join("g")
          .attr("class", "member").attr("data-viz-group", r => r[0]);
        cols.append("text").attr("x", r => x(r[0]) + x.bandwidth() / 2).attr("y", 56)
          .attr("text-anchor", "middle").attr("font-size", 10).attr("fill", r => queried.has(r[0]) ? AMBER : MUTED)
          .text(r => r[0].slice(1));
        for (const sid of d.setIds) {
          cols.append("circle")
            .attr("cx", r => x(r[0]) + x.bandwidth() / 2)
            .attr("cy", y(sid) + y.bandwidth() / 2)
            .attr("r", r => r[1].includes(sid) ? 7.5 : 3)
            .attr("fill", r => !r[1].includes(sid) ? RULE : queried.has(r[0]) ? AMBER : NAVY);
        }
        cols.append("circle")
          .attr("cx", r => x(r[0]) + x.bandwidth() / 2)
          .attr("cy", r => latY(r[2]))
          .attr("r", 5)
          .attr("fill", r => queried.has(r[0]) ? AMBER : BLUE);
        return;
      }

      if (step === "lattice") {
        frame.append("text").attr("x", 24).attr("y", 34).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text("Inclusive subset closure lattice (counts include supersets; do not sum)");
        const arrow = d3.linkDirected().x(n => n.x).y(n => n.y).sourceRadius(24).targetRadius(24).headSize(8);
        latG.selectAll("path.edge").data(d.latticeEdges, e => e.id).join("path")
          .attr("class", "edge").attr("d", arrow).attr("fill", "none").attr("stroke", MUTED).attr("stroke-width", 1.8);
        const nodes = latG.selectAll("g.node").data(d.latticeNodes, n => n.id).join("g").attr("class", "node");
        nodes.append("rect").attr("x", n => n.x - 54).attr("y", n => n.y - 20).attr("width", 108).attr("height", 40).attr("rx", 8)
          .attr("fill", "#ffffff").attr("stroke", BLUE).attr("stroke-width", 2);
        nodes.append("text").attr("x", n => n.x).attr("y", n => n.y - 4).attr("text-anchor", "middle")
          .attr("font-size", 11).attr("font-weight", 700).attr("fill", NAVY).text(n => n.label);
        nodes.append("text").attr("x", n => n.x).attr("y", n => n.y + 13).attr("text-anchor", "middle")
          .attr("font-size", 12).attr("font-weight", 700).attr("fill", BLUE).text(n => `n = ${n.count}`);
        return;
      }

      // UpSet (step === "upset-count" or "upset-dev")
      const rows = state.data.intersections;
      const showDev = step === "upset-dev";
      const x = d3.scaleBand().domain(rows.map(r => r.id)).range([210, 660]).padding(0.24);
      const maxCount = Math.max(1, d3.max(rows, r => r.count));
      const barY = d3.scaleLinear().domain([0, maxCount]).range([242, 62]);
      const devY = d3.scaleLinear().domain([-0.15, 0.22]).range([242, 62]);
      const rowY = d3.scaleBand().domain(d.setIds).range([276, 488]).padding(0.2);
      const latX = d3.scaleLinear().domain([0, 150]).range([696, 854]);

      frame.append("text").attr("x", 24).attr("y", 32).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
        .text(showDev ? "UpSet sorted by independence deviation d_I" : `UpSet (${d.mode}) · Query overlay: ${d.queryLabel}`);
      frame.append("text").attr("x", 696).attr("y", 52).attr("font-size", 12).attr("font-weight", 700).attr("fill", MUTED)
        .text("Mean latency (ms)");

      const maxSet = Math.max(1, d3.max(d.sets, s => s.members.length));
      const sizeW = d3.scaleLinear().domain([0, maxSet]).range([0, 74]);
      const setRows = setsG.selectAll("g.set").data(d.sets, s => s.id).join("g").attr("class", "set");
      setRows.append("text").attr("x", 104).attr("y", s => rowY(s.id) + rowY.bandwidth() / 2)
        .attr("text-anchor", "end").attr("font-size", 13).attr("font-weight", 700).attr("fill", NAVY)
        .text(s => `${s.label} (${s.members.length})`);
      setRows.append("rect")
        .attr("x", s => 194 - sizeW(s.members.length)).attr("y", s => rowY(s.id) + rowY.bandwidth() * 0.22)
        .attr("width", s => sizeW(s.members.length)).attr("height", rowY.bandwidth() * 0.56).attr("rx", 3)
        .attr("fill", MUTED).attr("opacity", 0.65);

      if (showDev) {
        frame.append("line").attr("x1", 206).attr("x2", 664).attr("y1", devY(0)).attr("y2", devY(0))
          .attr("stroke", NAVY).attr("stroke-dasharray", "4 3");
      }

      const colG = colsG.selectAll("g.ix").data(rows, r => r.id).join("g")
        .attr("class", "ix").attr("data-viz-group", r => r.id);
      colG.each(function (r, idx) {
        const g = d3.select(this);
        const cx = x(r.id) + x.bandwidth() / 2;
        if (showDev) {
          const y0 = devY(0), y1 = devY(r.deviation);
          g.append("rect").attr("class", "bar")
            .attr("x", x(r.id)).attr("y", Math.min(y0, y1))
            .attr("width", x.bandwidth()).attr("height", Math.max(3, Math.abs(y1 - y0)))
            .attr("fill", r.deviation >= 0 ? BLUE : AMBER);
          g.append("text").attr("x", cx).attr("y", Math.min(y0, y1) - 10)
            .attr("text-anchor", "middle").attr("font-size", 11).attr("font-weight", 700).attr("fill", NAVY)
            .text(`${r.deviation >= 0 ? "+" : ""}${(r.deviation * 100).toFixed(0)}pp`);
        } else {
          const top = barY(r.count), bh = 242 - top;
          g.append("rect").attr("class", "bar")
            .attr("x", x(r.id)).attr("y", top).attr("width", x.bandwidth()).attr("height", bh)
            .attr("fill", BLUE);
          if (r.queryCount > 0) {
            const qh = bh * (r.queryCount / r.count);
            g.append("rect").attr("class", "query-bar")
              .attr("x", x(r.id)).attr("y", 242 - qh).attr("width", x.bandwidth()).attr("height", qh)
              .attr("fill", AMBER);
          }
          g.append("text").attr("x", cx).attr("y", top - 10)
            .attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", 700).attr("fill", NAVY)
            .text(String(r.count));
        }
        const activeIdx = d.setIds.map((sid, k) => r.sets.includes(sid) ? k : -1).filter(k => k >= 0);
        if (activeIdx.length > 1) {
          g.append("line").attr("x1", cx).attr("x2", cx)
            .attr("y1", rowY(d.setIds[activeIdx[0]]) + rowY.bandwidth() / 2)
            .attr("y2", rowY(d.setIds[activeIdx.at(-1)]) + rowY.bandwidth() / 2)
            .attr("stroke", NAVY).attr("stroke-width", 3);
        }
        d.setIds.forEach(sid => {
          const on = r.sets.includes(sid);
          g.append("circle").attr("cx", cx).attr("cy", rowY(sid) + rowY.bandwidth() / 2)
            .attr("r", on ? 8.5 : 3.5).attr("fill", on ? NAVY : RULE);
        });
        // Linked attribute summary row on the right
        const ly = 78 + idx * 42;
        if (ly < 490) {
          g.append("line").attr("x1", latX(r.minLatency)).attr("x2", latX(r.maxLatency))
            .attr("y1", ly).attr("y2", ly).attr("stroke", MUTED).attr("stroke-width", 2);
          g.append("circle").attr("cx", latX(r.meanLatency)).attr("cy", ly).attr("r", 6)
            .attr("fill", r.queryCount > 0 ? AMBER : TEAL);
          g.append("text").attr("x", latX(r.maxLatency) + 8).attr("y", ly)
            .attr("font-size", 11).attr("fill", NAVY).text(`${Math.round(r.meanLatency)}ms`);
        }
      });
    },
  });
}

// ---------- 2. k-Shape temporal alignment & centroid extraction ----------
export function compileKshapeRecipe(C, model) {
  const states = [
    { step: "raw", model, summary: "Raw small multiples: offsets, amplitudes and phase shifts hide two shared waveform shapes." },
    { step: "zscore", model, summary: "Z-normalization removes scale and offset, but Euclidean distance still penalizes phase shifts." },
    { step: "align", model, summary: `Cross-correlation lag curve: NCCc peaks at lag ${model.corr.bestLag} (SBD ${model.corr.sbd}); compare global shift with DTW.` },
    { step: "matrix", model, summary: "Pairwise SBD distance matrix separates Pulse and Recovery clusters and isolates the flatline series." },
    { step: "centroid", model, summary: "Rayleigh-quotient shape centroid preserves the biphasic peak that unaligned averaging flattens." },
  ];
  return C.compile({
    width: W, height: H, strict: true,
    states,
    summary: s => s.summary,
    setup(root) {
      root.attr("viewBox", `0 0 ${W} ${H}`).attr("font-family", "sans-serif");
      root.append("g").attr("class", "header");
      root.append("g").attr("class", "body");
    },
    draw(root, state, d3) {
      const { step, model: m } = state;
      const head = root.select("g.header");
      const body = root.select("g.body");
      head.selectAll("*").remove();
      body.selectAll("*").remove();
      const colorFor = fam => fam === "Pulse" ? BLUE : fam === "Recovery" ? TEAL : fam === "Constant" ? MUTED : AMBER;

      if (step === "raw") {
        head.append("text").attr("x", 24).attr("y", 30).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text("1. Raw series small multiples (unstandardized baselines & shifts)");
        const cells = d3.facetGrid(m.normalized, { x: 24, y: 54, width: 832, height: 440, columns: 3, gap: 22 });
        const allVals = m.normalized.flatMap(s => s.values);
        const yShared = d3.scaleLinear().domain(d3.extent(allVals)).range([1, 0]);
        const panels = body.selectAll("g.cell").data(cells, c => c.key).join("g").attr("class", "cell");
        panels.each(function (cell) {
          const g = d3.select(this);
          const s = cell.item;
          g.append("rect").attr("x", cell.x).attr("y", cell.y).attr("width", cell.width).attr("height", cell.height)
            .attr("rx", 6).attr("fill", "#ffffff").attr("stroke", RULE);
          g.append("text").attr("x", cell.x + 10).attr("y", cell.y + 18).attr("font-size", 12).attr("font-weight", 700)
            .attr("fill", colorFor(s.family)).text(`${s.id} · ${s.family}`);
          const sx = d3.scaleLinear().domain([0, m.length - 1]).range([cell.x + 12, cell.x + cell.width - 12]);
          const sy = v => cell.y + 30 + yShared(v) * (cell.height - 42);
          const ln = d3.line((_, i) => sx(i), v => sy(v));
          g.append("path").attr("d", ln(s.values)).attr("fill", "none").attr("stroke", colorFor(s.family)).attr("stroke-width", 2.4);
        });
        return;
      }

      if (step === "zscore") {
        head.append("text").attr("x", 24).attr("y", 30).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text("2. Z-normalized Pulse twins (mean 0, SD 1): Euclidean point-to-point mismatch at lag 0");
        const sx = d3.scaleLinear().domain([0, m.length - 1]).range([64, 840]);
        const sy = d3.scaleLinear().domain([-2.6, 2.8]).range([468, 72]);
        body.append("line").attr("x1", 64).attr("x2", 840).attr("y1", sy(0)).attr("y2", sy(0)).attr("stroke", RULE);
        const a = m.normalized[0].z.values, b = m.normalized[2].z.values;
        for (let t = 0; t < m.length; t += 2) {
          body.append("line").attr("x1", sx(t)).attr("x2", sx(t)).attr("y1", sy(a[t])).attr("y2", sy(b[t]))
            .attr("stroke", AMBER).attr("stroke-dasharray", "3 3").attr("opacity", 0.65);
        }
        const ln = d3.line((_, i) => sx(i), v => sy(v));
        body.append("path").attr("d", ln(a)).attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 3);
        body.append("path").attr("d", ln(b)).attr("fill", "none").attr("stroke", TEAL).attr("stroke-width", 3);
        body.append("text").attr("x", 72).attr("y", 92).attr("font-size", 13).attr("font-weight", 700).attr("fill", BLUE).text("p1 (reference)");
        body.append("text").attr("x", 220).attr("y", 92).attr("font-size", 13).attr("font-weight", 700).attr("fill", TEAL).text("p3 (shifted +9 samples)");
        return;
      }

      if (step === "align") {
        head.append("text").attr("x", 24).attr("y", 30).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text(`3. Cross-correlation NCCc vs unbiased NCCu · Active alignment: ${m.method.toUpperCase()} (lag ${m.activeLag})`);
        const lx = d3.scaleLinear().domain([-(m.length - 1), m.length - 1]).range([70, 840]);
        const ly = d3.scaleLinear().domain([-1.2, 2.2]).range([242, 62]);
        body.append("line").attr("x1", 70).attr("x2", 840).attr("y1", ly(0)).attr("y2", ly(0)).attr("stroke", RULE);
        const lnU = d3.line((_, i) => lx(m.corr.lags[i]), v => ly(v));
        body.append("path").attr("d", lnU(m.corr.nccU)).attr("fill", "none").attr("stroke", MUTED).attr("stroke-dasharray", "4 3").attr("stroke-width", 1.8);
        body.append("path").attr("d", lnU(m.corr.nccC)).attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 3);
        body.append("circle").attr("cx", lx(m.corr.bestLag)).attr("cy", ly(m.corr.maxCorrelation)).attr("r", 6).attr("fill", AMBER);
        body.append("text").attr("x", 74).attr("y", 78).attr("font-size", 12).attr("font-weight", 700).attr("fill", BLUE)
          .text(`NCCc peak = ${m.corr.maxCorrelation} at lag ${m.corr.bestLag}`);
        body.append("text").attr("x", 420).attr("y", 78).attr("font-size", 12).attr("fill", MUTED)
          .text("Dashed: NCCu boundary inflation");

        // Bottom alignment correspondence
        const sx = d3.scaleLinear().domain([0, m.length - 1]).range([70, 840]);
        const yTop = d3.scaleLinear().domain([-2.5, 2.5]).range([364, 286]);
        const yBot = d3.scaleLinear().domain([-2.5, 2.5]).range([496, 418]);
        const ref = m.normalized[0].z.values;
        const shown = m.method === "sbd" ? m.shiftedCandidate : m.target;
        for (const [i, j] of m.dtwPairs) {
          const jPlot = m.method === "sbd" ? i : j;
          body.append("line").attr("x1", sx(i)).attr("y1", yTop(ref[i])).attr("x2", sx(jPlot)).attr("y2", yBot(shown[jPlot]))
            .attr("stroke", AMBER).attr("opacity", 0.45).attr("stroke-width", 1.3);
        }
        body.append("path").attr("d", d3.line((_, i) => sx(i), v => yTop(v))(ref)).attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 2.6);
        body.append("path").attr("d", d3.line((_, i) => sx(i), v => yBot(v))(shown)).attr("fill", "none").attr("stroke", TEAL).attr("stroke-width", 2.6);
        return;
      }

      if (step === "matrix") {
        head.append("text").attr("x", 24).attr("y", 30).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text("4. Pairwise Shape-Based Distance (SBD in [0, 2]; darker blue = closer shape)");
        const ids = m.normalized.map(s => s.id);
        const xBand = d3.scaleBand().domain(ids).range([160, 570]).padding(0.06);
        const yBand = d3.scaleBand().domain(ids).range([82, 492]).padding(0.06);
        const color = d3.scaleSequential([1.3, 0], d3.interpolateBlues).clamp(true);
        ids.forEach((ri, i) => {
          body.append("text").attr("x", 148).attr("y", yBand(ri) + yBand.bandwidth() / 2)
            .attr("text-anchor", "end").attr("font-size", 12).attr("font-weight", 700).attr("fill", NAVY).text(ri);
          body.append("text").attr("x", xBand(ri) + xBand.bandwidth() / 2).attr("y", 66)
            .attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", 700).attr("fill", NAVY).text(ri);
          ids.forEach((cj, j) => {
            const dVal = m.matrix[i][j];
            body.append("rect").attr("x", xBand(cj)).attr("y", yBand(ri)).attr("width", xBand.bandwidth()).attr("height", yBand.bandwidth())
              .attr("fill", color(dVal)).attr("stroke", "#ffffff");
          });
        });
        body.append("text").attr("x", 602).attr("y", 156).attr("font-size", 13).attr("font-weight", 700).attr("fill", BLUE).text("Pulse block (SBD < 0.08)");
        body.append("text").attr("x", 602).attr("y", 326).attr("font-size", 13).attr("font-weight", 700).attr("fill", TEAL).text("Recovery block");
        body.append("text").attr("x", 602).attr("y", 442).attr("font-size", 13).attr("fill", MUTED).text("c1 constant: SBD = 1.0");
        return;
      }

      // step === "centroid"
      head.append("text").attr("x", 24).attr("y", 30).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
        .text("5. Rayleigh-quotient shape centroid (±1 SD band) vs unaligned arithmetic mean");
      const sx = d3.scaleLinear().domain([0, m.length - 1]).range([58, 560]);
      const sy = d3.scaleLinear().domain([-2.4, 2.8]).range([468, 76]);
      const bandArea = d3.area().x(d => sx(d.t)).y0(d => sy(d.low)).y1(d => sy(d.high));
      body.append("path").attr("d", bandArea(m.spread)).attr("fill", BLUE).attr("opacity", 0.2);
      body.append("path").attr("d", d3.line((_, i) => sx(i), v => sy(v))(m.unalignedMean))
        .attr("fill", "none").attr("stroke", AMBER).attr("stroke-width", 2.8).attr("stroke-dasharray", "6 4");
      body.append("path").attr("d", d3.line((_, i) => sx(i), v => sy(v))(m.centroid))
        .attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 3.6);
      body.append("text").attr("x", 66).attr("y", 94).attr("font-size", 13).attr("font-weight", 700).attr("fill", BLUE).text("k-Shape eigenvector centroid");
      body.append("text").attr("x", 66).attr("y", 118).attr("font-size", 13).attr("font-weight", 700).attr("fill", AMBER).text("Dashed: unaligned arithmetic mean");

      // Convergence inset on the right
      const cx = d3.scaleLinear().domain([0, 4]).range([620, 844]);
      const cy = d3.scaleLinear().domain([0, 0.75]).range([450, 120]);
      body.append("text").attr("x", 620).attr("y", 94).attr("font-size", 13).attr("font-weight", 700).attr("fill", NAVY).text("Cluster mean SBD by iter");
      body.append("line").attr("x1", 620).attr("x2", 844).attr("y1", 450).attr("y2", 450).attr("stroke", NAVY);
      body.append("path").attr("d", d3.line(d => cx(d.iter), d => cy(d.sbd))(m.convergence))
        .attr("fill", "none").attr("stroke", TEAL).attr("stroke-width", 3);
      body.selectAll("circle.conv").data(m.convergence, d => d.iter).join("circle").attr("class", "conv")
        .attr("cx", d => cx(d.iter)).attr("cy", d => cy(d.sbd)).attr("r", 5).attr("fill", TEAL);
    },
  });
}

// ---------- 3. RRT* incremental spatial exploration & rewiring ----------
export function compileRrtStarRecipe(C, run, arena) {
  return C.compile({
    width: W, height: H, strict: true,
    states: run.states,
    summary: s => `${run.algorithm.toUpperCase()} (seed ${run.seed}) · ${s.label}: ${s.nodes.length} vertices${s.cost !== null ? `, best path cost ${s.cost}` : ", no goal path yet"}.`,
    setup(root) {
      root.attr("viewBox", `0 0 ${W} ${H}`).attr("font-family", "sans-serif");
      root.append("g").attr("class", "density");
      root.append("g").attr("class", "arena");
      root.append("g").attr("class", "edges");
      root.append("g").attr("class", "extras");
      root.append("g").attr("class", "path");
      root.append("g").attr("class", "nodes");
      root.append("g").attr("class", "overlay");
    },
    draw(root, state, d3) {
      const plotW = state.compareSeeds ? 460 : 620;
      const sx = d3.scaleLinear().domain(arena.bounds[0]).range([28, 28 + plotW]);
      const sy = d3.scaleLinear().domain(arena.bounds[1]).range([54, 492]);
      const scaleR = plotW / 100;

      const densG = root.select("g.density");
      const arenaG = root.select("g.arena");
      const edgesG = root.select("g.edges");
      const extraG = root.select("g.extras");
      const pathG = root.select("g.path");
      const nodesG = root.select("g.nodes");
      const overG = root.select("g.overlay");
      densG.selectAll("*").remove();
      arenaG.selectAll("*").remove();
      extraG.selectAll("*").remove();
      pathG.selectAll("*").remove();
      overG.selectAll("*").remove();

      arenaG.append("rect").attr("x", sx(0)).attr("y", sy(0)).attr("width", plotW).attr("height", 438)
        .attr("rx", 8).attr("fill", "#f8fbfb").attr("stroke", RULE).attr("stroke-width", 2);
      arenaG.append("text").attr("x", 28).attr("y", 32).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
        .text(`${state.label} · ${run.algorithm.toUpperCase()} seed ${run.seed}`);

      if (state.nodes.length >= 12) {
        const cw = plotW / 10, ch = 438 / 6;
        run.density.forEach((row, r) => row.forEach((cnt, c) => {
          if (!cnt) return;
          densG.append("rect").attr("x", 28 + c * cw).attr("y", 54 + r * ch).attr("width", cw).attr("height", ch)
            .attr("fill", TEAL).attr("opacity", Math.min(0.18, cnt * 0.025));
        }));
      }

      arenaG.selectAll("rect.obs").data(arena.obstacles, o => o.id).join("rect").attr("class", "obs")
        .attr("x", o => sx(o.min[0])).attr("y", o => sy(o.min[1]))
        .attr("width", o => sx(o.max[0]) - sx(o.min[0]))
        .attr("height", o => sy(o.max[1]) - sy(o.min[1]))
        .attr("rx", 4).attr("fill", "#cad6dc").attr("stroke", MUTED);

      arenaG.append("circle").attr("cx", sx(arena.goal.center[0])).attr("cy", sy(arena.goal.center[1]))
        .attr("r", arena.goal.radius * scaleR).attr("fill", "#e3f2ed").attr("stroke", TEAL).attr("stroke-width", 2.5);
      arenaG.append("text").attr("x", sx(arena.goal.center[0])).attr("y", sy(arena.goal.center[1]) - arena.goal.radius * scaleR - 10)
        .attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", 700).attr("fill", TEAL).text("Goal");

      const byId = new Map(state.nodes.map(n => [n.id, n]));
      const treeEdges = state.nodes.filter(n => n.parent && byId.has(n.parent)).map(n => ({
        id: n.id,
        parent: n.parent,
        source: [sx(byId.get(n.parent).x), sy(byId.get(n.parent).y)],
        target: [sx(n.x), sy(n.y)],
        rewired: state.rewired?.nodeId === n.id,
      }));
      const arrow = d3.linkDirected().sourceRadius(3).targetRadius(4).headSize(6);
      edgesG.selectAll("path.tree-edge").data(treeEdges, e => e.id).join("path")
        .attr("class", "tree-edge")
        .attr("d", arrow)
        .attr("fill", "none")
        .attr("stroke", e => e.rewired ? AMBER : "#5a7c92")
        .attr("stroke-width", e => e.rewired ? 3.2 : 1.6)
        .attr("data-topology", e => e.parent);

      state.extraEdges.forEach(e => {
        extraG.append("line").attr("x1", sx(e.x1)).attr("y1", sy(e.y1)).attr("x2", sx(e.x2)).attr("y2", sy(e.y2))
          .attr("stroke", PURPLE).attr("opacity", 0.35);
      });
      state.rejected.forEach(r => {
        extraG.append("line").attr("x1", sx(r.x1)).attr("y1", sy(r.y1)).attr("x2", sx(r.x2)).attr("y2", sy(r.y2))
          .attr("stroke", AMBER).attr("stroke-dasharray", "4 3").attr("stroke-width", 2);
      });

      if (state.path.length > 1) {
        const pts = state.path.map(id => byId.get(id)).filter(Boolean).map(n => [sx(n.x), sy(n.y)]);
        pathG.append("path").attr("d", d3.line()(pts)).attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 4.5);
      }

      nodesG.selectAll("circle.vertex").data(state.nodes, n => n.id).join("circle")
        .attr("class", "vertex")
        .attr("cx", n => sx(n.x)).attr("cy", n => sy(n.y))
        .attr("r", n => n.id === "n0" ? 6.5 : 3.4)
        .attr("fill", n => n.id === "n0" ? NAVY : state.path.includes(n.id) ? BLUE : "#3b5f75");

      if (state.focusNode && state.nearRadius) {
        overG.append("circle").attr("cx", sx(state.focusNode.x)).attr("cy", sy(state.focusNode.y))
          .attr("r", state.nearRadius * scaleR).attr("fill", "none").attr("stroke", AMBER).attr("stroke-dasharray", "5 4").attr("stroke-width", 2);
      }

      // Right-hand cost improvement curve when space is reserved (non-3D steps)
      if (!state.compareSeeds) {
        const rx0 = 676, rx1 = 856;
        overG.append("text").attr("x", rx0).attr("y", 72).attr("font-size", 13).attr("font-weight", 700).attr("fill", NAVY)
          .text("Best path cost");
        overG.append("line").attr("x1", rx0).attr("x2", rx1).attr("y1", 280).attr("y2", 280).attr("stroke", NAVY);
        const valid = run.costHistory.filter(c => c.step <= state.step && c.cost !== null);
        if (valid.length >= 1) {
          const cx = d3.scaleLinear().domain([1, Math.max(2, run.costHistory.length)]).range([rx0, rx1]);
          const cy = d3.scaleLinear().domain([80, 135]).range([272, 96]).clamp(true);
          if (valid.length >= 2) {
            overG.append("path").attr("d", d3.line(c => cx(c.step), c => cy(c.cost))(valid))
              .attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 2.8);
          }
          const latest = valid.at(-1);
          overG.append("circle").attr("cx", cx(latest.step)).attr("cy", cy(latest.cost)).attr("r", 5).attr("fill", BLUE);
          overG.append("text").attr("x", rx0).attr("y", 312).attr("font-size", 13).attr("font-weight", 700).attr("fill", BLUE)
            .text(`Cost: ${latest.cost}`);
        } else {
          overG.append("text").attr("x", rx0).attr("y", 180).attr("font-size", 12).attr("fill", MUTED).text("Searching for goal...");
        }
        overG.append("text").attr("x", rx0).attr("y", 346).attr("font-size", 12).attr("fill", MUTED)
          .text(`Vertices: ${state.nodes.length}`);
        overG.append("text").attr("x", rx0).attr("y", 372).attr("font-size", 12).attr("fill", AMBER)
          .text(`Rewires total: ${run.rewireCount}`);
      }
    },
  });
}

// ---------- 4. SARSOP belief simplex, prediction & recorded bounds ----------
export function compileSarsopRecipe(C, model) {
  const states = [
    { step: "prior", model, summary: `3-state belief simplex: b0 = [${model.b0.join(", ")}]; hidden truth is sealed from the planner.` },
    { step: "predict", model, summary: `Predict posterior before reveal: Sonar weights Clear (${model.wClear}) vs Echo (${model.wEcho}).` },
    { step: "posterior", model, summary: `Bayes update moves b0 to [${model.clearPost.belief.map(v => v.toFixed(2)).join(", ")}]; strict bound check ${model.bounds[2].pruned ? "prunes" : "retains"} Commit.` },
    { step: "recorded", model, summary: `Recorded AdaCompNUS/sarsop Tiger.log convergence: bound gap closes to 0.001 without a C++ runtime.` },
  ];
  return C.compile({
    width: W, height: H, strict: true,
    states,
    summary: s => s.summary,
    setup(root) {
      root.attr("viewBox", `0 0 ${W} ${H}`).attr("font-family", "sans-serif");
      root.append("g").attr("class", "simplex");
      root.append("g").attr("class", "tree");
    },
    draw(root, state, d3) {
      const { step, model: m } = state;
      const simG = root.select("g.simplex");
      const treeG = root.select("g.tree");
      simG.selectAll("*").remove();
      treeG.selectAll("*").remove();

      if (step === "recorded") {
        treeG.append("text").attr("x", 28).attr("y", 34).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
          .text("Recorded solver trace · AdaCompNUS/sarsop Tiger.log (no C++ runtime required)");
        const tx = d3.scaleLinear().domain([0, 0.46]).range([86, 836]);
        const ty = d3.scaleLinear().domain([-22, 30]).range([456, 76]);
        treeG.append("line").attr("x1", 86).attr("x2", 836).attr("y1", 456).attr("y2", 456).attr("stroke", NAVY);
        const gapArea = d3.area().x(d => tx(d.time)).y0(d => ty(d.lower)).y1(d => ty(d.upper));
        treeG.append("path").attr("d", gapArea(m.recorded)).attr("fill", BLUE).attr("opacity", 0.16);
        treeG.append("path").attr("d", d3.line(d => tx(d.time), d => ty(d.upper))(m.recorded))
          .attr("fill", "none").attr("stroke", AMBER).attr("stroke-width", 3);
        treeG.append("path").attr("d", d3.line(d => tx(d.time), d => ty(d.lower))(m.recorded))
          .attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 3);
        treeG.append("text").attr("x", 104).attr("y", 102).attr("font-size", 13).attr("font-weight", 700).attr("fill", AMBER)
          .text("Sawtooth upper bound V_U(b0)");
        treeG.append("text").attr("x", 104).attr("y", 424).attr("font-size", 13).attr("font-weight", 700).attr("fill", BLUE)
          .text("Alpha-vector lower bound V_L(b0) -> 19.371");
        return;
      }

      // Left: Barycentric 2-simplex
      const tri = d3.barycentric().extent([[36, 82], [412, 430]]);
      const verts = tri.vertices();
      simG.append("text").attr("x", 28).attr("y", 32).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
        .text("Belief 2-simplex B (SYNTHETIC 3-state POMDP)");
      simG.append("text").attr("x", 28).attr("y", 56).attr("font-size", 12).attr("fill", MUTED)
        .text("Hidden world state: [sealed] · Planner sees beliefs only");
      for (const seg of tri.ticks(4)) {
        simG.append("line").attr("x1", seg.a[0]).attr("y1", seg.a[1]).attr("x2", seg.b[0]).attr("y2", seg.b[1])
          .attr("stroke", RULE).attr("stroke-width", 1);
      }
      simG.append("path").attr("d", tri.outline()).attr("fill", "none").attr("stroke", NAVY).attr("stroke-width", 2.2);

      // Reachable R(b0) vs explored hull
      const reachHull = d3.polygonHull(m.reachable.map(tri));
      if (reachHull) {
        simG.append("polygon").attr("points", reachHull.map(p => p.join(",")).join(" "))
          .attr("fill", AMBER).attr("fill-opacity", 0.1).attr("stroke", AMBER).attr("stroke-dasharray", "5 4");
      }
      const expHull = d3.polygonHull(m.explored.map(tri));
      if (expHull) {
        simG.append("polygon").attr("points", expHull.map(p => p.join(",")).join(" "))
          .attr("fill", BLUE).attr("fill-opacity", 0.12).attr("stroke", BLUE);
      }

      ["Channel (1,0,0)", "Shoal (0,1,0)", "Reef (0,0,1)"].forEach((lbl, idx) => {
        const [vx, vy] = verts[idx];
        simG.append("text").attr("x", vx).attr("y", idx === 0 ? vy - 14 : vy + 22)
          .attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", 700).attr("fill", NAVY).text(lbl);
      });

      const p0 = tri(m.b0);
      const pClear = tri(m.clearPost.belief);
      const pEcho = tri(m.echoPost.belief);
      simG.append("circle").attr("cx", p0[0]).attr("cy", p0[1]).attr("r", 7).attr("fill", "#ffffff").attr("stroke", NAVY).attr("stroke-width", 3);
      simG.append("text").attr("x", p0[0] + 12).attr("y", p0[1] + 4).attr("font-size", 12).attr("font-weight", 700).attr("fill", NAVY).text("b0");

      if (step === "posterior") {
        const arrow = d3.linkDirected().sourceRadius(8).targetRadius(8).headSize(8);
        simG.append("path").attr("d", arrow({ source: p0, target: pClear })).attr("fill", "none").attr("stroke", BLUE).attr("stroke-width", 2.8);
        simG.append("path").attr("d", arrow({ source: p0, target: pEcho })).attr("fill", "none").attr("stroke", AMBER).attr("stroke-width", 2.2).attr("stroke-dasharray", "4 3");
        simG.append("circle").attr("cx", pClear[0]).attr("cy", pClear[1]).attr("r", 7.5).attr("fill", BLUE);
        simG.append("circle").attr("cx", pEcho[0]).attr("cy", pEcho[1]).attr("r", 6).attr("fill", AMBER);
      }

      // Right: Forward Action-Observation Tree & Action Bounds [Q_L, Q_U]
      treeG.append("text").attr("x", 456).attr("y", 32).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
        .text("Action bounds [Q_L, Q_U] & weighted observation gaps");
      const bx = d3.scaleLinear().domain([3, 12.5]).range([550, 846]);
      const sonarL = m.bounds[0].lower;
      treeG.append("line").attr("x1", bx(sonarL)).attr("x2", bx(sonarL)).attr("y1", 68).attr("y2", 242)
        .attr("stroke", BLUE).attr("stroke-dasharray", "4 4");

      m.bounds.forEach((b, idx) => {
        const y = 92 + idx * 54;
        const cut = step === "posterior" && b.pruned;
        treeG.append("text").attr("x", 536).attr("y", y).attr("text-anchor", "end")
          .attr("font-size", 13).attr("font-weight", 700).attr("fill", cut ? AMBER : NAVY)
          .text(cut ? `${b.action} (pruned)` : b.action);
        treeG.append("line").attr("x1", bx(b.lower)).attr("x2", bx(b.upper)).attr("y1", y).attr("y2", y)
          .attr("stroke", cut ? AMBER : BLUE).attr("stroke-width", 8).attr("opacity", cut ? 0.35 : 0.9);
        treeG.append("text").attr("x", bx(b.upper) + 8).attr("y", y)
          .attr("font-size", 11).attr("fill", MUTED).text(`[${b.lower}, ${b.upper}]`);
      });

      // Observation priority bars below
      treeG.append("text").attr("x", 456).attr("y", 292).attr("font-size", 14).attr("font-weight", 700).attr("fill", NAVY)
        .text("Sonar observations: p(o | b0, Sonar) × gap");
      const gw = d3.scaleLinear().domain([0, 3.5]).range([0, 240]).clamp(true);
      [
        { obs: "Clear", prob: m.clearPost.prob, w: m.wClear, color: BLUE },
        { obs: "Echo", prob: m.echoPost.prob, w: m.wEcho, color: AMBER },
      ].forEach((row, idx) => {
        const y = 332 + idx * 58;
        treeG.append("text").attr("x", 548).attr("y", y + 12).attr("text-anchor", "end")
          .attr("font-size", 13).attr("font-weight", 700).attr("fill", row.color)
          .text(`${row.obs} (${Math.round(row.prob * 100)}%)`);
        treeG.append("rect").attr("x", 560).attr("y", y).attr("width", Math.max(4, gw(row.w))).attr("height", 24).attr("rx", 4)
          .attr("fill", row.color);
        treeG.append("text").attr("x", 568 + gw(row.w)).attr("y", y + 12)
          .attr("font-size", 12).attr("font-weight", 700).attr("fill", NAVY).text(`w = ${row.w}`);
      });
    },
  });
}

// ---------- 5. PrivBayes probabilistic factorization & stage error ----------
export function compilePrivbayesRecipe(C, model) {
  const states = [
    { step: "population", model, summary: `1. Synthetic population (n = ${model.n}): 4 binary attributes before table construction.` },
    { step: "joint", model, summary: `2. Full 2^4 = 16-cell joint contingency table: sparse cells suffer under per-cell Laplace noise.` },
    { step: "dag", model, summary: `3. Dependency DAG scored by low-sensitivity F (S = 1/n): statistical association, not causality.` },
    { step: "cpts", model, summary: `4. Factorized conditional probability tables (CPTs): higher row counts per cell than the full joint.` },
    { step: "sample", model, summary: `5. Illustrative perturbation (eps = ${model.epsilon}) and ancestral sampling in DAG order.` },
    { step: "compare", model, summary: `6. Original vs synthetic marginals and stage-by-stage TVD error propagation (illustrative only).` },
  ];
  return C.compile({
    width: W, height: H, strict: true,
    states,
    summary: s => s.summary,
    setup(root) {
      root.attr("viewBox", `0 0 ${W} ${H}`).attr("font-family", "sans-serif");
      root.append("g").attr("class", "header");
      root.append("g").attr("class", "anchors");
      root.append("g").attr("class", "stage");
    },
    draw(root, state, d3) {
      const { step, model: m } = state;
      const head = root.select("g.header");
      const anch = root.select("g.anchors");
      const stage = root.select("g.stage");
      head.selectAll("*").remove();
      stage.selectAll("*").remove();

      const palette = d3.schemeOkabeIto;
      head.append("text").attr("x", 24).attr("y", 30).attr("font-size", 15).attr("font-weight", 700).attr("fill", NAVY)
        .text(`PrivBayes pipeline (SYNTHETIC / ILLUSTRATIVE · eps = ${m.epsilon} · not formal DP)`);

      // Persistent attribute identity pills across all 6 stages!
      const dagPos = { Age: [180, 190], Role: [410, 130], Access: [640, 190], Alert: [430, 340] };
      const pillPos = attr => {
        const idx = m.attributes.indexOf(attr);
        if (step === "dag") return dagPos[attr];
        return [140 + idx * 195, 72];
      };
      const attrNodes = anch.selectAll("g.attr").data(m.attributes, a => a).join("g")
        .attr("class", "attr").attr("data-viz-group", a => `attr:${a}`);
      attrNodes.selectAll("rect").data(a => [a]).join("rect")
        .attr("x", a => pillPos(a)[0] - 58).attr("y", a => pillPos(a)[1] - 18)
        .attr("width", 116).attr("height", 36).attr("rx", 18)
        .attr("fill", a => palette[m.attributes.indexOf(a)]).attr("opacity", 0.92);
      attrNodes.selectAll("text").data(a => [a]).join("text")
        .attr("x", a => pillPos(a)[0]).attr("y", a => pillPos(a)[1])
        .attr("text-anchor", "middle").attr("font-size", 13).attr("font-weight", 700).attr("fill", "#ffffff")
        .text(a => a);

      if (step === "population") {
        const barW = d3.scaleLinear().domain([0, 1]).range([0, 460]);
        m.origMarginals.forEach((row, idx) => {
          const y = 148 + idx * 80;
          stage.append("text").attr("x", 160).attr("y", y + 18).attr("text-anchor", "end")
            .attr("font-size", 14).attr("font-weight", 700).attr("fill", NAVY).text(`${row.attribute} = 1`);
          stage.append("rect").attr("x", 180).attr("y", y).attr("width", barW(row.p1)).attr("height", 34).attr("rx", 5)
            .attr("fill", palette[idx]);
          stage.append("text").attr("x", 192 + barW(row.p1)).attr("y", y + 18)
            .attr("font-size", 13).attr("font-weight", 700).attr("fill", NAVY).text(`${Math.round(row.p1 * 100)}% (${Math.round(row.p1 * m.n)}/${m.n})`);
        });
        return;
      }

      if (step === "joint") {
        const cells = m.jointCounts.map((cnt, idx) => ({
          key: idx.toString(2).padStart(4, "0"),
          count: cnt,
        }));
        const grid = d3.facetGrid(cells, { x: 80, y: 120, width: 720, height: 360, columns: 4, gap: 14 });
        grid.forEach(c => {
          stage.append("rect").attr("x", c.x).attr("y", c.y).attr("width", c.width).attr("height", c.height).attr("rx", 6)
            .attr("fill", BLUE).attr("fill-opacity", Math.max(0.08, c.item.count / 45)).attr("stroke", BLUE);
          stage.append("text").attr("x", c.x + c.width / 2).attr("y", c.y + 28).attr("text-anchor", "middle")
            .attr("font-size", 12).attr("fill", MUTED).text(c.item.key);
          stage.append("text").attr("x", c.x + c.width / 2).attr("y", c.y + 56).attr("text-anchor", "middle")
            .attr("font-size", 18).attr("font-weight", 700).attr("fill", NAVY).text(`${c.item.count} rows`);
        });
        return;
      }

      if (step === "dag") {
        const edges = [
          { id: "Age->Role", s: dagPos.Age, t: dagPos.Role, w: 9 },
          { id: "Role->Access", s: dagPos.Role, t: dagPos.Access, w: 11 },
          { id: "Age->Alert", s: dagPos.Age, t: dagPos.Alert, w: 7 },
          { id: "Access->Alert", s: dagPos.Access, t: dagPos.Alert, w: 10 },
        ];
        const arrow = d3.linkDirected().source(e => e.s).target(e => e.t).sourceRadius(50).targetRadius(52).width(e => e.w).headSize(14);
        stage.selectAll("path.dag-edge").data(edges, e => e.id).join("path").attr("class", "dag-edge")
          .attr("d", arrow).attr("fill", BLUE).attr("opacity", 0.72);
        stage.append("text").attr("x", 440).attr("y", 442).attr("text-anchor", "middle")
          .attr("font-size", 14).attr("font-weight", 700).attr("fill", AMBER)
          .text("Statistical dependency edges (selected via low-sensitivity F; not causal interventions)");
        return;
      }

      if (step === "cpts" || step === "sample") {
        const grid = d3.facetGrid(m.cpts, { x: 54, y: 124, width: 772, height: 344, columns: 2, gap: 24 });
        grid.forEach((cell, idx) => {
          const cpt = cell.item;
          stage.append("rect").attr("x", cell.x).attr("y", cell.y).attr("width", cell.width).attr("height", cell.height)
            .attr("rx", 8).attr("fill", "#ffffff").attr("stroke", palette[idx]).attr("stroke-width", 2.2);
          stage.append("text").attr("x", cell.x + 16).attr("y", cell.y + 26).attr("font-size", 14).attr("font-weight", 700).attr("fill", NAVY)
            .text(`Pr*[${cpt.attribute} = 1 | ${cpt.parents}]`);
          const bw = d3.scaleLinear().domain([0, 1]).range([0, cell.width - 130]);
          cpt.p1.forEach((p, k) => {
            const ry = cell.y + 52 + k * 24;
            stage.append("rect").attr("x", cell.x + 16).attr("y", ry).attr("width", Math.max(3, bw(p))).attr("height", 16).attr("rx", 3)
              .attr("fill", palette[idx]);
            stage.append("text").attr("x", cell.x + 24 + bw(p)).attr("y", ry + 9).attr("font-size", 11).attr("fill", NAVY)
              .text(`${Math.round(p * 100)}%`);
          });
        });
        if (step === "sample") {
          stage.append("text").attr("x", 440).attr("y", 494).attr("text-anchor", "middle")
            .attr("font-size", 13).attr("font-weight", 700).attr("fill", TEAL)
            .text(`Topological ancestral sampling order: Age -> Role -> Access -> Alert (${m.n} synthetic rows)`);
        }
        return;
      }

      // step === "compare"
      stage.append("text").attr("x", 54).attr("y", 126).attr("font-size", 14).attr("font-weight", 700).attr("fill", NAVY)
        .text("1-way marginal share (Original vs Synthetic)");
      const mw = d3.scaleLinear().domain([0, 1]).range([0, 250]);
      m.origMarginals.forEach((orig, idx) => {
        const syn = m.synMarginals[idx];
        const y = 158 + idx * 76;
        stage.append("text").attr("x", 126).attr("y", y + 14).attr("text-anchor", "end").attr("font-size", 13).attr("font-weight", 700).attr("fill", NAVY)
          .text(orig.attribute);
        stage.append("rect").attr("x", 140).attr("y", y).attr("width", mw(orig.p1)).attr("height", 18).attr("rx", 3).attr("fill", BLUE);
        stage.append("rect").attr("x", 140).attr("y", y + 22).attr("width", mw(syn.p1)).attr("height", 18).attr("rx", 3).attr("fill", AMBER);
        stage.append("text").attr("x", 148 + Math.max(mw(orig.p1), mw(syn.p1))).attr("y", y + 19).attr("font-size", 11).attr("fill", MUTED)
          .text(`${Math.round(orig.p1 * 100)}% vs ${Math.round(syn.p1 * 100)}%`);
      });

      // Right: Error propagation across stages
      stage.append("text").attr("x", 490).attr("y", 126).attr("font-size", 14).attr("font-weight", 700).attr("fill", NAVY)
        .text("Cumulative joint TVD across stages");
      const ew = d3.scaleLinear().domain([0, 0.45]).range([0, 260]).clamp(true);
      m.stageErrors.forEach((er, idx) => {
        const y = 176 + idx * 90;
        stage.append("text").attr("x", 490).attr("y", y - 10).attr("font-size", 13).attr("font-weight", 700).attr("fill", NAVY)
          .text(`${er.stage}: TVD = ${er.tvd}`);
        stage.append("rect").attr("x", 490).attr("y", y).attr("width", Math.max(4, ew(er.tvd))).attr("height", 28).attr("rx", 4)
          .attr("fill", idx === 0 ? TEAL : idx === 1 ? AMBER : PURPLE);
      });
    },
  });
}
