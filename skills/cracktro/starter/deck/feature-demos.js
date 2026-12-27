window.CracktroDeck.slide({
  id: "feature-demos",
  scope: true,
  css: `
    .cr-lede { color: inherit; }
    .ct-demo-slide { grid-template-rows: auto minmax(0, 1fr); }
    .ct-demo-map { min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 10px; }
    .ct-demo-hint { margin: 0; color: #c9d1d9; font: 500 18px/1.2 var(--mono); }
    .ct-demo-scroll { min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; touch-action: pan-y; padding: 4px 12px 4px 4px; }
    .ct-demo-directory { margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; align-content: start; list-style: none; }
    .ct-demo-directory a {
      display: grid; grid-template-columns: 48px minmax(0, 1fr); align-items: center; gap: 1px 6px;
      padding: 2px 6px; border: 1px solid #536280; border-radius: 16px;
      background: #171d2d; color: #f0f6fc; text-decoration: none; min-height: 68px; height: 100%; box-sizing: border-box;
    }
    .ct-demo-directory li:first-child a { border-color: var(--ac); }
    .ct-demo-directory a:is(:hover, :focus-visible) { outline: 3px solid var(--ac); outline-offset: -3px; }
    .ct-demo-directory svg { width: 48px; height: 40px; color: var(--ac); }
    .ct-demo-directory strong { display: block; font-size: 21px; line-height: 1.1; }
    .ct-demo-directory p { margin: 3px 0 0; color: #c9d1d9; font-size: 17px; line-height: 1.2; }
    .ct-demo-directory .ct-demo-kind { grid-column: 2; color: #c9d1d9; font: 600 13px/1 var(--mono); white-space: nowrap; }
    .ct-demo-directory .ct-demo-kind b { color: var(--ac); margin-left: .4em; }
  `,
  build({ h, s, head, em, preview }) {
    const demoBase = document.documentElement.dataset.cracktroDemoBase ?? "https://githubnext.github.io/cracktro/demos/";
    const art = (...shapes) => s("svg", {
      viewBox: "0 0 220 110", "aria-hidden": "true", focusable: "false",
      fill: "none", stroke: "currentColor", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round",
    }, shapes);
    const path = d => s("path", { d });
    const stop = (href, kind, title, text, illustration, external = false) => h("li", {},
      h("a", { href, ...(external ? { target: "_blank", rel: "noopener noreferrer" } : {}) },
        href === `${demoBase}attention/` || href === "#feature-city" ? preview(illustration, "visual") : illustration,
        h("div", {}, h("strong", {}, title), h("p", {}, text)),
        h("span", { class: "ct-demo-kind" }, kind, h("b", { "aria-hidden": "true" }, external ? "↗" : "→"))));
    const directory = h("ul", { class: "ct-demo-directory" },
      stop(`${demoBase}the-last-chlorine/`, "NEW TAB", "The Last Chlorine",
        "Follow PCE's carbon tag through the last lock, then ask what the tracer proves.",
        art(path("M18 55h54m20 0h32m20 0h58M81 30v50M88 30v50"),
          s("circle", { cx: 65, cy: 55, r: 9, fill: "#171d2d" }),
          s("circle", { cx: 145, cy: 55, r: 8, fill: "#171d2d" }),
          s("circle", { cx: 168, cy: 55, r: 8, fill: "#171d2d" })), true),
      stop(`${demoBase}llguidance/`, "NEW TAB", "LLGuidance: One bit per token",
        "Trace why a grammar allows ] but rejects ]0 before the model samples a token.",
        art(path("M18 55h72l54-32h39M90 55l54 32h39M181 77l20 20m0-20-20 20"),
          s("circle", { cx: 191, cy: 23, r: 12 }), s("circle", { cx: 191, cy: 23, r: 18 })), true),
      stop(`${demoBase}allocation-lab/`, "NEW TAB", "Allocation Lab",
        "Rotate bundles to reduce envy, then decide who gets the next good.",
        art(path("M88 14h44v24H88zM24 72h44v24H24zM152 72h44v24h-44zM64 23Q36 34 42 60l-9-9m9 9 7-12M80 85h60l-10-9m10 9-10 9M178 60Q184 34 150 23l7 12m-7-12 13-5")), true),
      stop(`${demoBase}attention/`, "NEW TAB", "Attention is all you need",
        "Follow the Transformer from recurrence and self-attention to multi-head attention.",
        art(path("M26 76 59 43m135-19-33 33M59 43l102 14m-102-14-20 48m122-34 20 38M59 43l33-18m69 32 33-18M92 25l69 50m-69-50L59 43m102-18-69 50"),
          [26, 59, 92, 161, 194].map((x, i) => s("circle", { cx: x, cy: [76, 43, 25, 75, 24][i], r: 9, fill: "#171d2d" }))), true),
      stop(`${demoBase}gan/`, "NEW TAB", "Generative Adversarial Nets",
        "Change the generator’s mix and see when realistic samples hide a missing mode.",
        art(path("M28 34h36l28 22h12M28 78h36l28-22m68 0h39m-9-9 9 9-9 9M113 25h38l9 9v43l-9 9h-38l-9-9V34z"),
          s("circle", { cx: 28, cy: 34, r: 10, fill: "#171d2d" }),
          path("M28 67l11 11-11 11-11-11z"),
          s("circle", { cx: 132, cy: 56, r: 12 })), true),
      stop(`${demoBase}path-dependence/`, "NEW TAB", "Organizational Path Dependence",
        "Watch options narrow into a lock-in, then find the loop that keeps it there.",
        art(path("M22 22q70 0 104 26h70M22 88q70 0 104-26h70M126 48v14"),
          [[30, 34], [52, 52], [34, 70], [70, 40], [74, 66], [98, 54]].map(([x, y]) =>
            s("circle", { cx: x, cy: y, r: 4, fill: "currentColor", stroke: "none" })),
          s("path", { d: "M30 55q60 0 96 0h70", "stroke-dasharray": "5 6" })), true),
      stop(`${demoBase}onnx-webgpu/`, "NEW TAB", "Inside the token factory",
        "Follow six ONNX Runtime WebGPU improvements from prompt to answer.",
        art(path("M67 25h86l8 8v44l-8 8H67l-8-8V33zM19 54h40m102 0h40m-10-10 10 10-10 10M75 16v9m18-9v9m18-9v9m18-9v9m18-9v9m-72 60v9m18-9v9m18-9v9m18-9v9m18-9v9M81 52h24v17h31m-9-9 9 9-9 9")), true),
      stop(`${demoBase}tokengeist/`, "NEW TAB", "Tokengeist",
        "Trace an agent’s claim back to the turns that supplied its evidence.",
        art(path("M181 55h-64L59 24H36m81 31L59 86H36"),
          [[36, 24], [36, 86], [117, 55], [181, 55]].map(([x, y]) =>
            s("circle", { cx: x, cy: y, r: 9, fill: "#171d2d" }))), true),
      stop(`${demoBase}odyssey/`, "NEW TAB", "Into the Radio Shadow",
        "See how Odyssey helps mobile apps adapt as bandwidth falls.",
        art(path("M23 90h174M50 90l15-55 15 55M60 55h10m-13 12h16M49 40a20 20 0 0 1 0-23m32 23a20 20 0 0 0 0-23M102 90V35l21-14 23 14v55m-44-55 21 14 23-14m-23 14v41m31-29 34-14m-34 25 34-9m-34 21 34-4")), true),
      stop(`${demoBase}self-determination/`, "NEW TAB", "Self-determination theory",
        "Compare the reasons behind identical checkmarks and try a different kind of support.",
        art(path("M30 19h104v59H30zM89 33h102v57H89zM43 40h21m-21 14h12m60 9 10 10 22-24")), true),
      stop(`${demoBase}wanninkhof/`, "NEW TAB", "The Weight of a Gust",
        "Vary the gusts without changing the average wind. See what that does to ocean gas exchange.",
        art(path("M19 54h182M19 73h37l28-48 24 48 22-33 20 33h51M19 95c22-9 43 9 65 0s43 9 65 0 33 4 52 0")), true),
      stop(`${demoBase}low-power-cmos/`, "NEW TAB", "Same Beat, Less Power",
        "Explore the CMOS trade-offs among switching energy, timing, and area.",
        art(path("M18 26h34l18 20h40m0 0h18m-18 0v24m18-24 18-20h76m-76 20 18 20h58"),
          [52, 110, 128, 206].map((x, i) => s("circle", {
            cx: x, cy: [26, 46, 46, 26][i], r: 7, fill: "#171d2d",
          }))), true),
      stop(`${demoBase}ocean-carbon/`, "NEW TAB", "The Hidden Carbon Bill",
        "Hold bacterial growth fixed and see where the rest of the carbon goes.",
        art(path("M19 55h72m37-9c19 0 28-23 45-23h28m-73 41c19 0 28 23 45 23h28"),
          s("circle", { cx: 110, cy: 55, r: 19, fill: "#171d2d" })), true),
      stop(`${demoBase}cyp2d6/`, "NEW TAB", "PharmVar GeneFocus: CYP2D6",
        "Add allele scores, count gene copies and find what a star-allele report leaves out.",
        art(path("M19 70h182M36 58h18v24H36zM72 58h18v24H72zM108 58h18v24h-18zM144 58h18v24h-18zM180 58h12v24h-12zM110 12v30M97 19l26 16M123 19 97 35")), true),
      stop(`${demoBase}waterloo/`, "NEW TAB", "Waterloo",
        "Cut away the voxel ridge to reveal Wellington’s hidden troops.",
        art(path("M20 94h30V74h30V54h60v20h30v20h30M110 54V10l40 12-40 12")), true),
      stop(`${demoBase}tempo-tracking/`, "NEW TAB", "Tempo tracking",
        "Predict when a music tracker can change tempo without losing the beat.",
        art(path("M18 55h92l42-30h50M110 55h92M110 55l42 30h50M30 38v34M190 12v26m0 4v26m0 4v26"),
          s("circle", { cx: 110, cy: 55, r: 8, fill: "currentColor" })), true),
      stop(`${demoBase}dc-traffic/`, "NEW TAB", "Data centers in the wild",
        "Keep the average fixed and see which queue spills, then audit what the network data can show.",
        art(path("M18 40h110M18 80h70l20-10 20 10M140 26h52v28h-52zM140 66h52v28h-52"),
          s("rect", { x: 144, y: 70, width: 44, height: 20, fill: "currentColor" })), true),
      stop("#feature-statistics", "IN THIS DECK", "One review workflow, five questions",
        "Compare observed merge times with simulated policy changes.",
        art(path("M19 16v78h180M48 75l35-22 31 9 36-32 31 8"),
          [48, 83, 114, 150, 181].map((x, i) => s("circle", { cx: x, cy: [75, 53, 62, 30, 38][i], r: 5, fill: "#171d2d" })))),
      stop("#feature-city", "IN THIS DECK", "Your repo is a city",
        "Watch a GitHub issue become a building in an interactive RepoTown scene.",
        art(path("M26 72l82-43 86 43-86 31zM58 67V37l29-15 29 15v31L87 82zM58 37l29 15 29-15M87 52v30M125 67V49l22-12 22 12v18l-22 12zM125 49l22 12 22-12m-22 12v18"))));
    const scroll = h("div", { class: "ct-demo-scroll", tabindex: "0", role: "region", "aria-label": "Demo directory" }, directory);
    scroll.addEventListener("keydown", event => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) event.stopPropagation();
    });
    const el = h("section", { class: "slide ct features ct-demo-slide" },
      head("Features · demo directory", ["Pick a demo and ", em("try it")], "Open a full talk or jump into a hands-on example in this deck."),
      h("div", { class: "ct-demo-map" }, h("p", { class: "ct-demo-hint" }, "Scroll for more demos ↓"), scroll));
    return { group: "features", el };
  },
});
