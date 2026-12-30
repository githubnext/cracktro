import { readFileSync, writeFileSync } from "node:fs";
import { isMain } from "../is-main.mjs";
import { inspect, inspectArchitecture } from "./index.mjs";
import { iconBundle } from "../icons/bundle.mjs";

const file = ".github/workflows/daily-cracktro-accessibility.md";
const evidence = { limit: {
  kind: "yaml", title: "One draft, after the recheck", file, first: 96, mark: [97, 99, 100],
  lines: ["safe-outputs:", "  needs: [factory_recheck]", "  create-pull-request:", "    max: 1", "    draft: true"],
  href: `https://github.com/githubnext/cracktro/blob/c0126f15aae4bd769c3242b60cc804169631dee5/${file}?plain=1#L96-L100`,
} };
const node = (id, label, role, extra) => ({ id, label, role, ...extra });
const edge = (from, to, label, type) => ({ id: `${from}-${to}`, from, to, label, type });
const agent = node("agent", "Pi agent", "agent", { icon: "pi", sublabel: "read access" });
const gate = node("gate", "Recheck", "gateway", { icon: "security.policy", sublabel: "base + CI" });
const writer = node("writer", "Safe outputs", "service", { icon: "aw.safe-output", sublabel: "one draft", evidence: "limit" });
const draft = node("draft", "Draft PR", "terminal", { icon: "pr" });
const scan = node("scan", "Scan", "tool", { icon: "ci.test", sublabel: "Playwright" });
export const examples = [
  {
    family: "architecture", title: "The agent proposes. A separate job writes.",
    description: "The daily accessibility review gives the agent read access. Only safe outputs can publish a draft.",
    evidence, boundaries: [{ id: "sandbox", label: "Read-only repository access" }],
    nodes: [node("repo", "Repository", "repository", { icon: "git.repository", sublabel: "base SHA", url: "https://github.com/githubnext/cracktro" }),
      { ...agent, group: "sandbox" }, { ...scan, group: "sandbox" }, gate, writer],
    edges: [{ ...edge("repo", "agent"), url: `https://github.com/githubnext/cracktro/blob/main/${file}` },
      edge("agent", "scan"), { ...edge("agent", "gate"), primary: true },
      { ...edge("gate", "writer"), primary: true, evidence: evidence.limit }],
    tour: [
      { group: "sandbox", caption: "The agent can scan the repository, but it cannot push a change." },
      { path: ["agent", "writer"], beam: true, caption: "Follow the proposal through the recheck. Open the last arrow to inspect the rule." },
      { overview: true, caption: "Open Repository for the project, or Safe outputs for the pinned workflow lines." },
    ],
  },
  {
    family: "workflow", title: "A failed recheck stops publication.",
    description: "The workflow checks capacity and CI again against the original base revision.",
    lanes: [{ id: "review", label: "Review" }, { id: "publish", label: "Publish" }],
    nodes: [{ ...scan, lane: "review" }, node("agent", "Verify fix", "operation", { lane: "review" }),
      node("gate", "Ready?", "decision", { lane: "publish" }), { ...draft, lane: "publish" }, node("stop", "Stop", "terminal", { lane: "publish", icon: "xCircle" })],
    edges: [edge("scan", "agent"), edge("agent", "gate"), edge("gate", "draft", "yes"), edge("gate", "stop", "no", "failure")],
    steps: [{ trace: "gate-stop", highlight: "stop" }, { trace: "gate-draft", highlight: "draft" }],
  },
  {
    family: "dataFlow", title: "Only a verified patch reaches the writer.",
    description: "The scanner produces findings. The proposed patch is restricted to allowed files.",
    nodes: [node("scan", "Findings", "source"), node("agent", "Reproduce", "transformation"), node("patch", "Patch", "store"),
      node("writer", "Safe outputs", "consumer", { icon: "lock" })],
    edges: [edge("scan", "agent", "report"), edge("agent", "patch", "fix"), edge("patch", "writer", "diff")],
    steps: [{ upstream: "patch" }, { downstream: "patch" }],
  },
  {
    family: "lifecycle", title: "No reproducible barrier means no draft.",
    description: "These are review outcomes, not a claim that a passing scan proves WCAG conformance.",
    nodes: [node("scan", "Scanning", "initial"), node("agent", "Verifying", "state"), draft, node("noop", "No change", "terminal")],
    edges: [edge("scan", "agent", "repro"), edge("scan", "noop", "none"), edge("agent", "draft", "verified"), edge("agent", "noop", "blocked", "failure")],
    steps: [{ focus: ["scan", "noop"] }, { trace: ["scan-agent", "agent-draft"] }],
  },
  {
    family: "tree", title: "The workflow owns the publication policy.",
    description: "In the Markdown frontmatter, tools and safe outputs are siblings. The draft limit belongs to the writer.",
    evidence, nodes: [node("workflow", "Workflow", "repository"), node("tools", "Tools", "module", { parent: "workflow" }),
      { ...writer, parent: "workflow" }, { ...scan, parent: "tools" }, node("memory", "Repo memory", "store", { parent: "tools" }),
      { ...draft, parent: "writer", sublabel: "max: 1" }],
    steps: [{ downstream: "writer" }],
  },
  {
    family: "sequence", title: "The recheck happens after the agent finishes.",
    description: "Illustrative handoffs on the successful path. Each arrow is one exchange, not a duration.",
    evidence, participants: [agent, scan, gate, writer],
    messages: [edge("agent", "scan", "Run baseline"), edge("scan", "agent", "Findings", "return"),
      edge("agent", "agent", "Fix and verify"), edge("agent", "gate", "Job complete", "async"), edge("gate", "writer", "Same attempt")],
    regions: [{ id: "verify", from: "agent-scan", to: "agent-agent", type: "phase", label: "Reproduce" },
      { id: "handoff", from: "agent-gate", to: "gate-writer", type: "alt", label: "If eligible" }],
    activations: [{ id: "running", participant: "scan", from: "agent-scan", to: "scan-agent" }],
  },
  {
    family: "timeline", title: "Two checks bracket the review.",
    description: "Illustrative seconds, not a recording. A changed base can invalidate the proposed fix.",
    unit: "s", timing: "illustrative", lanes: [{ id: "policy", label: "Policy" }, { id: "work", label: "Review" }],
    events: [{ id: "start", label: "Admission", start: 0, lane: "policy", role: "milestone" },
      { id: "scan", label: "Baseline", start: 6, end: 24, lane: "work", role: "tool" }, { id: "agent", label: "Fix + verify", start: 24, end: 80, lane: "work", role: "agent" },
      { id: "gate", label: "Recheck", start: 80, lane: "policy", role: "milestone" },
      { id: "writer", label: "Draft", start: 95, lane: "policy", role: "milestone" }],
    steps: [{ cursor: 24, highlight: "scan" }, { cursor: 80, highlight: "gate" }, { cursor: 95, highlight: "writer" }],
  },
  {
    family: "waterfall", title: "The review accounts for most of the wait.",
    description: "Illustrative seconds. The review includes its child operations; do not add their durations twice.",
    unit: "s", timing: "illustrative",
    spans: [{ id: "start", label: "Admission", start: 0, end: 6 },
      { id: "agent", label: "Review", start: 6, end: 80, critical: true },
      { id: "scan", label: "Baseline", start: 6, end: 24, parent: "agent", role: "tool" },
      { id: "fix", label: "Patch", start: 24, end: 46, parent: "agent" },
      { id: "verify", label: "Verify", start: 46, end: 80, parent: "agent" },
      { id: "gate", label: "Recheck", start: 80, end: 86, dependsOn: "agent", role: "gateway" },
      { id: "writer", label: "Publish draft", start: 86, end: 95, dependsOn: "gate" }],
    steps: [{ trace: "agent", cursor: 80 }, { trace: "writer", cursor: 95 }],
  },
].map(spec => ({ version: 1, ...spec }));

