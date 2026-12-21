window.CracktroDeck.slide({
  id: "parcel-detail",
  css: `
    .shift.detail { display: grid; grid-template-columns: 620px 1fr; align-items: center; gap: 100px; }
    .shift.detail h1 { margin: 44px 0 56px; }
    .shift.detail p { border-top: 2px solid; padding: 24px 0; }
    .shift.detail strong { display: block; }
    .shift.detail[data-step="0"] p:last-child { visibility: hidden; }
  `,
  build({ h, stepper }) {
    const parcel = window.CracktroDeck.image("parcel", {
      width: 620, height: 620, fit: "contain", focal: [.5, .5],
    });
    const el = h("section", { class: "slide shift detail" }, parcel,
      h("article", {},
        h("header", {}, "The model  /  03"),
        h("h1", {}, "Follow one parcel."),
        h("p", {}, h("strong", {}, "Sort  /  2 seconds"), "One worker sorts this parcel."),
        h("p", {}, h("strong", {}, "Load  /  2 seconds"), "If the bay is busy, the parcel waits before loading can begin.")));
    return { el, group: "light", ...stepper(1, {
      el, describe: ["Loading takes two more seconds after any wait for the bay."],
    }) };
  },
});
