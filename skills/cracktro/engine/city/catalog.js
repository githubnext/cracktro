// The repository-city vocabulary: entity kinds and their states, mascots, agent engines, zones and limits.
"use strict";

const STATES = {
  issue: ["open", "closed"],
  pull: ["draft", "open", "merged", "closed"],
  run: ["queued", "running", "success", "failure", "cancelled"],
  agent: ["idle", "running", "success", "failure"],
  // Derived from a feature's floors (its pull requests), never set in data.
  feature: ["planned", "building", "blocked", "shipped"],
};
const CHECKS = ["success", "failure", "running", "pending"];
const REVIEWS = ["approved", "changes", "pending"];
const BRANCH_STATES = ["success", "failure", "running", "pending"];
const ENGINES = ["codex", "claude", "copilot", "pi", "agy"];
const ENGINE_NAMES = { copilot: "Copilot", claude: "Claude", codex: "Codex", pi: "Pi", agy: "Antigravity" };
const AVATARS = ["mona", "ducky"];
const AVATAR_FILES = { mona: "assets/avatars/mona.jpg", ducky: "assets/avatars/ducky.jpg" };
// The town hall's reserved id: flows and runs reference the default branch as "branch".
const HALL = "branch";
const KINDS = ["issue", "pull", "run", "agent"];
// Building kinds that take a lot in another kind's district: a feature building stands with the pull requests.
const ZONE_OF = { feature: "pull" };
const zoneOf = kind => ZONE_OF[kind] || kind;
// Each zone grows toward its own diagonal from the town hall: issues, pull requests, runs, agents. Maps may override.
const ZONES = { issue: [-1, -1], pull: [1, -1], run: [1, 1], agent: [-1, 1] };
const KIND_NAMES = { hall: "Default branch", issue: "Issue", pull: "Pull request", feature: "Feature", run: "Actions run", agent: "Agentic workflow", person: "Person" };
const BUILDINGS = { hall: "routing anchor", issue: "house", pull: "construction", feature: "construction stack", run: "factory", agent: "agent factory", person: "walker" };
const DISTRICTS = { issue: "Issues", pull: "Pull requests", run: "Actions", agent: "Agents" };
// Each sign is an Octicon on its GitHub state colour (theme token), the same pairing github.com uses.
const SIGNS = {
  "issue:open": ["issue-opened", "open"], "issue:closed": ["issue-closed", "done"],
  "pull:open": ["git-pull-request", "open"], "pull:draft": ["git-pull-request-draft", "idle"],
  "pull:merged": ["git-merge", "done"], "pull:closed": ["git-pull-request-closed", "fail"],
  // An open pull request without an approving review blocks its building until a developer approves it.
  "pull:blocked": ["circle-slash", "warn"],
  "pull:conflict": ["x-circle", "fail"],
  "feature:planned": ["stack", "idle"], "feature:building": ["tools", "run"], "feature:blocked": ["circle-slash", "warn"], "feature:shipped": ["package", "done"],
  "run:queued": ["clock", "idle"], "run:running": ["sync", "run"], "run:success": ["check-circle", "ok"],
  "run:failure": ["x-circle", "fail"], "run:cancelled": ["circle-slash", "idle"],
  "agent:idle": ["agent", "idle"], "agent:running": ["agent", "agent"], "agent:success": ["check-circle", "ok"], "agent:failure": ["x-circle", "fail"],
};
// Agentic workflow blocks, each [name, octicon, tone]: the WHEN trigger, the DO tools and the THEN safe outputs.
const TRIGGERS = {
  issues: ["Issue opened", "issue-opened", "open"], pull_request: ["Pull request opened", "git-pull-request", "open"],
  issue_comment: ["Comment added", "comment", "info"], schedule: ["Daily schedule", "clock", "run"],
  workflow_dispatch: ["Manual run", "play", "agent"], push: ["Push to branch", "repo-push", "done"],
};
const TOOLS = {
  github: ["GitHub", "workflow", "idle"], edit: ["Edit files", "pencil", "idle"], bash: ["Bash", "terminal", "idle"],
  "web-fetch": ["Web fetch", "globe", "idle"], "web-search": ["Web search", "search", "idle"],
  "cache-memory": ["Cache memory", "database", "info"],
};
const OUTPUTS = {
  "create-issue": ["Create issue", "issue-opened", "open"], "add-comment": ["Add comment", "comment", "info"],
  "create-pull-request": ["Create pull request", "git-pull-request", "open"], "add-labels": ["Add labels", "tag", "warn"],
  "close-issue": ["Close issue", "issue-closed", "done"],
};
for (const [prefix, blocks] of [["on", TRIGGERS], ["do", TOOLS], ["out", OUTPUTS]]) for (const [id, [, icon, tone]] of Object.entries(blocks)) SIGNS[`${prefix}:${id}`] = [icon, tone];
const MAX_ENTITIES = 2000, MAX_PEOPLE = 64, MAX_FLOWS = 400, MAX_EVENTS = 50;

module.exports = {
  STATES, CHECKS, REVIEWS, BRANCH_STATES, ENGINES, ENGINE_NAMES, AVATARS, AVATAR_FILES, HALL, KINDS, ZONE_OF, zoneOf, ZONES,
  KIND_NAMES, BUILDINGS, DISTRICTS, SIGNS, TRIGGERS, TOOLS, OUTPUTS, MAX_ENTITIES, MAX_PEOPLE, MAX_FLOWS, MAX_EVENTS,
};
