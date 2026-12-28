/// <reference path="./viz.d.ts" />
export default CracktroDynamicsLayout;

declare namespace CracktroDynamicsLayout {
  type Point = Readonly<CracktroViz.Point>;
  type View = "phase" | "basins" | "bifurcation" | "sweep" | "history";
  /** (constant + slope * parameter) * x^xPower * y^yPower, total degree at most three. */
  type Term = readonly [constant: number, xPower: number, yPower: number, slope?: number];
  type Model = "oscillator" | "planar-pitchfork" | "unforced-duffing" | "hopf" |
    { dx: readonly Term[]; dy: readonly Term[] };
  /** Structural subset of a successful CracktroSim.dynamics snapshot. */
  interface Snapshot {
    error?: string;
    state: {
      stocks: readonly { name: string }[];
      history: readonly { time: number; stocks: readonly number[] }[];
    };
  }
  interface Config extends CracktroViz.Size {
    view?: View;
    model?: Model;
    parameter?: number;
    xDomain?: Point;
    yDomain?: Point;
    seeds?: readonly Point[];
    dt?: number;
    steps?: number;
    /** Add 3D line geometry for paths with at least two samples, Z = (t - half the requested duration) times this factor. */
    timeDepth?: number;
    /** Direction samples per side and nullcline intervals per side. Zero disables a layer. */
    field?: number;
    nullclines?: number;
    /** Basin cells per side. */
    grid?: number;
    /** Inclusive parameter interval and sample count for bifurcation and sweep views. */
    range?: Point;
    samples?: number;
    /** Use recorded history instead of a model. Defaults to the first two stocks. */
    snapshot?: Snapshot;
    stocks?: readonly [string, string];
  }
  interface Equilibrium {
    id: string;
    point: Point;
    method: "analytical" | "newton";
    stability: "stable" | "unstable" | "saddle" | "inconclusive";
    trace: number;
    determinant: number;
    residual: number;
  }
  interface Trajectory {
    method: "rk4" | "snapshot";
    points: Point[];
    times: number[];
    escaped: boolean;
    geometry?: { mode: "lines"; positions: number[]; indices: number[] };
  }
  interface Basin {
    point: Point;
    /** Stable equilibrium ID, or null for an unresolved or escaped trial. */
    target: string | null;
    escaped: boolean;
  }
  interface Sample {
    parameter: number;
    equilibria: Equilibrium[];
    /** In seed order; null indicates an exit before the requested horizon. */
    endpoints: (Point | null)[];
  }
  /** Plotted domains and results in model units; only marks use viewBox coordinates. */
  interface Scene extends CracktroViz.Scene {
    view: View;
    xDomain: Point;
    yDomain: Point;
    field: { point: Point; velocity: Point }[];
    nullclines: { dx: [Point, Point][]; dy: [Point, Point][] };
    equilibria: Equilibrium[];
    trajectories: Trajectory[];
    basins: Basin[];
    sweep: Sample[];
  }
  function layout(config: Config): Scene;
}

declare global {
  namespace CracktroViz { interface Engines { dynamics: typeof CracktroDynamicsLayout } }
}
