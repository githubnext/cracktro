import { workflow } from "rig";
import pitches from "./pitches.ts";
import synthesis from "./synthesis.ts";
import { brief } from "./story-schema.ts";

// Workflow role: stop at the storyboard decision, before production.
export default workflow({
  meta: { name: "story", description: "Three pitches and one proposed arc" },
  input: brief,
  body: async ({ input, call }) => {
    const packet = await call.workflow(pitches, input);
    return call.workflow(synthesis, packet);
  },
});
