/* global CracktroDeck, CracktroGraph */
(() => {
  const { icons, h } = CracktroDeck;
  const find = selector => document.querySelector(selector);
  const mode = find("#mode"), input = find("input"), skin = find("#skin");
  const views = [];
  function sheet() {
    const items = icons.search(input.value.trim()).filter(item => item.id.includes("."));
    find("#count").textContent = `Contact sheet · ${items.length} icons`;
    find("#marks").replaceChildren(...items.map(item =>
      h("div", { title: item.keywords.join(", ") }, icons.svg(item.id, { size: 28, mode: mode.value, label: "" }),
        h("code", {}, item.id), h("span", {}, item.description))));
  }
  function render() {
    for (const view of views.splice(0)) view.destroy();
    const holder = find("#diagrams");
    holder.replaceChildren();
    for (const { title, description, layout } of window.iconExamples) {
      const preview = h("div", { class: "preview" });
      holder.append(h("article", {}, h("section", {}, h("h2", {}, title), h("p", {}, description)), preview));
      const nodes = layout.nodes.map(node => ({ ...node, iconMode: mode.value }));
      views.push(CracktroGraph.view(preview, { ...layout, nodes }, {
        controls: false, search: false, renderer: "svg", labels: "always",
        skin: { bg: "var(--panel)", node: "var(--paper)", fg: "var(--ink)", edge: "var(--muted)", edgeOpacity: .85, stroke: "var(--accent)" },
      }));
    }
    sheet();
  }
  skin.onclick = () => {
    skin.textContent = document.body.classList.toggle("light") ? "Dark skin" : "Light skin";
  };
  input.oninput = sheet;
  mode.onchange = render;
  render();
})();
