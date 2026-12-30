/* global CracktroDeck, CracktroViz, CracktroD3 */
import {
  UPSET_FIXTURE, computeUpsetLocal,
  buildKshapeStates,
  RRT_ARENA, runLocalSpatialSearch,
  buildSarsopStates,
  PRIVBAYES_FIXTURE, buildPrivbayesStates,
} from "./test-of-time-studies.mjs";
import {
  compileUpsetRecipe,
  compileKshapeRecipe,
  compileRrtStarRecipe,
  compileSarsopRecipe,
  compilePrivbayesRecipe,
} from "./test-of-time-recipes.mjs";

(() => {
  "use strict";
  const { h, slide, create } = CracktroDeck;

  function stopDeckKeys(el) {
    const keys = el.tagName === "SELECT"
      ? /^(Arrow(Up|Down)|Home|End|Page(Up|Down))$/
      : /^(Arrow|Home|End|Page)/;
    el.addEventListener("keydown", event => {
      if (!event.altKey && !event.metaKey && !event.ctrlKey && keys.test(event.key)) event.stopPropagation();
    });
    return el;
  }

  function stepButtons(labels, getCurrent) {
    return labels.map((title, index) => {
      const btn = h("button", { type: "button" }, title);
      btn.addEventListener("click", () => {
        const delta = index - getCurrent();
        for (let k = 0; k < Math.abs(delta); k++) CracktroDeck.deck().step(Math.sign(delta));
      });
      return btn;
    });
  }

  function labShell({ index, id, award, title, badge, source, chartHost, spatialHost, buttons, resultEl, readingEl, controls }) {
    return h("section", { class: "slide tot-lab", "data-study": id },
      h("header", {},
        h("div", {}, h("span", { class: "tot-symbol", "aria-hidden": "true" }), "Test of Time laboratory"),
        h("span", {}, award),
        h("b", {}, `${String(index).padStart(2, "0")} / 05`)),
      h("h1", {}, title),
      h("div", { class: "tot-body" },
        h("figure", {},
          h("div", { class: "tot-view" }, chartHost, spatialHost),
          h("figcaption", {}, h("b", {}, badge), source)),
        h("aside", {},
          h("div", { class: "tot-buttons", role: "group", "aria-label": "Milestone steps" }, buttons),
          h("div", { class: "tot-finding", "aria-live": "polite" }, resultEl, readingEl),
          h("div", { class: "tot-controls" }, ...controls))),
      h("footer", {}, "Left / Right: step milestones", h("span", {}, "Down / Up or Alt + Left / Right: switch paper")));
  }

  // ---------- 1. UpSet ----------
  slide({
    id: "upset",
    build() {
      let sort = "count", mode = "exact", queryKey = "api-auth-no-billing", current = 0, job;
      let model = computeUpsetLocal({ sort, mode, queryKey });
      const initial = compileUpsetRecipe(CracktroD3, model);
      const host = h("div", { class: "tot-chart", "aria-label": "UpSet coordinated representations" });
      const resultEl = h("h2"), readingEl = h("p");
      const titles = ["Matrix", "UpSet", "Deviation", "Lattice"];
      const buttons = stepButtons(titles, () => current);

      const sortSelect = stopDeckKeys(h("select", { id: "upset-sort" },
        h("option", { value: "exact:count" }, "Exact · Cardinality"),
        h("option", { value: "exact:deviation" }, "Exact · Deviation"),
        h("option", { value: "exact:attribute" }, "Exact · Mean latency"),
        h("option", { value: "inclusive:degree" }, "Inclusive · Degree")));
      const querySelect = stopDeckKeys(h("select", { id: "upset-query" },
        h("option", { value: "api-auth-no-billing" }, "API & Auth, not Billing"),
        h("option", { value: "high-degree" }, "Degree >= 3"),
        h("option", { value: "none" }, "No query overlay")));

      const syncText = stepIdx => {
        current = stepIdx;
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === stepIdx)));
        const top = model.intersections[0];
        resultEl.textContent = [
          `${model.queriedMembers.length} of ${model.total} queried`,
          `Top: ${top.id} (${top.count})`,
          `Deviation ${(top.deviation * 100).toFixed(1)} pp`,
          `${model.latticeNodes.length} inclusive closures`,
        ][stepIdx];
        readingEl.textContent = [
          "Each column is one service endpoint; dots link set membership to p99 latency.",
          `Columns sort ${model.mode} intersections by ${model.sort}. Orange bars mark ${model.queryLabel}.`,
          "Positive deviation means the combination occurs more often than independent set rates predict.",
          "Lattice nodes count inclusive supersets; cover links omit transitive shortcuts. Do not sum nodes.",
        ][stepIdx];
      };

      const refresh = async () => {
        job?.abort();
        const currentJob = job = new AbortController();
        const [nextMode, nextSort] = sortSelect.value.split(":");
        mode = nextMode; sort = nextSort; queryKey = querySelect.value;
        try {
          // Run authoritative intersection calculation in the CracktroViz Web Worker.
          await CracktroViz.transform("sets", "intersections", [UPSET_FIXTURE.sets, { mode, attributes: UPSET_FIXTURE.attributes }], { signal: currentJob.signal });
          if (currentJob.signal.aborted) return;
          model = computeUpsetLocal({ sort, mode, queryKey });
          const { scenes } = compileUpsetRecipe(CracktroD3, model);
          syncText(current);
          await CracktroViz.update(host, scenes);
        } catch (err) {
          if (err?.name !== "AbortError") throw err;
        }
      };
      sortSelect.addEventListener("change", refresh);
      querySelect.addEventListener("change", refresh);

      const el = labShell({
        index: 1, id: "upset", award: "InfoVis 2014 · VIS 2024 ToT",
        title: "Which overlapping cohorts drive tail latency?",
        badge: "Synthetic", source: "20 services · Lex et al. (2014) · visdesignlab/upset2",
        chartHost: host, spatialHost: null, buttons, resultEl, readingEl,
        controls: [
          h("label", { htmlFor: sortSelect.id }, "Mode & sort", sortSelect),
          h("label", { htmlFor: querySelect.id }, "Set-algebraic query", querySelect),
        ],
      });
      const story = CracktroViz.story({
        el, host, scenes: initial.scenes, duration: 520,
        onStep: syncText,
        describe: i => initial.scenes[i].summary,
      });
      syncText(0);
      return {
        el, group: "tot", ...story,
        leave() { job?.abort(); story.leave?.(); },
      };
    },
  });

  // ---------- 2. k-Shape ----------
  slide({
    id: "kshape",
    build() {
      let method = "sbd", manualLag = null, current = 0, job;
      let model = buildKshapeStates({ method, manualLag });
      const initial = compileKshapeRecipe(CracktroD3, model);
      const host = h("div", { class: "tot-chart", "aria-label": "k-Shape temporal alignment and clustering" });
      const resultEl = h("h2"), readingEl = h("p");
      const buttons = stepButtons(["Raw", "Z-score", "Align", "SBD", "Centroid"], () => current);

      const methodSelect = stopDeckKeys(h("select", { id: "kshape-method" },
        h("option", { value: "sbd" }, "k-Shape global shift (SBD)"),
        h("option", { value: "euclidean" }, "Euclidean (lag 0)"),
        h("option", { value: "dtw" }, "Constrained DTW warping")));
      const lagInput = stopDeckKeys(h("input", { id: "kshape-lag", type: "range", min: -10, max: 12, step: 1, value: model.corr.bestLag }));
      const lagOut = h("output", { htmlFor: lagInput.id }, `lag ${model.corr.bestLag}`);

      const syncText = stepIdx => {
        current = stepIdx;
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === stepIdx)));
        resultEl.textContent = [
          "9 unaligned series",
          "ED fails on shifted twins",
          `Optimal lag ${model.corr.bestLag} (SBD ${model.corr.sbd})`,
          "2 shape blocks + 2 isolates",
          "Eigenvector keeps peak",
        ][stepIdx];
        readingEl.textContent = [
          "Different baselines, amplitudes and arrival lags hide that p1-p4 share one biphasic pulse.",
          "Z-scoring normalizes amplitude and offset, yet vertical point-to-point residuals remain large.",
          "Coefficient normalization NCCc stays in [-1, 1] and finds the global shift; DTW warps locally.",
          "Pairwise SBD clusters Pulse and Recovery while keeping constant c1 at SBD = 1.0.",
          "Unaligned averaging cancels the pulse; Rayleigh-quotient extraction preserves waveform geometry.",
        ][stepIdx];
      };

      const refresh = async useManual => {
        job?.abort();
        const currentJob = job = new AbortController();
        method = methodSelect.value;
        manualLag = useManual ? lagInput.valueAsNumber : null;
        try {
          await CracktroViz.transform("plot", "alignSeries", [
            model.normalized[0].values, model.normalized[2].values, { method },
          ], { signal: currentJob.signal });
          if (currentJob.signal.aborted) return;
          model = buildKshapeStates({ method, manualLag });
          if (!useManual) lagInput.value = String(model.activeLag);
          lagOut.value = `lag ${model.activeLag}`;
          const { scenes } = compileKshapeRecipe(CracktroD3, model);
          syncText(current);
          await CracktroViz.update(host, scenes);
        } catch (err) {
          if (err?.name !== "AbortError") throw err;
        }
      };
      methodSelect.addEventListener("change", () => refresh(false));
      lagInput.addEventListener("input", () => refresh(true));

      const el = labShell({
        index: 2, id: "kshape", award: "SIGMOD 2015 · SIGMOD 2025 ToT",
        title: "Why do shifted signals represent the same shape?",
        badge: "Synthetic", source: "9 series × 32 samples · Paparrizos & Gravano (2015)",
        chartHost: host, spatialHost: null, buttons, resultEl, readingEl,
        controls: [
          h("label", { htmlFor: methodSelect.id }, "Alignment rule", methodSelect),
          h("label", { htmlFor: lagInput.id }, h("span", {}, "Shift lag ", lagOut), lagInput),
        ],
      });
      const story = CracktroViz.story({
        el, host, scenes: initial.scenes, duration: 520,
        onStep: syncText,
        describe: i => initial.scenes[i].summary,
      });
      syncText(0);
      return {
        el, group: "tot", ...story,
        leave() { job?.abort(); story.leave?.(); },
      };
    },
  });

  // ---------- 3. RRT* (with optional 3D elevation scene on the same Animation Graph) ----------
  slide({
    id: "rrt-star",
    build() {
      let seed = 7, algorithm = "rrt*", current = 0, job;
      let run = runLocalSpatialSearch({ seed, algorithm });
      const initial = compileRrtStarRecipe(CracktroD3, run, RRT_ARENA);
      const host = h("div", { class: "tot-chart", "aria-label": "RRT* incremental spatial search" });
      const spatialHost = h("div", { class: "tot-spatial", "aria-hidden": "true" });
      const resultEl = h("h2"), readingEl = h("p");
      const buttons = stepButtons(["Init", "Sample", "Expand", "Feasible", "Rewire", "Optimize", "3D"], () => current);

      const algoSelect = stopDeckKeys(h("select", { id: "rrt-algo" },
        h("option", { value: "rrt*" }, "RRT* (rewiring tree)"),
        h("option", { value: "rrt" }, "RRT (nearest only)"),
        h("option", { value: "rrg" }, "RRG (cyclic graph)")));
      const seedSelect = stopDeckKeys(h("select", { id: "rrt-seed" },
        h("option", { value: "7" }, "Deterministic seed 7"),
        h("option", { value: "19" }, "Deterministic seed 19"),
        h("option", { value: "42" }, "Deterministic seed 42")));

      const syncText = stepIdx => {
        current = stepIdx;
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === stepIdx)));
        const st = run.states[stepIdx];
        resultEl.textContent = st.cost !== null ? `Best cost ${st.cost}` : `${st.nodes.length} vertices`;
        readingEl.textContent = [
          "Start at (10, 32) facing three rectangular barriers; goal disk sits at (90, 32).",
          "Steer caps each step; dashed orange marks obstacle-rejected proposals.",
          "Vertices fill free corridors while background cells track exploration density.",
          "First feasible path reaches the goal around the outer detour at higher cost.",
          "Inside the shrinking near-ball r_n, RRT* replaces parents to lower descendant path costs.",
          `Progressive rewiring (${run.rewireCount} rewires) straightens the route through the direct passage.`,
          "Compare deterministic seeds and optional 3D cost elevation; planar 2D remains self-sufficient.",
        ][stepIdx];
      };

      const refresh = async () => {
        job?.abort();
        const currentJob = job = new AbortController();
        algorithm = algoSelect.value;
        seed = Number(seedSelect.value);
        try {
          await CracktroViz.transform("decision", "spatialSearch", [{
            algorithm, seed, iterations: 60,
            bounds: RRT_ARENA.bounds, start: RRT_ARENA.start, goal: RRT_ARENA.goal, obstacles: RRT_ARENA.obstacles,
          }], { signal: currentJob.signal });
          if (currentJob.signal.aborted) return;
          run = runLocalSpatialSearch({ seed, algorithm });
          const { scenes } = compileRrtStarRecipe(CracktroD3, run, RRT_ARENA);
          syncText(current);
          await CracktroViz.update(host, scenes);
        } catch (err) {
          if (err?.name !== "AbortError") throw err;
        }
      };
      algoSelect.addEventListener("change", refresh);
      seedSelect.addEventListener("change", refresh);

      const el = labShell({
        index: 3, id: "rrt-star", award: "RSS 2010 · RSS 2022 ToT",
        title: "How does rewiring turn rapid search into optimal paths?",
        badge: "Synthetic", source: "2D/3D obstacle domain · Karaman & Frazzoli (2010)",
        chartHost: host, spatialHost, buttons, resultEl, readingEl,
        controls: [
          h("label", { htmlFor: algoSelect.id }, "Incremental planner", algoSelect),
          h("label", { htmlFor: seedSelect.id }, "Sample stream", seedSelect),
        ],
      });
      const story = CracktroViz.story({
        el, host, scenes: initial.scenes, duration: 480,
        onStep: syncText,
        describe: i => initial.scenes[i].summary,
      });

      // Bind optional 3D cost-relief interpretation onto the same single Animation Graph!
      const geometries = {
        pathLine: { mode: "lines", positions: [-3, 0.2, 0, 3, 1.4, 0] },
      };
      const buildPathGeom = () => {
        const finalState = run.states[5];
        const byId = new Map(finalState.nodes.map(n => [n.id, n]));
        const pts = [];
        for (let i = 1; i < finalState.path.length; i++) {
          const a = byId.get(finalState.path[i - 1]), b = byId.get(finalState.path[i]);
          if (!a || !b) continue;
          pts.push(
            (a.x - 50) / 14, a.cost / 55, (a.y - 32) / 14,
            (b.x - 50) / 14, b.cost / 55, (b.y - 32) / 14,
          );
        }
        if (pts.length >= 6) geometries.pathLine = { mode: "lines", positions: pts };
      };
      buildPathGeom();
      story.graph.scene3D = {
        host: spatialHost,
        geometries,
        camera: { type: "orthographic", height: 5.8, position: [5.5, 5.2, 6.8], target: [0, 0.6, 0] },
        objects: [
          { id: "floor", position: [0, -0.08, 0], scale: [7.4, 0.12, 4.8], color: "#dde7ea" },
          ...RRT_ARENA.obstacles.map(o => ({
            id: o.id,
            position: [((o.min[0] + o.max[0]) / 2 - 50) / 14, 0.45, ((o.min[1] + o.max[1]) / 2 - 32) / 14],
            scale: [(o.max[0] - o.min[0]) / 14, 0.9, (o.max[1] - o.min[1]) / 14],
            color: "#8fa6b2",
          })),
          { id: "cost-path", geometry: "pathLine", color: "#0072b2" },
        ],
      };

      syncText(0);
      return {
        el, group: "tot", ...story,
        leave() { job?.abort(); story.leave?.(); },
      };
    },
  });

  // ---------- 4. SARSOP ----------
  slide({
    id: "sarsop",
    build() {
      let pingAccuracy = 0.85, prediction = null, current = 0, job;
      let model = buildSarsopStates({ pingAccuracy });
      const initial = compileSarsopRecipe(CracktroD3, model);
      const host = h("div", { class: "tot-chart", "aria-label": "SARSOP belief simplex and bound pruning" });
      const resultEl = h("h2"), readingEl = h("p");
      const buttons = stepButtons(["Simplex", "Predict", "Posterior", "Tiger.log"], () => current);

      const predGroup = h("div", { class: "tot-pred", role: "group", "aria-label": "Predict Clear posterior direction" });
      const predButtons = [
        ["channel", "Toward Channel"],
        ["reef", "Toward Reef"],
        ["stay", "Unchanged"],
      ].map(([key, label]) => {
        const b = h("button", { type: "button", "aria-pressed": "false" }, label);
        b.addEventListener("click", () => {
          prediction = key;
          predButtons.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
          if (current < 2) {
            const delta = 2 - current;
            for (let k = 0; k < delta; k++) CracktroDeck.deck().step(1);
          } else syncText(current);
        });
        predGroup.append(b);
        return b;
      });

      const accSlider = stopDeckKeys(h("input", { id: "sarsop-acc", type: "range", min: 65, max: 95, step: 5, value: 85 }));
      const accOut = h("output", { htmlFor: accSlider.id }, "85%");

      const syncText = stepIdx => {
        current = stepIdx;
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === stepIdx)));
        const verdict = prediction === "channel" ? "Correct: Clear boosts Channel."
          : prediction ? "Check likelihoods: Clear favors Channel over Reef."
          : "";
        resultEl.textContent = [
          "b0 = (0.45, 0.30, 0.25)",
          "Predict Clear's effect",
          model.bounds[2].pruned ? "Commit pruned (U < L)" : "Bounds overlap: keep Commit",
          "Gap -> 0.001 (recorded)",
        ][stepIdx];
        readingEl.textContent = [
          "Hidden truth, observed ping, belief point, value bounds, policy and search tree stay distinct.",
          "Before revealing the Bayes update, predict where observing Clear moves belief b0 on the simplex.",
          `${verdict} Posterior Channel mass rises to ${(model.clearPost.belief[0] * 100).toFixed(0)}%; strict U < L governs pruning.`.trim(),
          "Recorded AdaCompNUS/sarsop Tiger.log bounds converge offline without claiming the toy tree is full SARSOP.",
        ][stepIdx];
      };

      const refresh = async () => {
        job?.abort();
        const currentJob = job = new AbortController();
        pingAccuracy = accSlider.valueAsNumber / 100;
        accOut.value = `${accSlider.value}%`;
        try {
          await CracktroViz.transform("decision", "simplexProject", [[0.45, 0.30, 0.25]], { signal: currentJob.signal });
          if (currentJob.signal.aborted) return;
          model = buildSarsopStates({ pingAccuracy });
          const { scenes } = compileSarsopRecipe(CracktroD3, model);
          syncText(current);
          await CracktroViz.update(host, scenes);
        } catch (err) {
          if (err?.name !== "AbortError") throw err;
        }
      };
      accSlider.addEventListener("input", refresh);

      const el = labShell({
        index: 4, id: "sarsop", award: "RSS 2008 · RSS 2021 ToT",
        title: "How do noisy observations update beliefs and prune actions?",
        badge: "Synthetic + Recorded", source: "3-state POMDP + Tiger.log · Kurniawati et al. (2008)",
        chartHost: host, spatialHost: null, buttons, resultEl, readingEl,
        controls: [
          h("div", {}, h("span", { class: "tot-ctl-title" }, "Predict posterior for Clear"), predGroup),
          h("label", { htmlFor: accSlider.id }, h("span", {}, "Sonar accuracy ", accOut), accSlider),
        ],
      });
      const story = CracktroViz.story({
        el, host, scenes: initial.scenes, duration: 520,
        onStep: syncText,
        describe: i => initial.scenes[i].summary,
      });
      syncText(0);
      return {
        el, group: "tot", ...story,
        leave() { job?.abort(); story.leave?.(); },
      };
    },
  });

  // ---------- 5. PrivBayes ----------
  slide({
    id: "privbayes",
    build() {
      let epsilon = 0.4, current = 0, job;
      let model = buildPrivbayesStates({ epsilon });
      const initial = compilePrivbayesRecipe(CracktroD3, model);
      const host = h("div", { class: "tot-chart", "aria-label": "PrivBayes probabilistic structure and sampling" });
      const resultEl = h("h2"), readingEl = h("p");
      const buttons = stepButtons(["Pop", "Joint", "DAG", "CPTs", "Sample", "Compare"], () => current);

      const epsSlider = stopDeckKeys(h("input", { id: "pb-eps", type: "range", min: 0.1, max: 1.6, step: 0.1, value: 0.4 }));
      const epsOut = h("output", { htmlFor: epsSlider.id }, "0.4");

      const syncText = stepIdx => {
        current = stepIdx;
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === stepIdx)));
        resultEl.textContent = [
          "n = 200 individuals",
          "16 joint cells (sparse)",
          "F sensitivity = 1/n",
          "4 factorized CPTs",
          "200 synthetic rows D*",
          `Total TVD = ${model.stageErrors[2].tvd}`,
        ][stepIdx];
        readingEl.textContent = [
          "Attribute color/key anchors stay attached to Age, Role, Access and Alert across all six stages.",
          "Conditioning on all attributes simultaneously splits 200 rows across 16 cells.",
          "Low-sensitivity score F picks statistical parent dependencies; arrows are associative, not causal.",
          "Factorizing into low-degree conditional tables raises rows per cell before adding noise.",
          "Illustrative Laplace noise clips and renormalizes Pr*, then samples D* in topological order.",
          "Stage breakdown separates network approximation, noise perturbation and finite-sample error.",
        ][stepIdx];
      };

      const refresh = async () => {
        job?.abort();
        const currentJob = job = new AbortController();
        epsilon = +epsSlider.valueAsNumber.toFixed(1);
        epsOut.value = String(epsilon);
        try {
          await CracktroViz.transform("multivariate", "compareStages", [
            { rows: PRIVBAYES_FIXTURE.rows }, PRIVBAYES_FIXTURE.dag, { epsilon, count: 100, seed: 42 },
          ], { signal: currentJob.signal });
          if (currentJob.signal.aborted) return;
          model = buildPrivbayesStates({ epsilon });
          const { scenes } = compilePrivbayesRecipe(CracktroD3, model);
          syncText(current);
          await CracktroViz.update(host, scenes);
        } catch (err) {
          if (err?.name !== "AbortError") throw err;
        }
      };
      epsSlider.addEventListener("input", refresh);

      const el = labShell({
        index: 5, id: "privbayes", award: "SIGMOD 2014 · SIGMOD 2024 ToT",
        title: "How does graph factorization preserve signal under noise?",
        badge: "Illustrative", source: `n = ${PRIVBAYES_FIXTURE.n} synthetic · Zhang et al. (2014) · not formal DP`,
        chartHost: host, spatialHost: null, buttons, resultEl, readingEl,
        controls: [
          h("label", { htmlFor: epsSlider.id }, h("span", {}, "Illustrative noise parameter eps = ", epsOut), epsSlider),
        ],
      });
      const story = CracktroViz.story({
        el, host, scenes: initial.scenes, duration: 520,
        onStep: syncText,
        describe: i => initial.scenes[i].summary,
      });
      syncText(0);
      return {
        el, group: "tot", ...story,
        leave() { job?.abort(); story.leave?.(); },
      };
    },
  });

  create({
    scheme: "light",
    sound: false,
    css: `
      .tot-lab { --sea:#006c68; --navy:#102a3d; --blue:#0072b2; --amber:#b84d00; --rule:#b7c8c8;
        background:#f1f5f3; color:var(--navy); box-sizing:border-box;
        padding:56px 92px; font:24px/1.36 var(--sans); font-variant-numeric:tabular-nums; }
      .tot-lab * { box-sizing:border-box; }
      .tot-lab header,.tot-lab footer,.tot-lab figcaption {
        display:flex; align-items:center; font:600 20px/1.3 var(--mono); }
      .tot-lab header { border-bottom:2px solid var(--navy); padding-bottom:18px; text-transform:uppercase; letter-spacing:.08em; }
      .tot-lab header div { display:flex; align-items:center; gap:16px; margin-right:auto; }
      .tot-lab header b { color:var(--sea); padding-left:32px; margin-left:32px; border-left:2px solid var(--rule); }
      .tot-symbol { display:block; width:28px; height:28px; background:repeating-linear-gradient(90deg,var(--sea) 0 6px,transparent 6px 12px); transform:skew(-18deg); }
      .tot-lab h1 { margin:24px 0 28px; font:680 56px/1.08 var(--display); letter-spacing:-.035em; }
      .tot-body { display:grid; grid-template-columns:minmax(0,1fr) 480px; gap:44px; height:676px; }
      .tot-lab figure { margin:0; min-width:0; display:grid; grid-template-rows:minmax(0,1fr) 48px; }
      .tot-view { position:relative; background:#ffffff; border:2px solid #d2dedd; border-radius:14px; overflow:hidden; }
      .tot-chart { position:absolute; inset:14px; }
      .tot-chart svg { display:block; width:100%; height:100%; }
      .tot-spatial { position:absolute; inset:14px 14px 14px 55%; border-left:2px dashed var(--rule); opacity:var(--reveal-6,0); pointer-events:none; }
      .tot-lab figcaption { gap:14px; align-self:end; color:#365267; font-size:18px; }
      .tot-lab figcaption b { text-transform:uppercase; color:var(--sea); padding-right:14px; border-right:2px solid var(--rule); }
      .tot-lab aside { display:flex; flex-direction:column; gap:18px; min-width:0; }
      .tot-buttons { display:flex; flex-wrap:wrap; gap:8px; }
      .tot-buttons button,.tot-pred button { flex:1 1 auto; padding:10px 10px; font:600 18px/1.15 var(--sans);
        cursor:pointer; color:var(--navy); background:#ffffff; border:2px solid #6b8890; border-radius:8px; }
      .tot-buttons [aria-pressed="true"],.tot-pred [aria-pressed="true"] {
        background:var(--navy); border-color:var(--navy); color:#ffffff; text-decoration:underline; text-underline-offset:4px; }
      .tot-finding h2 { margin:8px 0 10px; font:680 40px/1.1 var(--display); letter-spacing:-.03em; }
      .tot-finding p { margin:0; color:#264156; font-size:23px; line-height:1.36; }
      .tot-controls { margin-top:auto; border-top:2px solid var(--rule); padding-top:16px; display:grid; gap:14px; }
      .tot-controls label,.tot-ctl-title { display:grid; gap:6px; font:600 19px/1.2 var(--sans); color:var(--navy); }
      .tot-controls select { padding:8px 10px; font:600 18px/1.2 var(--sans); color:var(--navy); background:#ffffff; border:2px solid #6b8890; border-radius:8px; }
      .tot-controls input[type="range"] { width:100%; height:32px; margin:0; accent-color:var(--sea); cursor:pointer; }
      .tot-controls output { color:var(--sea); font:700 19px/1 var(--mono); }
      .tot-pred { display:flex; gap:8px; margin-top:6px; }
      .tot-lab footer { margin-top:26px; padding-top:14px; border-top:2px solid var(--rule); justify-content:space-between; color:#3d5968; font-size:18px; }
      .tot-lab :focus-visible { outline:4px solid #bb4b00; outline-offset:4px; }
    `,
  });
})();
