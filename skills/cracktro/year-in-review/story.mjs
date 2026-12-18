import { recipes } from "./recipes.mjs";

// Editor selects the thread and the cut, never supplies numbers, markup or prose.
const threads = {
  history: ["Two windows on the work", "What changed between those windows?"],
  rhythm: ["A year with a pulse", "Which chapter would you revisit?"],
  shift: ["A turning point in the record", "What changed on either side of that turn?"],
  project: ["One project kept coming back", "Which part of the project will you carry forward?"],
  focus: ["The center of gravity moved", "What traveled with you between projects?"],
  feature: ["An idea made it out the door", "Which idea deserves the next chapter?"],
  collaboration: ["A recurring partnership", "Whose work would you like to see again?"],
  craft: ["The changes behind the scenes", "What would you keep tending next year?"],
  lifecycle: ["The path from opening to merge", "Which part of that path would you change?"],
  review: ["The other side of a pull request", "Which review stayed with you?"],
  stewardship: ["More of the work happened in support", "What would you pass on to another contributor?"],
  technology: ["A new language in the record", "What would you like to explore further?"],
  delivery: ["The machinery behind delivery", "What should the next release feel like?"],
  workflows: ["New machinery behind the work", "Which workflow would you keep?"],
  agents: ["Another kind of collaborator", "Which decisions would you keep human?"],
  steering: ["The human behind the agent's changes", "Which intervention mattered most to you?"],
  iteration: ["A conversation in code", "Which revision took the work in a new direction?"],
  bridge: ["A connection across projects", "What crossed that bridge with you?"],
};

export function compose(report, plan) {
  const { stories, subject, year, mode, coverage } = report;
  if (!stories.length) throw Error("Insufficient evidence; do not publish");
  const guided = stories.some(s => s.id === "steering");
  const loop = stories.some(s => s.id === "iteration");
  const ids = plan ?? (guided
    ? [...stories.filter(s => !["steering", "agents", "iteration"].includes(s.id)).slice(0, 4).map(s => s.id),
        "steering", ...(loop ? ["iteration"] : [])]
    : stories.slice(0, 6).map(s => s.id));
  if (!Array.isArray(ids) || !ids.length || ids.length > 8 || new Set(ids).size !== ids.length)
    throw Error("Choose one to eight distinct story IDs");
  if (guided && ids.some(id => ["agents", "workflows", "iteration"].includes(id)) && !ids.includes("steering"))
    throw Error("Credit the human operator alongside agent activity");
  const selected = ids.map(id => {
    const story = stories.find(s => s.id === id);
    if (!story) throw Error("Unsupported story");
    return story;
  });
  const lead = selected.at(-1);
  const [title, reflection] = threads[lead.id];
  const ending = lead.id === "iteration"
    ? `The agent authored the PRs. You gave feedback on ${lead.points[0].value} and returned after revisions on ${lead.points[2].value}.`
    : lead.detail;
  const frame = (id, band, headline, detail) => ({
    id, band, headline, detail, points: [], chart: "journey", evidence: lead.evidence,
    limitation: `${coverage} · ${mode === "personal" ? "Personal only" : "Public activity only"} · Not a productivity measure`,
  });
  return { subject, year, mode, stories: [
    frame("opening", 1, title, `${subject} · ${year}. ${lead.headline}.`),
    ...selected,
    frame("reflection", 12, lead.headline, `${ending} ${reflection}`),
  ] };
}

export function evidence(report) {
  return report.stories.map(({ id, evidence }) => ({
    evidence, id, method: recipes[id].method, baseline: recipes[id].baseline,
    references: recipes[id].references, requires: recipes[id].requires, confidence: recipes[id].confidence,
  }));
}
