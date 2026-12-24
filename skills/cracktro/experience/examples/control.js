CracktroDeck.slide({
  id: "capacity", scope: true,
  css: `
    .capacity { position:absolute; inset:9% 7%; padding:70px; color:#f6f4ff;
      background:radial-gradient(circle at 80% 60%, #19345a, transparent 32%), #11132e }
    .capacity p { margin:0; font-size:38px; line-height:1.3 }
    .capacity .chapter { font:600 29px var(--mono); letter-spacing:.08em; color:#62ffdd }
    .capacity h1 { margin:24px 0; font-size:100px; line-height:1.05; letter-spacing:-.045em }
    .capacity strong { color:#ffb956 }
    .capacity code { font:600 36px var(--mono); color:#62ffdd }
    .capacity svg { display:block; width:100%; margin:28px 0 }
    .capacity text { font:600 32px var(--mono); text-anchor:middle; letter-spacing:.08em }
    .capacity .batch { display:flex; align-items:center; gap:32px; font-size:38px }
    .capacity input { flex:1; height:56px; accent-color:#62ffdd; cursor:pointer }
    .capacity input:focus-visible { outline:4px solid #62ffdd; outline-offset:6px }
    .capacity output { display:flex; align-items:center; gap:38px }
    .capacity b { font:700 52px var(--mono); color:#62ffdd }
    .capacity strong b { color:inherit }
  `,
  build({ h, s, uid }) {
    const slider = h("input", { id: uid("count"), type: "range", min: 0, max: 6, step: 1, value: 4 });
    slider.addEventListener("keydown", event => {
      if (/^(Arrow|Home|End|Page)/.test(event.key)) event.stopPropagation();
    });
    const sent = h("b"), packing = h("b"), waiting = h("b");
    const parcel = x => s("g", { transform: `translate(${x} 144)` },
      s("path", { d: "M-12 148l64-46h158l-64 46Z", fill: "#080b23", opacity: .7 }),
      s("path", { d: "M0 0l50-36h144L144 0Z", fill: "#ffd684" }),
      s("path", { d: "M144 0l50-36v136l-50 36Z", fill: "#d77a31" }),
      s("rect", { width: 144, height: 136, fill: "#ffb956" }),
      s("path", { d: "M56 0l50-36h32L88 0v136H56Z", fill: "#ffe6ac" }),
      s("rect", { x: 14, y: 70, width: 80, height: 50, rx: 4, fill: "#fff9e8" }),
      s("path", { d: "M24 82h37m-37 9h58", stroke: "#25325d", "stroke-width": 4 }),
      s("path", { d: "M24 106h60", stroke: "#11132e", "stroke-width": 15, "stroke-dasharray": "3 2 2 4 6 2" }));
    const queue = Array.from({ length: 5 }, (_, i) => parcel(888 - i * 210));
    const slot = parcel(1190);
    const line = s("svg", { viewBox: "0 0 1500 380", "aria-hidden": "true" },
      s("path", { d: "M64 74V48H440M704 48H1080V74", fill: "none", stroke: "#586ca9", "stroke-width": 4 }),
      s("text", { x: 572, y: 59, fill: "#ffb956" }, "QUEUE"),
      s("path", { d: "M28 308l90-66h1370l-90 66Z", fill: "#394980" }),
      Array.from({ length: 26 }, (_, i) => s("path", {
        d: `M${36 + i * 52} 308l90-66h44l-90 66Z`, fill: "#25325d" })),
      s("rect", { x: 12, y: 300, width: 1390, height: 72, rx: 36, fill: "#212950", stroke: "#586ca9", "stroke-width": 4 }),
      Array.from({ length: 17 }, (_, i) => s("g", { transform: `translate(${51 + i * 82} 336)` },
        s("circle", { r: 23, fill: "#101632", stroke: "#394980", "stroke-width": 5 }),
        s("circle", { r: 8, fill: "#8796d6" }))),
      s("path", { d: "M1128 300V44H1446V264", fill: "none", stroke: "#797aff", "stroke-width": 32 }),
      s("rect", { x: 1106, y: 12, width: 362, height: 72, rx: 10, fill: "#62ffdd" }),
      s("text", { x: 1287, y: 59, fill: "#11132e" }, "PACK"),
      queue, slot);
    const el = h("section", { class: "slide" }, h("div", { class: "capacity" },
      h("p", { class: "chapter" }, "ANIMATION GRAPH / 02"),
      h("h1", {}, "One slot. ", h("strong", {}, "A growing queue.")),
      h("p", {}, "The slider sets ", h("code", {}, "sent"), ". The graph computes ",
        h("code", {}, "waiting = max(0, sent − 1)"), "."),
      line,
      h("div", { class: "batch" },
        h("label", { for: slider.id }, "Parcels sent"), slider,
        h("output", { for: slider.id, "aria-atomic": "true" },
          h("span", {}, sent, " sent"), h("span", {}, packing, " packing"), h("strong", {}, waiting, " waiting")))));
    return {
      group: "dark", el,
      graph: {
        inputs: () => ({ "--count": Number(slider.value) }),
        signals: {
          sent: { source: "input", key: "--count" },
          waiting: { op: "max", args: [0, "extra"] },
          extra: { op: "sub", args: ["sent", 1] },
          packing: { op: "select", args: ["sent", 1, 0] },
        },
        render(frame) {
          const values = frame.values;
          if (sent.textContent === String(values["--sent"])) return;
          sent.textContent = values["--sent"];
          packing.textContent = values["--packing"];
          waiting.textContent = values["--waiting"];
          slot.style.display = values["--packing"] ? "" : "none";
          queue.forEach((box, i) => { box.style.display = i < values["--waiting"] ? "" : "none"; });
        },
      },
    };
  },
});
