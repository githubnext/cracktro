#!/usr/bin/env node
// Condense Copilot session event logs into the evidence a Cracktro reflection needs.
//
//   node digest.mjs <session-id|session-dir>... [--state-dir DIR] [--no-children] [--cutoff ISO-8601] [--redact] [--json]
//   node digest.mjs --leaks <draft.md> [<session-id|session-dir>...] [--checkout DIR]... [--allow TERM]...
//
// The digest reads GitHub Copilot session state. Leaks mode also works for any other agent host:
// --checkout takes identifying terms from the consuming repository's Git state instead of the logs.
//
// Digest mode follows create_session children recursively and prints, per session: user
// messages, failed tools, non-zero shell exits, warnings from Cracktro commands, skill files
// read, generated script leads, delegations and checkpoints. --redact replaces repository,
// path, branch, people and id terms with placeholders. Leaks mode exits 1 if any remain.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { readSlidesMarkdown } from "../build/slides.js";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const UUID = /\b(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/gi;
const EMAIL = /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g;
const TMP = /(?:\/private)?\/var\/folders\/[^\s/]+\/[^\s/]+\/T|\/tmp(?=\/)/g;
const PATH = /(?:\/[\w.@~+-]+)+\/([\w.@+-]+)/g;
const ISSUE = /https:\/\/github\.com\/githubnext\/cracktro\/issues\/\d+/g;
const SAFE_EMAIL = /^(?:\d+\+)?Copilot@users\.noreply\.github\.com$/i;
const SAFE = new Set(["githubnext", "cracktro", "githubnext/cracktro", "main", "github", "copilot"]);
// A command that runs one of the skill's scripts, not one that only reads its docs.
const CRACKTRO_COMMAND = /\bnode\s+(?:--\S+\s+)*\S*(?:cracktro\S*|scaffold|serve|story\/\w+|verify\/\w+|build\/cli|refresh\/\w+|tts\/\w+)\.mjs\b/;
const WARNING = /^\s*(?:warning|error|note|\w*Error)\b|\bERR_[A-Z_]+|\bENOENT\b/i;
const GENERIC_SLIDES = new Set(["title", "intro", "agenda", "summary", "finale", "outro", "closing", "next-step", "questions"]);

const clip = (text, max) => {
  const value = String(text ?? "").replace(/\s+/g, " ").trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
};

export function stateDir(override) {
  return override ?? join(process.env.COPILOT_HOME ?? join(homedir(), ".copilot"), "session-state");
}

export function readEvents(dir) {
  const file = join(dir, "events.jsonl");
  if (!existsSync(file)) return null;
  const events = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try { events.push(JSON.parse(line)); } catch { /* skip a partially written line */ }
  }
  return events;
}

export function resultText(data) {
  const content = data?.result?.content ?? data?.result?.detailedContent ?? data?.error?.message ?? "";
  return typeof content === "string" ? content : JSON.stringify(content);
}

