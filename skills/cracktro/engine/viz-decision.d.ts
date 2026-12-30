/// <reference path="./viz.d.ts" />
export default CracktroDecision;
declare namespace CracktroDecision {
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
    /** Incremental spatial search scene; exclusive with every other input. */
    search?: SpatialSearchConfig;
    showDensity?: boolean;
    /** Default true. */
    showRejected?: boolean;
    /** Belief simplex scene over exactly three states; exclusive with every other input. */
    simplex?: SimplexConfig;
  }

  type Vector = readonly number[];
  type Obstacle =
    | { id?: string; kind: "box" | "rect"; min: Vector; max: Vector }
    | { id?: string; kind: "ball" | "circle" | "sphere"; center: Vector; radius: number };
  interface SpatialSearchConfig {
    /** Default "rrt*". */
    algorithm?: "rrt*" | "rrt" | "rrg";
    /** Must equal start.length when given. */
    dimensions?: 2 | 3;
    bounds: readonly (readonly [number, number])[];
    start: Vector;
    goal: { center: Vector; radius: number };
    obstacles?: readonly Obstacle[];
    /** 1..2500, default 160. */
    iterations?: number;
    /** Steering distance and near-radius cap eta; default 8% of the longest side. */
    stepSize?: number;
    /** Near radius r_n = min{(gamma / zeta_d * ln n / n)^(1/d), stepSize}. Default 2^d (1 + 1/d) * volume(bounds). */
    gamma?: number;
    /** 0..0.5, default 0.08. */
    goalBias?: number;
    /** Default 1. */
    seed?: number;
    /** 4..64, default 16. */
    densityGrid?: number;
    /** 2..64, default 12. */
    maxMilestones?: number;
  }
  interface SearchNode { id: string; position: number[]; parent: string | null; cost: number; step: number; inGoal: boolean }
  interface SearchEdge { id: string; source: string; target: string; cost: number }
  interface SearchRewire { step: number; nodeId: string; fromParent: string; toParent: string; oldCost: number; newCost: number }
  interface SearchTrace {
    step: number;
    kind: "initial" | "discovery" | "failure" | "feasible" | "rewire" | "improvement" | "convergence";
    sample: number[] | null;
    nearestId: string | null;
    candidate: number[] | null;
    feasible: boolean;
    nearRadius: number | null;
    addedNodeId: string | null;
    chosenParentId: string | null;
    rewired: string[];
    bestCost: number | null;
    /** Only present on steps where the best path changed. */
    bestPath: string[] | null;
    objective?: number;
    explanation: string;
  }
  interface SearchState {
    step: number;
    kind: SearchTrace["kind"];
    objective?: number;
    nodes: SearchNode[];
    edges: SearchEdge[];
    candidate: number[] | null;
    rewired: string[];
    bestPath: string[];
    bestCost: number | null;
    explanation: string;
  }
  interface SpatialSearch {
    algorithm: "rrt*" | "rrt" | "rrg";
    dimensions: 2 | 3;
    bounds: [number, number][];
    start: number[];
    goal: { center: number[]; radius: number };
    obstacles: ({ id: string; kind: "box"; min: number[]; max: number[] } | { id: string; kind: "ball"; center: number[]; radius: number })[];
    /** Final tree (or RRG parent tree) vertices; "n0" is the root. */
    nodes: SearchNode[];
    /** Tree edges are keyed "edge:<child>"; RRG edges are undirected, "edge:<a>:<b>". */
    edges: SearchEdge[];
    /** Capped at 4096; stats.rejectedEdges counts all. */
    rejected: { step: number; kind: "connect" | "parent" | "rewire"; source: string; target: string | null; from: number[]; to: number[] }[];
    rewires: SearchRewire[];
    /** Node IDs from "n0" to the cheapest goal-region node; empty when none. */
    bestPath: string[];
    bestCost: number | null;
    costHistory: { step: number; bestCost: number | null; nodes: number }[];
    /** Counts of accepted vertices; row zero has the smallest y; 3D searches project on x and y. */
    density: { resolution: number; counts: number[][]; max: number };
    /** Flat xyz arrays; 2D searches lift z to cost / maxCost. */
    geometry3D: { treePositions: number[]; bestPathPositions: number[]; nodePositions: number[] };
    trace: SearchTrace[];
    milestones: CracktroViz.MilestoneResult<SearchTrace> & { states: SearchState[] };
    stats: { samples: number; collisionChecks: number; rejectedEdges: number; rejectedTruncated: boolean };
    parameters: { stepSize: number; gamma: number; goalBias: number; seed: number; iterations: number };
  }
  interface Search extends CracktroViz.Scene {
    view: "search";
    search: SpatialSearch;
  }

  interface PomdpModel {
    states: readonly string[];
    actions: readonly string[];
    observations: readonly string[];
    /** transitions[action][state][nextState] */
    transitions: Readonly<Record<string, readonly Vector[]>>;
    /** observationProbs[action][nextState][observation] */
    observationProbs: Readonly<Record<string, readonly Vector[]>>;
    /** rewards[action][state] */
    rewards?: Readonly<Record<string, Vector>>;
    /** In [0, 1). */
    discount?: number;
  }
  interface Projection { belief: number[]; point: CracktroViz.Point; entropy: number }
  interface Inversion { belief: number[]; inside: boolean; entropy: number | null }
  interface BeliefUpdate {
    /** Echoed only; it never influences the posterior. */
    hiddenState: string | null;
    action: string;
    observation: string;
    observationProb: number;
    prior: number[];
    predictedStateProb: number[];
    posterior: number[] | null;
    impossible: boolean;
    entropyBefore: number;
    entropyAfter: number | null;
    expectedImmediateReward: number | null;
  }
  interface AlphaPlane { id: string; action: string; values: readonly number[] }
  interface UpperPoint { id?: string; belief: Vector; value: number }
  interface BeliefBoundsConfig {
    alphas: readonly AlphaPlane[];
    /** Upper values at the unit belief vertices. */
    corners: Vector;
    /** Sawtooth interior points. */
    upperPoints?: readonly UpperPoint[];
    belief: Vector;
    /** Explicit per-action bounds override computed ones. */
    actionBounds?: Readonly<Record<string, { lower: number; upper: number }>>;
    /** With discount and rewards, backs up one-step action bounds and observation priorities. */
    model?: PomdpModel;
    discount?: number;
    /** Action whose observation branches are reported; default the optimistic action. */
    action?: string;
    /** 4..40, for two or three states. */
    resolution?: number;
    vertices?: readonly CracktroViz.Point[];
  }
  interface ActionBound { action: string; lower: number | null; upper: number; prunedBy: string | null }
  interface ObservationPriority {
    observation: string;
    probability: number;
    nextBelief: number[] | null;
    gap: number;
    weightedGap: number;
  }
  interface PolicyGrid {
    resolution: number;
    points: {
      belief: number[];
      point?: CracktroViz.Point;
      lowerBound: number;
      upperBound: number;
      gap: number;
      bestAlphaId: string;
      policyAction: string;
      optimisticAction: string;
      prunedActions: string[];
    }[];
    regions: { action: string; count: number }[];
    maxGap: number;
  }
  interface BeliefBounds {
    belief: number[];
    entropy: number;
    lowerBound: number;
    upperBound: number;
    gap: number;
    /** False when some evaluated belief has lower > upper. */
    consistent: boolean;
    bestAlphaId: string;
    policyAction: string;
    optimisticAction: string;
    actions: ActionBound[];
    observations: ObservationPriority[] | null;
    policyGrid: PolicyGrid | null;
  }
  interface BoundRow {
    step: number;
    time?: number;
    kind: "initial" | "improvement" | "step" | "prune" | "discovery" | "convergence";
    lowerBound: number;
    upperBound: number;
    gap: number;
    alphas?: number;
    beliefs?: number;
    trials?: number;
    backups?: number;
  }
  interface RecordedRow {
    step?: number;
    time: number;
    lowerBound: number;
    upperBound: number;
    alphas?: number;
    beliefs?: number;
    trials?: number;
    backups?: number;
  }
  interface RecordedSearch {
    kind: "recorded";
    rows: BoundRow[];
    initialGap: number;
    finalGap: number;
    gapReduction: number;
    precision: number;
    converged: boolean;
    milestones: CracktroViz.MilestoneResult<BoundRow>;
  }
  interface BeliefNode {
    id: string;
    belief: number[];
    depth: number;
    parent: string | null;
    action: string | null;
    observation: string | null;
    probability: number;
    /** Reachable beliefs include every child of an explored node; only explored ones were descended or backed up. */
    reachable: boolean;
    explored: boolean;
    lowerBound: number;
    upperBound: number;
    gap: number;
    entropy: number;
    policyAction: string;
    optimisticAction: string;
    prunedActions: { action: string; prunedBy: string }[];
  }
  /** Illustrative forward belief search; not the SARSOP algorithm. */
  interface IllustrativeSearch {
    kind: "illustrative-point-based";
    implementsSarsop: false;
    note: string;
    discount: number;
    precision: number;
    maxDepth: number;
    rows: (BoundRow & { path: string[]; actions: string[]; observations: string[] })[];
    beliefs: BeliefNode[];
    edges: { id: string; source: string; target: string; action: string; observation: string; probability: number }[];
    alphas: { id: string; action: string; values: number[]; step: number }[];
    upperPoints: { id: string; belief: number[]; value: number; step: number }[];
    initialGap: number;
    finalGap: number;
    converged: boolean;
    truncated: boolean;
    milestones: CracktroViz.MilestoneResult<BoundRow>;
  }
  type BeliefSearch = RecordedSearch | IllustrativeSearch;
  interface BeliefSearchConfig {
    /** Recorded solver rows, such as parsed Tiger.log lines; no solver runtime needed. */
    recorded?: readonly RecordedRow[];
    /** Or an illustrative search over a model with rewards and discount. */
    model?: PomdpModel;
    initialBelief?: Vector;
    /** 1..6, default 3. */
    maxDepth?: number;
    /** 1..100, default 12. */
    steps?: number;
    /** Default 0.001 recorded, 0.01 illustrative. */
    precision?: number;
    maxMilestones?: number;
  }
  interface SimplexConfig {
    /** Exactly three names, else taken from the model. */
    states?: readonly string[];
    /** Three non-collinear pixel vertices; default fits the viewport. */
    vertices?: readonly CracktroViz.Point[];
    belief?: Vector;
    trajectory?: readonly Vector[];
    /** Hidden world state name or index, drawn apart from the belief. */
    hiddenState?: string | number;
    /** Policy regions; resolution defaults to 12 and belief to uniform. */
    bounds?: Omit<BeliefBoundsConfig, "belief" | "vertices"> & { belief?: Vector };
    /** Illustrative belief search drawn as reachable and explored beliefs. */
    search?: BeliefSearchConfig;
  }
  interface Simplex extends CracktroViz.Scene {
    view: "simplex";
    states: string[];
    bounds: BeliefBounds | null;
    search: IllustrativeSearch | null;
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
  type Result = Pareto | Tornado | Surface | Trajectory | Search | Simplex;
  function layout(config: Config): Result;
  function spatialSearch(config: SpatialSearchConfig): SpatialSearch;
  /** Barycentric projection of a normalized three-state belief; default vertices fit a 640 by 400 view. */
  function simplexProject(belief: Vector, vertices?: readonly CracktroViz.Point[]): Projection;
  function simplexInvert(point: CracktroViz.Point, vertices?: readonly CracktroViz.Point[]): Inversion;
  /** Exact Bayes update; impossible observations return impossible: true and posterior: null. */
  function beliefUpdate(model: PomdpModel, belief: Vector, action: string, observation: string, hiddenState?: string): BeliefUpdate;
  function beliefBounds(config: BeliefBoundsConfig): BeliefBounds;
  function beliefSearch(config: BeliefSearchConfig): BeliefSearch;
}

declare global {
  namespace CracktroViz {
    interface Engines { decision: typeof CracktroDecision }
    interface Transforms { decision: Omit<typeof CracktroDecision, "layout"> }
  }
}
