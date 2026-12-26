/// <reference path="./viz.d.ts" />
export = CracktroMatrix;

declare global {
namespace CracktroMatrix {
  type Kind = "matrix" | "adjacency" | "dependency" | "correlation" | "distance";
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
  }
  function layout(config: Config): Result;
}

namespace CracktroViz { interface Engines { matrix: typeof CracktroMatrix } }
interface Window { CracktroMatrix?: typeof CracktroMatrix }
}
