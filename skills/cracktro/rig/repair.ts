import { agent, s, workflow } from "rig";
import { batches, route } from "./routes.mjs";

const edit = s.object({
  id: s.string, field: s.enum("headline", "subhead", "caption"),
  text: s.string, defect: s.string, constraints: s.string,
});

// Agent role: revise just the rejected field without inventing facts.
const editor = agent({
  input: edit,
  instructions: "No tools. Return only replacement text for the flagged field. Preserve meaning, exact names, numbers and scope. Respect the supplied length and style constraints.",
  output: s.object({ replacement: s.string }),
});

// Workflow role: avoid regenerating accepted copy or the story.
export default workflow({
  meta: { name: "repair", description: "One rejected field per slide" },
  input: s.object({ rejected: s.array(edit) }),
  body: async ({ input, call, parallel }) =>
    batches(input.rejected, parallel, item =>
      call(editor, item, { ...route("Slide producer"), label: item.id })),
});
