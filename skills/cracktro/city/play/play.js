(() => {
  "use strict";
  const button = document.querySelector("footer button"), output = document.querySelector("footer pre");
  const sample = {
    name: "sample/playtest",
    issues: [{ id: "bug", number: 1, title: "Fix the station clock", state: "open" }],
    pulls: [{ id: "fix", number: 2, title: "Repair the clock", state: "open", checks: "success", review: "approved", closes: "bug" }],
    agents: [{ id: "triage", name: "Issue triage", engine: "copilot", workflow: { on: "issues", outputs: ["add-labels"] } }],
    people: [{ id: "m", avatar: "mona", visits: ["triage", "fix"] }, { id: "d", avatar: "ducky", visits: ["bug"] }],
  };
  try {
    const params = new URLSearchParams(location.search);
    const config = params.has("config") ? JSON.parse(params.get("config")) : {};
    if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error("Expected a JSON object");
    for (const key of Object.keys(config)) {
      if (key !== "data" && key !== "game") throw new Error(`Unknown option: ${key}`);
    }
    const { data = sample, game = { game: "town", seed: "playtest" } } = config;
    CracktroCity.view(document.querySelector("main"), data, { game, links: false });
    button.disabled = false;
    button.addEventListener("click", () => {
      const query = what => CracktroCity.query(null, { what, limit: 12 });
      output.textContent = JSON.stringify({
        state: query("state"), events: query("events"), errors: query("errors"), entities: query("entities"),
      }, null, 2);
    });
  } catch (error) {
    output.setAttribute("role", "alert");
    output.textContent = `City could not start: ${error.message}`;
    console.error(error);
  }
})();
