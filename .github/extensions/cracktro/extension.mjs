import { joinSession, createCanvas, CanvasError } from "@microsoft/copilot-sdk/extension";
import { deckCanvas } from "./preview.mjs";

await joinSession({
  canvases: { definitions: [createCanvas(deckCanvas(CanvasError))] },
});
