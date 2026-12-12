/* global CracktroSim */
// Test simulator model: loaded only as a file by sim.mjs nodeWorker() (see engine/sim.test.mjs).
CracktroSim.simulator({
  service: "test.v1.Counter", types: { S: { n: [1, "uint32"], pad: [2, "double", "repeated"] } }, state: "S",
  publishHz: 1000, speed: 1e6,
  init: () => ({ n: 0 }), step(s) { s.n++; }, publicState: s => ({ n: s.n, pad: new Array(64).fill(s.n) }),
});
