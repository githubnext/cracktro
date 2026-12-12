/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/sim.test.mjs).
CracktroSim.simulator({
  service: "test.v1.Spin", types: { S: {} }, state: "S", speed: 1000,
  init: () => ({}),
  step() { const end = Date.now() + 60_000; while (Date.now() < end); },
  publicState: () => ({}),
});
