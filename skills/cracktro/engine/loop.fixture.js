import { createLoop } from "./loop.js";

const loop = createLoop(document.querySelector("main"), { "--progress": "t / 2" });
loop.seek(1);
document.querySelector("button").addEventListener("click", () => loop.destroy());
