/// <reference path="./viz.d.ts" />

export = CracktroFlow;
declare global {
namespace CracktroFlow {
  type Kind = "sankey" | "alluvial" | "parallel-sets" | "chord";
  interface Link {
    id?: string;
    source: string;
    target: string;
    value: number | null;
  }
  interface Path {
    id?: string;
    categories: readonly (string | null)[];
    value: number | null;
  }
  interface Config extends CracktroViz.Size {
    kind?: Kind;
    /** Sankey (default) and chord: directed links. Without nodes, infer them in encounter order. */
    nodes?: readonly { id: string; label?: string }[];
    links?: readonly Link[];
    /** Alluvial and parallel sets: one ordered category per stage in each path. */
    stages?: readonly string[];
    paths?: readonly Path[];
    missing?: "error" | "omit";
    conservation?: "report" | "strict";
    /** Crossing reduction passes, 0 to 16. Zero preserves authored order. */
    iterations?: number;
  }
  /** Starts and spans are y for columns, x for parallel sets, clockwise radians for chords. */
  interface Node {
    id: string;
    label: string;
    stage: number;
    incoming: number;
    outgoing: number;
    net: number;
    status: "isolated" | "source" | "sink" | "balanced" | "unbalanced";
    start: number;
    span: number;
  }
  interface Ribbon {
    /** Matches the polygon mark. Consecutive segments of a path share a group. */
    id: string;
    group: string;
    source: string;
    target: string;
    value: number;
    sourceStart: number;
    targetStart: number;
    span: number;
  }
  interface Scene extends CracktroViz.Scene {
    kind: Kind;
    nodes: Node[];
    ribbons: Ribbon[];
    omitted: number;
    imbalances: string[];
    crossings: { before: number; after: number };
  }
  function layout(config: Config): Scene;
}

namespace CracktroViz { interface Engines { flow: typeof CracktroFlow } }
interface Window { CracktroFlow?: typeof CracktroFlow }
}
