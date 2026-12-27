window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .factory-author {
      display: inline-flex; align-items: center; gap: 18px; justify-self: start;
      color: var(--ink); text-decoration: none; border-radius: 6px;
    }
    .factory-author:is(:hover, :focus-visible) strong { text-decoration: underline; text-underline-offset: .18em; }
    .factory-author:focus-visible { outline: 3px solid var(--active); outline-offset: 6px; }
    .factory-author img {
      display: block; width: 76px; height: 76px; border-radius: 50%;
      border: 2px solid var(--rule); background: var(--panel); object-fit: cover;
    }
    .factory-author strong { display: block; font-size: 30px; }
    .factory-author .factory-key { display: block; color: var(--dim); font-size: 18px; text-transform: uppercase; }
    .factory-cover > div { background: var(--paper); padding: 24px 28px; margin: -24px -28px; }
    .factory-cover svg { background: var(--paper); }
    .factory-cover svg text { paint-order: stroke; stroke: var(--paper); stroke-width: 6px; stroke-linejoin: round; }
  `,
  build({ h, preview, factory, factoryGraph }) {
    const graph = {
      ...factoryGraph,
      soundtrack: {
        motor: { instrument: "drone", notes: [52], gain: .032,
          bind: { pan: { source: "--factory-output", range: [-.25, .25] } } },
        belt: { instrument: "bass", motif: "belt", beats: .5, transpose: -12, gain: .017 },
        feed: { instrument: "bloom", motif: ["feed", "turn", "feed", "return"], everyBars: 3, gain: .08, cutoff: 1100 },
      },
    };
    return { group: "intro", graph, el: h("section", { class: "slide factory factory-cover" },
      h("div", {},
        h("p", { class: "factory-eyebrow" }, "ONNX Runtime  /  WebGPU  /  December 2026"),
        preview(h("h1", {}, "Inside the ", h("br"), "token factory"), "title"),
        h("p", { class: "factory-lede" }, "Read the prompt once. Generate in rounds. Six WebGPU changes protect accuracy and cut repeated work."),
        h("a", { class: "factory-author", href: "https://github.com/SharmaRithik", target: "_blank", rel: "noopener noreferrer" },
          h("img", { src: "https://avatars.githubusercontent.com/u/40556303?v=4&s=152", alt: "", width: 76, height: 76, referrerpolicy: "no-referrer" }),
          h("span", {}, h("span", { class: "factory-key" }, "Author of all six PRs"), h("strong", {}, "Rithik Sharma"))),
        h("p", { class: "factory-key factory-kicker" }, "→  Follow a token through the GPU")),
      preview(factory(), "visual")) };
  },
});
