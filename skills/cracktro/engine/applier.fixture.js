import { createApplier } from "./applier.js";

const worker = new Worker(new URL("./applier.stub.js", import.meta.url), { type: "module" });
const player = createApplier(document.querySelector("main"), { worker, transport: "transfer" });
player.play();