export function childSessionId(text) {
  return text.match(/(?:\b(?:session_id|id)\b:?\s*"?|sessions\/)([0-9a-f-]{36}|[0-9a-f]{32})\b/i)?.[1] ?? null;
}

function argSummary(args) {
  if (typeof args !== "object" || args === null) return clip(args, 200);
  const key = args.command ?? args.path ?? args.url ?? args.pattern ?? args.query ?? args.prompt
    ?? args.kickoff?.prompt ?? args.actionName ?? args.description;
  return clip(key ?? JSON.stringify(args), 200);
}

// Index calls, not scripts: only inspecting the original request can establish intent or reuse.
const SCRIPT_FILE = /\.(?:[cm]?[jt]s|py|sh|bash|rb|ps1|awk|jq)$/i;
function scriptForm(tool, args) {
  if (tool === "run_rig") return "Rig launch";
  if (tool === "create" || tool === "edit") return SCRIPT_FILE.test(args?.path) ? "file edit" : null;
  if (tool === "apply_patch") {
    const patch = typeof args === "string" ? args : args?.input ?? args?.patch;
    if (typeof patch !== "string") return null;
    for (const match of patch.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)) {
      if (SCRIPT_FILE.test(match[1].trim())) return "file edit";
    }
    return null;
  }
  const command = args?.command;
  if (tool !== "bash" || typeof command !== "string") return null;
  if (/\bnode\s+(?:--import(?:=|\s+)[^\s|;&]+\s+)*["']?(?:[^\s"'|;&]*\/rig|\$\{?rig\}?)\/run\.ts["']?(?=\s|$|[<>&;|])/i.test(command)) return "Rig launch";
  for (const match of command.matchAll(/(?:>>?|\btee\s+(?:-a\s+)?)\s*["']?([^\s"'<>;|&]+)/g)) {
    if (SCRIPT_FILE.test(match[1])) return "file edit";
  }
  if (/\b(?:python[23]?|node|ruby|bash|sh|perl)\b[^;\n|&]*<</.test(command)) return "heredoc";
  if (/\b(?:python[23]?|node|ruby|bash|sh|perl)\s+(?:--[\w=-]+\s+)*(?:-[cep]|--eval|--print)(?:\s|=)/.test(command)) return "inline";
  if (/\|\s*(?:jq|awk|sed|python[23]?|node|perl)\b/.test(command)) return "pipeline";
  return null;
}

export function digest(events, { id } = {}) {
  const starts = new Map();
  const out = {
    id, meta: {}, counts: { tools: {}, turns: 0, compactions: 0 },
    userMessages: [], failedTools: [], shellFailures: [], warnings: [], skillFiles: [], scriptCandidates: [],
    skillVersions: [], subagents: [], children: [], taskComplete: [], issues: [], branches: [],
  };
  const warnings = new Map();
  const issues = new Set();
  const branches = new Set();
  const files = new Set();
  const versions = new Set();
  const agents = new Map();
  const agent = key => {
    if (!agents.has(key)) agents.set(key, {});
    return agents.get(key);
  };
  for (const event of events) {
    const data = event.data ?? {};
    switch (event.type) {
      case "session.start":
        out.meta = {
          started: data.startTime, copilotVersion: data.copilotVersion, model: data.selectedModel,
          repository: data.context?.repository, branch: data.context?.branch, cwd: data.context?.cwd,
        };
        break;
      case "assistant.turn_start": out.counts.turns++; break;
      case "session.compaction_complete": out.counts.compactions++; break;
      case "user.message": {
        const text = String(data.content ?? "").trim();
        if (text && !text.startsWith("<")) out.userMessages.push({ at: event.timestamp, text: clip(text, 600) });
        break;
      }
      case "session.task_complete":
        if (data.summary) out.taskComplete.push(clip(data.summary, 600));
        break;
      case "assistant.fusion_phase_completed":
        (out.fusionPhases ??= []).push({
          at: event.timestamp, phaseKind: clip(data.phaseKind, 100), role: clip(data.role, 100),
          verdict: data.verdict == null ? null : clip(data.verdict, 200), content: clip(data.content, 600),
        });
        break;
      case "subagent.completed":
        Object.assign(agent(data.toolCallId), {
          name: data.agentDisplayName ?? data.agentName, toolCalls: data.totalToolCalls, durationMs: data.durationMs,
        });
        break;
      case "tool.execution_start": {
        starts.set(data.toolCallId, data);
        out.counts.tools[data.toolName] = (out.counts.tools[data.toolName] ?? 0) + 1;
        const form = scriptForm(data.toolName, data.arguments);
        if (form) out.scriptCandidates.push({ form, at: event.timestamp, toolCallId: data.toolCallId });
        const path = data.arguments?.path;
        if (data.toolName === "view" && typeof path === "string") {
          const match = path.match(/skills\/(cracktro[\w-]*\/.+)$/);
          if (match) files.add(match[1]);
        }
        break;
      }
      case "tool.execution_complete": {
        const start = starts.get(data.toolCallId) ?? {};
        const name = start.toolName ?? "unknown";
        const text = resultText(data);
        for (const match of text.matchAll(/github-ref:\s*refs\/tags\/(v\d[\w.-]*)|\brelease:\s*(v\d[\w.-]*)/g)) {
          versions.add(match[1] ?? match[2]);
        }
        const where = { at: event.timestamp, toolCallId: data.toolCallId };
        if (data.success === false) {
          out.failedTools.push({ ...where, tool: name, args: argSummary(start.arguments), error: clip(data.error?.message ?? text, 400) });
        } else if (data.shellExecution && data.shellExecution.exitCode !== 0) {
          out.shellFailures.push({
            ...where, command: argSummary(start.arguments), exitCode: data.shellExecution.exitCode,
            output: clip(text.slice(-800), 400),
          });
        }
        const command = start.arguments?.command;
        if (typeof command === "string" && CRACKTRO_COMMAND.test(command)) {
          // Help/version probes often share a command with docs about stale ranks.
          const runsCheck = command.split(/[;&|\n]/).some(part =>
            CRACKTRO_COMMAND.test(part) && !/\s--(?:help|version)\b/.test(part));
          for (const line of text.split("\n")) {
            if (!WARNING.test(line) && !(runsCheck && /\bstale\b/i.test(line))) continue;
            const key = clip(line.replace(PATH, "…/$1"), 200);
            warnings.set(key, (warnings.get(key) ?? 0) + 1);
          }
        }
        for (const match of `${typeof command === "string" ? command : ""}\n${text}`.matchAll(ISSUE)) {
          if (/^(bash|create_issue)$/.test(name) && (/issue create/.test(command ?? "") || name === "create_issue")) issues.add(match[0]);
        }
        if (name === "rename_branch") branches.add(text.match(/renamed to "([^"]+)"/)?.[1] ?? start.arguments?.name);
        if (typeof command === "string") for (const match of command.matchAll(/\bgit\s+(?:-C\s+\S+\s+)?(?:checkout\s+-[bB]|switch\s+-[cC]|branch\s+-[mM])\s+([\w.][\w./-]*)/g)) branches.add(match[1]);
        if (/^(create_session|open_pr_session|open_issue_session|fork_session)$/.test(name)) {
          out.children.push({ id: childSessionId(text), tool: name, name: start.arguments?.name, kickoff: argSummary(start.arguments) });
        }
        if (name === "task") {
          const item = agent(data.toolCallId);
          item.name ??= start.arguments?.name;
          item.prompt = clip(start.arguments?.prompt, 600);
        }
        break;
      }
    }
  }
  out.warnings = [...warnings].sort((a, b) => b[1] - a[1]).slice(0, 60)
    .map(([line, count]) => count > 1 ? `×${count} ${line}` : line);
  out.issues = [...issues];
  out.branches = [...branches].filter(Boolean);
  out.skillFiles = [...files].sort();
  out.skillVersions = [...versions].sort();
  out.subagents = [...agents.values()];
  if (out.fusionPhases) out.fusionPhases.sort((a, b) => {
    const time = phase => Number.isFinite(Date.parse(phase.at)) ? Date.parse(phase.at) : Infinity;
    return time(a) - time(b);
  });
  return out;
}

export function isoTime(value) {
  if (typeof value !== "string") return NaN;
  const match = /^(\d{4})(?:-(\d{2})-(\d{2})|(\d{2})(\d{2}))T(\d{2})(?:(?::(\d{2})(?::(\d{2}))?)|(\d{2})(\d{2})?)?(?:[.,](\d+))?(?:Z|([+-])(\d{2})(?::?(\d{2}))?)$/i.exec(value);
  if (!match) return NaN;
  const [, year, extendedMonth, extendedDay, basicMonth, basicDay, hour, extendedMinute, extendedSecond,
    basicMinute, basicSecond, fraction, sign, offsetHour = "0", offsetMinute = "0"] = match;
  const month = extendedMonth ?? basicMonth;
  const day = extendedDay ?? basicDay;
  const minute = extendedMinute ?? basicMinute ?? "0";
  const second = extendedSecond ?? basicSecond ?? "0";
  if (+month < 1 || +month > 12 || +day < 1 || +day > new Date(Date.UTC(2000 + (+year % 400), +month, 0)).getUTCDate()
    || +hour > 23 || +minute > 59 || +second > 59 || +offsetHour > 23 || +offsetMinute > 59) return NaN;
  const date = new Date(0);
  date.setUTCFullYear(+year, +month - 1, +day);
  date.setUTCHours(+hour, +minute, +second, 0);
  const fractionUnit = extendedSecond !== undefined || basicSecond !== undefined ? 1000
    : extendedMinute !== undefined || basicMinute !== undefined ? 60000 : 3600000;
  const offset = (+offsetHour * 60 + +offsetMinute) * 60000 * (sign === "-" ? -1 : 1);
  return date.getTime() + (fraction ? Number(`0.${fraction}`) * fractionUnit : 0) - offset;
}

function resolveSession(target, root) {
  const dir = existsSync(join(target, "events.jsonl")) ? resolve(target) : join(root, target);
  return { id: basename(dir), dir };
}

export function collect(targets, { root = stateDir(), children = true, cutoff } = {}) {
  const boundary = cutoff === undefined ? undefined : isoTime(cutoff);
  if (boundary !== undefined && !Number.isFinite(boundary)) throw new RangeError("invalid --cutoff: expected an ISO-8601 timestamp with timezone");
  const seen = new Set();
  const sessions = [];
  const queue = targets.map(target => ({ ...resolveSession(target, root), parent: null }));
  while (queue.length) {
    const { id, dir, parent } = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    const events = readEvents(dir);
    if (!events) {
      sessions.push({ id, parent, missing: true });
      continue;
    }
    const dated = boundary === undefined ? events : events.filter(event => isoTime(event.timestamp) <= boundary);
    const summary = { ...digest(dated, { id }), parent };
    const checkpoints = join(dir, "checkpoints", "index.md");
    const titles = existsSync(checkpoints)
      ? [...readFileSync(checkpoints, "utf8").matchAll(/^\|\s*\d+\s*\|\s*([^|]+?)\s*\|/gm)].map(match => match[1])
      : [];
    summary.checkpoints = boundary === undefined ? titles : [];
    if (boundary !== undefined) {
      summary.cutoff = cutoff;
      summary.undated = { events: events.filter(event => !Number.isFinite(isoTime(event.timestamp))).length, checkpoints: titles.length };
    }
    summary.events = dated;
    sessions.push(summary);
    if (children) for (const child of summary.children) if (child.id) queue.push({ id: child.id, dir: join(root, child.id), parent: id });
  }
  return sessions;
}

// Terms that identify the consuming repository, its people or this machine.
export function sensitiveTerms(sessions, allow = []) {
  const allowed = new Set([...SAFE, ...allow.map(term => term.toLowerCase())]);
  const terms = new Map();
  const add = (term, placeholder) => {
    const value = String(term ?? "").trim();
    if (value.length < 3 || allowed.has(value.toLowerCase()) || terms.has(value)) return;
    terms.set(value, placeholder);
  };
  add(homedir(), "~");
  for (const session of sessions) {
    if (!session.events) continue;
    const { repository, branch, cwd } = session.meta;
    add(cwd, "<checkout>");
    if (repository) {
      add(repository, "<owner>/<repo>");
      const [owner, repo] = repository.split("/");
      add(owner, "<owner>");
      add(repo, "<repo>");
    }
    for (const name of [branch, ...session.branches]) add(name, "<branch>");
    if (session.meta.cwd) add(basename(session.meta.cwd), "<checkout>");
    for (const event of session.events) {
      const text = JSON.stringify(event.data ?? {});
      for (const match of text.matchAll(/user\.name=\\?"?([^"\\]+?)\\?"?\s+-c/g)) add(match[1], "<person>");
      for (const match of text.matchAll(EMAIL)) if (!SAFE_EMAIL.test(match[0])) add(match[0], "<email>");
      for (const match of text.matchAll(/\{#([a-z0-9][\w-]*)\}|producer-([a-z0-9][\w-]*)\.md|\bdeck\/([a-z0-9][\w-]*)\.js/g)) {
        const slide = match.slice(1).find(Boolean);
        if (!GENERIC_SLIDES.has(slide)) add(slide, "<slide>");
      }
    }
  }
  return [...terms].sort((a, b) => b[0].length - a[0].length).map(([term, placeholder]) => ({ term, placeholder }));
}

// Terms from a consuming checkout: path, remote owner/repo, branches, Git identity and slide ids.
export function checkoutTerms(dir) {
  const git = (...args) => {
    const run = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
    return run.status === 0 ? run.stdout.trim() : "";
  };
  const root = git("rev-parse", "--show-toplevel") || resolve(dir);
  const remote = git("remote", "get-url", "origin").match(/[:/]([^/:]+)\/([^/]+?)(?:\.git)?$/);
  const meta = { cwd: root, repository: remote ? `${remote[1]}/${remote[2]}` : undefined, branch: git("branch", "--show-current") };
  const branches = git("for-each-ref", "--format=%(refname:short)", "refs/heads").split("\n").filter(Boolean);
  const name = git("config", "user.name");
  const email = git("config", "user.email");
  const slides = [];
  const layout = join(root, ".github", "cracktro.md");
  if (existsSync(layout)) {
    const file = readFileSync(layout, "utf8").match(/^slides:\s*(\S+)/m)?.[1];
    if (file && existsSync(join(root, file))) slides.push(readSlidesMarkdown(join(root, file)));
  }
  const text = [name && `-c user.name="${name}" -c`, email, ...slides].filter(Boolean).join(" ");
  return { meta, branches, events: [{ data: { text } }] };
}

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const termPattern = term => new RegExp(/^\w/.test(term) && /\w$/.test(term) ? `\\b${escape(term)}\\b` : escape(term), "gi");

export function redact(text, terms) {
  let value = String(text);
  for (const { term, placeholder } of terms) value = value.replace(termPattern(term), placeholder);
  return value.replace(TMP, "$TMPDIR").replace(UUID, "<id>");
}

export function findLeaks(text, terms) {
  const leaks = [];
  for (const { term, placeholder } of terms) if (termPattern(term).test(text)) leaks.push(`${placeholder}: ${term}`);
  for (const match of text.matchAll(UUID)) leaks.push(`<id>: ${match[0]}`);
  for (const match of text.matchAll(EMAIL)) {
    if (!SAFE_EMAIL.test(match[0]) && !leaks.some(leak => leak.endsWith(match[0]))) leaks.push(`<email>: ${match[0]}`);
  }
  for (const match of text.matchAll(/(?:\/Users|\/home)\/[^\s/`'")]+|~\/\.(?:copilot|claude|codex|pi)\/\S+|copilot-worktrees\/\S+|\/var\/folders\/\S+/g)) leaks.push(`<path>: ${match[0]}`);
  return [...new Set(leaks)];
}

function list(title, items, format = item => item) {
  if (!items.length) return [];
  return [`### ${title} (${items.length})`, "", ...items.map(item => `- ${format(item)}`), ""];
}

export function render(sessions) {
  const lines = ["# Session digest", ""];
  const label = new Map(sessions.map((session, index) => [session.id, `S${index + 1}`]));
  for (const session of sessions) {
    const parent = session.parent ? ` (child of ${label.get(session.parent)})` : "";
    lines.push(`## ${label.get(session.id)} ${session.id}${parent}`, "");
    if (session.missing) {
      lines.push("Not available in the local session state. On remote hosts, pass the local session-state folder ID or directory instead of the app ID. Otherwise inspect it with get_session or session_store_sql.", "");
      continue;
    }
    const { counts } = session;
    const parentMeta = sessions.find(item => item.id === session.parent)?.meta ?? {};
    const meta = { ...session.meta, repository: session.meta.repository ?? parentMeta.repository };
    const tools = Object.entries(counts.tools).sort((a, b) => b[1] - a[1]).map(([name, n]) => `${name} ${n}`).join(", ");
    const scripts = Object.entries(Object.groupBy(session.scriptCandidates ?? [], item => item.form));
    lines.push(
      `- Started ${meta.started ?? "?"} · Copilot ${meta.copilotVersion ?? "?"} · model ${meta.model ?? "?"}`,
      `- Repository ${meta.repository ?? "?"} · branch ${meta.branch ?? "?"}`,
      `- Skill and layout versions seen (verify source): ${session.skillVersions.join(", ") || "none"}`,
      `- Turns ${counts.turns} · compactions ${counts.compactions} · tools: ${tools || "none"}`,
      ...(session.cutoff ? [
        `- Evidence cut-off (inclusive): ${session.cutoff}`,
        `- Undated material excluded: ${session.undated.events} event(s), ${session.undated.checkpoints} checkpoint(s)`,
      ] : []),
      "",
      ...list("Cracktro issues this session filed", session.issues),
      ...list("Checkpoints", session.checkpoints),
      ...list("User messages", session.userMessages, item => `[${item.at}] ${item.text}`),
      ...list("Failed tool calls", session.failedTools, item => `[${item.at} ${item.toolCallId}] ${item.tool} \`${item.args}\` → ${item.error}`),
      ...list("Non-zero shell exits", session.shellFailures, item => `[${item.at} ${item.toolCallId}] exit ${item.exitCode} \`${item.command}\` → ${item.output}`),
      ...list("Warnings from Cracktro commands", session.warnings),
      ...list("Generated script candidates by form", scripts, ([form, calls]) =>
        `${form}: ${calls.length} call(s); sample ids: ${calls.slice(0, 3).map(call => call.toolCallId).join(", ")}`),
      ...list("Cracktro skill files read", session.skillFiles),
      ...list("Child sessions", session.children, item => `${item.name ?? item.tool} ${item.id ?? "(id unknown)"}: ${clip(item.kickoff, 200)}`),
      ...list("Subagents", session.subagents, item => `${item.name ?? "?"} (${item.toolCalls ?? "?"} tools, ${Math.round((item.durationMs ?? 0) / 1000)}s): ${clip(item.prompt, 300)}`),
      ...list("Fusion phase summaries", session.fusionPhases ?? [], item =>
        `[${item.at ?? "undated"}] ${item.phaseKind || "?"} · ${item.role || "?"}${item.verdict == null ? "" : ` · verdict: ${item.verdict}`}: ${item.content}`),
      ...list("Task complete summaries", session.taskComplete),
    );
  }
  return lines.join("\n");
}

const USAGE = `Usage:
  node digest.mjs <session-id|session-dir>... [--state-dir DIR] [--no-children] [--cutoff ISO-8601] [--redact] [--json]
  node digest.mjs --leaks <draft.md> [<session-id|session-dir>...] [--checkout DIR]... [--state-dir DIR] [--allow TERM]... [--cutoff ISO-8601]`;

export function main(argv = process.argv.slice(2), { stdout = process.stdout, stderr = process.stderr } = {}) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv, allowPositionals: true, options: {
        "state-dir": { type: "string" }, "no-children": { type: "boolean" }, redact: { type: "boolean" },
        json: { type: "boolean" }, leaks: { type: "string" }, allow: { type: "string", multiple: true },
        checkout: { type: "string", multiple: true }, cutoff: { type: "string" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    stderr.write(`error: ${error.message}\n${USAGE}\n`);
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    stdout.write(`${USAGE}\n`);
    return 0;
  }
  const checkouts = (values.checkout ?? []).map(checkoutTerms);
  if (!positionals.length && !(values.leaks && checkouts.length)) {
    stderr.write(`error: name at least one session${values.leaks ? " or --checkout" : ""}\n${USAGE}\n`);
    return 2;
  }
  const options = { root: stateDir(values["state-dir"]), children: !values["no-children"] };
  let sessions;
  try {
    sessions = collect(positionals, { ...options, cutoff: values.cutoff });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    stderr.write(`error: ${error.message}\n`);
    return 2;
  }
  const allSessions = values.cutoff === undefined ? sessions : collect(positionals, options);
  const terms = sensitiveTerms([...allSessions, ...checkouts], values.allow ?? []);
  if (values.leaks) {
    const leaks = findLeaks(readFileSync(values.leaks, "utf8"), terms);
    if (!leaks.length) {
      stdout.write(`no leaks found (${terms.length} identifying terms checked)\n`);
      return 0;
    }
    stderr.write(`${leaks.length} identifying term(s) remain:\n${leaks.map(leak => `- ${leak}`).join("\n")}\n`);
    return 1;
  }
  for (const session of sessions) delete session.events;
  let text = values.json ? JSON.stringify(sessions, null, 2) : render(sessions);
  if (values.redact) text = redact(text, terms);
  stdout.write(`${text}\n`);
  return 0;
}

// Compare real paths: macOS $TMPDIR and many installs reach this file through a symlink.
const real = path => { try { return realpathSync(path); } catch { return resolve(path); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exitCode = main();
