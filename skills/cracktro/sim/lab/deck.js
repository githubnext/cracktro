/* global engineeringLab */
window.CracktroDeck.create({
  width: 1600, height: 900, scheme: "dark", css: engineeringLab.css,
  kit: services => ({ simLab: engineeringLab.kit(services) }),
});
