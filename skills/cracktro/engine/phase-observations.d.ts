declare namespace CracktroPhase {
  /** Structural subset of a CracktroSim snapshot. Frozen snapshots are read, never edited. */
  interface ObservationFrame<S> {
    state: S;
    position?: { step?: number; time?: number };
    instanceId?: string;
    runId?: string;
    status?: string;
    error?: string;
    dropped?: number;
    coalesced?: number;
  }
  interface ObservationOptions<S> {
    id: string;
    fields: (Variable & { path?: string; read?(snapshot: ObservationFrame<S>): number })[];
    time?: "step" | "time" | { path: string };
    project?: number[] | ((x: number[]) => number[]);
    seed?: number;
    stochastic?: boolean;
    provenance?: string;
    assumptions?: string[];
  }
  type ObservedTrace = Trace & {
    kind: "observed";
    axes: string[];
    source: { clock: string; dropped: number; coalesced: number; instanceId?: string; runId?: string };
  };
  interface ObservationMoments {
    mean: number;
    variance: number | null;
    stderr: number | null;
    ci95: [number, number] | null;
  }
  interface ObservationGridOptions {
    domain: [[number, number], [number, number]];
    bins?: [number, number];
    axes?: [number, number];
  }
  interface ObservationGrid {
    width: number;
    height: number;
    domain: [[number, number], [number, number]];
    axes: [number, number];
    assumptions: string[];
  }
  interface TransitionSummary {
    skipped: number; lag: number; independent: boolean; assumptions: string[];
    transitions: {
      from: number; count: number; runs: number;
      edges: { to: number; count: number; frequency: number; mean: number; stderr: number | null }[];
    }[];
  }
  interface PassageOptions { axis?: number; start?: number; dwell?: number; independent?: boolean }
  interface PassageSummary {
    axis: number; dwell: number; independent: boolean; median: number | null; assumptions: string[];
    records: { id: string; t: number | null; duration: number; censored: boolean }[];
    curve: { duration: number; atRisk: number; events: number; censored: number; survival: number; stderr: number | null }[];
  }
  interface EnsembleSummary {
    axis: number; quantiles: number[]; runs: number; independent: boolean; assumptions: string[];
    points: (ObservationMoments & { t: number; n: number; quantiles: number[] })[];
  }
  interface SectionOptions { axis?: number; level?: number; direction?: -1 | 0 | 1 }
  interface ObservationAPI {
    fromSnapshots<S>(frames: readonly ObservationFrame<S>[], options: ObservationOptions<S>): ObservedTrace;
    monteCarlo(frames: readonly ObservationFrame<{
      samples: number;
      results: { name: string; mean: number; stderr: number; ciLow: number; ciHigh: number }[];
      report: { engine: string; seed: number };
    }>[], options: { id: string; experiment: string; unit: string }): ObservedTrace & {
      uncertainty: { t: number; interval: { stderr: number; low: number; high: number } | null }[];
    };
    ensemble(traces: readonly Trace[], options?: {
      axis?: number; quantiles?: number[]; independent?: boolean;
    }): EnsembleSummary;
    confidenceRegion(traces: readonly Trace[], options?: { axes?: [number, number]; independent?: boolean }): {
      axes: [number, number]; independent: boolean; assumptions: string[];
      points: { t: number; n: number; center: Range; covariance: [Range, Range] | null;
        ellipse: { radii: Range; angle: number } | null }[];
    };
    firstPassage(traces: readonly Trace[], options: PassageOptions & {
      threshold: number; direction?: -1 | 1;
    }): PassageSummary & { threshold: number; direction: -1 | 1 };
    recovery(traces: readonly Trace[], options: PassageOptions & {
      target: number; tolerance: number; start: number;
    }): PassageSummary & { target: number; tolerance: number; start: number };
    transitions(traces: readonly Trace[], options: ObservationGridOptions & {
      lag?: number; independent?: boolean;
    }): ObservationGrid & TransitionSummary;
    regimes(traces: readonly Trace[], options: {
      cuts: number[]; axis?: number; lag?: number; independent?: boolean;
    }): TransitionSummary & { axis: number; cuts: number[] };
    occupancy(traces: readonly Trace[], options: ObservationGridOptions): ObservationGrid & {
      total: number; outside: number; counts: number[]; values: number[]; density: number[]; range: [number, number];
    };
    drift(traces: readonly Trace[], options: ObservationGridOptions & {
      lag?: number; minRuns?: number; independent?: boolean;
    }): ObservationGrid & {
      lag: number; minRuns: number; independent: boolean; skipped: number; outside: number;
      cells: { center: number[]; count: number; runs: number; components: ObservationMoments[] | null }[];
      vectors: { at: number[]; delta: number[] }[];
    };
    delay(trace: Trace, options?: { axis?: number; lag?: number; dimension?: number }): Trace;
    section(trace: Trace, options?: SectionOptions): Required<SectionOptions> & {
      crossings: { t: number; y: number[]; direction: -1 | 1; before: number; segment: number }[];
      periods: number[]; assumptions: string[];
    };
    returnMap(trace: Trace, options?: { axis?: number; lag?: number; peaks?: boolean; section?: SectionOptions }): {
      axis: number; lag: number; points: [number, number][]; times: [number, number][]; events: number; assumptions: string[];
    };
    period(trace: Trace, options?: { axis?: number; maxLag?: number; minCycles?: number; tolerance?: number }): {
      axis: number; dt: number; maxLag: number; tolerance: number; minCycles: number; assumptions: string[];
      match: { lag: number; period: number; error: number; pairs: number; cycles: number } | null;
    };
    autocorrelation(trace: Trace, options?: { axis?: number; maxLag?: number }): {
      axis: number; dt: number; mean: number; assumptions: string[];
      points: { lag: number; time: number; n: number; correlation: number }[];
    };
    spectrum(trace: Trace, options?: { axis?: number; window?: "hann" | "rectangular" }): {
      axis: number; dt: number; mean: number; window: "hann" | "rectangular"; assumptions: string[];
      points: { frequency: number; power: number }[];
    };
    recurrence(trace: Trace, options: { radius: number; theiler?: number }): {
      width: number; height: number; values: number[]; range: [number, number]; radius: number; theiler: number;
      hits: number; pairs: number; rate: number; assumptions: string[];
    };
    divergence(trace: Trace, other: Trace, options?: { space?: "state" | "observable"; threshold?: number }): {
      initial: number; rate: number | null; assumptions: string[]; space: "state" | "observable"; firstPassage: number | null;
      points: { t: number; distance: number; logGrowth: number | null; rate: number | null }[];
    };
    ensembleDivergence(reference: Trace, traces: readonly Trace[], options: {
      threshold: number; space?: "state" | "observable"; quantiles?: number[]; independent?: boolean;
    }): {
      space: "state" | "observable"; spread: EnsembleSummary; horizon: number | null;
      horizons: PassageSummary & { threshold: number; direction: -1 | 1 }; assumptions: string[];
    };
    lyapunov(trace: Trace, options?: { horizon?: number; theiler?: number; start?: number; minPairs?: number }): {
      slope: number; intercept: number; r2: number | null; dt: number; start: number; horizon: number; theiler: number;
      points: { time: number; n: number; meanLogDistance: number | null }[]; assumptions: string[];
    };
  }
}
