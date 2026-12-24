window.Observatory = {
  skins: {
    night: {
      title: "Night watch", summary: "Low light with mint instruments",
      dark: { base: [16, 21, 42], pattern: "none", drift: 0 },
      tokens: { "--ui-accent": "#8fddd7" },
    },
  },
  plate(id, label, title, observation) {
    const { h } = window.CracktroDeck;
    return { id, group: "field", notes: observation,
      el: h("section", { class: "slide instrument" }, h("strong", {}, label), h("h1", {}, title), observation) };
  },
};
