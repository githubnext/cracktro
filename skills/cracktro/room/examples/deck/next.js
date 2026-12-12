// A plain follow-up slide: the join dialog stays available from the presence pill on every slide.
(() => {
  const D = window.CracktroDeck;
  D.slide({
    id: "room-next",
    build: () => ({
      el: D.h("section", { class: "slide room-welcome" },
        D.h("p", { class: "kicker" }, "Live room"),
        D.h("h2", {}, "Late? Join any time"),
        D.h("p", { class: "lede" }, "The presence pill keeps counting on every slide; click it to bring the code back.")),
      reading: { summary: "Late arrivals can join at any time from the same code." },
    }),
  });
})();
