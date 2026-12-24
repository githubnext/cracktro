import { agent, s } from "rig";
import { route } from "./routes.mjs";

// Agent role: exercise structured inference without sending deck data.
export default agent({
  model: route("Layout scout").model,
  instructions: "No tools. No tasks have finished. C requires A; B and A have no dependencies. Return ready IDs alphabetically.",
  output: s.object({ ready: s.array(s.enum("A", "B", "C")) }),
});
