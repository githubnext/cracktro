// The presence pill (top right) shows who joined; clicking it opens the join dialog with the QR code phones scan.
(() => {
  const D = window.CracktroDeck;
  D.slide({
    id: "room-welcome",
    css: `
      .room-welcome { display: flex; flex-direction: column; justify-content: center; gap: 24px; padding: 72px 96px 64px; }
      .room-welcome .kicker { margin: 0; font: 22px/1.2 var(--mono); color: #9198a1; }
      .room-welcome h2 { margin: 0; font: 700 72px/1.1 var(--display); }
      .room-welcome p.lede { margin: 0; max-width: 1100px; font: 400 32px/1.4 var(--sans); color: #d1d7e0; }`,
    build: () => ({
      el: D.h("section", { class: "slide room-welcome" },
        D.h("p", { class: "kicker" }, "Live room"),
        D.h("h2", {}, "Grab your phone"),
        D.h("p", { class: "lede" }, "Scan the code to join. Click the joined count in the top right corner to show the code again at any time.")),
      notes: "Click the presence pill (top right) to open the join dialog; Esc closes it in both windows.",
      reading: { summary: "Audience members join the live room from their phones by scanning a QR code." },
    }),
  });
})();
