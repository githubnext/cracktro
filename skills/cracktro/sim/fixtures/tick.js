/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/sim.test.mjs).
CracktroSim.simulator({
  service: "test.v1.Tick", model: "fixed-step", dt: 0.1, speed: 1, types: { S: { n: [1, "uint32"] } }, state: "S",
  init: () => ({ n: 0 }), step(s) { s.n++; }, publicState: (s) => s,
});
