(() => {
  const { skins, plate } = window.Observatory;
  window.CracktroDeck.create({
    skins, skin: "night", scheme: "dark", captions: window.CracktroCaptions,
    slides: [
      plate("storm", "EARTH / 01", "Why does the sky glow?", "Charged particles follow Earth's magnetic field toward the poles."),
      plate("oxygen", "EARTH / 02", "The green comes from oxygen", "Excited oxygen atoms release their extra energy as light."),
    ],
  });
})();
