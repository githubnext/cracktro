/// <reference path="./viz.d.ts" />
export default CracktroD3;
declare global {
/**
 * D3-shaped authoring compiled to CracktroViz scenes. draw() runs once per state on a retained virtual SVG tree;
 * transitions are timed targets that the slide step clock plays. See skills/cracktro/d3.md.
 */
namespace CracktroD3 {
  type Fn = (...args: any[]) => any;
  /** A D3 v7-style selection over the virtual tree. Mark ids come from data() keys: `g.bars/rect[thu]`. */
  interface Selection {
    [method: string]: any;
    data(values: readonly any[] | Fn, key?: (d: any, i: number) => string | number | Date): Selection;
    join(enter: string | Fn, update?: Fn, exit?: Fn): Selection;
    transition(parent?: Transition | string): Transition;
    html(): never;
  }
  interface Transition {
    [method: string]: any;
    duration(ms: number | Fn): Transition;
    delay(ms: number | Fn): Transition;
  }
  /** Supported subset of the d3 namespace; any other name throws with a targeted alternative. */
  interface D3 {
    select(target: string | object): Selection;
    selectAll(target: string | Iterable<object>): Selection;
    create(tag: string): Selection;
    schemeCategory10: readonly string[];
    schemeTableau10: readonly string[];
    schemeOkabeIto: readonly string[];
    arc: Fn;
    area: Fn;
    ascending: Fn;
    axisBottom: Fn;
    axisLeft: Fn;
    axisRight: Fn;
    axisTop: Fn;
    barycentric: Fn;
    bisect: Fn;
    bisectLeft: Fn;
    bisectRight: Fn;
    bisector: Fn;
    callout: Fn;
    cluster: Fn;
    color: Fn;
    count: Fn;
    creator: Fn;
    cumsum: Fn;
    curveBasis: Fn;
    curveBumpX: Fn;
    curveBumpY: Fn;
    curveCardinal: Fn;
    curveCatmullRom: Fn;
    curveLinear: Fn;
    curveLinearClosed: Fn;
    curveMonotoneX: Fn;
    curveNatural: Fn;
    curveStep: Fn;
    curveStepAfter: Fn;
    curveStepBefore: Fn;
    descending: Fn;
    deviation: Fn;
    easeBack: Fn;
    easeBackIn: Fn;
    easeBackInOut: Fn;
    easeBackOut: Fn;
    easeBounce: Fn;
    easeBounceIn: Fn;
    easeBounceInOut: Fn;
    easeBounceOut: Fn;
    easeCircle: Fn;
    easeCircleIn: Fn;
    easeCircleInOut: Fn;
    easeCircleOut: Fn;
    easeCubic: Fn;
    easeCubicIn: Fn;
    easeCubicInOut: Fn;
    easeCubicOut: Fn;
    easeElastic: Fn;
    easeElasticIn: Fn;
    easeElasticInOut: Fn;
    easeElasticOut: Fn;
    easeExp: Fn;
    easeExpIn: Fn;
    easeExpInOut: Fn;
    easeExpOut: Fn;
    easeLinear: Fn;
    easePoly: Fn;
    easePolyIn: Fn;
    easePolyInOut: Fn;
    easePolyOut: Fn;
    easeQuad: Fn;
    easeQuadIn: Fn;
    easeQuadInOut: Fn;
    easeQuadOut: Fn;
    easeSin: Fn;
    easeSinIn: Fn;
    easeSinInOut: Fn;
    easeSinOut: Fn;
    extent: Fn;
    facetGrid: Fn;
    format: Fn;
    greatest: Fn;
    group: Fn;
    groups: Fn;
    hierarchy: Fn;
    index: Fn;
    interpolate: Fn;
    interpolateBlues: Fn;
    interpolateGreys: Fn;
    interpolateNumber: Fn;
    interpolateRdBu: Fn;
    interpolateRgb: Fn;
    interpolateRound: Fn;
    interpolateString: Fn;
    interpolateViridis: Fn;
    interrupt: Fn;
    least: Fn;
    line: Fn;
    linkDirected: Fn;
    linkHorizontal: Fn;
    linkVertical: Fn;
    max: Fn;
    mean: Fn;
    median: Fn;
    min: Fn;
    pairs: Fn;
    partition: Fn;
    pie: Fn;
    piecewise: Fn;
    polygonArea: Fn;
    polygonCentroid: Fn;
    polygonContains: Fn;
    polygonHull: Fn;
    polygonLength: Fn;
    precisionFixed: Fn;
    quantile: Fn;
    quantileSorted: Fn;
    randomBernoulli: Fn;
    randomExponential: Fn;
    randomInt: Fn;
    randomLcg: Fn;
    randomNormal: Fn;
    randomUniform: Fn;
    range: Fn;
    rgb: Fn;
    rollup: Fn;
    rollups: Fn;
    scaleBand: Fn;
    scaleDiverging: Fn;
    scaleLinear: Fn;
    scaleLog: Fn;
    scaleOrdinal: Fn;
    scalePoint: Fn;
    scalePow: Fn;
    scaleQuantile: Fn;
    scaleQuantize: Fn;
    scaleSequential: Fn;
    scaleSqrt: Fn;
    scaleSymlog: Fn;
    scaleThreshold: Fn;
    scaleTime: Fn;
    scaleUtc: Fn;
    selection: Fn;
    shuffle: Fn;
    sort: Fn;
    stack: Fn;
    stackOffsetDiverging: Fn;
    stackOffsetExpand: Fn;
    stackOffsetNone: Fn;
    stackOrderAscending: Fn;
    stackOrderDescending: Fn;
    stackOrderNone: Fn;
    stackOrderReverse: Fn;
    stratify: Fn;
    sum: Fn;
    tickIncrement: Fn;
    tickStep: Fn;
    ticks: Fn;
    timeFormat: Fn;
    transition: Fn;
    tree: Fn;
    treemap: Fn;
    treemapBinary: Fn;
    treemapDice: Fn;
    treemapSlice: Fn;
    treemapSliceDice: Fn;
    treemapSquarify: Fn;
    utcFormat: Fn;
    variance: Fn;
  }
  interface ChartOptions<S> {
    states: readonly S[];
    draw(root: Selection, state: S, d3: D3, index: number): void;
    setup?(root: Selection, d3: D3): void;
    /** Accessible summary per state; story() falls back to describe(i), then the host aria-label. */
    summary?: string | ((state: S, index: number) => string);
    width?: number;
    height?: number;
    /** Throw instead of warning about unrendered attributes, unkeyed joins and approximations. */
    strict?: boolean;
  }
  interface Compiled { scenes: CracktroViz.Scene[]; warnings: string[] }
  function compile<S>(options: ChartOptions<S>): Compiled;
  function story<S>(options: ChartOptions<S> & CracktroDeck.StepperOptions & {
    host: HTMLElement | SVGElement; duration?: number;
  }): CracktroDeck.Stepper & { graph: CracktroDeck.SlideGraph } & Readonly<Compiled>;
  const d3: D3;
  class Error extends globalThis.Error {}
}
interface Window { CracktroD3?: typeof CracktroD3 }
}
