/// <reference path="./viz.d.ts" />
export default CracktroMatrix;

declare namespace CracktroMatrix {
  type Kind = "matrix" | "adjacency" | "dependency" | "correlation" | "distance";
  type Metric = "euclidean" | "sbd" | "dtw";
  type Order = "input" | "cluster" | "blocks" | { rows?: readonly string[]; columns?: readonly string[] };
  interface Config extends CracktroViz.Size {
    kind?: Kind;
    view?: "matrix" | "network";
    summary?: string;
    rows?: readonly string[];
    columns?: readonly string[];
    /** Supply exactly one of values, entries or vectors. */
    values?: readonly (readonly (number | null)[])[];
    entries?: readonly (readonly [row: string, column: string, value?: number | null])[];
    /** One numeric vector per item; only for correlation and distance. */
    vectors?: readonly (readonly number[])[];
    order?: Order;
    /** Distance matrices from vectors only. "sbd" is shift-invariant shape distance, "dtw" allows local warping. Default "euclidean". */
    metric?: Metric;
    /** Sakoe-Chiba half-width for metric "dtw". */
    window?: number;
    /** Z-normalize each vector before "sbd" or "dtw" (default true). */
    normalize?: boolean;
  }
  interface Cell { id: string; row: string; column: string; value: number | null }
  interface Merge { left: string[]; right: string[]; distance: number }
  interface Result extends CracktroViz.Scene {
    kind: Kind;
    view: "matrix" | "network";
    cells: Cell[];
    maxAbs: number;
    rowOrder: string[];
    columnOrder: string[];
    rowTree: Merge[];
    columnTree: Merge[];
    blocks: string[][];
    /** Present for distance matrices built from vectors. */
    metric?: Metric;
  }
  function layout(config: Config): Result;
}

declare global {
  namespace CracktroViz { interface Engines { matrix: typeof CracktroMatrix } }
}
