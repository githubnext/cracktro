/// <reference path="./viz.d.ts" />
export default CracktroHierarchy;

declare namespace CracktroHierarchy {
  type View = "treemap" | "icicle" | "sunburst" | "pack" | "radial";
  interface Node {
    id: string;
    label?: string;
    /** Nonnegative leaf weight, default 1. Branches sum the weights of their leaves. */
    value?: number;
    children?: readonly Node[];
  }
  interface Interval {
    id: string;
    parent: string | null;
    label: string;
    value: number;
    depth: number;
    /** Normalized span by weight, or by leaf count in radial trees. */
    start: number;
    end: number;
    markId: string;
    /** Optional placement hints for the next layout. */
    row?: number;
    vertical?: boolean;
    bearing?: number;
  }
  interface PartitionConfig {
    root: Node;
    focus?: string;
    previous?: readonly Interval[];
  }
  interface Config extends PartitionConfig, CracktroViz.Size {
    view?: View;
    summary?: string;
  }
  interface Partition {
    focus: string;
    /** IDs from the original root through the focus, inclusive. */
    path: string[];
    nodes: Interval[];
  }
  interface Result extends Partition, CracktroViz.Scene { view: View }
  function partition(config: PartitionConfig): Partition;
  function layout(config: Config): Result;
}
declare global {
  namespace CracktroViz {
    interface Engines { hierarchy: typeof CracktroHierarchy }
    interface Transforms { hierarchy: Omit<typeof CracktroHierarchy, "layout"> }
  }
}
