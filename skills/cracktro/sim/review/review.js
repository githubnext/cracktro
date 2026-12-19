(() => {
  const Sim = window.CracktroSim;
  const form = document.querySelector("form");
  const status = document.querySelector("[role=status]");
  const byId = id => document.getElementById(id);
  const number = value => value.toFixed(4);
  const interval = result => `[${number(result.low)}, ${number(result.high)}]`;
  const posterior = state => `${number(state.posterior.estimate)} ${interval(state.posterior)}`;

  // Step replies and snapshots can arrive in either order.
  async function run(spec, steps = [1]) {
    const stream = Sim.statistics.stream(42, spec.model.split("/").pop());
    const sim = Sim.create({ ...spec, seed: Math.floor(stream() * 2 ** 32) });
    const states = [];
    try {
      await sim.ready;
      for (const step of steps) {
        const { promise, resolve, reject } = Promise.withResolvers();
        const off = sim.subscribe(snapshot => {
          if (snapshot.position.step === step) resolve(snapshot.state);
        });
        await sim.step(step - sim.position.step);
        const timeout = setTimeout(() => reject(new Error("Missing worker result")), 5000);
        try { states.push(await promise); }
        finally { clearTimeout(timeout); off(); }
      }
      return states;
    } finally { await sim.close(); }
  }

  async function study() {
    form.querySelector("fieldset").disabled = true;
    byId("results").hidden = true;
    status.textContent = "Running study…";
    try {
      const [survey] = await run(Sim.population({
        population: { size: 1000 }, outcome: "newcomer", count: 128,
        mixture: { weights: [3, 1], data: { columns: [
          { name: "newcomer", values: [0, 1] },
          { name: "response", values: [1, 4] },
          { name: "offer", values: [0.1, 0.9] },
          { name: "baseline", values: [0.75, 0.15] },
        ] } },
        ...(byId("biased").checked ? { method: "biased", weight: "response" } : { method: "random" }),
      }));
      const [world] = await run(Sim.causal({
        data: Sim.statistics.dataFrom(survey, "causal"), treatment: "mentor", outcome: "merged",
        assumptions: "Experience is the only common cause. Both arms possible; no interference, shared thresholds.",
        nodes: [
          { name: "mentor", probability: byId("random").checked ? { value: 0.5 } : { ref: "offer" } },
          { name: "merged", probability: { op: "add", args: [
            { ref: "baseline" }, { op: "mul", args: [{ value: 0.15 }, { ref: "mentor" }] },
          ] } },
        ],
      }));
      const rows = target => Sim.statistics.dataFrom(world, target);
      const [[fit], [test], [early, late], [forecast]] = await Promise.all([
        run(Sim.regression({ data: rows("regression"), response: "merged", predictors: ["mentor"] })),
        run(Sim.inference({ data: rows("inference"), method: "paired", a: "Y(0)", b: "Y(1)", batch: 2000 })),
        run(Sim.bayes({ data: rows("bayes"), family: "beta", alpha: 1, beta: 1, column: "Y(1)" }), [16, 128]),
        run(Sim.regression({ ...Sim.statistics.splitFrom(world, 0, 32, 42),
          response: "merged", predictors: ["mentor", "newcomer"], family: "logistic", ridge: 0.1 })),
      ]);
      byId("frame").textContent = number(survey.populationMean);
      byId("sample").textContent = number(survey.sampleMean);
      byId("slope").textContent = number(fit.coefficients[1].estimate);
      byId("effect").textContent = number(world.groups[0].effect.estimate);
      byId("interval").textContent = interval(test.result);
      byId("pvalue").textContent = number(test.pValue);
      byId("early").textContent = posterior(early);
      byId("late").textContent = posterior(late);
      byId("predictive").textContent = number(late.predictive.estimate);
      byId("heldout").textContent = number(forecast.scores.find(score => score.name === "test").rmse);
      byId("results").hidden = false;
      status.textContent = "Study complete";
    } catch (error) {
      status.textContent = `Study failed: ${error.message}`;
    } finally { form.querySelector("fieldset").disabled = false; }
  }

  form.addEventListener("submit", event => { event.preventDefault(); study(); });
  form.addEventListener("change", () => {
    byId("results").hidden = true;
    status.textContent = "Run the study to apply changes.";
  });
  study();
})();
