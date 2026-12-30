// Local hints for reconstruction, not a call graph. Never run parsers from the
// target project, resolve imports, read environment values or follow URLs.
import { posix } from "node:path";
import { findSecrets } from "../uas/sanitize.mjs";
import { locations } from "./json.mjs";

const object = x => x && typeof x === "object" && !Array.isArray(x);
const array = x => Array.isArray(x) ? x : [];

// Only carry short identifiers and literal module paths out of a source.
// In particular, exclude URLs, credentials, query strings and interpolations.
function identifier(value, path = false) {
  if (typeof value !== "string" || !value || value.length > 128 || findSecrets(value).length) return;
  if (/[\da-f]{24,}|\w{48,}|\bnpm_\w{20,}|\beyJ[\w-]+\.[\w-]+\./i.test(value)) return;
  const pattern = path ? /^(?:@[\w.-]+\/|node:)?[\w.-]+(?:\/[\w.-]+)*$/ : /^[\w][\w.-]*$/;
  if (pattern.test(value)) return value;
}

function parse(text) {
  try { return JSON.parse(text); } catch { return null; }
}

function packageJson(text, add) {
  const pkg = parse(text);
  if (!object(pkg)) return;
  const at = locations(text, pkg);
  const name = identifier(pkg.name, true);
  if (name) add(at(pkg, "name"), "package", { name });
  for (const type of ["main", "module", "bin"]) {
    const target = identifier(pkg[type], true);
    if (target) add(at(pkg, type), "entrypoint", { type, target });
  }
  if (object(pkg.bin)) {
    for (const [key, value] of Object.entries(pkg.bin)) {
      const target = identifier(value, true);
      if (target) add(at(pkg.bin, key), "entrypoint", { type: "bin", target });
    }
  }
  if (typeof pkg.scripts?.start === "string") {
    // Expose only a simple Node entry file, never the command or arguments.
    const target = identifier(/^node\s+([\w./-]+\.[cm]?[jt]s)(?:\s|$)/.exec(pkg.scripts.start)?.[1], true);
    add(at(pkg.scripts, "start"), "entrypoint", { type: "start", target });
  }
  for (const type of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
    if (!object(pkg[type])) continue;
    for (const name of Object.keys(pkg[type])) {
      if (identifier(name, true)) add(at(pkg[type], name), "dependency", { type, name });
    }
  }
}

