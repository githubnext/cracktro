/// <reference path="./viz.d.ts" />
export default CracktroPlot;
declare namespace CracktroPlot {
  type Pair = readonly [number, number];
  type Key = string | number;
  interface Tick<T> { value: T; position: number }
  interface AxisScale<T> {
    range: Pair;
    ticks(intervals?: number): Tick<T>[];
    format(value: T): string;
  }
  interface Continuous<T = number> extends AxisScale<number> {
    domain: Pair;
    position(value: T): number;
    invert(position: number): number;
    reference(value: T): Tick<number>;
  }
  function domain(values: readonly number[], options?: { zero?: boolean; nice?: boolean }): [number, number];
  function linear(domain: Pair, range?: Pair): Continuous;
  function log(domain: Pair, range?: Pair, base?: number): Continuous;
  function symlog(domain: Pair, range?: Pair, constant?: number): Continuous;
  function power(domain: Pair, range?: Pair, exponent?: number): Continuous;
  function temporal(domain: readonly [Date | number, Date | number], range?: Pair): Continuous<Date | number>;
  interface Ordinal<T, U> { domain: T[]; range: U[]; position(key: T): U }
  function ordinal<T extends Key, U>(keys: readonly T[], values: readonly U[]): Ordinal<T, U>;
  function categorical<T extends Key>(keys: readonly T[], colors?: readonly string[]): Ordinal<T, string>;
  interface Bands<T> extends AxisScale<T> { domain: T[]; step: number; bandwidth: number; position(key: T): number }
  function band<T extends Key>(keys: readonly T[], range?: Pair, padding?: number): Bands<T>;
  function point<T extends Key>(keys: readonly T[], range?: Pair): Bands<T>;
  function sequential(domain: Pair, colors?: readonly string[]): { position(value: number): string };
  function diverging(domain: readonly [number, number, number], colors?: readonly [string, string, string]): { position(value: number): string };
  interface Coordinates {
    project(point: Pair): CracktroViz.Point;
    invert(point: Pair): CracktroViz.Point;
  }
  function cartesian(x: Continuous, y: Continuous): Coordinates;
  function polar(origin?: Pair): Coordinates;
  interface AxisOptions {
    orientation?: "left" | "right" | "top" | "bottom"; id?: string; at?: number; intervals?: number;
  }
  function axis<T>(scale: AxisScale<T>, options?: AxisOptions): CracktroViz.Mark[];
  type ContinuousSpec = { domain: Pair; range?: Pair } & (
    | { kind: "linear" | "temporal" }
    | { kind: "log"; base?: number }
    | { kind: "symlog"; constant?: number }
    | { kind: "power"; exponent?: number }
  );
  type ScaleSpec =
    | (ContinuousSpec & { values?: readonly number[]; axis?: AxisOptions; invert?: readonly number[] })
    | ({ domain: readonly Key[]; range?: Pair; values?: readonly Key[]; axis?: AxisOptions; invert?: never } &
        ({ kind: "band"; padding?: number } | { kind: "point" }))
    | ({ axis?: never; invert?: never } & (
        | { kind: "ordinal"; domain: readonly Key[]; range: readonly Key[]; values?: readonly Key[] }
        | { kind: "categorical"; domain: readonly Key[]; colors?: readonly string[]; values?: readonly Key[] }
        | { kind: "sequential"; domain: Pair; colors?: readonly string[]; values?: readonly number[] }
        | { kind: "diverging"; domain: readonly [number, number, number]; colors?: readonly [string, string, string]; values?: readonly number[] }
      ));
  type Position<S> = S extends { kind: "ordinal"; range: readonly (infer T)[] } ? T
    : S extends { kind: "categorical" | "sequential" | "diverging" } ? string : number;
  interface ScaleResult<S extends ScaleSpec = ScaleSpec> {
    positions: Position<S>[];
    inverted?: number[];
    ticks?: Tick<Key>[];
    marks?: CracktroViz.Mark[];
    bandwidth?: number;
    step?: number;
  }
  function scale<S extends ScaleSpec>(spec: S): ScaleResult<S>;
  function coordinates(spec: { kind: "cartesian"; x: ContinuousSpec; y: ContinuousSpec } | { kind: "polar"; origin?: Pair },
    points: readonly Pair[], inverse?: boolean): CracktroViz.Point[];
  function bin(values: readonly number[], bins: number, bounds?: Pair): { x0: number; x1: number; count: number }[];
  interface Group<T, K extends keyof T> { key: T[K]; data: T[] }
  interface Box { x: number; y: number; width: number; height: number }
  function group<T, K extends keyof T>(rows: readonly T[], key: K): Group<T, K>[];
  function facet<T, K extends keyof T>(rows: readonly T[], key: K,
    options: { width: number; height: number; columns?: number; gap?: number }): (Group<T, K> & Box)[];
  function stack<K extends string>(rows: readonly Record<K, number>[], keys: readonly K[]):
    { key: K; value: number; start: number; end: number }[][];
  function quantile(values: readonly number[], p: number, method?: "nearest" | "linear"): number;
  function ecdf(values: readonly number[]): { value: number; probability: number }[];
  function kde(values: readonly number[], samples: readonly number[], bandwidth: number): { value: number; density: number }[];
  function dot(id: string, position: Pair, radius?: number): CracktroViz.Mark;
  function line(id: string, points: readonly Pair[]): CracktroViz.Mark;
  function area(id: string, top: readonly Pair[], bottom: readonly Pair[]): CracktroViz.Mark;
  function rectangle(id: string, start: Pair, end: Pair): CracktroViz.Mark;
  function interval(id: string, start: Pair, end: Pair): CracktroViz.Mark;
  interface Label extends Box { id: string }
  function placeLabels(labels: readonly Label[], bounds: { width: number; height: number; gap?: number }):
    { placed: Label[]; hidden: string[] };
  type LengthPolicy = "error" | "pad" | "resample";
  interface ZScoreResult { values: number[]; mean: number; sd: number; constant: boolean }
  /** Standardizes a finite series (length 2-16384). Constant series become zeros with `constant: true`; missing values throw. */
  function zscore(values: readonly number[], options?: { ddof?: 0 | 1 }): ZScoreResult;
  interface CrossCorrelationResult {
    /** Lags -(m-1)..m-1. Value at lag l is R_l(a, b) = sum_t a[t] * b[t - l]; shift b right by `bestLag` to align it onto a. */
    lags: number[];
    values: number[];
    bestLag: number;
    maxCorrelation: number;
    /** Shape-based distance 1 - max NCC_c in [0, 2], always from the coefficient normalization. */
    sbd: number;
    /** True when either series has (near) zero norm. */
    constant: boolean;
  }
  /** FFT cross-correlation (Paparrizos and Gravano 2015) of series up to 4096 points. */
  function crossCorrelation(a: readonly number[], b: readonly number[],
    options?: { normalization?: "coefficient" | "biased" | "unbiased" | "none"; lengthPolicy?: LengthPolicy }): CrossCorrelationResult;
  interface AlignResult {
    method: "sbd" | "euclidean" | "dtw";
    normalized: boolean;
    /** Series after length policy and optional z-normalization; raw inputs are never modified. */
    reference: number[];
    candidate: number[];
    /** Applied shift of the candidate (sbd only; 0 otherwise). */
    lag: number;
    constant: boolean;
    aligned: number[];
    /** Matched [referenceIndex, candidateIndex] pairs. */
    pairs: [number, number][];
    distance: number;
    /** DTW only: effective Sakoe-Chiba half-width. */
    window?: number;
    /** DTW only, when requested: cumulative squared cost, null outside the band. */
    costMatrix?: (number | null)[][];
  }
  /** Global shift (sbd), lockstep (euclidean) or local nonlinear warping (dtw, at most 512 points). */
  function alignSeries(reference: readonly number[], candidate: readonly number[], options?: {
    method?: "sbd" | "euclidean" | "dtw"; normalize?: boolean; window?: number; lengthPolicy?: LengthPolicy; includeMatrix?: boolean;
  }): AlignResult;
  interface ShapeCentroidResult {
    /** Z-normalized dominant eigenvector of Q'SQ; zeros when `degenerate`. */
    centroid: number[];
    degenerate: boolean;
    eigenvalue: number;
    count: number;
    referenceUsed: boolean;
    /** Shift applied to each member to align it onto the reference. */
    lags: number[];
    normalized: number[][];
    aligned: number[][];
    residuals: number[][];
    /** Elementwise mean of the normalized, unaligned members: the naive baseline. */
    arithmeticMean: number[];
    alignedMean: number[];
    spread: { sd: number[]; low: number[]; high: number[] };
  }
  /** Shape extraction (Algorithm 2) over equal-length series, 2-256 points. */
  function shapeCentroid(series: readonly (readonly number[])[], options?: { reference?: readonly number[]; normalize?: boolean }): ShapeCentroidResult;
  interface KShapeRow { id: string; values: readonly number[]; group?: Key }
  interface KShapeHistory { iteration: number; kind: "initial" | "step" | "structural" | "convergence"; objective: number; changed: number; assignments: Record<string, number> }
  interface KShapeResult {
    k: number;
    seed: number;
    length: number;
    iterations: number;
    converged: boolean;
    objective: number;
    assignments: Record<string, number>;
    clusters: { cluster: number; members: string[]; size: number; centroid: number[]; degenerate: boolean }[];
    distances: Record<string, number>;
    outliers: { id: string; cluster: number; distance: number; fence: number }[];
    alignments: Record<string, { cluster: number; lag: number; distance: number; aligned: number[]; residual: number[] }>;
    normalized: Record<string, number[]>;
    constant: string[];
    reassignedEmpty: { iteration: number; cluster: number; memberId: string }[];
    history: KShapeHistory[];
    milestones: CracktroViz.MilestoneResult<KShapeHistory>;
  }
  /** Seeded, deterministic k-Shape clustering of up to 512 series. */
  function kShape(rows: readonly KShapeRow[], options: { k: number; seed?: number; maxIterations?: number; lengthPolicy?: LengthPolicy }): KShapeResult;
  interface SeriesRow { id: string; values: readonly number[]; group?: Key; role?: "member" | "centroid" | "outlier" }
  interface Sample { id: string; value: number }
  type Config = CracktroViz.Size & { domain?: Pair; bins?: number; bandwidth?: number; radius?: number; columns?: number } & (
    | { view?: "histogram" | "ecdf" | "violin" | "beeswarm"; data: readonly Sample[] }
    | { view: "ridgeline" | "small-multiples"; data: readonly (Sample & { group: Key })[] }
    | { view: "uncertainty"; data: readonly (Sample & { x: number; low: number; high: number })[] }
    | { view: "series"; series: readonly SeriesRow[]; align?: "none" | "zscore" | "sbd"; data?: never }
  );
  function layout(config: Config): CracktroViz.Scene;
}
declare global {
  namespace CracktroViz {
    interface Engines { plot: typeof CracktroPlot }
    interface Transforms {
      plot: Pick<typeof CracktroPlot, "domain" | "coordinates" | "bin" | "quantile" | "ecdf" | "kde" |
        "zscore" | "crossCorrelation" | "alignSeries" | "shapeCentroid" | "kShape" |
        "dot" | "line" | "area" | "rectangle" | "interval" | "placeLabels">;
    }
    function transform<S extends CracktroPlot.ScaleSpec>(engine: "plot", method: "scale",
      args: readonly [S], options?: WorkerOptions): Promise<CracktroPlot.ScaleResult<S>>;
    function transform<T, K extends keyof T>(engine: "plot", method: "group",
      args: readonly [readonly T[], K], options?: WorkerOptions): Promise<CracktroPlot.Group<T, K>[]>;
    function transform<K extends string, T extends Record<K, number>>(engine: "plot", method: "stack",
      args: readonly [readonly T[], readonly K[]], options?: WorkerOptions): Promise<ReturnType<typeof CracktroPlot.stack<K>>>;
    function transform<T, K extends keyof T>(engine: "plot", method: "facet",
      args: Readonly<Parameters<typeof CracktroPlot.facet<T, K>>>, options?: WorkerOptions): Promise<(CracktroPlot.Group<T, K> & CracktroPlot.Box)[]>;
  }
}
