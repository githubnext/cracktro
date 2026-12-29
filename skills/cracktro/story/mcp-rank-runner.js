import { stepHookIssue } from "../verify/step-hooks.js";

(() => {
  const params = new URL(import.meta.url).searchParams;
  const ids = JSON.parse(params.get("ids") || "null");
  const token = params.get("token");
  const timeout = Number(params.get("timeout"));
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const post = `${location.origin}/.well-known/cracktro/mcp-rank/${token}`;
  let browserVersion;

  function checkPage() {
    if (!window.CracktroRankErrors) throw new Error("Rank browser error monitoring is unavailable.");
    if (window.CracktroRankErrors.length) throw new Error(`Browser errors:\n${window.CracktroRankErrors.join("\n")}`);
    if (window.innerWidth !== 1280 || window.innerHeight !== 720 || window.devicePixelRatio !== 1 ||
        !window.matchMedia("(prefers-color-scheme: light)").matches) {
      throw new Error("Rank requires a 1280x720 viewport at device scale 1 with a light color scheme.");
    }
  }

  async function send(name, value) {
    if (name !== "error.json") checkPage();
    const response = await fetch(`${post}/${name}`, {
      method: "POST", body: JSON.stringify(value),
      headers: browserVersion ? { "X-Rank-Browser": browserVersion } : {},
    });
    if (!response.ok) throw new Error(`Rank receiver rejected ${name}: ${response.status}`);
  }

  async function run() {
    if (!Array.isArray(ids) || ids.some(id => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) ||
        !/^[a-f0-9]{64}$/.test(token || "") || !Number.isSafeInteger(timeout) || timeout <= 0) {
      throw new Error("Invalid rank runner configuration.");
    }
    const deadline = Date.now() + timeout;
    while (!window.CracktroDeck?.deck() || !window.CracktroRank) {
      checkPage();
      if (Date.now() >= deadline) throw new Error("Timed out waiting for the deck and extractor.");
      await wait(50);
    }
    checkPage();
    const info = await window.navigator.userAgentData?.getHighEntropyValues(["fullVersionList"]);
    browserVersion = info?.fullVersionList?.find(item => item.brand === "Chromium")?.version;
    const records = await window.CracktroRank.extract({ only: ids.length ? ids : null });
    if (params.has("hooks")) {
      const issue = stepHookIssue(ids);
      if (issue) throw new Error(issue);
    }
    // capture() restores the active slide and can restart its workers. The last
    // POST tears down the preview, so let that restoration finish first.
    const settle = () => window.CracktroDeck.deck().whenSettled({ timeout });
    if (params.has("extractOnly")) await settle();
    await send("records.json", records);
    if (!params.has("extractOnly")) {
      const result = await window.CracktroRank.capture(ids, { post });
      await settle();
      await send("capture-result.json", result);
    }
  }

  run().catch(error => {
    console.error(error);
    send("error.json", { message: String(error?.message || error) }).catch(sendError => console.error(sendError));
  });
})();