function manifest(base, lines, add) {
  if (base === "package.json") return packageJson(lines.join("\n"), add);
  let section;
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    let kind, name;
    if (base === "go.mod") {
      if (/^require\s*\(/.test(line)) section = "require";
      if (line === ")") section = undefined;
      kind = line.startsWith("module ") ? "package" : "dependency";
      name = /^(?:module|require)\s+(\S+)/.exec(line)?.[1]
        ?? (section === "require" ? /^(\S+)\s+v\d/.exec(line)?.[1] : undefined);
    } else if (base === "requirements.txt") {
      name = /^(\w[\w.-]*)(?=\[|[=~><!;]|\s|$)/.exec(line)?.[1];
      kind = "dependency";
    } else if (line.startsWith("[")) {
      section = /^\[([\w.-]+)\]/.exec(line)?.[1];
    } else if (["project", "package", "tool.poetry"].includes(section)) {
      name = /^name\s*=\s*["']([\w.-]+)["']/.exec(line)?.[1];
      kind = "package";
    } else if (["project.scripts", "tool.poetry.scripts", "dependencies", "dev-dependencies", "tool.poetry.dependencies"].includes(section)) {
      name = /^([\w.-]+)\s*=/.exec(line)?.[1];
      kind = section.endsWith(".scripts") ? "entrypoint" : "dependency";
    }
    if (identifier(name, true)) add(i + 1, kind, { name });
  }
}

function attribute(attrs, key) {
  const value = Array.isArray(attrs) ? attrs.find(a => a?.key === key)?.value : attrs?.[key];
  return identifier(value?.stringValue ?? value?.string_value ?? value);
}

// Only these UAS events describe activity useful for architecture. No agent
// ids, tool arguments/results, span names, hosts or raw trace ids are retained.
const uasEvent = /^(?:session\.(?:start|shutdown|format)|subagent\.(?:started|completed|failed)|context\.inference|tool\.execution_(?:start|complete)|mcp\.(?:rpc\.(?:request|response)|tool_call)|firewall\.http_access|safe_output\.execution)$/;

function traces(file, text, lines, add) {
  const spans = [], ids = new Map(), groups = new Map();
  const syntheticFile = /(?:^|[/_.-])synthetic(?:[/_.-]|$)/i.test(file);
  function record(line, facts, parentLine) {
    const key = JSON.stringify(facts);
    const prior = groups.get(key);
    if (prior) prior.count++;
    else groups.set(key, { line, parentLine, count: 1, ...facts });
  }
  function span(s, service, line, synthetic) {
    if (!object(s)) return;
    const trace = s.traceId ?? s.trace_id, id = s.spanId ?? s.span_id;
    if (typeof trace !== "string" || !trace || typeof id !== "string" || !id) return;
    const parent = s.parentSpanId ?? s.parent_span_id;
    const key = JSON.stringify([synthetic, trace, id]);
    const item = {
      line, service: service ?? attribute(s.attributes, "service.name") ?? identifier(s["service.name"] ?? s.serviceName),
      peer: attribute(s.attributes, "peer.service") ?? identifier(s["peer.service"]), synthetic,
      parent: typeof parent === "string" && parent && !/^0+$/.test(parent) ? JSON.stringify([synthetic, trace, parent]) : null,
    };
    spans.push(item);
    ids.set(key, ids.has(key) ? null : item);
  }
  function read(root, at) {
    for (const event of Array.isArray(root) ? root : [root]) {
      if (!object(event)) continue;
      const synthetic = syntheticFile || event.synthetic === true || undefined;
      if (typeof event.type === "string" && uasEvent.test(event.type) && object(event.data)) {
        const { toolName, serverName, mcpServerName } = event.data;
        record(at(event), { format: "uas", event: event.type, synthetic,
          tool: identifier(toolName), server: identifier(serverName ?? mcpServerName) });
      }
      const resources = event.resourceSpans ?? event.resource_spans;
      for (const resource of resources ? array(resources) : [event]) {
        const service = attribute(resource?.resource?.attributes ?? resource?.resource, "service.name");
        const scopes = resource?.scopeSpans ?? resource?.scope_spans ?? resource?.instrumentationLibrarySpans;
        for (const scope of scopes ? array(scopes) : [resource]) {
          for (const s of scope?.spans ? array(scope.spans) : [scope]) span(s, service, at(s), synthetic);
        }
      }
    }
  }
  if (/\.(?:jsonl|ndjson|uas)$/i.test(file)) {
    lines.forEach((line, i) => {
      if (/^\s*[\[{]/.test(line)) read(parse(line), () => i + 1);
    });
  } else {
    const root = parse(text);
    if (root) read(root, locations(text, root));
  }
  for (const { line, service, peer, parent, synthetic } of spans) {
    const source = ids.get(parent);
    const parentService = source?.service;
    record(line, { format: "otel", service, peer, parentService, synthetic,
      unresolvedParent: parent && !parentService ? true : undefined }, source?.line);
  }
  for (const { line, ...facts } of groups.values()) add(line, "trace", facts, "observed", 1);
}

function source(file, lines, add) {
  const ext = posix.extname(file).slice(1);
  const js = /^[cm]?[jt]sx?$/.test(ext);
  if (!js && !/^(?:py|go|rs|java|kt|cs|rb|c|cpp)$/.test(ext)) return;
  let goImports = false, block, entry = false, first;
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    if (block) {
      if (line.includes(block)) block = undefined;
      continue;
    }
    if (!line || line.length > 4096 || /^(?:#|\/\/)/.test(line)) continue;
    if (ext === "py") {
      const doc = /^("""|''')/.exec(line)?.[1];
      if (doc && !line.includes(doc, 3)) block = doc;
    } else if (line.includes("/*") && !line.includes("*/") && !/['"`]/.test(line.split("/*", 1)[0])) {
      block = "*/";
    } else if (js && line.endsWith("`") && !line.slice(0, -1).includes("`")) block = "`";
    if (block || line.startsWith("/*")) continue;
    first ??= i + 1;
    let target;
    if (js) {
      target = /^(?:import|export)\s+(?:[^;'"`]*?\bfrom\s*)?["']([^"']+)["']/.exec(line)?.[1]
        ?? /^(?:(?:const|let|var)\s+[^;=]+=\s*)?(?:require|import)\(\s*["']([^"']+)["']\s*\)/.exec(line)?.[1];
      // Paired literals are useful search terms, not evidence of shared wiring.
      const call = /^(?:(?:const|let|var)\s+\w+\s*=\s*|return\s+)?(?:await\s+)?(fetch|(?:app|router|server)\.(?:get|post|put|patch|delete)|\w+\.(?:publish|subscribe))\(\s*(["'])([^"']+)\2\s*[,)]/.exec(line);
      if (call) {
        const [, operation, , literal] = call;
        const topic = /\.(?:publish|subscribe)$/.test(operation);
        if (topic ? identifier(literal) : literal.startsWith("/") && identifier(literal.slice(1), true))
          add(i + 1, "callsite", { operation, target: literal }, "inferred", 0.8);
      }
    } else if (ext === "go") {
      if (/^import\s*\(/.test(line)) goImports = true;
      if (line.startsWith(")")) goImports = false;
      if (goImports || line.startsWith("import ")) target = /^(?:import\s+)?(?:[\w.]+\s+)?"([^"]+)"/.exec(line)?.[1];
    } else if (ext === "rb") target = /^require(?:_relative)?\s+['"]([^'"]+)['"]/.exec(line)?.[1];
    else if (ext === "rs") target = /^use\s+([\w:]+)/.exec(line)?.[1].replaceAll("::", "/");
    else target = /^(?:from|import|using)\s+(?:static\s+)?([\w.]+)/.exec(line)?.[1];
    if (identifier(target, true)) add(i + 1, "import", { target });
    for (const match of line.matchAll(/\b(?:process\.env\.|(?:os\.environ|process\.env)\[['"]|(?:os\.getenv|os\.environ\.get|System\.getenv|os\.Getenv|env::var)\(["'])([A-Z_][A-Z_0-9]*)\b/g)) {
      if (identifier(match[1])) add(i + 1, "configuration", { key: match[1] });
    }
    const main = /^(?:if\s+__name__\s*==\s*['"]__main__['"]|if\s*\(\s*require\.main\s*===?\s*module\s*\)|(?:func|fn|int|public static void|static void)\s+[Mm]ain\s*\()/.test(line);
    const listen = js && /^(?:app|server|httpServer)\.listen\s*\(/.test(line);
    if (main || listen) {
      entry = true;
      add(i + 1, "entrypoint", { type: main ? "main" : "listen" }, "inferred", 0.85);
    }
  }
  if (!entry && first && /^(?:main|server|app|index|__main__)\./.test(posix.basename(file))) {
    add(first, "entrypoint", { type: "filename" }, "hypothesized", 0.4);
  }
}

function kubernetes(kind, name, line, add) {
  if (!identifier(name) || typeof kind !== "string") return;
  if (!/^(?:Deployment|DaemonSet|StatefulSet|Job|CronJob|Pod|Service|Ingress|PersistentVolumeClaim|ConfigMap)$/.test(kind)) return;
  const infra = /^(?:Service|Ingress|PersistentVolumeClaim|ConfigMap)$/.test(kind);
  add(line, infra ? "infrastructure" : "deployable", { format: "kubernetes", type: kind, name });
}

// Recognize only simple block mappings; no YAML tags, anchors, substitutions
// or arbitrary nested 'name' fields (which commonly occur in secret refs).
function yaml(file, lines, add) {
  const compose = /^(?:docker-)?compose(?:\.[\w.-]+)?\.ya?ml$/i.test(posix.basename(file));
  const workflow = file.startsWith(".github/workflows/");
  const path = [];
  let kind, name, nameLine, service;
  for (const [i, raw] of lines.entries()) {
    if (/^---/.test(raw)) {
      kubernetes(kind, name, nameLine, add);
      path.length = 0;
      kind = name = service = undefined;
    }
    const m = /^( *)([\w.-]+):(?=\s|$)([^#]*)/.exec(raw);
    if (!m) continue;
    const [, indent, key, scalar] = m;
    const value = scalar.trim().replace(/^(['"])(.*)\1$/, "$2");
    while (path.length && path.at(-1).indent >= indent.length) path.pop();
    const parent = path.length === 1 ? path[0].key : null;
    if (compose && parent === "services") {
      service = identifier(key);
      if (service) add(i + 1, "deployable", { format: "docker", type: "compose", name: service });
    } else if (compose && service && path.length === 2 && path[0].key === "services" && key === "image") {
      const [image, tag, extra] = value.split(":", 3);
      if (extra === undefined && identifier(image, true) && (tag === undefined || identifier(tag))) {
        add(i + 1, "infrastructure", { format: "docker", type: "image", name: service, target: value });
      }
    } else if (((compose && path.at(-1)?.key === "environment") || (workflow && path.at(-1)?.key === "env")) && identifier(key)) {
      add(i + 1, "configuration", { format: compose ? "docker" : "ci", key });
    } else if (workflow && parent === "jobs" && identifier(key)) {
      add(i + 1, "infrastructure", { format: "ci", type: "job", name: key });
    } else if (!path.length && key === "kind") {
      kind = value;
    } else if (parent === "metadata" && key === "name") {
      name = value;
      nameLine = i + 1;
    }
    if (!value && path.length < 4) path.push({ indent: indent.length, key });
  }
  kubernetes(kind, name, nameLine, add);
}

/** Returns only source-local evidence; confidence describes the hint, not production use. */
export function extractEvidence(file, text) {
  if (!text || text.includes("\0") || findSecrets(file).length) return [];
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const base = posix.basename(file);
  const isPackage = ["package.json", "pyproject.toml", "Cargo.toml", "requirements.txt", "go.mod"].includes(base);
  const records = [];
  function add(line, kind, facts, status = "declared", confidence = 1) {
    const record = { file, line, kind, status, confidence, format: isPackage ? "package" : "source", ...facts };
    for (const key of Object.keys(record)) if (record[key] === undefined) delete record[key];
    records.push(record);
  }
  if (isPackage) manifest(base, lines, add);
  else if (base.endsWith(".json") && /"apiVersion"\s*:/.test(text)) {
    const doc = parse(text);
    if (object(doc?.metadata)) kubernetes(doc.kind, doc.metadata.name, locations(text, doc)(doc.metadata, "name"), add);
  } else if ((/^\s*[\[{]/.test(text) || /\.(?:jsonl|ndjson|uas)$/i.test(file)) &&
      /"(?:trace_?[iI]d"\s*:|type"\s*:\s*"(?:session|tool|mcp|context|subagent|firewall|safe_output)\.)/.test(text)) {
    traces(file, lines.join("\n"), lines, add);
  } else if (/\.ya?ml$/i.test(base)) yaml(file, lines, add);
  else if (/^(?:Dockerfile|Containerfile)(?:\..*)?$/i.test(base)) {
    const from = lines.findIndex(l => /^\s*FROM\s+\S/i.test(l));
    if (from >= 0) add(from + 1, "deployable", { format: "docker", type: "dockerfile" });
    lines.forEach((l, i) => {
      const command = /^\s*(CMD|ENTRYPOINT)\s+\S/i.exec(l);
      if (command) add(i + 1, "entrypoint", { format: "docker", type: command[1].toLowerCase() });
      const key = /^\s*(?:ENV|ARG)\s+([\w]+)\b/i.exec(l)?.[1];
      if (identifier(key)) add(i + 1, "configuration", { format: "docker", key });
    });
  } else if (/\.tf$/.test(base)) {
    lines.forEach((l, i) => {
      const match = /^\s*resource\s+"([\w-]+)"\s+"([\w-]+)"\s*\{/.exec(l);
      if (match && identifier(match[1]) && identifier(match[2])) {
        add(i + 1, "infrastructure", { format: "iac", type: match[1], name: match[2] });
      }
    });
  } else if (/^\.env(?:\.|$)/.test(base)) {
    lines.forEach((l, i) => {
      const key = /^\s*(?:export\s+)?([A-Z_][A-Z_0-9]*)\s*=/.exec(l)?.[1];
      if (identifier(key)) add(i + 1, "configuration", { key });
    });
  } else source(file, lines, add);
  return records.sort((a, b) => a.line - b.line);
}

/** Keep opposing declarations and unresolved runtime identities for human review. */
export function summarizeEvidence(records) {
  const ambiguities = [], conflicts = [];
  const units = new Map(), images = new Map(), services = new Map();
  function collect(map, key, record) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(record);
  }
  const sources = group => group.map(({ file, line }) => ({ file, line }));
  for (const r of records) {
    if (r.kind === "deployable" && r.name) collect(units, r.name, r);
    if (r.kind === "infrastructure" && r.type === "image") collect(images, `${posix.dirname(r.file)}/${r.name}`, r);
    if (r.kind !== "trace" || r.format !== "otel") continue;
    for (const name of new Set([r.service, r.peer, r.parentService])) if (name) collect(services, name, r);
    if (!r.service) ambiguities.push({ reason: "missing-service", sources: sources([r]) });
    if (r.unresolvedParent) ambiguities.push({ reason: "unresolved-parent", sources: sources([r]) });
  }
  for (const [name, group] of units) {
    if (group.length > 1) ambiguities.push({ reason: "multiple-deployables", name, sources: sources(group) });
  }
  for (const [name, group] of services) {
    if (!units.has(name)) ambiguities.push({ reason: "unmapped-service", name, sources: sources(group) });
  }
  for (const group of images.values()) {
    if (new Set(group.map(r => r.target)).size > 1) {
      conflicts.push({ reason: "different-images", name: group[0].name,
        sources: group.map(({ file, line, target }) => ({ file, line, target })) });
    }
  }
  return { ambiguities, conflicts };
}
