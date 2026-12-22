const small = ["claude-haiku-5.5", "gpt-6-luna"];
export const levels = {
  "large/high": {
    when: "Plan or choose the story: thesis, arc, band order, transitions and payoff",
    models: ["claude-opus-5.5", "gpt-6.3-astra"],
  },
  "small/high": {
    when: "Research, design, implement or judge an assigned slice",
    models: small, fallback: ["claude-sonnet-5.5", "gpt-6.2-sol"],
  },
  "small/low": {
    when: "Follow a fixed checklist, scout paths, extract or capture",
    models: small,
  },
};

export const audits = ["fidelity", "numbers", "simulation", "story", "liveness", "interaction", "accessibility"];

// Each key is a role in child-sessions-roles.md. Extra entries name host jobs.
export const roles = {
  "Paper researchers, synthesizer, designers and scientific auditors":
    ["small/high", "paper", "repository", "data", "literature", "synthesis", "design", ...audits],
  "Paper storytellers and narrative judge": ["large/high", "storyteller", "narrative-review"],
  "Assessment researcher": ["small/high", "assessment"],
  Playtester: ["small/high", "playtester"],
  Grader: ["small/high", "assess"],
  "Aggregator, minimal proposer and variant editors": ["small/high", "aggregate", "propose:minimal", "modify"],
  "Structural proposer": ["large/high", "propose:structural"],
  "Layout scout": ["small/low"],
  "Context researcher": ["small/high"],
  "C4 researcher": ["small/high"],
  "Inventory researcher": ["small/low"],
  "Intent researcher": ["small/high"],
  "Evidence researcher": ["small/high"],
  "Story pitcher": ["large/high"],
  "Story architect": ["large/high"],
  "Metaphor scout": ["large/high"],
  "Theme designer": ["small/high"],
  "Synth designer": ["small/high"],
  "Shell builder": ["small/high"],
  "Slide producer": ["small/high", "slide"],
  Editor: ["small/high"],
  "Rank runner": ["small/low"],
  "Rank reviewer": ["small/high"],
  Verifier: ["small/low"],
  "Integrated verifier": ["small/low"],
};

const jobs = new Map();
for (const [hint, ...names] of Object.values(roles)) {
  if (!Object.hasOwn(levels, hint)) throw new Error(`Unknown child model hint: ${hint}`);
  for (const name of names) {
    if (jobs.has(name)) throw new Error(`Duplicate child model route: ${name}`);
    jobs.set(name, hint);
  }
}

export function modelHint(role, input) {
  const job = role === "propose" ? `propose:${input.lens}` : role;
  const hint = jobs.get(job);
  if (!hint) throw new Error(`Missing child model route: ${job}`);
  const [tier, reasoning_effort] = hint.split("/");
  return { tier, reasoning_effort };
}
