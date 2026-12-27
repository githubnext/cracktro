window.CracktroDeck.slide({
  id:"discards", scope:true,
  build({ frame }) {
    const el = frame("Placeholder", "Discards appear on links that average under 30%", "Slide producer replaces this module.", "", "");
    return { el, group:"dashboard" };
  },
});
