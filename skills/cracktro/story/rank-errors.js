// Loaded synchronously before deck scripts, including startup code.
(() => {
  const errors = window.CracktroRankErrors = [];
  window.addEventListener("error", event => {
    errors.push(event.message || `Failed to load ${event.target?.tagName || "resource"}`);
  }, true);
  window.addEventListener("unhandledrejection", event => errors.push(String(event.reason)));
  const report = console.error.bind(console);
  console.error = (...args) => {
    errors.push(args.join(" "));
    report(...args);
  };
})();
