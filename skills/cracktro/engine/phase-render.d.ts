declare namespace CracktroPhase {
  type RenderPoint = [number, number, number];
  type RenderSegment = readonly [readonly number[], readonly number[]];
  type RenderQuality = "low" | "medium" | "high";
  interface RenderTrace {
    id: string;
    kind: "continuous" | "discrete" | "observed";
    stochastic?: boolean;
    samples: readonly {
      t: number; x: readonly number[]; y: readonly number[];
      event?: { state?: readonly number[] };
    }[];
  }
  interface RenderGrid {
    width: number;
    height: number;
    /** Row-major, first row at minimum Y. */
    values: ArrayLike<number>;
    range?: readonly number[];
    /** Highlight crossings of this scalar level on the quantized grid. */
    contour?: number;
    /** Two gradient endpoints. */
    colors?: readonly string[];
    /** Indexed categories instead of a gradient. */
    palette?: readonly string[];
  }
  interface RenderOptions {
    width?: number;
    height?: number;
    bounds?: readonly (readonly number[])[];
    glyphs?: readonly { at: readonly number[]; delta: readonly number[] }[];
    glyphScale?: number;
    nullclines?: readonly (readonly RenderSegment[])[];
    equilibria?: readonly { x: readonly number[]; type: string }[];
    grid?: RenderGrid;
    ink?: string;
    field?: string;
    accent?: string;
    family?: "technical-ink" | "editorial-toon" | "data-topographic" | "atmospheric-depth";
    history?: number;
    progress?: number;
    sampleIndex?: number;
    /** Graph channel to read in the spatial adapter. Defaults to --progress. */
    channel?: `--${string}`;
    quality?: RenderQuality;
  }
  interface RenderGeometry {
    width: number;
    height: number;
    paths: { id: string; kind: RenderTrace["kind"]; style: RenderTrace["kind"] | "stochastic";
      start: number; points: RenderPoint[] }[];
    arrows: { from: RenderPoint; to: RenderPoint }[];
    guides: { id: string; type?: string; color: string; segments: [RenderPoint, RenderPoint][] }[];
    ink: string;
    field: string;
    accent: string;
  }
  interface TransitionFields {
    "simulation-phase": { u: number; v: number; x: number; y: number; t: number };
    "time-state": { t: number; x: number; y: number };
    "population-density": { x: number; y: number; cx: number; cy: number; density: number; targetKey: string };
    "field-motion": { x0: number; y0: number; dx: number; dy: number; t: number; x: number; y: number };
    "contour-potential": { x: number; y: number; potential: number };
    "trajectory-ensemble": { x0: number; y0: number; run: number; x: number; y: number; sourceKey: string };
    "phase-bifurcation": { x: number; y: number; parameter: number };
    "sweep-regime": { parameter: number; other: number; response: number; label: string; color: string };
    "attractor-projection": { x: number; y: number; z: number };
    "perturbation-displacement": { u: number; v: number; x0: number; y0: number; x: number; y: number };
  }
  type TransitionOptions = Pick<RenderOptions, "quality" | "channel" | "progress" | "family"> & {
    domains?: Readonly<Record<string, readonly number[]>>;
  };
  interface RenderTransition extends RenderScene {
    marks: { key: string; sourceKey: string; targetKey: string; label?: string; color: string;
      source: number[]; spatial: RenderPoint; target: number[] }[];
    sample(frame?: RenderFrame): {
      progress: number; endpoint: "source" | "spatial" | "target"; points: RenderPoint[];
    };
    bind<G extends object>(host: HTMLElement, graph: G): G & {
      scene3D: RenderScene["scene"] & { host: HTMLElement; options: RenderScene["options"] };
      render(frame: RenderFrame): void;
    };
  }
  interface RenderFrame { readonly values: Readonly<Record<`--${string}`, number>> }
  interface RenderScene {
    scene: {
      camera: { type: "orthographic"; position: RenderPoint; height: number };
      objects: { id: string; geometry: string; material?: string; color?: string; instances?: number; visible?: boolean }[];
      geometries: Record<string, { mode: "points" | "lines"; positions: number[] | Float32Array }>;
      materials: Record<string, { program: string; pointSize?: number; depth?: boolean }>;
    };
    options: {
      maxRenderSize: number;
      prepare?(context: { signal: AbortSignal }): Promise<void>;
      update(scene: { nodes: Map<string, unknown>; camera: { position: Float32Array; height: number } },
        frame?: RenderFrame): void;
      passes?: object[];
      programs?: Map<string, { vertex: string; fragment: string }>;
    };
  }
  interface RenderAPI {
    geometry(traces: readonly RenderTrace[], options?: RenderOptions): RenderGeometry;
    svg(root: SVGSVGElement, traces: readonly RenderTrace[], options?: RenderOptions): RenderGeometry;
    canvas(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
      traces: readonly RenderTrace[], options?: RenderOptions): RenderGeometry;
    raster(grid: RenderGrid, quality?: RenderQuality): Uint8ClampedArray;
    scene(traces: readonly RenderTrace[] | ((context: { signal: AbortSignal }) => Promise<readonly RenderTrace[]>),
      options?: RenderOptions): RenderScene;
    accumulation(sweep: Sweep, options: { range: Range; bins?: number; gain?: number; quality?: RenderQuality;
      width?: number; height?: number }): RenderScene & { outside: number };
    advection(portrait: Portrait, seeds: readonly (readonly number[])[], options: {
      dt: number; steps?: number; quality?: RenderQuality; ink?: string;
    }): RenderScene & { sample(frame?: RenderFrame): (Range | null)[] };
    transition<K extends keyof TransitionFields>(kind: K,
      rows: readonly (TransitionFields[K] & { key: string; label?: string; color?: string })[],
      ...options: K extends "contour-potential" ? [TransitionOptions & {
        model: { kind: "continuous" | "discrete"; potential?: (...args: never[]) => number }; columns?: number;
      }] : [TransitionOptions?]): RenderTransition;
  }
}
