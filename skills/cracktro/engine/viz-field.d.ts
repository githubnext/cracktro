/// <reference path="./viz.d.ts" />
export default CracktroField;

declare namespace CracktroField {
  type Point = Readonly<CracktroViz.Point>;
  interface Axes { x: readonly number[]; y: readonly number[] }
  /** Row-major nodes, increasing right and down. Supply values, vectors or both. */
  interface Grid extends Partial<Axes> {
    values?: readonly (readonly number[])[];
    vectors?: readonly (readonly Point[])[];
    /** Instead of sampled rows, evaluate a sum of Gaussian peaks and its negative gradient on x and y. */
    peaks?: readonly { at: Point; amplitude: number; sigma: number }[];
  }
  interface Streamlines {
    seeds: readonly Point[];
    /** Distance per step; steps is the limit in each direction. */
    step?: number;
    steps?: number;
  }
  interface Particles {
    seeds: readonly Point[];
    /** Time per step, not distance. */
    dt: number;
    steps?: number;
  }
  interface Config extends Grid, CracktroViz.Size {
    summary?: string;
    levels?: readonly number[];
    filled?: boolean;
    isolines?: boolean;
    glyphs?: boolean;
    stride?: number;
    streamlines?: Streamlines;
    particles?: Particles;
    /** Include Cracktro3D geometry with Y = scalar value times this factor. */
    heightScale?: number;
  }
  interface Geometry {
    mode: "triangles";
    positions: number[];
    normals: number[];
    indices: number[];
  }
  interface Sample { value?: number; vector?: CracktroViz.Point }
  interface Isoline { level: number; closed: boolean; points: CracktroViz.Point[] }
  /** Opaque superlevel polygons; paint in ascending order, not additive areas. */
  interface Band { level: number; polygons: CracktroViz.Point[][] }
  /** Only marks are in viewBox units. All other points use the original axes. */
  interface Scene extends CracktroViz.Scene {
    range?: CracktroViz.Point;
    levels: number[];
    bands: Band[];
    isolines: Isoline[];
    glyphs: { at: CracktroViz.Point; vector: CracktroViz.Point }[];
    streamlines: CracktroViz.Point[][];
    particles: CracktroViz.Point[];
    geometry?: Geometry;
  }
  function layout(config: Config): Scene;
  function sample(grid: Grid, at: Point, method?: "bilinear" | "nearest"): Sample | null;
  function advect(grid: Grid, particles: Particles): CracktroViz.Point[];
  function heightField(grid: Grid, scale?: number): Geometry;

  interface PdeSnapshot {
    position: { time: number };
    state: { dx: number; fields: readonly { name: string; values: readonly number[] }[] };
  }
  interface PhysicsState { bodies: readonly { x: number; y: number; vx: number; vy: number }[] }
  function fromPde1d(snapshots: readonly PdeSnapshot[], name: string): Axes & { values: number[][] };
  function fromPhysics2d(state: PhysicsState, axes: Axes): Axes & { values: number[][]; vectors: CracktroViz.Point[][] };
}

declare global {
  namespace CracktroViz {
    interface Engines { field: typeof CracktroField }
    interface Transforms { field: Omit<typeof CracktroField, "layout"> }
  }
}
