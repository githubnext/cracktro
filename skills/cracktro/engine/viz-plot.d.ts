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
  interface Sample { id: string; value: number }
  type Config = CracktroViz.Size & { domain?: Pair; bins?: number; bandwidth?: number; radius?: number; columns?: number } & (
    | { view?: "histogram" | "ecdf" | "violin" | "beeswarm"; data: readonly Sample[] }
    | { view: "ridgeline" | "small-multiples"; data: readonly (Sample & { group: Key })[] }
    | { view: "uncertainty"; data: readonly (Sample & { x: number; low: number; high: number })[] }
  );
  function layout(config: Config): CracktroViz.Scene;
}
declare global {
  namespace CracktroViz {
    interface Engines { plot: typeof CracktroPlot }
    interface Transforms {
      plot: Pick<typeof CracktroPlot, "domain" | "coordinates" | "bin" | "quantile" | "ecdf" | "kde" |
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
