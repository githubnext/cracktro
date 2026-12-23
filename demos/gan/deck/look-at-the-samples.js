window.CracktroDeck.slide({
  id: "look-at-the-samples",
  scope: true,
  css: `
    .gan-samples .samples-map { transform-origin:640px 300px; transform:scale(1.8);
      transition:transform 840ms cubic-bezier(.2,.76,.26,1); }
    .gan-samples[data-beat="1"] .samples-map { transform:scale(1); }
    .gan-samples .samples-wide { opacity:0; transition:opacity 460ms ease; }
    .gan-samples[data-beat="1"] .samples-wide { opacity:1; }
    .cr-still .gan-samples *, html.motion-off .gan-samples * { transition:none !important; }
    @media (prefers-reduced-motion:reduce) { .gan-samples * { transition:none !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const gold = "var(--gan-gold)", data = "var(--gan-data)", model = "var(--gan-model)";
    const rule = "var(--gan-rule)", ink = "var(--gan-ink)", muted = "var(--gan-muted)", bg = "var(--gan-bg)";
    const mono = (x, y, label, size, fill, extra = {}) => s("text", {
      x, y, fill, class:"gan-mono", style:`font-size:${size}px`, ...extra,
    }, label);
    const line = (d, stroke, width, extra = {}) => s("path", {
      d, fill:"none", stroke, "stroke-width":width, "stroke-linecap":"round", ...extra,
    });
    const shapes = [
      ["M-9 -6 Q-5 -14 5 -10 Q14 -6 4 2 L-9 12 H12",
        "M-9 -9 Q0 -13 9 -10 L2 2 L-5 12 H3",
        "M-9 -11 H10 L-2 12"],
      ["M-9 -11 H8 L-2 -2 Q13 -4 9 5 Q6 14 -8 10",
        "M-4 -11 H9 Q-1 -6 -5 -2 Q12 -4 9 5 Q5 14 -9 10",
        "M9 -11 H-7 L-8 -1 Q8 -5 10 4 Q8 13 -8 10"],
    ];
    const route = (x, y, rise, color, gradient, i) => s("g", { transform:`translate(${x} ${y})` },
      s("path", { d:cone(rise), fill:url(gradient) }),
      line(`M0 0 L180 ${rise}`, color, 1.2),
      ...[0, .5, 1].map((t, j) => s("g", { transform:`translate(${t*180} ${t*rise})` },
        s("circle", { r:3, fill:color, stroke:bg, "stroke-width":1 }),
        line("M0 3.5 V8", color, .8),
        s("rect", { x:-10, y:8, width:20, height:19, rx:2.5, fill:bg, stroke:color, "stroke-width":.8 }),
        s("g", { transform:"translate(0 17.5) scale(.52)" }, line(shapes[i][j], color, 2.8)))),
      mono(6, -5, `PATH ${i === 0 ? "A" : "B"}`, 9, color));
    const cone = rise => `M-6 -3 L190 ${rise - 6} V${rise + 30} L-6 3 Z`;
    const lit = "translate(640 300) scale(1.75) translate(-640 -300)";
    const paths = [[522, 262, -15, gold, "beam-a", 0], [562, 330, 18, data, "beam-b", 1]];
    const glow = (id, color) => s("linearGradient", { id:uid(id) },
      s("stop", { offset:0, "stop-color":color, "stop-opacity":.3 }),
      s("stop", { offset:1, "stop-color":color, "stop-opacity":.04 }));
    const ghosts = [];
    for (let row = 0; row < 5; row++) for (let col = 0; col < 14; col++) {
      const x = 70 + col*108 + (row % 2)*54 + ((col*37 + row*53) % 23) - 11;
      const y = 110 + row*92 + ((col*29 + row*41) % 19) - 9;
      const noise = (col*7 + row*11 + col*row*3) % 10;
      if (x > 370 && x < 920 && y > 120 && y < 480) continue;
      if (x < 560 && y < 90 || x < 840 && y > 500 || x > 960 && x < 1340 && y < 250) continue;
      if (noise < 3) continue;
      ghosts.push(s("g", { transform:`translate(${x} ${y})`, opacity:noise > 7 ? 1 : noise > 4 ? .65 : .35 },
        s("rect", { x:-13, y:-12, width:26, height:24, rx:3, fill:"none", stroke:muted,
          "stroke-width":1.2, "stroke-dasharray":"3 3" }),
        s("text", { y:6, fill:muted, class:"gan-mono", "text-anchor":"middle", style:"font-size:15px" }, "?")));
    }
    const stage = s("svg", { class:"gan-art gan-samples", viewBox:"0 0 1600 588", role:"img", "data-cr-chart":"" },
      s("defs", {}, glow("beam-a", gold), glow("beam-b", data),
        s("pattern", { id:uid("unprobed"), width:32, height:32, patternUnits:"userSpaceOnUse" },
          s("path", { d:"M0 32 L32 0 M-4 4 L4 -4 M28 36 L36 28", stroke:rule, "stroke-width":1 })),
        s("mask", { id:uid("lit"), maskUnits:"userSpaceOnUse", x:0, y:0, width:1600, height:588 },
          s("rect", { x:0, y:0, width:1600, height:588, fill:"#fff" }),
          s("g", { transform:lit }, ...paths.map(([x, y, rise]) => s("path", { d:cone(rise), fill:"#000", transform:`translate(${x} ${y})` }))))),
      s("g", { class:"samples-map", "data-cr-chart-mark":"" },
        s("rect", { x:8, y:8, width:1584, height:572, fill:bg, stroke:rule, "stroke-width":2 }),
        s("rect", { x:8, y:8, width:1584, height:572, fill:url("unprobed"), opacity:.3 }),
        ...[
          "M27 504 Q195 379 263 190 T569 49 Q721 77 785 29",
          "M124 557 Q284 453 333 236 T699 75 Q813 92 923 30",
          "M1531 44 Q1465 178 1484 255 T1374 438 Q1262 489 1244 552",
          "M1451 35 Q1382 118 1400 240 T1294 414 Q1180 472 1145 554",
          "M484 544 Q535 468 660 462 T850 483 Q932 505 1040 476",
        ].map(d => line(d, rule, 1.5, { opacity:.5 })),
        s("rect", { x:8, y:8, width:1584, height:572, fill:"#000", opacity:.55, mask:url("lit") }),
        s("g", { class:"samples-wide", "aria-hidden":"true" }, ...ghosts,
          line("M1010 205 L1290 150", muted, 2, { "stroke-dasharray":"6 7" }),
          mono(1010, 238, "A THIRD PATH?", 17, muted),
          ...[0, .5, 1].map(t => s("g", { transform:`translate(${1010 + t*280} ${205 - t*55})` },
            s("circle", { r:4, fill:"none", stroke:muted, "stroke-width":1.5 }),
            s("text", { y:-10, fill:muted, class:"gan-mono", "text-anchor":"middle", style:"font-size:17px" }, "?")))),
        s("g", { transform:lit }, ...paths.map(args => route(...args)))),
      s("g", { "aria-hidden":"true" },
        s("rect", { x:27, y:25, width:516, height:46, rx:4, fill:bg, stroke:rule }),
        mono(44, 56, "LATENT INPUT MAP · SCHEMATIC", 23, muted),
        s("rect", { x:27, y:511, width:797, height:52, rx:4, fill:bg, stroke:rule }),
        mono(45, 545, "EACH LIT STOP RUNS THE GENERATOR, NOT A PIXEL BLEND", 21, ink)),
      s("g", { class:"samples-wide", "aria-hidden":"true" },
        mono(1572, 556, "? = INPUT NOT PROBED · OUTPUT UNKNOWN", 22, model, { "text-anchor":"end" })));
    const el = frame("PAPER AUDIT / QUALITATIVE EVIDENCE",
      "Two paths leave the rest of the map unseen.",
      "Smooth digit changes along a path tell us nothing about inputs off it.",
      stage, h("span", {}, "Goodfellow et al. (2014) · ",
        h("a", { href:"https://arxiv.org/pdf/1406.2661v1#page=7" }, "Interpolation figure"), " · ",
        h("a", { href:"https://arxiv.org/pdf/1406.2661v1#page=6" }, "Nearest-neighbor figure")));
    const descriptions = [
      "Two straight paths through generator input space. Each lit stop is a fresh generated output, not a blend of output pixels. Drawn symbols illustrate the method; they are not paper images.",
      "Pull back to the same two lit paths on a larger map. Inputs outside the paths remain unprobed by this test, so their outputs are unknown. The map is schematic and not to scale.",
    ];
    return {
      el, group:"limits", stepNav:true, experience:{ soundtrack:false },
      ...stepper(1, {
        el, describe:descriptions.slice(1),
        onStep(i) {
          stage.dataset.beat = String(i);
          stage.setAttribute("aria-label", descriptions.slice(0, i+1).join(" "));
        },
      }),
      notes:"What: Figure 3 runs the generator along two straight paths between pairs of MNIST generator inputs.\nWhy: Smooth changes along those paths don't tell us what the generator does elsewhere. Figure 2's training-neighbor comparison is another local check, not a global test for memorization.\nWhen: Follow the lit stops, then pull back to see what the paths leave untested.",
    };
  },
});
