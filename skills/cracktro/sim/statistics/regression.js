window.CracktroDeck.slide({ id: "regression", build: ({ simLab }) => simLab({
  engine: "Regression",
  title: "Can we predict CI time on unseen builds?",
  description: "Two test counts move together in these 12 synthetic builds. Fit eight builds and validate on four. Which model misses by fewer minutes?",
  lesson: "Compare validation error, not just training error. Ridge shrinks the slopes. Advance to try another shared split; rewind to replay the first.",
  scenarios: CracktroSim => [0, 1].map(ridge => ({
    label: ridge ? "Ridge" : "Least squares",
    ...CracktroSim.regression({
      data: { columns: [
        { name: "unit", values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120] },
        { name: "integration", values: [6, 9, 15, 21, 24, 30, 36, 39, 45, 51, 54, 60] },
        { name: "minutes", values: [4, 7, 5, 9, 7, 10, 12, 10, 14, 12, 17, 15] },
      ] },
      predictors: ["unit", "integration"], response: "minutes", validation: 4, ridge,
    }),
    seed: 42,
  })),
  steps: 1, advanceBy: "one split",
  metrics: state => {
    const [train, validation] = state.scores;
    const show = value => value === undefined ? "—" : value.toFixed(2);
    return [
      ["Training RMSE (min)", show(train?.rmse)],
      ["Validation RMSE (min)", show(validation?.rmse)],
      ["Unit test slope", show(state.coefficients[1]?.estimate)],
      ["Integration test slope", show(state.coefficients[2]?.estimate)],
    ];
  },
}) });
