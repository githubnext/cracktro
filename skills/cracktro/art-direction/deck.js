/* global CracktroDeck, CracktroArt, artStudies */
const { h, s } = CracktroDeck;
const diagram = (name, ...marks) => s("svg", { viewBox: "0 0 1000 700", class: name }, ...marks);
const text = (x, y, value, attrs) => s("text", { x, y, "text-anchor": "middle", fill: "currentColor", ...attrs }, value);
const rule = (x, y, end, attrs) => s("line", { x1: x, x2: end, y1: y, y2: y, stroke: "currentColor", "stroke-width": 4, ...attrs });

function field(host, spec) {
  host.append(diagram("stations", ...spec.hybrid.keys.map(({ key }, i) =>
    text(155 + 115 * i, 653, "ABCDEFG"[i], { "data-key": key }))));
  for (const side of ["plan", "profile"]) {
    const plan = side === "plan";
    const svg = diagram(side);
    for (const [i, key] of spec.hybrid.keys.entries()) {
      const x = 155 + 115 * i, height = spec.cast[i].size[1];
      const top = plan ? 240 : 600 - height * 100;
      svg.append(s("g", { id: `${side}-${i}`, "data-key": key.key, "data-orientation": "east" },
        s("rect", { x: x - 52, y: top, width: 104, height: plan ? 220 : height * 100,
          fill: "var(--field)", stroke: "currentColor", "stroke-width": 2 }),
        text(x, plan ? 513 : 653, "ABCDEFG"[i]),
        plan ? rule(x - 22, 350, x + 22) : text(x, top - 19, `${height} m`)));
    }
    if (!plan) svg.append(rule(65, 200, 935, { stroke: "var(--accent)", "stroke-width": 7, "stroke-dasharray": "16 8" }),
      text(934, 184, "4 m limit", { "text-anchor": "end", fill: "var(--accent)" }));
    host.append(svg);
  }
}

function crowd(host, spec, report) {
  const svg = diagram("distribution");
  for (const { rect: [x, y] } of report.dressing)
    svg.append(rule(x*1000, y*700, x*1000 + 25, { opacity: .22 }));
  const bins = spec.cast.filter(item => item.members);
  const dots = [], labels = s("g");
  bins.forEach(({ id, members }, i) => {
    const column = s("g", { "data-key": id, "data-members": members.join(" ") });
    const x = 200 + 300 * i;
    members.forEach((member, j) => {
      const k = dots.length;
      const dot = s("circle", { r: 25, "data-key": member, fill: i === 1 ? "var(--accent)" : "var(--field)",
        stroke: "currentColor", "stroke-width": 4 });
      column.append(dot);
      dots.push(t => {
        dot.setAttribute("cx", (185 + (k % 8) * 90) * (1 - t) + x * t);
        dot.setAttribute("cy", (290 + Math.floor(k / 8) * 100) * (1 - t) + (544 - 61 * j) * t);
      });
    });
    svg.append(column);
    labels.append(text(x, 644, `${"ABC"[i]}  /  ${members.length}`), rule(x - 90, 582, x + 90));
  });
  svg.append(labels);
  host.append(svg);
  return ({ phase }) => {
    for (const reposition of dots) reposition(Math.min(1, phase));
    labels.setAttribute("opacity", Math.max(0, phase - 1));
  };
}

for (const [index, spec] of artStudies.entries()) CracktroDeck.slide({
  id: spec.id,
  build() {
    const directed = CracktroArt.compile(spec);
    const { tokens, report } = directed;
    const beats = spec.staging ?? spec.hybrid.phases;
    const host = h("div", { class: `art-model ${spec.id}`, role: "img", "aria-label": spec.accessibility.conclusion });
    const caption = h("div", { class: "art-caption" });
    const el = h("section", { class: "slide art-study" },
      h("header", {}, `FIELD STUDIES   /   0${index + 1}`, h("span", {}, spec.intent.question)),
      h("div", { class: "art-copy" }, h("h1", {}, spec.intent.claim), h("p", {}, spec.accessibility.conclusion)),
      host, caption);
    for (const [key, color] of Object.entries({ paper: tokens.background, field: tokens.ink, accent: tokens.accent }))
      el.style.setProperty(`--${key}`, color);
    let paint;
    if (spec.hybrid) field(host, spec);
    else if (spec.medium === "2d") paint = crowd(host, spec, report);
    else {
      const queue = index === 0;
      host.append(h("div", { class: "art-legend" }, queue ? "5 WAITING     /     1 BAY" : "WEST     /     CROSSING     /     EAST"),
        h("p", { class: "art-fallback" }, queue ? "1    2    3    4    5    →    BAY" : "WEST    →    BARRIER    →    EAST"));
    }
    if (new URLSearchParams(location.search).has("art-debug")) {
      if (spec.medium === "2d") CracktroArt.debug(host, report);
      else host.dataset.artDebug = "";
    }
    const renderer = spec.medium === "2d" ? undefined : CracktroDeck.scene3D(el, directed.scene, { ...directed.options, host });
    return { group: "studies", ...directed.bind(el, host, renderer, (state, frame) => {
      const i = Math.floor(state.phase);
      const label = `0${i + 1} / 0${beats.length}     ${beats[i].caption}`;
      if (caption.textContent !== label) caption.textContent = label;
      paint?.(state, frame);
    }) };
  },
});

CracktroDeck.create({ scheme: "auto", sound: false, css: `
  .art-study { color:#f1f6ff; background:var(--paper); font-family:system-ui,sans-serif; }
  body.light .art-study { background:#f4f6f7; color:#132439; }
  body.light .art-study .art-model { background:#dce6f2; color:#102334; border-radius:30px; }
  .art-study header,.art-caption,.art-legend,.art-fallback { font:600 27px/1.3 ui-monospace,monospace; white-space:pre; }
  .art-study header,.art-caption { position:absolute; left:96px; right:96px; }
  .art-study header { top:68px; border-bottom:2px solid; padding-bottom:28px; }
  .art-study header span { float:right; }
  .art-caption { bottom:70px; border-top:2px solid; padding-top:28px; }
  .art-study header:before,.art-caption:before { content:""; display:inline-block; margin-right:27px;
    width:13px; height:24px; transform:skew(-18deg); border-inline:7px solid var(--accent); }
  .art-copy { position:absolute; left:96px; top:49%; transform:translateY(-50%); width:650px; }
  .art-copy h1 { font:760 101px/1.01 system-ui,sans-serif; letter-spacing:-5px; margin:0; text-wrap:balance; }
  .art-copy p { margin:40px 0 0; font:400 39px/1.4 system-ui,sans-serif; text-wrap:pretty; }
  .art-model { position:absolute; right:90px; top:190px; width:1000px; height:700px; }
  .art-model svg { width:100%; height:100%; font:600 32px ui-monospace,monospace; }
  .art-legend,.art-fallback { position:absolute; bottom:6%; width:100%; text-align:center; }
  .art-fallback { bottom:45%; }
  .art-model[data-rendered] .art-fallback,.risk-front .plan,.risk-front .stations,.risk-front[data-rendered] .profile,
  .risk-front:not([data-endpoint=spatial]) canvas { display:none; }
  .risk-front[data-rendered][data-endpoint=spatial] .stations,.risk-front[data-rendered][data-endpoint=source] .plan,
  .risk-front[data-endpoint=target] .profile { display:block; }
  @media (forced-colors: active) { .art-model svg * { stroke:CanvasText; } .art-model svg text { stroke:none; fill:CanvasText; } }
` });
