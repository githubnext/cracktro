import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { tokenizeJS } from "../build/lint.js";
import { isMain } from "../is-main.mjs";

const usage = "Usage: node engine/upgrade-graph.mjs [--dry-run | --write] [--json] DECK_DIR|SLIDE.js ...";
const owners = ["experience", "loop", "graph", "ambient", "ambientInputs"];
const hooks = ["enter", "tick", "remaining", "still", "leave"];
const graphKeys = new Set(["version", "signals", "subgraphs", "sim", "shader", "scene3D", "diagram", "viz", "sketch", "ambient", "soundtrack", "render",
  "inputs", "operators", "root", "slides", "transitions", "tracks", "cycleMs", "stillMs", "stepMs", "context", "content"]);

// Keep source offsets (including gaps for comments). A delimiter group counts as
// one token when splitting object members, arguments and top-level returns.
function groupTokens(source) {
  const pairs = new Map([["(", ")"], ["[", "]"], ["{", "}"]]);
  const stack = [{ items: [] }];
  for (const token of tokenizeJS(source)) {
    token.end = token.offset + token.text.length;
    if ([")", "]", "}"].includes(token.text)) {
      const group = stack.pop();
      if (pairs.get(group.text) !== token.text) throw new Error("Unmatched delimiter");
      group.end = token.end;
    } else {
      stack.at(-1).items.push(token);
      if (pairs.has(token.text)) {
        token.items = [];
        stack.push(token);
      }
    }
  }
  if (stack.length !== 1) throw new Error("Unclosed delimiter");
  return stack[0].items;
}

function split(group) {
  const parts = [];
  let part = [];
  for (const token of group.items) {
    if (token.text === ",") {
      parts.push(part);
      part = [];
    } else part.push(token);
  }
  if (part.length) parts.push(part);
  return parts;
}

function single(nodes, type) {
  return nodes.length === 1 && (!type || nodes[0].text === type) ? nodes[0] : undefined;
}

function properties(group) {
  return split(group).map(nodes => {
    const [token, next] = nodes[0]?.text === "async" && nodes[2]?.text === "(" ? nodes.slice(1) : nodes;
    const key = token?.string && !token.text.includes("\\") ? token.value : token?.text;
    const colon = next?.text === ":";
    const method = next?.text === "(" && nodes.at(-1)?.text === "{";
    const known = (colon || method || !next) && (token?.string || /^[\w$]+$/.test(key));
    return { token: nodes[0], nodes, key: known ? key : undefined, value: colon ? nodes.slice(2) : nodes, method };
  });
}

function checkKeys(fields, where) {
  const keys = new Set();
  for (const { key } of fields) {
    if (!key || key === "__proto__") throw new Error(`Computed key, spread or unsupported member in ${where}`);
    if (keys.has(key)) throw new Error(`Duplicate ${where}.${key}`);
    keys.add(key);
  }
}

function call(nodes, api, method) {
  if (nodes[0]?.text === "window" && nodes[1]?.text === ".") nodes = nodes.slice(2);
  return nodes.length === 4 && nodes[0].text === api && nodes[1].text === "." &&
    nodes[2].text === method && nodes[3].text === "(" ? nodes[3] : undefined;
}

function returns(factory) {
  const body = factory.value.at(-1);
  if (body.text !== "{" || !(factory.method || factory.value.at(-2)?.text === "=>" ||
      factory.value[0].text === "function")) {
    const arrow = factory.value.findIndex(t => t.text === "=>");
    return [factory.value.slice(arrow + 1)];
  }
  const expressions = [];
  for (const [i, node] of body.items.entries()) {
    if (node.text !== "return") continue;
    const end = body.items.findIndex((t, j) => j > i && t.text === ";");
    const value = body.items.slice(i + 1, end < 0 ? undefined : end);
    expressions.push(value[0]?.line === node.line ? value : []);
  }
  return expressions;
}

function replace(source, edits) {
  for (const { offset, end, text } of edits.sort((a, b) => b.offset - a.offset)) {
    source = source.slice(0, offset) + text + source.slice(end);
  }
  return source;
}

function joinFragments(parts) {
  let content = "", separator = "";
  for (const part of parts) {
    if (tokenizeJS(part).length) {
      content += separator + part;
      separator = ", ";
    } else if (part.trim()) content += part;
  }
  return content;
}

