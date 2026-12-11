(async () => {
  "use strict";
  const { h } = CracktroDeck, status = document.querySelector(".go-status");
  try {
    const response = await fetch("../gh-aw-go.json");
    if (!response.ok) throw new Error(`Snapshot HTTP ${response.status}`);
    const snapshot = await response.json(), source = snapshot.source;
    const bytes = value => value >= 1e6 ? `${(value / 1e6).toFixed(1)} MB` : value >= 1e3 ? `${(value / 1e3).toFixed(1)} kB` : `${value} B`;
    const selected = h("a", { href: source.url, target: "_blank", rel: "noopener noreferrer" }, "View pinned source");
    const themeTokens = (bg, fg, line, accent, palette) => ({
      "--ctm-bg": bg, "--ui-bg": bg, "--ui-hi": fg, "--ui-fg": fg, "--ui-line": line, "--ui-accent": accent,
      "--ctm-tile-text": fg, "--ctm-radius": "9",
      ...Object.fromEntries(palette.map((color, i) => [`--ctm-color-${i}`, color])),
    });
    // These are Cracktro deck skins, not a second treemap palette/theme registry.
    const skins = {
      candy: { title: "Candy grove", scheme: "light", tokens: themeTokens("#fff5fc", "#352346", "#dac4e5", "#9b297f",
        ["#ffa9cf", "#a9c5ff", "#b8a5f4", "#89dfca", "#ffd580", "#c2e88c", "#eea7ed", "#88d6ef"]) },
      neon: { title: "Neon garden", scheme: "dark", tokens: themeTokens("#100e26", "#f4efff", "#5c4883", "#ffa3e5",
        ["#ab277b", "#5950c7", "#086e8c", "#42712a", "#9d3e12", "#7d38a6", "#a82e4f", "#176d91"]) },
      grove: { title: "Spring grove", scheme: "light", tokens: themeTokens("#eefbf3", "#183e36", "#a9cbbc", "#24694f",
        ["#8fe0ac", "#c0db85", "#91cfe2", "#e7d788", "#a5c1f0", "#d4b8e4", "#a2dfcf", "#edbc9c"]) },
    };
    CracktroDeck.slide({
      id: "gh-aw-go-treemap",
      build() {
        const explorer = CracktroTreemap.slide({
          id: "gh-aw-go-treemap", embed: true, data: snapshot.tree, focus: "pkg",
          title: "github/gh-aw Go folders", formatValue: bytes, valueLabel: "Go file bytes", leafLabel: "Go files",
          notes: "Area is tracked Go file bytes, including tests and generated files. Explore folders, not call relationships.",
          onSelect(node) {
            selected.textContent = node ? `Open ${node.id}` : "View pinned source";
            const base = node?.children.length ? source.url : source.url.replace("/tree/", "/blob/");
            selected.href = node ? `${base}/${node.id.split("/").map(encodeURIComponent).join("/")}` : source.url;
          },
        });
        const themePicker = h("select", { class: "go-theme", "aria-label": "Cracktro theme" },
          ...Object.entries(skins).map(([id, skin]) => h("option", { value: id }, skin.title)));
        themePicker.addEventListener("change", () => window.demoDeck.skin(themePicker.value));
        const el = h("section", { class: "slide go-demo" },
          h("header", { class: "go-top" },
            h("div", {},
              h("p", { class: "go-eyebrow" }, "A living map of real Go code"),
              h("h1", {}, "Go, grow, explore."),
              h("p", {}, "Every folder is a little world. Dive in, zoom out, find your path."),
              themePicker),
            h("div", { class: "go-badge" },
              h("strong", {}, `${source.files.toLocaleString()} Go files`),
              h("p", {}, `${source.folders.toLocaleString()} folders / ${bytes(source.bytes)}`))),
          h("main", { class: "go-map" }, explorer.el),
          h("footer", { class: "go-source" },
            h("span", {}, `github/gh-aw @ ${source.revision.slice(0, 7)} / ${source.date.slice(0, 10)}. Area = file bytes; includes tests, fixtures and generated Go. Starts in pkg/.`),
            selected));
        window.demoSlide = explorer;
        return { id: "gh-aw-go-treemap", group: "treemap", el, enter: () => explorer.enter(), leave: () => explorer.leave() };
      },
    });
    status.remove();
    window.demoDeck = CracktroDeck.create({ css: "", skins, skin: "candy", loader: false });
    const syncTheme = () => { document.querySelector(".go-theme").value = window.demoDeck.skin(); };
    syncTheme();
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin"] });
  } catch (error) {
    console.error(error);
    status.textContent = `Treemap demo failed: ${error.message}`;
    status.setAttribute("role", "alert");
    if (!status.isConnected) document.body.prepend(status);
  }
})();
