(() => {
  const { skins, plate } = window.Observatory;
  window.CracktroDeck.create({
    skins, skin: "night", scheme: "dark", captions: window.CracktroCaptions,
    slides: [
      plate("moon", "DEEP SPACE / 01", "Moonlight arrives late", "Light takes about 1.3 seconds to travel from the Moon to Earth."),
      plate("andromeda", "DEEP SPACE / 02", "Distance turns into history", "We see Andromeda as it was about 2.5 million years ago."),
    ],
  });
})();
