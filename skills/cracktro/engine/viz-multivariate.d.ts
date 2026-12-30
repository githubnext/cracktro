/// <reference path="./viz.d.ts" />

export default CracktroMultivariate;
declare namespace CracktroMultivariate {
  type Interval = readonly [number, number];
  interface Axis {
    id: string;
    label: string;
    domain: Interval;
    /** Distinct plotted values for exact brush endpoints. */
    observations?: readonly number[];
  }
  interface Config extends CracktroViz.Size {
    view?: "parallel" | "matrix" | "glyphs";
    axes: readonly (string | { id: string; label?: string; domain?: Interval })[];
    rows: readonly { id: string; label?: string; values: Readonly<Record<string, number>> }[];
    /** A permutation of the axis ids. */
    order?: readonly string[];
    /** Inclusive intervals in data units; rows must satisfy all of them. */
    filters?: Readonly<Record<string, Interval>>;
  }
  interface Profile {
    id: string;
    label: string;
    color: string;
    /** Both arrays follow the returned axis order. */
    values: number[];
    normalized: number[];
  }
  type Result = CracktroViz.Scene & { total: number } & (
    | { view: "parallel"; axes: (Axis & { x: number })[]; rows: Profile[]; yRange: Interval }
    | { view: "matrix"; axes: (Axis & { xRange: Interval; yRange: Interval })[]; rows: Profile[] }
    | { view: "glyphs"; axes: (Axis & { angle: number })[]; rows: (Profile & { center: CracktroViz.Point })[]; radius: number }
  );
  function layout(config: Config): Result;
  /** Defaults to the normalized range [0, 1]. */
  function project(axis: Pick<Axis, "domain">, value: number, range?: Interval): number;
  function invert(axis: Pick<Axis, "domain" | "observations">, position: number, range?: Interval): number;

  /** Discrete value of one attribute. Missing values are rejected, never imputed. */
  type Scalar = string | number | boolean;
  /** Discrete row records, at most 10,000 rows and 32 attributes. */
  interface DiscreteRows {
    /** Defaults to the keys of the first row. */
    attributes?: readonly string[];
    /** Explicit domains keep unobserved values; otherwise sorted distinct observations. */
    domains?: Readonly<Record<string, readonly Scalar[]>>;
    rows: readonly { id: string; values: Readonly<Record<string, Scalar>> }[];
  }
  /** A `CracktroSim` Dataset. Columns named by `individual` are identifiers, not attributes. */
  interface DiscreteColumns {
    columns: readonly {
      name: string;
      labels?: readonly string[];
      values?: readonly number[];
      booleans?: readonly boolean[];
      /** Any entry is rejected. */
      missing?: readonly number[];
    }[];
    individual?: string;
    attributes?: readonly string[];
    domains?: Readonly<Record<string, readonly Scalar[]>>;
  }
  type DiscreteTable = DiscreteRows | DiscreteColumns;
  /** Parents must be declared before or form a valid topological order; cycles throw. */
  interface Node { attribute: string; parents: readonly string[] }
  type Dag = readonly Node[];

