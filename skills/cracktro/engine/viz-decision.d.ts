/// <reference path="./viz.d.ts" />
export = CracktroDecision;
declare global {

namespace CracktroDecision {
  type Pair = Readonly<CracktroViz.Point>;
  type Goal = "min" | "max";
  interface Option { id: string; x: number; y: number }
  /** Outcomes at the low and high input settings, not sorted bounds. */
  interface Factor { id: string; low: number; high: number }
  interface Config extends CracktroViz.Size {
    xLabel?: string;
    yLabel?: string;
    xDomain?: Pair;
    yDomain?: Pair;
    /** Options or Monte Carlo experiments: minimize x and maximize y by default. */
    points?: readonly Option[];
    goals?: readonly [Goal, Goal];
    /** Row zero has the smallest y. Thresholds include equality. */
    surface?: readonly (readonly number[])[];
    threshold?: number;
    /** Ordered iterates, alone or over a surface. */
    trajectory?: readonly Pair[];
    /** One-way sensitivity: supply both baseline and factors. */
    baseline?: number;
    factors?: readonly Factor[];
    /** Instead of points or surface. A two-predictor fit requires both domains. */
    state?: CracktroDeck.Sim.MonteCarloState | CracktroDeck.Sim.RegressionState;
  }
  interface Plane extends CracktroViz.Scene {
    xDomain: CracktroViz.Point;
    yDomain: CracktroViz.Point;
  }
  interface Pareto extends Plane {
    view: "pareto";
    points: (Option & { dominatedBy: string | null })[];
    /** Nondominated IDs ordered from best x to worst. */
    frontier: string[];
    tradeoffs: { from: string; to: string; dx: number; dy: number }[];
  }
  interface Tornado extends CracktroViz.Scene {
    view: "tornado";
    baseline: number;
    factors: (Factor & { lowChange: number; highChange: number; span: number })[];
  }
  interface Surface extends Plane {
    view: "surface";
    surface: number[][];
    /** Per-cell polygons and segments in data coordinates, not pixels. */
    feasible: CracktroViz.Point[][];
    boundary: [CracktroViz.Point, CracktroViz.Point][];
    trajectory: CracktroViz.Point[];
  }
  interface Trajectory extends Plane {
    view: "trajectory";
    trajectory: CracktroViz.Point[];
  }
  type Result = Pareto | Tornado | Surface | Trajectory;
  function layout(config: Config): Result;
}

namespace CracktroViz { interface Engines { decision: typeof CracktroDecision } }
interface Window { CracktroDecision?: typeof CracktroDecision }
}
