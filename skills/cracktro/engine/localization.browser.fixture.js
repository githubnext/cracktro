const { h, letters } = CracktroDeck;
window.localizedDeck = CracktroDeck.create({
  width: 1000, height: 750, sound: false,
  localization: new URLSearchParams(location.search).has("no-picker") ? { picker: false } : true,
  captions: { scripts: { intro: ["Play March"] } },
  css: ".localized-content { margin: 60px; color: white; font-family: sans-serif; }",
  slides: [
    { id: "intro", group: "talk", el: h("section", { class: "slide" },
      h("div", { class: "localized-content", "data-i18n-layout": "intro" },
        h("h1", { "data-i18n": "intro.title", "data-i18n-box": "title" }, "Welcome"),
        h("p", { "data-i18n": "intro.body", "data-i18n-box": "body" }, "Build a deck."),
      ),
      h("img", { "data-i18n-alt": "image.alt", alt: "A diagram" }),
      h("div", { class: "source-matching" },
        h("p", { class: "mixed", title: "Play March" }, "Play March", h("b", {}, "!")),
        h("h2", { class: "animated" }, letters("Play"), " ", letters("March")),
        h("h2", { "data-i18n-ignore": "" }, letters("March")),
        h("p", { class: "dynamic" }, "1 men"),
      ),
    ) },
    { id: "next", group: "talk", el: h("section", { class: "slide" }, h("h1", {}, "Unmanaged slide")) },
  ],
});