  interface Marginal {
    attributes: string[];
    total: number;
    domains: Record<string, Scalar[]>;
    /** Cartesian-product order, first attribute most significant; probabilities sum to 1. */
    cells: { key: string; values: Scalar[]; count: number; probability: number }[];
  }
  interface ConditionalTable {
    child: string;
    parents: string[];
    childDomain: Scalar[];
    parentConfigs: {
      key: string;
      parentValues: Scalar[];
      parentCount: number;
      /** True when no row (or no noisy mass) supports the configuration; probabilities are uniform. */
      unobserved: boolean;
      probabilities: number[];
      cells: { value: Scalar; count: number; probability: number }[];
    }[];
    cellCount: number;
  }
  interface ParentScoreOptions {
    /** Adds illustrative exponential-mechanism probabilities. Not a deployed privacy guarantee. */
    epsilon?: number;
    /** Attribute count in Delta = 2(d - 1)S / epsilon; defaults to the table's attributes. */
    d?: number;
    sensitivityMode?: "binary" | "general";
  }
  interface ParentScore {
    parents: string[];
    parentCells: number;
    /** Exact I(X; parents) in bits. */
    mutualInformation: number;
    /** PrivBayes surrogate F (Eq. 7), at most 0; null unless the child is binary. */
    F: number | null;
    /** 1/2 sum |p(x, pi) - p(x)p(pi)|, the L1 dependence score used by the 0hex7 synthesizer. */
    rScore: number;
    sensitivityMode: "binary" | "general";
    /** Lemma 1 sensitivity of I. */
    sensitivityI: number;
    /** Theorem 2 sensitivity of F, 1/n. */
    sensitivityF: number;
    relationship: "statistical-dependency";
    causal: false;
    guarantee: "illustrative-educational-only";
    expMechanismI?: number;
    expMechanismF?: number | null;
  }
  interface ParentScores {
    child: string;
    n: number;
    d: number;
    relationship: "statistical-dependency";
    causal: false;
    guarantee: "illustrative-educational-only";
    candidates: ParentScore[];
    best: { mutualInformation: string[]; F: string[] | null };
    epsilon?: number;
    deltaI?: number;
    deltaF?: number;
  }
  interface Factorization {
    order: string[];
    /** Largest parent-set size. */
    degree: number;
    /** Lemma 3 theta-useful degree; 0 when none qualifies. Present when n (or a table) and epsilon are given. */
    chosenK?: number;
    jointCells: number;
    networkCells: number;
    compressionRatio: number;
    fractionOfJoint: number;
    /** jointCells divided by the largest network table. */
    minRowsPerCellGain: number;
    tables: { attribute: string; parents: string[]; cells: number; shareOfNetwork: number }[];
  }
  interface NoisyModel {
    illustrative: true;
    guarantee: "illustrative-educational-only";
    epsilon: number;
    seed: number;
    k: number;
    d: number;
    n: number;
    /** Laplace scale on probabilities, 4(d - k) / (n epsilon). */
    scale: number;
    order: string[];
    dag: Node[];
    cpts: ConditionalTable[];
    tables: { attribute: string; parents: string[]; source: string; cells: number }[];
  }
  interface SampledPopulation {
    /** Ids are syn-1 .. syn-count; label them synthetic in any view. */
    rows: { id: string; values: Record<string, Scalar> }[];
    /** Consumable by `CracktroSim.population`. */
    dataset: { columns: ({ name: string } & ({ values: number[] } | { booleans: boolean[] } | { labels: string[] }))[] };
  }
  interface StageQuery {
    attributes: string[];
    approximationError: number;
    perturbationError: number;
    samplingError: number;
    totalError: number;
    distributions: Record<"original" | "network" | "perturbed" | "sampled", number[]>;
  }
  interface StageComparison {
    illustrative: true;
    guarantee: "illustrative-educational-only";
    epsilon: number;
    seed: number;
    k: number;
    n: number;
    count: number;
    d: number;
    jointCells: number;
    queries: StageQuery[];
    /** Means over queries of the total variation distance at each stage. */
    approximationError: number;
    perturbationError: number;
    samplingError: number;
    totalError: number;
    network: { order: string[]; cpts: ConditionalTable[] };
    model: NoisyModel;
  }

  /** Exact joint or marginal over 1-12 attributes, at most 65,536 cells. */
  function marginal(data: DiscreteTable, attributes: readonly string[]): Marginal;
  /** Exact Pr[child | parents]. */
  function conditional(data: DiscreteTable, child: string, parents?: readonly string[]): ConditionalTable;
  function scoreParents(data: DiscreteTable, child: string, candidateParentSets: readonly (readonly string[])[], options?: ParentScoreOptions): ParentScores;
  function factorize(domainsOrData: DiscreteTable | Readonly<Record<string, readonly Scalar[]>>, options?: { dag?: Dag; n?: number; epsilon?: number; theta?: number }): Factorization;
  /** Seeded Laplace noise on network marginals (Algorithm 1 shape). Illustrative, not differential privacy. */
  function perturbMarginals(data: DiscreteTable, dag: Dag | undefined, options: { epsilon: number; seed?: number; k?: number }): NoisyModel;
  /** Samples in dependency order. Accepts a perturbed model or CPTs in topological order. */
  function sampleNetwork(modelOrCpts: NoisyModel | { cpts: readonly ConditionalTable[] } | readonly ConditionalTable[], options: { count: number; seed?: number }): SampledPopulation;
  /** Total variation distance on aligned probability arrays or marginals; l1 = 2 * tvd. */
  function variationDistance(a: readonly number[] | Marginal, b: readonly number[] | Marginal): { tvd: number; l1: number };
  /** Original -> exact network -> perturbed -> sampled, with error per stage over 1- and 2-way marginals by default. */
  function compareStages(data: DiscreteTable, dag: Dag, options: { epsilon: number; count?: number; seed?: number; k?: number; queryAttributes?: readonly (readonly string[])[] }): StageComparison;
}

declare global {
  namespace CracktroViz {
    interface Engines { multivariate: typeof CracktroMultivariate }
    interface Transforms { multivariate: Omit<typeof CracktroMultivariate, "layout"> }
  }
}
