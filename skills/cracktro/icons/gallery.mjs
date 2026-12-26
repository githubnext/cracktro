import { readFileSync, writeFileSync } from "node:fs";
import { Graph, msagl } from "../graph/layout.mjs";
import { iconBundle } from "./bundle.mjs";
import { isMain } from "../is-main.mjs";

const node = (id, label, icon, state) => ({ id, label, icon, state, shape: "round" });
export const examples = [
  {
    title: "GitHub Actions", description: "Publish a container only after the test job passes.",
    nodes: [node("pr", "Pull request", "git.pull-request", "success"), node("actions", "Actions", "dev.actions"),
      node("build", "Build", "ci.build", "success"), node("test", "Test", "ci.test", "running"),
      node("docker", "Docker", "dev.docker"), node("deploy", "Deploy", "cd.deployment", "pending")],
    edges: [["pr", "actions"], ["actions", "build"], ["build", "test"], ["test", "docker"], ["docker", "deploy"]],
  },
  {
    title: "Kubernetes", description: "One service routes requests to two replicas sharing a database.",
    nodes: [node("ingress", "Ingress", "infra.gateway"), node("svc", "Service", "infra.service"),
      node("a", "Orders A", "infra.pod"), node("b", "Orders B", "infra.pod"), node("db", "Orders DB", "data.database")],
    edges: [["ingress", "svc"], ["svc", "a"], ["svc", "b"], ["a", "db"], ["b", "db"]],
  },
  {
    title: "Agentic workflow", description: "An isolated agent reaches tools through a firewall. Only validated output can publish.",
    nodes: [node("agent", "Agent", "agent.agent"), node("box", "Sandbox", "security.sandbox"),
      node("wall", "Firewall", "security.firewall"), node("mcp", "MCP", "agent.mcp"),
      node("write", "Safe output", "aw.safe-output"), node("issue", "Draft PR", "git.pull-request")],
    edges: [["agent", "box"], ["box", "wall"], ["wall", "mcp"], ["box", "write"], ["write", "issue"]],
  },
  {
    title: "Incident response", description: "Page the team on metrics and correlate the alert with request logs.",
    nodes: [node("app", "API", "infra.server"), node("metrics", "Prometheus", "dev.prometheus"),
      node("logs", "Logs", "observability.logs"), node("page", "Alert", "observability.alert"),
      node("dash", "Dashboard", "observability.dashboard"), node("team", "On call", "people.team")],
    edges: [["app", "metrics"], ["app", "logs"], ["metrics", "page"], ["logs", "dash"], ["page", "team"], ["dash", "team"]],
  },
];

export function galleryData() {
  const engine = msagl();
  return examples.map(({ title, description, ...graph }) => ({
    title, description, layout: Graph.layoutSync(engine, graph, { direction: "LR", layerSep: 36, padding: 13, nodeSep: 18 }),
  }));
}

if (isMain(import.meta.url)) {
  const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");
  writeFileSync(new URL("gallery-runtime.js", import.meta.url),
    iconBundle("cracktro-icons: all") + runtime + `\nwindow.iconExamples = ${JSON.stringify(galleryData())};\n`);
}
