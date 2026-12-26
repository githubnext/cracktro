/// <reference path="./runtime.d.ts" />
/// <reference path="./phase-observations.d.ts" />
/// <reference path="./phase-render.d.ts" />
declare namespace CracktroPhase {
  type Range = [number, number];
  type Parameters = Record<string, number>;
  type Method = "euler" | "rk4" | "adaptive" | "map";
  interface Variable { name: string; unit: string; domain?: Range }
  interface Intervention { step: number; state?: number[]; parameters?: Parameters }
  interface Sample {
    t: number; x: number[]; y: number[]; parameters?: Parameters; rng?: number; error?: number; event?: Intervention;
  }
  interface Trace {
    id: string; kind: "continuous" | "discrete" | "observed"; variables: Variable[]; samples: Sample[];
    provenance: string; assumptions: string[]; seed?: number; stochastic?: boolean; axes?: string[];
    evidence?: "observed" | "recurrence" | "numerical";
  }
  interface Run extends Trace {
    kind: "continuous" | "discrete"; method: Method; dt: number; axes: string[]; seed: number;
    controls?: Pick<Options, "limit" | "atol" | "rtol" | "budget" | "verifyStep">;
    attempts: number; samples: (Sample & { parameters: Parameters })[];
  }
  type Read = (time: number, x: number[], p: Parameters) => number;
  interface Definition {
    variables: Variable[]; parameters: Record<string, { value: number; unit: string; domain: Range }>;
    initial: number[]; dt: number; autonomous?: boolean; provenance: string; assumptions: string[];
    observables?: Record<string, { unit: string; read: Read }>;
    potential?: Read; equilibria?(p: Parameters): number[][]; critical?: Record<string, number[]>;
  }
  type Model = Definition & (
    { kind: "continuous"; rate(t: number, x: number[], p: Parameters): number[] } |
    { kind: "discrete"; stochastic?: boolean; next(t: number, x: number[], p: Parameters, random: () => number): number[] }
  );
  type Source = string | Model;
  interface Options {
    id?: string; start?: number; steps?: number; dt?: number; method?: Method; seed?: number;
    limit?: number; atol?: number; rtol?: number; budget?: number; verifyStep?: boolean; axes?: string[];
    initial?: number[]; parameters?: Parameters; interventions?: Intervention[];
  }
  interface Analysis extends Options { tolerance?: number; h?: number; bounds?: Range[]; resolution?: number; dwell?: number }
  interface Fixed {
    x: number[]; residual: number; type: "stable" | "unstable" | "saddle" | "stable spiral" | "unstable spiral" | "unresolved";
    matrix?: number[][]; values?: { re: number; im: number }[];
  }
  interface PortraitOptions extends Analysis {
    bounds: [Range, Range]; size?: number; normalize?: boolean; streamlines?: number[][];
  }
  type Segments = [number[], number[]][];
  interface Portrait {
    glyphs: { at: number[]; speed: number; delta: number[] }[];
    nullclines: Segments[]; paths: Run[]; equilibria: Fixed[];
    flow?: { size: number; bounds: [Range, Range]; vectors: number[][] };
  }
  interface BasinOptions extends Analysis { bounds: [Range, Range]; size?: number; targets: number[][] }
  interface Convergence { index: number; time: number | null }
  interface Basins { cells: (Convergence & { initial: number[] })[]; size: number; boundaries: number[][] }
  interface SweepOptions extends Analysis {
    parameter: string; values: number[]; second?: { parameter: string; values: number[] }; carry?: boolean;
    reverse?: boolean; keep?: number; response?: number; targets?: number[][];
  }
  interface Sweep {
    method: "sampled"; critical: number[]; width: number; height: number;
    rows: { value: number; other?: number; direction: 1 | -1; equilibrium: Fixed[]; response: number[]; final: number[]; regime: number }[];
  }
  interface EnsembleOptions extends Options {
    starts?: number[][]; runs?: number; draws?: Record<string, CracktroDeck.Sim.Distribution>;
  }
  interface Playback {
    graph: CracktroDeck.SlideGraph; replace(next: Trace[]): void; seek(progress: number): void;
    pause(): void; play(): void; reset(): void;
    set(options: { selected?: number; history?: number; camera?: number; field?: number; analysis?: number }): void;
  }
  interface Jobs {
    run: [Options, Run]; portrait: [PortraitOptions, Portrait]; basins: [BasinOptions, Basins];
    branch: [{ trace: Run; step: number; changes?: Options }, Run & { parent: string; branchStep: number }];
    sweep: [SweepOptions, Sweep]; ensemble: [EnsembleOptions, Run[]];
    separatrix: [Analysis & { point: number[]; offset?: number }, Run[]];
  }
  interface JobOptions { signal?: AbortSignal; progress?(fraction: number, preview?: unknown): void }
  interface API {
    models: Record<string, Model>; observations: ObservationAPI; render: RenderAPI;
    run(source: Source, options?: Options): Run;
    branch(source: Source, trace: Run, step: number, changes?: Options): Run & { parent: string; branchStep: number };
    simulator(name: string, options?: Pick<Options, "parameters" | "initial" | "method" | "dt" | "seed">): CracktroDeck.Sim.CreateOptions;
    compute<K extends keyof Jobs>(job: { op: K; model: string; options: Jobs[K][0] }, options?: JobOptions): Promise<Jobs[K][1]>;
    compute<K extends keyof ObservationAPI>(job: { op: "observations"; model: K; args: ArgumentsOf<ObservationAPI[K]> },
      options?: JobOptions): Promise<ReturnType<ObservationAPI[K]>>;
    axis(bounds: Range, n: number): number[];
    grid(bounds: [Range, Range], size?: number): number[][];
    refine(f: (x: number) => number, bounds: Range, tolerance?: number, depth?: number): Range[];
    derivative(f: (x: number) => number, x: number, h?: number): number;
    jacobian(f: (x: number[]) => number[], x: number[], h?: number): number[][];
    eigen(matrix: number[][]): { re: number; im: number }[];
    root(f: (x: number) => number, bounds: Range, tolerance?: number): number;
    stability(source: Source, x: number[], options?: Analysis): Fixed;
    equilibria(source: Source, options?: Analysis): Fixed[];
    contours(points: number[][], values: number[], size: number, level?: number): Segments;
    portrait(source: Source, options: PortraitOptions): Portrait;
    separatrix(source: Source, point: number[], options?: Analysis & { offset?: number }): Run[];
    crossings(trace: Trace, index: number, level: number, direction?: -1 | 0 | 1): { i: number; t: number; y: number[]; direction: number }[];
    resample(trace: Trace, n: number): { t: number; y: number[] }[];
    simplify(trace: Trace, tolerance: number): Sample[];
    convergence(trace: { samples: Pick<Sample, "x" | "t">[] }, targets: number[][], options?: Pick<Analysis, "dwell" | "tolerance">): Convergence;
    basins(source: Source, options: BasinOptions): Basins;
    sweep(source: Source, options: SweepOptions): Sweep;
    sweepGrid(sweep: Sweep, options: { mode?: "density"; range: Range; bins?: number } |
      { mode: "regime" | "response"; range?: Range }): RenderGrid & { outside?: number };
    ensemble(source: Source, options: EnsembleOptions): Run[];
    placement(el: Element, event: Pick<MouseEvent, "clientX" | "clientY">, bounds: [Range, Range]): Range;
    interpolate(from: Parameters, to: Parameters, progress: number): Parameters;
    playback(traces: Trace[] | string, options?: { duration?: number; controller?(): Pick<CracktroDeck.Controller, "controlGraph">;
      render?(sample: { frame: CracktroDeck.SlideFrame; traces: Trace[]; trace: Trace; index: number; sample: Sample }): void }): Playback;
  }
  type ArgumentsOf<F> = F extends (...args: infer A) => unknown ? A : never;
}
declare const CracktroDynamics: CracktroPhase.API;
interface Window { CracktroDynamics: CracktroPhase.API }
