(() => {
  const params = new URL(document.currentScript.src).searchParams;
  const ids = JSON.parse(params.get("ids") || "[]");
  const post = params.get("post");
  const timeout = Number(params.get("timeout"));
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function send(name, value) {
    const response = await fetch(`${post}/${name}`, { method: "POST", body: JSON.stringify(value) });
    if (!response.ok) throw new Error(`Integrated verifier receiver answered ${response.status} for ${name}`);
  }

  async function waitForRun(count) {
    const deadline = Date.now() + timeout * Math.max(1, count);
    while (Date.now() < deadline) {
      const state = window.CracktroRank?.state();
      if (state?.done) {
        if (state.error) throw new Error(state.error);
        return window.CracktroRank.result();
      }
      await wait(50);
    }
    throw new Error("Integrated verifier timed out waiting for the deck run.");
  }

  async function run() {
    if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== "string" || !/^[\w.-]+$/.test(id))) {
      throw new Error("Integrated verifier received invalid slide IDs.");
    }
    const endpoint = new URL(post);
    if (endpoint.origin !== window.location.origin || endpoint.pathname !== "/.well-known/cracktro/integrated-receive") {
      throw new Error("Integrated verifier receiver must be the same-origin evidence route.");
    }
    const deadline = Date.now() + timeout;
    while (!window.CracktroDeck?.deck()) {
      if (Date.now() >= deadline) throw new Error("Timed out waiting for the Cracktro deck.");
      await wait(50);
    }

    window.CracktroRank.start({ only: ids });
    const records = await waitForRun(ids.length);
    await send("records.json", records);

    window.CracktroRank.shoot(ids, { post });
    const captures = await waitForRun(ids.length);
    await send("capture-result.json", captures);
  }

  run().catch(error => send("error.json", { message: String(error?.stack || error) }).catch(() => {}));
})();
