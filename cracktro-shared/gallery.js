(() => {
  const gallery = new URL("../", document.currentScript.src);
  window.CracktroDeck.registerToolbarButton({
    id: "cracktro-gallery", label: "Browse all presentations", icon: "globe",
    onClick: () => location.assign(gallery),
  });
})();
