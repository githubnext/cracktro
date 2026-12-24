import { scheduleGraph } from "./animation.js";

const graph = scheduleGraph(document.querySelector("main"), { signals: { progress: "t / 2" }, stillMs: 1000 },
  { reducedMotion: () => false, onError: console.error });
await graph.still();
document.querySelector("button").addEventListener("click", () => graph.destroy());
