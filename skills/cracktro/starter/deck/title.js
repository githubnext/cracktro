// Title: the deck introduces itself and its first keys
window.CracktroDeck.slide({
  id: "title",
  css: `
    .ct-title-commands { position: relative; display: grid; grid-template-columns: 1.1fr 1fr; gap: 20px; width: min(1500px, 100%); text-align: left; }
    .ct-title-command { display: grid; gap: 12px; padding: 18px 24px; border: 1px solid #3d444d; border-radius: 14px; background: #0d1117e8; }
    .ct-title-command b { color: #8cf2a6; font: 500 18px/1.2 var(--mono); letter-spacing: .1em; }
    .ct-title-command code { color: #e6edf3; font: 400 20px/1.4 var(--mono); overflow-wrap: anywhere; }
  `,
  build: ({ h, letters, resetIndex, TITLE }) => {
    resetIndex();
    return {
      id: "title",
      group: "intro",
      notes:
        "What: A starter deck that explains itself: every slide teaches one part of the cracktro runtime or the skill that edits it.\nWhy: The fastest way to learn the keys is to use them while reading about them.\nWhen: Press → to step through, or G for the map; replace this deck with your own talk once you know your way around.",
      el: h(
        "section",
        { class: "slide ct ct-title home" },
        h("div", { class: "kicker" }, "SELF-TEACHING TALK DECK"),
        h("h1", {}, letters(TITLE, "l-grad")),
        h(
          "div",
          { class: "ct-title-commands" },
          h("div", { class: "ct-title-command" }, h("b", {}, "INSTALL THE SKILL"), h("code", {}, 'gh skill install githubnext/cracktro "skills/cracktro@$RELEASE" --agent github-copilot --scope project --force')),
          h("div", { class: "ct-title-command" }, h("b", {}, "TRY IT IN YOUR AGENT"), h("code", {}, "/cracktro build a deck for this repo"))
        )
      ),
    };
  },
});
