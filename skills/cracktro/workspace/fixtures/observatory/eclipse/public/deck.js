(() => {
  const { skins, plate } = window.Observatory;
  window.CracktroDeck.create({
    skins, skin: "night", scheme: "dark", captions: window.CracktroCaptions,
    slides: [
      plate("disk", "SOLAR / 01", "One disk covers another", "The Moon can appear just large enough to cover the Sun."),
      plate("corona", "SOLAR / 02", "A halo emerges", "With the bright disk hidden, the faint solar corona becomes visible."),
    ],
  });
})();
