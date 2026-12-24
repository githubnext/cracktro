window.CracktroDeck.slide({
  id: "night-shift",
  graph: {
    soundtrack: {
      motor: { instrument: "pad", notes: [53], gain: .021, cutoff: 460 },
      fold: { instrument: "pluck", motif: "handoff", gain: .032, cutoff: 950, everyBars: 2 },
    },
  },
  css: `
    .shift.opening { padding: 0; }
    .shift.opening article {
      position: absolute; inset: 0 auto 0 0; width: 750px; padding: 130px 0 0 90px;
      background: linear-gradient(90deg, var(--paper) 0%, #f8f1e2ed 44%, #f8f1e200);
    }
    .shift.opening h1 { font-size: 166px; line-height: .88; margin: 58px 0; }
    .shift.opening p { max-width: 395px; font-weight: 550; }
  `,
  build({ h }) {
    const scene = window.CracktroDeck.image("depot", {
      width: 1600, height: 900, fit: "cover", focal: [.5, .64],
    });
    const el = h("section", { class: "slide shift opening" }, scene,
      h("article", {},
        h("header", {}, "Parcel depot  /  01"),
        h("h1", {}, "Night", h("br"), h("strong", {}, "shift")),
        h("p", {}, "Can a bigger sorting crew get more parcels out the door?")));
    return { el, group: "light" };
  },
});