function checked(spec) {
  const { scene, diagnostics } = inspect(spec);
  if (diagnostics.length) throw new Error(`${spec.family}: ${JSON.stringify(diagnostics)}`);
  return scene;
}

export function gallery() {
  return examples.map(checked);
}

export function c4Gallery() {
  const stories = { documented: "Pier board", partial: "Bakery tickets", undocumented: "Photo drafts" };
  return Object.entries(stories).map(([name, title]) => {
    const dir = new URL(`../architecture/gallery/${name}/`, import.meta.url);
    const read = file => JSON.parse(readFileSync(new URL(file, dir), "utf8"));
    const { scene: scenes, diagnostics } = inspectArchitecture(read("model.json"), { tour: read("tour.json") });
    if (diagnostics.length) throw new Error(`${name}: ${JSON.stringify(diagnostics)}`);
    return { id: `c4-${name}`, title, scenes };
  });
}

export function synchronized() {
  const flow = checked({
    version: 1, family: "workflow", title: "A successful recheck allows one draft.",
    frame: { w: 1680, h: 436 }, options: { layerSep: 300 }, alternate: { direction: "TB", layerSep: 120, nodeSep: 460 },
    bind: { layout: "--move" },
    nodes: [node("gate", "Ready?", "decision", { bind: { emphasis: "--move" } }),
      { ...draft, bind: { opacity: "--publish", emphasis: "--publish" } },
      node("stop", "Stop", "terminal", { icon: "xCircle" })],
    edges: [{ ...edge("gate", "draft", "yes"), primary: true, bind: { trace: "--publish", beam: "--publish", emphasis: "--publish" } },
      { ...edge("gate", "stop", "no", "failure"), bind: { opacity: "--reject" } }],
  });
  const time = checked({
    version: 1, family: "timeline", title: "Time to publish", timing: "illustrative", unit: "s",
    frame: { w: 1680, h: 276 }, bind: { cursor: "--elapsed" },
    events: [{ id: "agent", label: "Review", start: 0, end: 80, role: "agent" },
      { id: "gate", label: "Recheck", start: 80, role: "gateway" },
      { id: "draft", label: "Draft PR", start: 95, role: "milestone", bind: { emphasis: "--publish" } }],
  });
  return { flow, time };
}
export function writeGallery(dir, data) {
  const json = JSON.stringify(data);
  writeFileSync(new URL("icons.js", dir), iconBundle(json));
  writeFileSync(new URL("gallery.json", dir), json);
}

if (isMain(import.meta.url)) writeGallery(new URL("./examples/", import.meta.url), { scenes: gallery(), ...synchronized(), c4: c4Gallery() });
