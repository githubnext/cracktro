/// <reference path="runtime.d.ts" />

declare namespace CracktroArt {
  type Role = "subject" | "context" | "path" | "boundary" | "evidence" | "hazard" | "atmosphere" | "reference";
  type Relation = "contains" | "connects" | "flows-to" | "blocks" | "supports" | "compares-with" | "transforms-to" | "threatens" | "annotates";
  type Visual = "landmark" | "population" | "route" | "ribbon" | "barrier" | "enclosure" | "field" | "surface" | "trail" | "callout" | "atmosphere";
  type Pattern = "corridor-and-gate" | "inside-outside" | "layered-cutaway" | "guided-route" | "population-and-threshold" | "paired-worlds" | "plan-depth-plan";
  type Family = "technical-ink" | "editorial-toon" | "data-topographic" | "atmospheric-depth";
  type View = "overview" | "structure" | "cutaway" | "track" | "profile" | "orthographic-summary";
  type Light = "focus" | "cutaway" | "silhouette" | "topographic" | "flat-technical";
  type XYZ = [number, number, number];
  type Rect = [number, number, number, number];
  type Focus = string | [string, string];
  interface Budget { drawCalls: number; triangles: number; instances: number; dynamicBytes: number }
  interface Relationship { from: string; type: Relation; to: string }
  interface Geometry { positions: number[]; normals?: number[]; indices?: number[]; mode?: "triangles" | "lines" | "points" }
  interface Material {
    program: string; opacity?: number; uniforms?: Record<string, number>; color?: string | XYZ;
    blend?: boolean; cull?: boolean; depth?: boolean; pointSize?: number;
  }
  interface Context {
    gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; width: number; height: number;
    project(position: XYZ): [number, number] | null;
  }
  interface Native {
    geometry?: string | Geometry; material?: string | Material;
    programs?: Map<string, { vertex: string; fragment: string }>;
    pass?: { setup?(ctx: Context): void; draw?(ctx: Context, frame: CracktroDeck.SlideFrame): void; dispose?(ctx: Context): void };
  }
  interface Mark {
    id: string; role: Role; visual?: Visual; band?: string; detail?: 1 | 2 | 3;
    position?: XYZ; size?: XYZ; rect?: Rect; count?: number; members?: string[]; source?: string;
    foreground?: boolean; maxOcclusion?: number; contrast?: number; critical?: boolean;
    ambient?: string; axis?: boolean; label?: boolean; measured?: boolean; dressing?: boolean; motif?: string;
    native?: Native; budget?: Budget;
  }
  interface Stage {
    id: string; view?: View; reveals?: Relation; hold?: boolean; focus?: Focus; caption?: string;
    action?: "peel" | "clear" | "remove"; target?: string; readable?: boolean;
    medium?: "2d"; exact?: boolean; kind?: "view" | "encoding"; cameraLocked?: boolean;
  }
  interface Hybrid {
    transition: string; phases: Stage[]; reason?: string; reorder?: boolean; reorient?: boolean;
    keys: { key: string; source: `#${string}`; spatial: string; target: `#${string}`; members?: string[] }[];
  }
  interface Description {
    id: string; seed: number; medium?: "2d" | "3d" | "hybrid";
    intent: { claim: string; question: string; model: string };
    cast: Mark[]; relationships: Relationship[];
    composition: { pattern: Pattern; focus: Focus; depth: string[]; protect?: string[];
      height?: number; copySafe?: Rect; focusArea?: Rect; regions?: Rect[] };
    style: { family: Family; motif: string; secondary?: string; forbidden?: string[]; lighting?: Light;
      accentRole?: "subject" | "evidence" | "hazard"; hero?: string };
    staging?: Stage[]; hybrid?: Hybrid;
    accessibility: { conclusion: string; redundantCues: string[] };
    export: { stage: string; ambient: "neutral" }; budget?: "standard" | Partial<Budget>;
    band?: string; substantive?: boolean; continuity?: string;
  }
  interface Observation extends Partial<Budget> {
    fps?: number; focus?: Focus; rects?: Record<string, Rect>; width?: number; height?: number;
    lifecycle?: boolean; determinism?: boolean; readable?: boolean; cameraLocked?: boolean;
  }
  interface Finding { code: string; role: string; repair: string }
  interface Report {
    id: string; warnings: Finding[]; errors: Finding[]; totals: Budget; fingerprint: string;
    metrics: { key: string; role: Role; visible: number; intrusion: number; pixels: number; dominance: number }[];
    overlays: { key: string; rect: Rect; kind: string }[];
    dressing: { id: string; rect: Rect; motif: string }[];
  }
  interface Tokens {
    colors: Record<Role, string>; ink: string; muted: string; accent: string; background: string;
    edge: string; lighting: Light; limit: number; mode: number;
  }
  interface Sample {
    readonly phase: number; readonly stage: string; readonly focus: Focus; readonly eye: readonly number[];
    readonly endpoint: "source" | "spatial" | "target";
  }
  interface Directed {
    scene: { camera: { type: "orthographic"; position: XYZ; height: number }; light: XYZ;
      materials: Record<string, Material>; geometries: Record<string, Geometry>;
      objects: { id: string; geometry: string; material: string; position: XYZ; scale: XYZ; color: string; instances: number }[] };
    options: { programs: Native["programs"]; pass: Native["pass"]; antialias: boolean;
      update(scene: { nodes: Map<string, unknown>; camera: { position: Float32Array; height: number } },
        frame?: CracktroDeck.SlideFrame, snapshot?: { state: Record<string, number> }): void };
    tokens: Tokens; report: Report; graph?: CracktroDeck.SlideGraph;
    poses: { eye: XYZ; focus: Focus; reveals?: Relationship }[];
    sample(frame?: Pick<CracktroDeck.SlideFrame, "values">): Sample;
    bind(el: HTMLElement, host: HTMLElement, renderer?: ReturnType<CracktroDeck.API["scene3D"]>,
      paint?: (state: Sample, frame?: CracktroDeck.SlideFrame) => void): Omit<CracktroDeck.Slide, "group">;
  }
  const registry: { roles: Record<Role, [Visual, number, number]>; relations: Relation[];
    visuals: Record<Visual, [string, XYZ]>; patterns: Record<Pattern, { view: View }>;
    rigs: Record<View, XYZ>; lights: Record<Light, XYZ>; families: Record<Family, Tokens>; standard: Budget };
  function compile(spec: Description): Directed;
  function check(spec: Description, observed?: Observation): Report;
  function readable(report: Report): string;
  function sameness(slides: Description[]): string[];
  function debug(host: HTMLElement, report: Report): HTMLDivElement;
  function lod(role: Role, pixels: number, allowance?: number): number;
}
interface Window { CracktroArt: typeof CracktroArt }
