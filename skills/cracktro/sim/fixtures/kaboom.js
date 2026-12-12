/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/sim.test.mjs).
CracktroSim.simulator({
  service: "test.v1.Bad", types: { S: {} }, state: "S",
  init: () => ({}), step() { setTimeout(() => { throw new Error("kaboom"); }); }, publicState: () => ({}),
});
