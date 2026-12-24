(() => {
  const home = new URL("../", document.currentScript.src);
  window.CracktroDeck.registerToolbarButton({
    id: "observatory-home", label: "Return to the observatory", icon: "globe",
    onClick: () => location.assign(home),
  });
})();
