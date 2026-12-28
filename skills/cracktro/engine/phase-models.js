// Equations and units only. See dynamics/models.md for conventions and examples.
(() => {
  "use strict";
  const D = /** @type {typeof globalThis & { CracktroDynamics?: Record<string, unknown> }} */ (globalThis).CracktroDynamics ??= {};
  const variable = (name, unit = "1", domain) => domain ? { name, unit, domain } : { name, unit };
  const stock = (name, unit) => variable(name, unit, [0, Number.MAX_VALUE]);
  const param = (value, lo, hi, unit = "1") => ({ value, unit, domain: [lo, hi] });
  const origin = () => [[0, 0]];
  const plane = () => [variable("x"), variable("y")];
  const motion = () => [variable("x", "m"), variable("v", "m/s")];
  const fold = 2 / (3 * Math.sqrt(3));

  function cubicRoots({ h }) {
    if (h === 0) return [[-1], [0], [1]];
    // x³ - x = h has two distinct roots at each fold, not three.
    const scale = 2 / Math.sqrt(3);
    const ratio = h / fold;
    if (Math.abs(ratio) > 1)
      return [[Math.sign(h) * scale * Math.cosh(Math.acosh(Math.abs(ratio)) / 3)]];
    if (ratio === 1) return [[-scale / 2], [scale]];
    if (ratio === -1) return [[-scale], [scale / 2]];
    const angle = Math.acos(ratio) / 3;
    return [1, -1, 0].map(k => [scale * Math.cos(angle + k * 2 * Math.PI / 3)]);
  }

  D.models = {
    exponential: {
      kind: "continuous", variables: [variable("x")], initial: [1], dt: 0.02,
      parameters: { r: param(0.5, -10, 10, "1/day") },
      rate: (t, [x], { r }) => [r * x],
      equilibria: () => [[0]], critical: { r: [0] },
      provenance: "Exponential growth/decay (Strogatz, ch. 2).",
      assumptions: ["Constant fractional rate; no saturation or external input."],
    },
    logistic: {
      kind: "continuous", variables: [stock("population", "individuals")], initial: [1], dt: 0.02,
      parameters: { r: param(1, 0.001, 10, "1/day"), K: param(10, 0.001, 1e6, "individuals") },
      rate: (t, [x], { r, K }) => [r * x * (1 - x / K)],
      equilibria: ({ K }) => [[0], [K]],
      provenance: "Verhulst logistic growth (Strogatz, §2.3).",
      assumptions: ["A homogeneous population with a fixed carrying capacity; no delay."],
    },
    logisticMap: {
      kind: "discrete", variables: [variable("x", "fraction", [0, 1])], initial: [0.2], dt: 1,
      parameters: { r: param(3.7, 0, 4) },
      next: (t, [x], { r }) => [r * x * (1 - x)],
      equilibria: ({ r }) => r > 1 ? [[0], [1 - 1 / r]] : [[0]],
      critical: { r: [1, 3, 1 + Math.sqrt(6)] },
      provenance: "Quadratic logistic map (May, 1976; Strogatz, ch. 10).",
      assumptions: ["Non-overlapping generations. One tick is one iteration, not an ODE step."],
    },
    harmonic: {
      kind: "continuous", variables: motion(), initial: [1, 0], dt: 0.01,
      parameters: { omega: param(1, 0.01, 20, "rad/s") },
      rate: (t, [x, v], { omega }) => [v, -omega * omega * x],
      equilibria: origin,
      provenance: "Simple harmonic oscillator (Strogatz, ch. 5).",
      assumptions: ["Linear restoring force per unit mass; no damping or drive."],
    },
    damped: {
      kind: "continuous", variables: motion(), initial: [1, 0], dt: 0.01,
      parameters: { omega: param(1, 0.01, 20, "rad/s"), gamma: param(0.2, 0, 40, "1/s") },
      rate: (t, [x, v], { omega, gamma }) => [v, -omega * omega * x - gamma * v],
      equilibria: origin,
      provenance: "Viscously damped harmonic oscillator (Strogatz, ch. 5).",
      assumptions: ["Drag is proportional to velocity; gamma is the full drag coefficient per mass."],
    },
    pendulum: {
      kind: "continuous", variables: [variable("theta", "rad"), variable("omega", "rad/s")],
      initial: [2, 0], dt: 0.01,
      parameters: { g: param(9.81, 0.01, 100, "m/s²"), length: param(1, 0.01, 100, "m"), gamma: param(0.1, 0, 20, "1/s") },
      rate: (t, [theta, omega], { g, length, gamma }) => [omega, -g / length * Math.sin(theta) - gamma * omega],
      equilibria: () => [[-Math.PI, 0], [0, 0], [Math.PI, 0]],
      provenance: "Nonlinear pendulum (Strogatz, §6.7), with optional linear damping.",
      assumptions: ["Point bob and rigid massless rod. Angle is unwrapped; rest points repeat every 2π."],
    },
    lotkaVolterra: {
      kind: "continuous", variables: [stock("prey", "individuals"), stock("predators", "individuals")],
      initial: [2, 1], dt: 0.01,
      parameters: {
        alpha: param(1, 0.001, 10, "1/day"), beta: param(1, 0.001, 10, "1/(individual·day)"),
        delta: param(1, 0.001, 10, "1/(individual·day)"), gamma: param(1, 0.001, 10, "1/day"),
      },
      rate: (t, [x, y], { alpha, beta, delta, gamma }) => [x * (alpha - beta * y), y * (delta * x - gamma)],
      equilibria: ({ alpha, beta, delta, gamma }) => [[0, 0], [gamma / delta, alpha / beta]],
      provenance: "Classical Lotka–Volterra predator–prey equations.",
      assumptions: ["Mass-action encounters and unlimited prey growth without predators; closed orbits are not attracting."],
    },
    competition: {
      kind: "continuous", variables: [stock("x", "individuals"), stock("y", "individuals")],
      initial: [0.3, 0.5], dt: 0.02,
      parameters: {
        r1: param(1, 0.001, 10, "1/day"), r2: param(1, 0.001, 10, "1/day"),
        K1: param(1, 0.001, 1e6, "individuals"), K2: param(1, 0.001, 1e6, "individuals"),
        a: param(0.6, 0, 10), b: param(0.8, 0, 10),
      },
      rate: (t, [x, y], { r1, r2, K1, K2, a, b }) => [
        r1 * x * (1 - (x + a * y) / K1), r2 * y * (1 - (y + b * x) / K2),
      ],
      equilibria({ K1, K2, a, b }) {
        const points = [[0, 0], [K1, 0], [0, K2]];
        const det = 1 - a * b;
        if (det !== 0) {
          const x = (K1 - a * K2) / det, y = (K2 - b * K1) / det;
          if (x > 0 && y > 0) points.push([x, y]);
        }
        return points;
      },
      provenance: "Two-species Lotka–Volterra competition (Strogatz, §6.4).",
      assumptions: ["Each species depresses the other's growth in proportion to its abundance."],
    },
    vanDerPol: {
      kind: "continuous", variables: [variable("x"), variable("v")], initial: [2, 0], dt: 0.01,
      parameters: { mu: param(1, 0, 20) },
      rate: (t, [x, v], { mu }) => [v, mu * (1 - x * x) * v - x],
      equilibria: origin, critical: { mu: [0] },
      provenance: "Van der Pol oscillator (van der Pol, 1926).",
      assumptions: ["Scaled time. Nonlinear damping feeds small oscillations and damps large ones; high mu can be stiff."],
    },
    lorenz: {
      kind: "continuous", variables: [...plane(), variable("z")], initial: [1, 1, 1], dt: 0.005,
      parameters: { sigma: param(10, 0.01, 100), rho: param(28, 0, 200), beta: param(8 / 3, 0.01, 20) },
      rate: (t, [x, y, z], { sigma, rho, beta }) => [sigma * (y - x), x * (rho - z) - y, x * y - beta * z],
      equilibria({ rho, beta }) {
        if (rho <= 1) return [[0, 0, 0]];
        const x = Math.sqrt(beta * (rho - 1));
        return [[0, 0, 0], [x, x, rho - 1], [-x, -x, rho - 1]];
      },
      critical: { rho: [1] },
      provenance: "Lorenz (1963), Deterministic Nonperiodic Flow, eqs. 25–27.",
      assumptions: ["Three dimensionless convection modes, not a weather forecast. Sensitive regimes limit trajectory agreement."],
    },
    rossler: {
      kind: "continuous", variables: [...plane(), variable("z")], initial: [1, 0, 0], dt: 0.01,
      parameters: { a: param(0.2, 0.001, 2), b: param(0.2, 0.001, 5), c: param(5.7, 0.001, 50) },
      rate: (t, [x, y, z], { a, b, c }) => [-y - z, x + a * y, b + z * (x - c)],
      equilibria({ a, b, c }) {
        const disc = c * c - 4 * a * b;
        if (disc < 0) return [];
        const sum = c + Math.sqrt(disc);
        const roots = disc === 0 ? [c / (2 * a)] : [2 * b / sum, sum / (2 * a)];
        return roots.map(z => [a * z, -z, z]);
      },
      provenance: "Rössler (1976), An equation for continuous chaos; Strogatz, §12.3.",
      assumptions: ["Dimensionless illustrative flow. Boundedness and chaos are not assumed for every setting."],
    },
    duffing: {
      kind: "continuous", autonomous: false, variables: [variable("x"), variable("v")], initial: [1, 0], dt: 0.01,
      parameters: {
        delta: param(0.2, 0, 10), alpha: param(-1, -10, 10), beta: param(1, 0.001, 10),
        gamma: param(0.3, 0, 10), omega: param(1.2, 0.01, 10),
      },
      rate: (t, [x, v], { delta, alpha, beta, gamma, omega }) =>
        [v, gamma * Math.cos(omega * t) - delta * v - alpha * x - beta * x ** 3],
      provenance: "Periodically forced Duffing oscillator (Strogatz, §12.5).",
      assumptions: ["Scaled time. The drive starts at phase zero; a two-dimensional portrait omits its phase."],
    },
    saddleNode: {
      kind: "continuous", variables: [variable("x")], initial: [1], dt: 0.02,
      parameters: { mu: param(0.25, -10, 10) },
      rate: (t, [x], { mu }) => [mu - x * x],
      potential: (t, [x], { mu }) => x ** 3 / 3 - mu * x,
      equilibria: ({ mu }) => mu > 0 ? [[-Math.sqrt(mu)], [Math.sqrt(mu)]] : mu === 0 ? [[0]] : [],
      critical: { mu: [0] },
      provenance: "Saddle-node normal form (Strogatz, §3.1), with negative quadratic term.",
      assumptions: ["Local normal form. Escape toward negative infinity can occur in finite time."],
    },
    pitchfork: {
      kind: "continuous", variables: [variable("x")], initial: [0.1], dt: 0.02,
      parameters: { mu: param(1, -10, 10) },
      rate: (t, [x], { mu }) => [mu * x - x ** 3],
      potential: (t, [x], { mu }) => x ** 4 / 4 - mu * x * x / 2,
      equilibria: ({ mu }) => mu > 0 ? [[-Math.sqrt(mu)], [0], [Math.sqrt(mu)]] : [[0]],
      critical: { mu: [0] },
      provenance: "Supercritical pitchfork normal form (Strogatz, §3.4).",
      assumptions: ["Reflection symmetry; an exactly zero initial state stays zero even when unstable."],
    },
    hopf: {
      kind: "continuous", variables: plane(), initial: [0.1, 0], dt: 0.01,
      parameters: { mu: param(1, -10, 10), omega: param(1, 0.01, 20) },
      rate(t, [x, y], { mu, omega }) {
        const growth = mu - x * x - y * y;
        return [growth * x - omega * y, omega * x + growth * y];
      },
      equilibria: origin, critical: { mu: [0] },
      provenance: "Supercritical Hopf normal form (Strogatz, §8.2).",
      assumptions: ["Constant angular speed; negative cubic radial feedback."],
    },
    cusp: {
      kind: "continuous", variables: [variable("x")], initial: [-1], dt: 0.02,
      parameters: { h: param(0, -5, 5) },
      rate: (t, [x], { h }) => [h + x - x ** 3],
      potential: (t, [x], { h }) => x ** 4 / 4 - x * x / 2 - h * x,
      equilibria: cubicRoots, critical: { h: [-fold, fold] },
      provenance: "Biased pitchfork (Strogatz, §3.6), a one-parameter slice through a cusp.",
      assumptions: ["Unit linear gain. Hysteresis requires retaining state between changes of bias."],
    },
    queue: {
      kind: "discrete", variables: [stock("backlog", "jobs")], initial: [3], dt: 1,
      parameters: { arrivals: param(4, 0, 1e6, "jobs/tick"), capacity: param(5, 0, 1e6, "jobs/tick") },
      next: (t, [backlog], { arrivals, capacity }) => [Math.max(0, backlog + arrivals - capacity)],
      equilibria: ({ arrivals, capacity }) => arrivals <= capacity ? [[0]] : [],
      provenance: "Synthetic deterministic workload balance with Lindley-style reflection at zero.",
      assumptions: ["Arrivals precede service; unused capacity is lost. No waiting-time distribution or individual jobs."],
    },
    reinforcing: {
      kind: "discrete", variables: [stock("stock", "units")], initial: [1], dt: 1,
      parameters: { gain: param(0.02, 0, 5, "fraction/tick") },
      next: (t, [x], { gain }) => [x + gain * x],
      equilibria: () => [[0]],
      provenance: "Synthetic reinforcing loop, discrete compounding (Sterman, ch. 8).",
      assumptions: ["A fixed fraction of the previous stock is added once per tick without a capacity limit."],
    },
    balancing: {
      kind: "continuous", variables: [variable("stock", "units")], initial: [1], dt: 0.02,
      parameters: { goal: param(10, -1e6, 1e6, "units"), tau: param(2, 0.01, 1e3, "days") },
      rate: (t, [x], { goal, tau }) => [(goal - x) / tau],
      equilibria: ({ goal }) => [[goal]],
      provenance: "Synthetic first-order goal-seeking loop (Sterman, ch. 8).",
      assumptions: ["Unlimited adjustment proportional to the gap, with no measurement delay."],
    },
    resource: {
      kind: "continuous", variables: [stock("resource", "tonnes")], initial: [8], dt: 0.02,
      parameters: { r: param(0.8, 0.001, 10, "1/year"), K: param(10, 0.001, 1e6, "tonnes"), harvest: param(1, 0, 1e6, "tonnes/year") },
      rate: (t, [x], { r, K, harvest }) => [r * x * (1 - x / K) - harvest],
      equilibria({ r, K, harvest }) {
        const disc = 1 - 4 * harvest / (r * K);
        if (disc < 0) return [];
        if (disc === 0) return [[K / 2]];
        const sum = 1 + Math.sqrt(disc);
        return [[2 * harvest / (r * sum)], [K * sum / 2]];
      },
      provenance: "Synthetic logistic renewal minus a fixed harvest (Strogatz, ch. 3).",
      assumptions: ["Constant quota until depletion. Stop at zero; negative stock has no physical interpretation."],
    },
    review: {
      kind: "continuous", variables: [stock("backlog", "reviews"), variable("participation", "fraction", [0, 1])],
      initial: [10, 0.6], dt: 0.05,
      parameters: {
        arrivals: param(4, 0, 1e4, "reviews/day"), capacity: param(10, 0.01, 1e4, "reviews/day"),
        recruit: param(0.2, 0.001, 10, "1/day"), fatigue: param(0.2, 0, 10, "1/day"),
        scale: param(10, 0.01, 1e5, "reviews"),
      },
      rate(t, [backlog, participation], { arrivals, capacity, recruit, fatigue, scale }) {
        const load = backlog / (backlog + scale);
        return [arrivals - capacity * participation * load, recruit * (1 - participation) - fatigue * load * participation];
      },
      equilibria({ arrivals, capacity, recruit, fatigue, scale }) {
        const slack = capacity * recruit - arrivals * (recruit + fatigue);
        if (slack <= 0) return [];
        return [[scale * arrivals * recruit / slack, 1 - fatigue * arrivals / (capacity * recruit)]];
      },
      provenance: "Original synthetic review backlog and participation feedback; not fitted to repository data.",
      assumptions: ["Constant arrival rate. Load saturates; participation recovers off duty and falls under load.",
        "Fluid averages, not a staffing recommendation, causal estimate or forecast."],
    },
  };
})();
