(() => {
  const gallery = new URL("../", document.currentScript.src);
  window.CracktroDeck.registerToolbarButton({
    id: "cracktro-gallery", label: "Browse all presentations", placement: "menu",
    // a house, so the globe stays the language control
    icon: ["M12 2.5 1.5 11.5H4.5V21.5h6v-6h3v6h6V11.5h3z"],
    onClick: () => location.assign(gallery),
  });
})();
