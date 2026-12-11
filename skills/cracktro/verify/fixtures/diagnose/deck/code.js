// Settled defect: a source listing in a single colour. Controls: the same listing coloured with ANSI escapes,
// inline code, and a monochrome block marked as deliberate.
window.CracktroDeck.slide({
  id: "code",
  css: `
    .cd-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
    .cd-grid .cr-ansi { font-size: 28px; }
  `,
  build: ({ h }) => {
    const { ansi } = window.CracktroDeck;
    const R = "\x1b[0m", K = "\x1b[31m", S = "\x1b[32m";
    const plain = ansi("on: push\npermissions: read-all", { first: 1 });
    plain.classList.add("cd-plain");
    const coloured = ansi(`${K}on${R}: ${S}push${R}\n${K}permissions${R}: ${S}read-all${R}`, { first: 1 });
    coloured.classList.add("cd-coloured");
    return {
      el: h(
        "section",
        { class: "slide fx" },
        h("h2", {}, "Code"),
        h("div", { class: "cd-grid" }, plain, coloured),
        h("p", {}, "Run ", h("code", {}, "gh aw compile"), " first."),
        h("pre", { class: "cd-art", "data-cracktro-highlight": "ignore" }, "+--+\n|  |\n+--+")
      ),
    };
  },
});