function comments(source) {
  let start = 0;
  const result = [];
  for (const token of [...tokenizeJS(source), { offset: source.length, text: "" }]) {
    const gap = source.slice(start, token.offset);
    result.push(...gap.match(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g) ?? []);
    start = token.end ?? token.offset + token.text.length;
  }
  return JSON.stringify(result.sort());
}

/** Migrate literal slide owners only. Never import, instantiate or run a deck. */
export function upgradeGraph(source) {
  const edits = [], manual = [], changes = [];
  const adapters = new Map();
  const report = (token, reason) => manual.push({ line: token?.line ?? 1, reason });
  const raw = nodes => source.slice(nodes[0].offset, nodes.at(-1).end);
  const rename = (field, key) => key + source.slice(field.token.end, field.nodes.at(-1).end);
  const trivia = (start, end) => {
    const gap = source.slice(start, end);
    return gap.trim() ? gap : "";
  };
  // Removing a wrapper must not remove comments beside the key, colon or braces.
  function unwrap(field, group, body) {
    return trivia(field.token.end, field.nodes[1].offset) + trivia(field.nodes[1].end, group.offset) + body;
  }

  function nativeOperators(field) {
    const group = single(field.value, "{");
    if (!group) throw new Error("Inspect dynamic operators for op: 'Loop' → 'Host'");
    const operators = properties(group);
    checkKeys(operators, "operators");
    const updates = [];
    for (const operator of operators) {
      const node = single(operator.value, "{");
      if (!node) throw new Error(`Inspect operator ${operator.key} for op: 'Loop' → 'Host'`);
      const fields = properties(node);
      checkKeys(fields, "operator");
      const op = single(fields.find(f => f.key === "op")?.value ?? []);
      if (!op?.string || op.dynamic || op.text.includes("\\")) throw new Error(`Dynamic op on ${operator.key}`);
      if (op.value === "Loop") updates.push({ ...op, text: `${op.text[0]}Host${op.text[0]}` });
    }
    return replace(raw(field.nodes), updates.map(edit => ({
      ...edit, offset: edit.offset - field.token.offset, end: edit.end - field.token.offset,
    })));
  }

  function graph(fields, extra) {
    const signals = [], keys = new Set(), signalKeys = new Set();
    let duration, legacy = false, wrapper;
    function add(key, text) {
      if (keys.has(key)) throw new Error(`Duplicate graph.${key}`);
      keys.add(key);
      return text;
    }
    function expand(field) {
      const { key, value } = field;
      const group = single(value, "{");
      if (["experience", "loop", "graph"].includes(key)) {
        if (key === "loop" && single(value)?.value === "legacy") {
          if (!fields.includes(field)) throw new Error("Review nested legacy timing without discarding other settings");
          legacy = true;
          return "";
        }
        if (key !== "experience" && /^\d+(?:\.\d+)?$/.test(raw(value))) {
          if (duration) throw new Error("Multiple graph durations");
          duration = unwrap(field, value[0], raw(value));
          return "";
        }
        if (!group) throw new Error(`Dynamic ${key}: inline its declaration and review graph ownership`);
        const children = properties(group);
        checkKeys(children, key);
        if (key === "loop" && !children.some(f => ["cycleMs", "graph"].includes(f.key) ||
            ["bindings", "cues"].includes(f.key) && single(f.value, "{")?.items.length))
          throw new Error("Review clock-only loop: declare the narrative source explicitly");
        if (children.some(f => f.key === "loop") && children.some(f => f.key === "graph"))
          throw new Error("Ambiguous nested graph and loop declarations");
        const direct = fields.length === 1 && fields[0] === field && !extra.length &&
          children.every(child => !["experience", "loop", "graph", "cues", "bindings"].includes(child.key));
        if (direct) wrapper = field;
        const inside = rebuild(group, children, children.map(expand), direct);
        return direct ? inside : unwrap(field, group, inside);
      }
      if (["cues", "bindings"].includes(key) || (key === "signals" && !wrapper && group)) {
        if (!group) {
          throw new Error(`Dynamic ${key}: convert to graph.signals manually`);
        }
        const entries = properties(group);
        checkKeys(entries, key);
        const entriesText = entries.map(entry => {
          const name = key === "bindings" ? entry.key.slice(2) : entry.key;
          if ((key === "bindings" && !entry.key.startsWith("--")) || !/^[a-zA-Z_][\w-]*$/.test(name) || name === "__proto__")
            throw new Error(`Unsupported ${key} name ${entry.key}`);
          if (signalKeys.has(name)) throw new Error(`Duplicate signal ${name}`);
          signalKeys.add(name);
          return key === "bindings" ? rename(entry, `${entry.token.text[0]}${name}${entry.token.text[0]}`) : raw(entry.nodes);
        });
        signals.push(unwrap(field, group, rebuild(group, entries, entriesText)));
        return "";
      }
      if (key === "ambientInputs") {
        if (/\bthis\b/.test(raw(value)) || field.token.text === "async")
          throw new Error("Review ambientInputs receiver before moving to graph.inputs");
        return add("inputs", value === field.nodes && !field.method ? "inputs: ambientInputs" : rename(field, "inputs"));
      }
      if (key === "operators") return add(key, nativeOperators(field));
      if (key === "version") {
        if (!["1", "2"].includes(single(value)?.text)) throw new Error("Unknown graph version");
        return add(key, raw(field.nodes).replace(/1$/, "2"));
      }
      if (graphKeys.has(key)) return add(key, raw(field.nodes));
      throw new Error(`Unsupported graph field ${key}`);
    }
    const output = fields.map(expand);
    if (wrapper) {
      const prefix = wrapper.key === "graph" ? wrapper.token.text : "graph";
      return `${prefix}${source.slice(wrapper.token.end, wrapper.value[0].offset)}{${output[0]}}`;
    }
    if (legacy && (fields.length !== 1 || extra.length)) throw new Error("Review legacy fallback with other graph settings");
    if (legacy) return "";
    if (duration && fields.length === 1 && !extra.length && !single(fields[0].value, "{"))
      return fields[0].key === "graph" ? raw(fields[0].nodes) : rename(fields[0], "graph");
    if (duration) {
      if (signalKeys.has("progress")) throw new Error("Duplicate signal progress");
      signals.unshift(`progress: ${duration}`);
    }
    for (const { key, text } of extra) output.push(add(key, text));
    if (signals.length) output.push(add("signals", `signals: {${joinFragments(signals)}}`));
    return `graph: { ${joinFragments(output)} }`;
  }

  function rebuild(group, fields, texts, trailing = false) {
    let start = group.offset + 1, result = "", count = 0;
    const commas = group.items.filter(t => t.text === ",");
    fields.forEach((field, index) => {
      const end = field.nodes.at(-1).end;
      const tail = commas[index]?.offset ?? group.end - 1;
      if (texts[index] && tokenizeJS(texts[index]).length) {
        if (count++) result += ",";
        result += source.slice(start, field.token.offset) + texts[index] + source.slice(end, tail);
      } else result += trivia(start, field.token.offset) + texts[index] + trivia(end, tail);
      start = commas[index]?.end ?? tail;
    });
    if (trailing && count && group.items.at(-1)?.text === ",") result += ",";
    return result + source.slice(start, group.end - 1);
  }

  function visit(nodes) {
    for (const [i, token] of nodes.entries()) {
      if (token.items) visit(token.items);
      if (token.text === "slide" && nodes[i + 1]?.text === "(" && nodes[i - 2]?.text !== "CracktroDeck" &&
          single(split(nodes[i + 1])[0] ?? [], "{"))
        report(token, "Unrecognized slide registration: review animation declarations manually");
      if (!["CracktroDeck", "CracktroSim"].includes(token.text) || nodes[i + 1]?.text !== "." || nodes[i + 3]?.text !== "(" ||
          (nodes[i - 1]?.text === "." && nodes[i - 2]?.text !== "window")) continue;
      const method = nodes[i + 2].text;
      if (token.text === "CracktroSim") {
        if (method === "attach") adapters.set(nodes[i + 3], "CracktroSim.attach");
        continue;
      }
      if (["shader", "scene3D"].includes(method)) adapters.set(nodes[i + 3], `CracktroDeck.${method}`);
      if (!["slide", "create", "load"].includes(method)) continue;
      const config = single(split(nodes[i + 3])[0] ?? [], "{");
      if (!config) {
        report(token, `Dynamic ${method} configuration: review graph ownership`);
        continue;
      }
      inspect(config, method);
    }
  }

  function upgradeDefault(field, fields) {
    try {
      checkKeys(fields, "config");
      if (fields.some(f => f.key === "graphFor")) throw new Error("Both loopFor and graphFor supplied");
      if (field.token.text === "async" || (!field.method && !field.value.some(t => t.text === "=>")))
        throw new Error("Dynamic loopFor");
      const values = returns(field);
      if (values.length !== 1 || values[0].length !== 1 ||
          !/^(?:\d+|undefined)$/.test(values[0][0].text)) throw new Error("Review the returned loopFor timing");
      const body = field.value.at(-1);
      if (body.text === "{" && body.items[0]?.text !== "return") throw new Error("Review conditional loopFor");
      edits.push({ offset: field.token.offset, end: field.token.end, text: "graphFor", line: field.token.line, fields: ["loopFor"] });
      report(field.token, "Check graphFor excludes file: and other intentionally graph-free slides");
    } catch (error) {
      report(field.token, `${error.message}; migrate loopFor to graphFor and exclude legacy fallbacks`);
    }
  }

  function visual(spread, fields) {
    const nodes = spread.nodes.slice(1);
    const method = ["shader", "scene3D"].find(name => call(nodes, "CracktroDeck", name));
    if (!method || fields.some(f => hooks.includes(f.key)))
      throw new Error("Review slide spread or imperative adapter chain manually");
    const [element, spec, ...options] = split(nodes.at(-1));
    const el = fields.find(f => f.key === "el");
    if (!el || !single(element ?? [])?.text || single(element).text !== single(el.value)?.text ||
        !single(spec ?? [], "{") || options.length > 1)
      throw new Error(`Review ${method} host and options manually`);
    const props = properties(spec[0]);
    checkKeys(props, method);
    if (!props.some(p => p.key === (method === "shader" ? "shader" : "objects")) || props.some(p => p.key === "host"))
      throw new Error(`Review ${method} specification manually`);
    let description = raw(spec);
    if (options.length) {
      const option = single(options[0], "{");
      const props = option && properties(option);
      if (props?.length !== 1 || props[0].key !== "host") throw new Error(`Review ${method} custom options`);
      description = `{ ${raw(props[0].nodes)}, ${description.slice(1)}`;
    }
    return { key: method, text: `${method}: ${description}`, call: nodes.at(-1) };
  }

  function fallbackEdits(spread) {
    const choice = single(spread.nodes.slice(1), "(")?.items;
    const question = choice?.findIndex(t => t.text === "?");
    if (!(question > 0) || choice[question + 2]?.text !== ":" || choice.length !== question + 4) return;
    const arms = [choice[question + 1], choice[question + 3]];
    if (!arms.every(arm => arm.text === "{")) return;
    const fallback = arms.find(arm => {
      const fields = properties(arm);
      return fields.length === 1 && fields[0].key === "loop" && single(fields[0].value)?.value === "legacy";
    });
    if (!fallback) return;
    const other = arms.find(arm => arm !== fallback);
    const branch = properties(other);
    if (!branch.length || !branch.every(f => owners.includes(f.key))) throw new Error("Review conditional graph fallback");
    const updates = [{ offset: fallback.offset, end: fallback.end, text: "{}", line: fallback.line, fields: ["loop"] }];
    if (branch.length === 1 && branch[0].key === "graph" && !single(branch[0].value, "{")) {
      report(other, "Inspect dynamic graph for version 2 and Host operators");
    } else {
      const replacement = graph(branch, []);
      updates.push({ offset: other.offset, end: other.end, text: `{ ${replacement} }`, line: other.line, fields: branch.map(f => f.key) });
    }
    return updates;
  }

  // Move only literal score data in the same config. Moving a reference across
  // factories can change its scope or the instant at which it is evaluated.
  function localScores(fields, candidates) {
    const synth = call(fields.find(f => f.key === "sound")?.value ?? [], "CracktroDeck", "synth");
    const options = synth && single(split(synth)[0] ?? [], "{");
    const score = options && properties(options).find(f => f.key === "soundtrack");
    if (!score) return;
    const literal = single(score.value, "{");
    if (!literal) {
      report(score.token, "Review external soundtrack.slides for local graph ownership");
      return;
    }
    const slides = properties(literal).find(f => f.key === "slides");
    if (!slides) return;
    try {
      checkKeys(fields, "config");
      checkKeys(properties(options), "synth");
      checkKeys(properties(literal), "soundtrack");
      const group = single(slides.value, "{");
      if (!group) throw new Error("Dynamic slide scores");
      const layers = properties(group);
      checkKeys(layers, "soundtrack.slides");
      const targets = new Map();
      for (const layer of layers) {
        const matches = candidates.filter(({ group }) => {
          const id = single(properties(group).find(f => f.key === "id")?.value ?? []);
          return id?.string && !id.dynamic && id.value === layer.key;
        });
        const value = raw(layer.value);
        const data = JSON.parse(value);
        if (matches.length !== 1 || !(data === false || data && typeof data === "object" && !Array.isArray(data)))
          throw new Error(`Expected a single literal slide and score for ${layer.key}`);
        targets.set(matches[0], { key: "soundtrack", text: `soundtrack: ${value}` });
      }
      if (targets.size) return { targets, group };
    } catch (error) { report(slides.token, `Review soundtrack.slides: ${error.message}`); }
  }

  function inspect(config, method) {
    const propertiesOfConfig = properties(config);
    const module = method === "slide";
    const factory = propertiesOfConfig.find(f => f.key === (module ? "build" : "slides"));
    const loopFor = propertiesOfConfig.find(f => f.key === "loopFor");
    if (loopFor && !module) upgradeDefault(loopFor, propertiesOfConfig);
    const services = factory?.value.find(t => t.text === "(")?.items;
    const stepper = services && single(services, "{") && properties(services[0]).some(f => f.key === "stepper" && f.nodes.length === 1);
    const unknownSpread = f => f.token.text === "..." && !(stepper && f.nodes.length === 3 &&
      f.nodes[1].text === "stepper" && f.nodes[2].text === "(");
    const candidates = module ? [{ group: config }] : [];
    if (factory) {
      const body = factory.value.at(-1);
      for (let expression of returns(factory)) {
        if (single(expression, "(")) expression = expression[0].items;
        if (single(expression) && body.text === "{") {
          const index = body.items.indexOf(expression[0]);
          const [decl, name, equals, object] = index >= 6 ? body.items.slice(index - 6, index - 2) : [];
          if (decl?.text === "const" && name.text === expression[0].text && equals.text === "=" && object.text === "{")
            expression = [object];
        }
        const slides = !module && single(expression, "[") ? split(expression[0]) : [expression];
        for (const slide of slides) {
          const attach = call(slide, "CracktroSim", "attach");
          const args = attach && split(attach);
          const group = single(args?.[0] ?? slide, "{");
          if (!group || (!module && !single(expression, "["))) {
            report(slide[0] ?? factory.token, "Dynamic slide or adapter: review returned graph and hooks");
          } else candidates.push({ group, attach, args, start: slide[0] });
        }
      }
    }
    const withGraph = candidates.filter(({ group, attach }) => attach || properties(group)
      .some(f => owners.includes(f.key) || unknownSpread(f)));
    if (module && withGraph.length > 1 && withGraph[0].group === config) {
      report(config, "Merge module and build graph declarations by hand");
      return;
    }
    const scores = module ? undefined : localScores(propertiesOfConfig, candidates);
    const planned = [];
    for (const candidate of candidates) {
      const { group, attach, args, start } = candidate;
      const fields = properties(group);
      const selected = fields.filter(f => owners.includes(f.key));
      const spreads = fields.filter(unknownSpread);
      for (const hook of fields.filter(f => hooks.includes(f.key))) {
        if (hook.key === "tick" || /\.\s*(?:enter|tick|remaining|still|leave)\s*\(/.test(raw(hook.nodes)))
          report(hook.token, `Preserved ${hook.key} hook; review imperative clocks and adapter chaining`);
      }
      const score = scores?.targets.get(candidate);
      if (!selected.length && !attach && !spreads.length && !score) {
        if (fields.some(f => !f.key && f.token.text !== "...")) report(group, "Review computed slide keys for legacy declarations");
        continue;
      }
      try {
        checkKeys(fields.filter(f => f.token.text !== "..."), "slide");
        if (selected.filter(f => ["loop", "graph", "experience"].includes(f.key)).length > 1)
          throw new Error("Ambiguous slide timing: choose one graph owner");
        const extra = score ? [score] : [];
        if (spreads.length > 1) throw new Error("Review multiple slide spreads and graph ownership");
        if (spreads.length) {
          const fallback = !score && !selected.length && !attach && fallbackEdits(spreads[0]);
          if (fallback) { planned.push(...fallback); continue; }
          extra.push(visual(spreads[0], fields));
        }
        if (attach) {
          if (args.length !== 2 || !single(args[1], "{") || fields.some(f => f.key === "sims"))
            throw new Error("Review CracktroSim.attach options and simulator ownership");
          const options = properties(args[1][0]);
          checkKeys(options, "sim");
          if (!options.some(option => option.key === "sims")) throw new Error("Expected literal sim.sims");
          extra.push({ key: "sim", text: `sim: ${raw(args[1])}`, call: attach });
        }
        const text = graph(selected, extra);
        const first = selected[0] ?? spreads[0];
        const texts = fields.map(f => f === first ? text : selected.includes(f) || spreads.includes(f) ? "" : raw(f.nodes));
        const body = rebuild(group, fields, texts, true);
        const result = first ? `{${body}}` : `{${body}${group.items.at(-1)?.text === "," ? "" : ","} ${text}}`;
        if (result !== raw([group])) planned.push({ offset: start?.offset ?? group.offset, end: attach?.end ?? group.end,
          text: result, line: group.line, fields: [...selected, ...extra].map(f => f.key), adapters: extra });
      } catch (error) {
        report(group, error.message);
        if (module || score) return;
      }
    }
    if (scores) planned.push({ offset: scores.group.offset, end: scores.group.end, text: "{}",
      line: scores.group.line, fields: ["soundtrack.slides"] });
    edits.push(...planned);
  }

  try {
    visit(groupTokens(source));
    edits.sort((a, b) => a.offset - b.offset);
    if (edits.some((edit, i) => i && edit.offset < edits[i - 1].end)) throw new Error("Overlapping slide declarations");
    const result = replace(source, edits);
    if (result !== source && comments(source) !== comments(result))
      throw new Error("Cannot preserve every comment through this rewrite; migrate manually");
    for (const { line, fields, adapters: handled } of edits.reverse()) {
      for (const item of handled ?? []) adapters.delete(item.call);
      changes.push({ line, fields });
    }
    for (const [token, name] of adapters)
      report(token, `Review imperative ${name} lifecycle; don't attach the same adapter via graph twice`);
    return { source: result, changes, manual };
  } catch (error) {
    report(null, error.message);
    return { source, changes: [], manual };
  }
}

function deckFiles(paths) {
  const files = new Map();
  function add(file) {
    if (!lstatSync(file).isFile() || !/\.[cm]?js$/.test(file)) throw new Error(`Expected a regular JavaScript file: ${file}`);
    files.set(resolve(file), file);
  }
  for (const path of paths) {
    if (!lstatSync(path).isDirectory()) {
      add(path);
      continue;
    }
    const main = join(path, "deck.js"), dir = join(path, "deck");
    if (!existsSync(main) && !existsSync(dir)) throw new Error(`No deck.js or deck/ in ${path}`);
    if (existsSync(main)) add(main);
    if (existsSync(dir)) {
      if (!lstatSync(dir).isDirectory()) throw new Error(`Expected a regular directory: ${dir}`);
      for (const name of readdirSync(dir).sort()) if (name.endsWith(".js")) add(join(dir, name));
    }
  }
  return [...files.values()];
}

function plan(file) {
  const original = readFileSync(file, "utf8");
  const { source, changes, manual } = upgradeGraph(original);
  const changed = source !== original;
  if (changed) {
    // --check consumes stdin as syntax only. Never run the file or its imports.
    for (const input of [original, source]) {
      const check = spawnSync(process.execPath, ["--check", "--input-type=module"], { input, encoding: "utf8" });
      if (check.status !== 0) throw new Error(`${file}: ${check.error?.message ?? check.stderr.trim()}`);
    }
  }
  return { file, source, changed, changes, manual };
}

if (isMain(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      "dry-run": { type: "boolean" }, write: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean" },
    } });
    if (values.help) console.log(usage);
    else {
      if (!positionals.length || (values["dry-run"] && values.write)) throw new Error(usage);
      const write = !!values.write;
      const files = deckFiles(positionals).map(plan).map(({ source, ...result }) => {
        const written = result.changed && write;
        if (written) writeFileSync(result.file, source);
        return { ...result, written };
      });
      if (values.json) console.log(JSON.stringify({ from: "v0.11.5", graphVersion: 2, write, files }, null, 2));
      else for (const { file, changes, manual } of files) {
        for (const { line, fields } of changes)
          console.log(`${file}:${line}: ${write ? "updated" : "would update"} ${fields.join(", ")} → ${fields[0] === "loopFor" ? "graphFor" : "graph"}`);
        for (const { line, reason } of manual) console.log(`${file}:${line}: manual: ${reason}`);
      }
    }
  } catch (error) {
    if (process.argv.includes("--json")) console.log(JSON.stringify({ error: error.message }));
    else console.error(error.message);
    process.exitCode = 1;
  }
}
