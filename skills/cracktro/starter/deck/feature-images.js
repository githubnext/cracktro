window.CracktroDeck.slide({
  id: "feature-images",
  css: `
    .ct.ct-image-demo .cr-lede { color: inherit; }
    .ct-images figure { margin: 0; border-radius: 20px; overflow: hidden; background: var(--surface); }
    .ct-images [data-ct-image] { background: #8193a524; }
    .ct-images [data-ct-image]::after { content: ""; position: absolute; inset: 0; border: 2px solid #8193a575; border-radius: 20px 20px 0 0; pointer-events: none; }
    .ct-images figcaption { display: flex; align-items: center; gap: 24px; padding: 22px 26px; font-size: 26px; }
    .ct-images code { font-size: 24px; border-right: 1px solid #484f58; padding-right: 24px; }
  `,
  build: ({ h, head, em }) => {
    const frame = { width: 804, height: 380 };
    const depot = window.CracktroDeck.image("depot", { ...frame, fit: "cover", focal: [0.74, 0.39] });
    const parcel = window.CracktroDeck.image("parcel", { ...frame, fit: "contain" });
    const el = h("section", { class: "slide ct features ct-image-demo" },
      head("Features · images", ["Fill the frame or ", em("fit the image?")],
        "Two illustrations from Night Shift share the same frame size. Only one gets cropped."),
      h("div", { class: "ct-cols ct-images" },
        h("figure", { "data-cr-preview": "visual" }, depot,
          h("figcaption", {}, h("code", {}, "cover"), "A focal point keeps the red chute in view.")),
        h("figure", { "data-cr-preview": "visual" }, parcel,
          h("figcaption", {}, h("code", {}, "contain"), "The whole parcel fits, with room on both sides."))));
    return {
      id: "feature-images",
      group: "features",
      notes: "What: Two equal frames show approved Night Shift illustrations.\nWhy: These illustrative images compare how cover crops the depot around a focal point while contain preserves every edge of the parcel.\nWhen: Use cover for a scene with room to crop and contain when the audience needs the entire object.",
      el,
    };
  },
});
