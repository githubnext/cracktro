/// <reference path="./viz.d.ts" />
export default CracktroSets;

declare namespace CracktroSets {
  type Member = string | number;
  interface InputSet { id: string; label?: string; members: readonly Member[] }
  type View = "upset" | "matrix" | "lattice" | "euler" | "venn";
  /** `exact`: members in exactly these sets (a partition). `inclusive`: members in at least these sets (lattice closures). */
  type Mode = "exact" | "inclusive";
  type Sort = "count" | "degree" | "deviation" | "sets" | "attribute";
  type GroupBy = "degree" | "set";
  /** A member matches iff it is in every `must` set and no `not` set; `may` sets are unconstrained. */
  interface Clause { must?: readonly string[]; may?: readonly string[]; not?: readonly string[] }
  type QuerySpec = Clause | readonly [Clause, ...Clause[]] | { members: readonly Member[] };
  interface IntersectionOptions {
    /** Default `"exact"`. */
    mode?: Mode;
    /** Population size for expected counts, at least the number of distinct members. Default: that number. */
    universe?: number;
    /** Numeric attribute per member, keyed by `String(member)`. */
    attributes?: Readonly<Record<string, number>>;
    /** Default `"count"`. `"attribute"` requires `attributes`. */
    sort?: Sort;
  }
  interface Config extends CracktroViz.Size, IntersectionOptions {
    sets: readonly InputSet[];
    view?: View;
    /** Highlight these members or set-algebraic matches. */
    query?: QuerySpec;
    /** UpSet only: order columns by group. */
    groupBy?: GroupBy;
    /** UpSet only: show intersections with at least this many members. */
    minCount?: number;
    /** UpSet only: show intersections of at least this many sets. */
    minDegree?: number;
    /** UpSet only: show intersections of at most this many sets. */
    maxDegree?: number;
    /** UpSet only: show at most this many columns after sorting and filtering. */
    limit?: number;
    /** Require proportional areas for circles, not just the correct regions. */
    areaProportional?: boolean;
    summary?: string;
  }
  interface AttributeSummary { count: number; mean: number; median: number; q1: number; q3: number; min: number; max: number }
  interface Intersection {
    id: string;
    /** Sorted set IDs. */
    sets: string[];
    degree: number;
    count: number;
    members: Member[];
    /** Expected count under independent memberships (Lex et al. 2014, Fig. 7). */
    expected: number;
    /** `count / universe` minus the independence probability; positive means over-represented. */
    deviation: number;
    /** Present when `attributes` are supplied and at least one member has a value. */
    attributeSummary?: AttributeSummary;
    /** Present when `query` is supplied: members of this intersection matched by it. */
    queryCount?: number;
  }
  interface QueryResult {
    members: Member[];
    count: number;
    /** Exact intersections containing a match. */
    intersections: { id: string; sets: string[]; count: number; matched: number; members: Member[] }[];
  }
  interface Group { id: string; label: string; count: number; intersections: Intersection[] }
  interface Aggregate {
    by: GroupBy;
    /** True when each intersection is in one group; `"set"` groups overlap. */
    disjoint: boolean;
    groups: Group[];
  }
  interface SceneGroup { id: string; label: string; count: number; intersections: string[] }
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
    /** UpSet: the displayed columns. Other views: every intersection. */
    intersections: Intersection[];
    /** Intersections and members hidden by UpSet filters; `total` and set sizes stay exact. */
    omitted: { intersections: number; members: number };
    queried?: { count: number; members: Member[] };
  } & (
    | { view: "upset"; membership: boolean[][]; fallback?: Fallback; groups?: SceneGroup[]; disjoint?: boolean }
    | { view: "matrix"; membership: boolean[][]; columns: Member[] }
    | { view: "lattice"; nodes: Node[]; edges: Edge[] }
    | { view: "euler" | "venn"; areaProportional: boolean; circles: Circle[]; zones: Zone[] }
  );
  /** Members present in every supplied set. */
  function intersection(sets: readonly InputSet[]): Member[];
  /** Nonempty memberships, largest first unless `sort` says otherwise. */
  function intersections(sets: readonly InputSet[], options?: IntersectionOptions): Intersection[];
  /** Members matching the query, and the exact intersections that contain them. */
  function query(sets: readonly InputSet[], query: QuerySpec): QueryResult;
  /** Group intersections by degree (disjoint) or by set (overlapping cover). */
  function aggregate(sets: readonly InputSet[], options: IntersectionOptions & { by: GroupBy }): Aggregate;
  function layout(config: Config): Scene;
}

declare global {
  namespace CracktroViz {
    interface Engines { sets: typeof CracktroSets }
    interface Transforms { sets: Omit<typeof CracktroSets, "layout"> }
  }
}
