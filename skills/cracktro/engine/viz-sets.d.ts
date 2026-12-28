/// <reference path="./viz.d.ts" />
export default CracktroSets;

declare namespace CracktroSets {
  type Member = string | number;
  interface InputSet { id: string; label?: string; members: readonly Member[] }
  type View = "upset" | "matrix" | "lattice" | "euler" | "venn";
  interface Config extends CracktroViz.Size {
    sets: readonly InputSet[];
    view?: View;
    /** Require proportional areas for circles, not just the correct regions. */
    areaProportional?: boolean;
    summary?: string;
  }
  interface Intersection { id: string; sets: string[]; count: number; members: Member[] }
  interface Node { id: string; sets: string[]; count: number; x: number; y: number }
  interface Edge { source: string; target: string }
  interface Circle { sets: string[]; x: number; y: number; r: number }
  interface Zone { sets: string[]; count: number; x: number; y: number }
  interface Fallback {
    requested: "euler" | "venn";
    code: "limit" | "topology" | "area";
    message: string;
  }
  type Scene = CracktroViz.Scene & {
    sets: { id: string; label: string; size: number }[];
    total: number;
    intersections: Intersection[];
  } & (
    | { view: "upset"; membership: boolean[][]; fallback?: Fallback }
    | { view: "matrix"; membership: boolean[][]; columns: Member[] }
    | { view: "lattice"; nodes: Node[]; edges: Edge[] }
    | { view: "euler" | "venn"; areaProportional: boolean; circles: Circle[]; zones: Zone[] }
  );
  /** Members present in every supplied set. */
  function intersection(sets: readonly InputSet[]): Member[];
  /** Nonempty exclusive memberships, largest first. */
  function intersections(sets: readonly InputSet[]): Intersection[];
  function layout(config: Config): Scene;
}

declare global {
  namespace CracktroViz {
    interface Engines { sets: typeof CracktroSets }
    interface Transforms { sets: Omit<typeof CracktroSets, "layout"> }
  }
}
