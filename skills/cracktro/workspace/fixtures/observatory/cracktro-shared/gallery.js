(() => {
  const home = new URL("../", import.meta.url);
  window.CracktroDeck.registerToolbarButton({
    id: "observatory-home", label: "Return to the observatory", icon: "globe",
    onClick: () => location.assign(home),
  });
})();
