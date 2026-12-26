/// <reference path="./viz.d.ts" />

export = CracktroMultivariate;
declare global {
namespace CracktroMultivariate {
  type Interval = readonly [number, number];
  interface Axis {
    id: string;
    label: string;
    domain: Interval;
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
  function invert(axis: Pick<Axis, "domain">, position: number, range?: Interval): number;
}

namespace CracktroViz {
  interface Engines { multivariate: typeof CracktroMultivariate }
}
interface Window { CracktroMultivariate?: typeof CracktroMultivariate }
}
