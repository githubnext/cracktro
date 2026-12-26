/// <reference path="./viz.d.ts" />
export = CracktroMath;

declare global {
namespace CracktroMath {
  type Point = Readonly<CracktroViz.Point>;
  type Pair = readonly [Point, Point];
  type Expression<V extends "x" | "y" | "t" = "x"> =
    | number | V | "progress"
    | readonly ["neg" | "abs" | "sqrt" | "sin" | "cos" | "tan" | "exp" | "log", Expression<V>]
    | readonly ["+" | "-" | "*" | "/" | "pow", Expression<V>, Expression<V>]
    | readonly ["compose", Expression<"x">, Expression<V>];

  type Plot = {
    id: string;
    label?: string;
    /** Row-major linear map, followed by translation. */
    matrix?: Pair;
    translate?: Point;
  } & (
    | { kind: "function" | "integral"; f: Expression; domain?: Point }
    | { kind: "derivative"; f: Expression; domain?: Point; at?: number }
    | { kind: "parametric"; x: Expression<"t">; y: Expression<"t">; domain: Point }
    | { kind: "implicit"; f: Expression<"x" | "y">; level?: number; resolution?: number }
    | { kind: "vector"; from?: Point; value: Point }
    | { kind: "segment" | "midpoint"; a: Point; b: Point }
    | { kind: "intersection"; first: Pair; second: Pair }
    | { kind: "circle"; center: Point; radius: number }
  );

  interface Config extends CracktroViz.Size {
    plots: readonly Plot[];
    summary?: string;
    xDomain?: Point;
    yDomain?: Point;
    axes?: boolean;
    /** Maximum sampled chord error in viewBox units. */
    tolerance?: number;
    maxDepth?: number;
    /** Interpolate each affine map from identity (0) to its target (1, default). */
    progress?: number;
  }

  interface Sampling { samples: number; gaps: number }
  type Result = { id: string } & (
    | (Sampling & { kind: "function" | "parametric" | "circle" })
    | (Sampling & { kind: "derivative"; estimate?: { at: number; value: number } })
    | (Sampling & { kind: "integral"; value: number })
    | { kind: "implicit"; samples: number; segments: number }
    | { kind: "vector"; from: Point; to: Point; value: Point }
    | { kind: "segment"; from: Point; to: Point }
    | { kind: "midpoint" | "intersection"; point: Point }
  );
  interface Scene extends CracktroViz.Scene {
    xDomain: Point;
    yDomain: Point;
    results: Result[];
  }
  function layout(config: Config): Scene;
}

namespace CracktroViz { interface Engines { math: typeof CracktroMath } }
interface Window { CracktroMath?: typeof CracktroMath }
}
