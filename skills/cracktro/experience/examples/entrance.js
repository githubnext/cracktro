CracktroDeck.slide({
  id: "arrival", scope: true, graph: 900,
  css: `
    .line { position:absolute; inset:9% 7%; padding:70px; color:#f6f4ff;
      background:radial-gradient(circle at 80% 60%, #19345a, transparent 32%), #11132e }
    .line p { margin:0; font-size:38px; line-height:1.3 }
    .line .chapter { font:600 29px var(--mono); letter-spacing:.08em; color:#62ffdd }
    .line h1 { margin:24px 0; font-size:100px; line-height:1.05; letter-spacing:-.045em }
    .line code { font:600 36px var(--mono); color:#62ffdd }
    .line strong { color:#ffb956 }
    .line svg { display:block; width:100%; margin-top:34px }
    .line text { font:600 32px var(--mono); fill:#e0e5ff; text-anchor:middle }
    .parcel { transform:translateX(calc((var(--progress, 1) - 1) * 1000px)) }
    @media (prefers-reduced-motion: reduce) { .parcel { transform:none } }
  `,
  build({ h, s }) {
    const conveyor = s("svg", { viewBox: "0 0 1500 480", role: "img",
      "aria-label": "An amber parcel travels right on the conveyor from progress 0 to 1, then stops." },
      s("path", { d: "M250 174H1250", stroke: "#536396", "stroke-width": 4, "stroke-dasharray": "10 14" }),
      [700, 750, 800].map(x => s("path", { d: `M${x - 15} 146l30 28-30 28`, fill: "none",
        stroke: "#62ffdd", "stroke-width": 10, "stroke-linejoin": "round" })),
      s("path", { d: "M1368 339l90-66a39 39 0 0 1 22 70l-90 56h-38Z", fill: "#364575" }),
      s("path", { d: "M42 339l90-66h1326l-90 66Z", fill: "#394980" }),
      Array.from({ length: 26 }, (_, i) => s("path", {
        d: `M${48 + i * 51} 339l90-66h43l-90 66Z`, fill: "#25325d" })),
      s("rect", { x: 12, y: 330, width: 1390, height: 78, rx: 39, fill: "#212950", stroke: "#586ca9", "stroke-width": 4 }),
      Array.from({ length: 17 }, (_, i) => s("g", { transform: `translate(${51 + i * 82} 369)` },
        s("circle", { r: 25, fill: "#101632", stroke: "#394980", "stroke-width": 5 }),
        s("circle", { r: 9, fill: "#8796d6" }))),
      [250, 1250].map((x, i) => s("g", {},
        s("path", { d: `M${x - 54} 330h108`, stroke: "#62ffdd", "stroke-width": 8 }),
        s("text", { x, y: 465 }, i ? "1 · ARRIVAL" : "0 · START"))),
      s("g", { class: "parcel" },
        s("path", { d: "M1080 320l98-68h270l-98 68Z", fill: "#080b23", opacity: .7 }),
        s("path", { d: "M1100 94l80-56h220l-80 56Z", fill: "#ffd684" }),
        s("path", { d: "M1320 94l80-56v210l-80 56Z", fill: "#d77a31" }),
        s("rect", { x: 1100, y: 94, width: 220, height: 210, fill: "#ffb956" }),
        s("path", { d: "M1185 94l80-56h50l-80 56Z", fill: "#fff1c9" }),
        s("path", { d: "M1185 94h50v210h-50Z", fill: "#ffe6ac" }),
        s("rect", { x: 1123, y: 204, width: 117, height: 76, rx: 6, fill: "#fff9e8" }),
        s("path", { d: "M1138 221h55m-55 12h83", stroke: "#25325d", "stroke-width": 5 }),
        s("path", { d: "M1138 256h87", stroke: "#11132e", "stroke-width": 22, "stroke-dasharray": "4 3 2 5 7 3" }),
        s("path", { d: "M1261 156v-31m-9 10 9-10 9 10m19 21v-31m-9 10 9-10 9 10m-47 32h48",
          fill: "none", stroke: "#633317", "stroke-width": 5 })));
    const el = h("section", { class: "slide" }, h("div", { class: "line" },
      h("p", { class: "chapter" }, "ANIMATION GRAPH / 01"),
      h("h1", {}, "One parcel. ", h("strong", {}, "One cue.")),
      h("p", {}, h("code", {}, "graph: 900"), " moves ", h("code", {}, "--progress"), " from 0 to 1 in 900 ms."),
      conveyor));
    return { group: "dark", el };
  },
});
