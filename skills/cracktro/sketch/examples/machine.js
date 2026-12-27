/* global CracktroDeck, CracktroSketch */

const turn = Math.PI * 2;
const polar = (r, t) => [r * Math.cos(turn * t), r * Math.sin(turn * t)];
const teeth = Array.from({ length: 16 }, (_, i) =>
  [[0, 1.66], [.16, 1.9], [.48, 1.9], [.64, 1.66]].map(([t, r]) => polar(r, (i + t) / 16))).flat();

// The plan and the extrusion share the same tooth profile and bore.
function ring(outline, bore, thickness) {
  const positions = [], indices = [];
  function quad(a, b, c, d) { indices.push(a,b,c, a,c,d); }
  outline.forEach(([x, y], i) => {
    const r = bore / Math.hypot(x, y);
    for (const z of [-thickness/2, thickness/2]) positions.push(x,y,z, r*x,r*y,z);
    const a = 4*i, b = 4*((i+1) % outline.length);
    quad(a,b,b+2,a+2);
    quad(a+1,a+3,b+3,b+1);
    quad(a,a+1,b+1,b);
    quad(a+2,b+2,b+3,a+3);
  });
  return { positions, indices };
}

CracktroDeck.slide({
  id: "machine", scope: true,
  css: `
    .sheet {
      position:absolute; inset:0; color:#162e43; background:#fbf9f1;
      background-image:linear-gradient(#49748a10 1px,transparent 1px),
        linear-gradient(90deg,#49748a10 1px,transparent 1px);
      background-size:32px 32px; font:38px/1.32 var(--sans);
    }
    .sheet header { position:absolute; inset:84px 100px auto; display:flex; justify-content:space-between;
      padding-bottom:20px; border-bottom:2px solid #7e8d92 }
    .sheet header, .sheet small { font:600 25px/1.3 var(--mono); letter-spacing:.08em; text-transform:uppercase }
    .sheet article { position:absolute; left:100px; top:210px; width:520px }
    .sheet h1 { font:700 124px/.94 Georgia,serif; letter-spacing:-.055em; margin:0 0 68px }
    .sheet em { display:block; font-weight:400; color:#a43915 }
    .sheet p { margin:16px 0 0; letter-spacing:-.02em }
    .sheet small { color:#a43915 }
    .machine { position:absolute; left:620px; top:140px; width:1240px; height:840px }
    .machine svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible }
    .machine canvas { opacity:clamp(0,calc(var(--reveal-1,0)*4),1) }
    .machine[data-rendered] .plan { opacity:clamp(0,calc(1 - var(--reveal-1,0)*4),1) }
    .machine:not([data-rendered]) .notes { display:none }
    .machine text { font:italic bold 35px Georgia,serif; paint-order:stroke; stroke:#fbf9f1; stroke-width:8px }
    @media (forced-colors:active) { .plan path[data-ink] { stroke:CanvasText } }
  `,
  build({ h, s, stepper }) {
    const ink = "#162e43", rust = "#a43915";
    const stage = h("small"), text = h("p");
    const svg = className => s("svg", { class: className, viewBox: "0 0 1240 840", "aria-hidden": "true" });
    const plan = svg("plan"), notes = svg("notes");
    const guides = s("path", { class: "construction", fill: "none", stroke: ink, "stroke-width": 2,
      "stroke-dasharray": "15 7 3 7" });
    notes.append(guides);
    const host = h("div", { class: "machine", role: "img" }, plan, notes);
    const el = h("section", { class: "slide" }, h("div", { class: "sheet" },
      h("header", {}, h("span", {}, "Fig. 04  /  Rotary motion"), h("span", {}, "Bearing study · Not to scale")),
      h("article", {}, h("h1", {}, "The ", h("em", {}, "Invisible"), " Machine"),
        h("div", { role: "status", "aria-atomic": "true" }, stage, text)), host));
    const labels = [
      ["Pencil plan", "How can a gear turn around an axle that stays still?",
        "A gear seen face on. Two concentric rings surround the fixed axle."],
      ["Tilt the gear", "Look between the rings. The gear grips the outer ring. The axle holds the inner one.",
        "The angled view reveals a row of balls between the two rings."],
      ["Pull it apart", "The balls roll between the rings, so the gear can turn without dragging the axle along.",
        "Exploded view, left to right: gear, outer ring, twelve balls, inner ring and axle."],
    ];
    const balls = Array.from({ length: 12 }, (_, i) => polar(.72, i/12));
    const xy = ([x,y]) => [620+180*x, 420-180*y];
    const circle = (id, r, center = [0,0], color = ink) => {
      const [cx,cy] = xy(center);
      return { id, kind: "ellipse", cx, cy, rx: r*180, ry: r*180, color };
    };
    const shapes = [
      { id: "gear", kind: "polyline", points: teeth.map(xy), closed: true, weight: 5 },
      circle("gear-rim", 1.54), circle("outer", 1.03), circle("outer-bore", .89), circle("inner", .55),
      ...balls.map((p,i) => ({ ...circle(`ball${i}`, .17, p, rust), fill: "hatch" })),
      { ...circle("shaft", .4), fill: "crosshatch" },
      { id: "rotation", kind: "path", d: "M260 335 A375 375 0 0 1 646 45 M610 23 L646 45 L601 64",
        color: rust, weight: 6 },
      { id: "center", kind: "path", d: "M160 420H1080 M620 29V811", weight: 1.4, color: "#4a6e82" },
      { id: "pointer", kind: "arrow", points: [[1030,652],[970,652],[680,454]], color: rust, headSize: 22 },
    ].map(shape => ({ color: ink, brush: "pencil", weight: 3, ...shape }));
    plan.append(s("text", { x: 965, y: 696, fill: rust }, "fixed axle"));
    const rim = r => Array.from({ length: 48 }, (_, i) => polar(r, i/48));
    const split = z => ({ explode: [0,0,z], bind: { explosion: "--reveal-2" } });
    const scene = {
      host, camera: { type: "orthographic", height: 840/180, position: [0,0,8] },
      light: [-.38,.82,.86],
      geometries: { gear: ring(teeth, 1.03, .44), outer: ring(rim(1.028), .89, .5), inner: ring(rim(.55), .4, .5) },
      materials: {
        pencil: { color: "#86aac2", illustration: { hatch: "crosshatch", density: 5, stroke: ink, silhouette: 4 } },
        pen: { color: "#6089a4", illustration: { brush: "ink", hatch: "hatch", density: 9, stroke: ink } },
        copper: { color: "#ff8c36", illustration: { brush: "ink", hatch: "none", stroke: rust, paper: "#ffc187" } },
      },
      objects: [
        { id: "gear", geometry: "gear", material: "pencil", ...split(-2.87) },
        { id: "outer", geometry: "outer", material: "pencil", ...split(-1.24) },
        ...balls.map(([x,y],i) => ({ id: `ball${i}`, geometry: "sphere", material: "copper",
          position: [x,y,0], scale: [.34,.34,.34] })),
        { id: "inner", geometry: "inner", material: "pen", ...split(1.2) },
        { id: "shaft", geometry: "cylinder", material: "pen", rotation: [Math.PI/2,0,0],
          scale: [.79,1.66,.79], ...split(2.86) },
      ],
      options: {
        update({ camera, nodes }, frame) {
          const tilt = frame.values["--reveal-1"], apart = frame.values["--reveal-2"];
          const angle = .72 * tilt + .53 * apart;
          camera.position.set([-8*Math.sin(angle), 2.7*tilt, 8*Math.cos(angle)]);
          camera.height = 840/180 + .94*apart;
          for (const node of nodes.values()) node.illustration.mode = Math.min(1, tilt*3) + .42*apart;
          nodes.get("gear").illustration.hidden = .25*tilt*(1-apart);
        },
        pass: {
          setup(ctx) {
            this.labels = [
              ["gear", [0,1.52,.22], [179,58], "gear"],
              ["outer", [0,-.98,.25], [336,736], "outer ring"],
              ["ball3", [0,.5,0], [661,141], "balls"],
              ["inner", [0,-.49,.25], [763,734], "inner ring"],
              ["shaft", [0,.5,0], [1096,351], "axle"],
            ].map(([id, local, to, text]) => CracktroSketch.annotate(notes, {
              id, kind: "callout", text, to, color: id === "ball3" ? rust : ink, weight: 3, brush: "pen",
              target: () => ({ host: ctx.canvas, point: ctx.anchor(id, local) }),
              opacity: frame => Math.max(0, 3*frame.values["--reveal-2"] - 2),
            }));
          },
          after(ctx, frame) {
            // The centerline and the two pairs of fit lines follow the same part poses as the labels.
            const guide = (a, b) => a && b ? `M${a}L${b}` : "";
            const apart = frame.values["--reveal-2"];
            guides.setAttribute("opacity", .56*apart);
            if (apart) {
              let d = guide(ctx.anchor("gear", [0,0,-.86]), ctx.anchor("shaft", [0,.76,0]));
              for (const sign of [-1,1]) {
                d += guide(ctx.anchor("gear", [0,sign*1.03,.22]), ctx.anchor("outer", [0,sign*1.028,-.25]));
                d += guide(ctx.anchor("inner", [0,sign*.4,.25]), ctx.anchor("shaft", [0,-.5,-sign*.5]));
              }
              guides.setAttribute("d", d);
            }
            for (const label of this.labels) label.render(frame);
          },
          dispose() { for (const label of this.labels) label.destroy(); },
        },
      },
    };
    let drawing;
    const stepMs = 1250;
    return {
      el, group: "light",
      ...stepper(2, { el, describe: labels.slice(1).map(row => row[1]), onStep(i) {
        stage.textContent = `0${i+1} / ${labels[i][0]}`;
        text.textContent = labels[i][1];
        host.setAttribute("aria-label", labels[i][2]);
      } }),
      leave() { drawing?.destroy(); drawing = undefined; },
      graph: {
        scene3D: scene,
        render(frame) { (drawing ??= CracktroSketch.scene(plan, shapes)).render(frame); },
        operators: { assembly: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: stepMs, value: 1 }],
        } },
        stepMs, stillMs: 0,
      },
      reading: { blocks: [{ type: "text", text: labels.map(row => row[1]).join(" ") }] },
      notes: "First predict which parts move. Advance to tilt the gear, then separate the rings along the axle. The simplified bearing omits the cage and seals.",
    };
  },
});
