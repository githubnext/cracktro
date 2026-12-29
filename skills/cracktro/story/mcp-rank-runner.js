(() => {
  const params = new URL(import.meta.url).searchParams;
  const ids = JSON.parse(params.get("ids") || "null");
  const token = params.get("token");
  const timeout = Number(params.get("timeout"));
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const post = `${location.origin}/.well-known/cracktro/mcp-rank/${token}`;

  async function send(name, value) {
    const response = await fetch(`${post}/${name}`, { method: "POST", body: JSON.stringify(value) });
    if (!response.ok) throw new Error(`Rank receiver rejected ${name}: ${response.status}`);
  }

  async function result() {
    const deadline = Date.now() + timeout * Math.max(1, ids.length);
    let last = null;
    while (Date.now() < deadline) {
      const state = window.CracktroRank?.state();
      if (state && state.at !== last) {
        last = state.at;
        console.info(`Rank progress: ${state.at + 1}/${state.total}`);
      }
      if (state?.done) {
        if (state.error) throw new Error(state.error);
        return window.CracktroRank.result();
      }
      await wait(50);
    }
    throw new Error(`Timed out waiting for rank extraction or captures at index ${last ?? "unknown"}.`);
  }

  async function run() {
    if (!Array.isArray(ids) || !ids.length || ids.some(id => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) ||
        !/^[a-f0-9]{64}$/.test(token || "") || !Number.isSafeInteger(timeout) || timeout <= 0) {
      throw new Error("Invalid rank runner configuration.");
    }
    const deadline = Date.now() + timeout;
    while (!window.CracktroDeck?.deck() || !window.CracktroRank) {
      if (Date.now() >= deadline) throw new Error("Timed out waiting for the deck and extractor.");
      await wait(50);
    }
    window.CracktroRank.start({ only: ids });
    await send("records.json", await result());
    window.CracktroRank.shoot(ids, { post });
    await send("capture-result.json", await result());
  }

  run().catch(error => {
    console.error(error);
    send("error.json", { message: String(error?.stack || error) }).catch(sendError => console.error(sendError));
  });
})();
