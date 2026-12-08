// Title: the deck introduces itself and its first keys
window.CracktroDeck.slide({
  id: "title",
  css: `
    .ct-title-slogan { max-width: 1500px; margin: 0; color: #e6edf3; font: 500 44px/1.3 var(--sans); text-wrap: balance; }
    .ct-title-repo { display: inline-flex; align-items: center; gap: 16px; margin-top: 28px; padding: 14px 28px 14px 20px; border: 1px solid #3d444d; border-radius: 999px; background: #0d1117e8; color: #f0f6fc; font: 600 32px/1 var(--mono); text-decoration: none; transition: border-color .16s ease, background .16s ease, transform .16s ease; }
    .ct-title-repo svg { width: 48px; height: 48px; fill: currentColor; flex: none; }
    .ct-title-repo:hover { border-color: #5fed83; background: #21262d; transform: translateY(-2px); }
    .ct-title-repo:focus-visible { outline: 3px solid #8cf2a6; outline-offset: 3px; }
    @media (prefers-reduced-motion: reduce) { .ct-title-repo { transition: none; } .ct-title-repo:hover { transform: none; } }
  `,
  build: ({ h, letters, resetIndex, TITLE }) => {
    resetIndex();
    // GitHub's Mona (Invertocat) mark from the runtime's Octicons, linking to the skill's repository.
    const mona = window.CracktroDeck.aw.icons.github.map(d => `<path d="${d}"/>`).join("");
    const repo = h(
      "a",
      {
        class: "ct-title-repo",
        href: "https://github.com/githubnext/cracktro",
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": "githubnext/cracktro on GitHub",
        innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${mona}</svg>`,
      },
      "githubnext/cracktro"
    );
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
        h("p", { class: "ct-title-slogan" }, "A skill to generate an interactive tour of your Agentic Workflows factory rooted in data."),
        repo
      ),
    };
  },
});
