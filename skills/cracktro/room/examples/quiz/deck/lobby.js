// The lobby: phones join while the soundtrack idles; the presence pill (top right) opens the join code.
(() => {
  const D = window.CracktroDeck;
  D.slide({
    id: "quiz-lobby",
    css: `
      .quiz-lobby { display: flex; flex-direction: column; justify-content: center; gap: 28px; padding: 72px 96px; }
      .quiz-lobby .kicker { margin: 0; font: 600 24px/1.2 var(--mono); color: #9198a1; text-transform: uppercase; letter-spacing: .08em; }
      .quiz-lobby h2 { margin: 0; font: 800 96px/1.05 var(--display); }
      .quiz-lobby p.lede { margin: 0; max-width: 1200px; font: 400 34px/1.4 var(--sans); color: #d1d7e0; }`,
    build: ({ sound }) => {
      return {
        el: D.h("section", { class: "slide quiz-lobby" },
          D.h("p", { class: "kicker" }, "Live quiz"),
          D.h("h2", {}, "Which agent are you?"),
          D.h("p", { class: "lede" }, "Grab your phone and scan the code in the top right corner. Answer fast: right answers score 500 points plus up to 500 for speed.")),
        notes: "Click the presence pill to show the join code. Music: the quiz lobby loop (M mutes).",
        reading: { summary: "A live quiz: audience members join from their phones and answer questions about coding agents." },
        enter: () => sound.quiz?.mode("lobby"),
        leave: () => sound.quiz?.mode(null),
      };
    },
  });
})();
