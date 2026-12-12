/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/sim.test.mjs).
CracktroSim.simulator({
  service: "test.v1.Errors", types: { S: {}, Empty: {}, Wait: { ms: [1, "uint32"] } }, state: "S",
  init: () => ({}), step() {}, publicState: () => ({}),
  commands: {
    Refuse: { request: "Empty", response: "Empty", handle() { throw new CracktroSim.SimError(CracktroSim.Code.FAILED_PRECONDITION, "not now", { why: "test" }); } },
    Crash: { request: "Empty", response: "Empty", handle() { throw new TypeError("boom"); } },
    Slow: {
      request: "Wait", response: "Empty",
      async handle(_s, req, ctx) {
        const end = Date.now() + req.ms;
        while (Date.now() < end) { ctx.token.throwIfCancelled(); await ctx.yield(); }
        return {};
      },
    },
    Lie: { request: "Empty", response: "Wait", handle: () => ({ ms: "soon" }) },
  },
});
