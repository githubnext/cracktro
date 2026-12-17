import { parse as parseJS } from "acorn";
import { ancestor } from "acorn-walk";
import { parse as parseHTML } from "parse5";

const properties = new Set(["innerHTML", "outerHTML"]);
const documentWriteMethods = new Set(["write", "writeln"]);
// Browser-driver APIs that run source text or serialized functions in a page.
const evalMembers = new Set([
  "evaluate", "evaluateHandle", "evaluateAll", "$eval", "$$eval", "evaluateOnNewDocument",
  "addInitScript", "addScriptTag", "execScript",
]);
const evalProtocol = /^(Runtime\.(evaluate|compileScript|runScript|callFunctionOn)|Debugger\.evaluateOnCallFrame|Page\.addScriptToEvaluateOnNewDocument)$/;
const timers = new Set(["setTimeout", "setInterval", "setImmediate"]);
const literal = node => node.type === "Literal" ? node.value
  : node.type === "TemplateLiteral" && !node.expressions.length ? node.quasis[0].value.cooked : undefined;
const stringy = node => typeof literal(node) === "string" || node.type === "TemplateLiteral" ||
  (node.type === "BinaryExpression" && node.operator === "+" && (stringy(node.left) || stringy(node.right)));
const memberName = node => !node.computed && node.property.type === "Identifier" ? node.property.name : literal(node.property);
const calleeName = node => node.type === "Identifier" ? node.name
  : node.type === "MemberExpression" ? memberName(node) : undefined;

/**
 * Reports unsafe DOM markup operations (`rule: "dom"`) and dynamic code evaluation (`rule: "eval"`):
 * `eval`, the `Function` constructor, string timers, `node:vm`, and browser-driver evaluate APIs.
 */
export function lintJS(source, { sourceType = "module", lineOffset = 0 } = {}) {
  const tree = parseJS(source, { ecmaVersion: "latest", sourceType, locations: true });
  const findings = [];
  const report = (rule, node, name) => findings.push({ line: node.loc.start.line + lineOffset, rule, name });
  function check(key, computed) {
    const name = !computed && key.type === "Identifier" ? key.name : literal(key);
    if (properties.has(name)) report("dom", key, name);
  }
  function vm(node, source) {
    if (source && /^(node:)?vm$/.test(literal(source))) report("eval", node, "node:vm");
  }
  function call(node) {
    const name = calleeName(node.callee);
    if (name === "Function") report("eval", node.callee, "Function");
    else if (timers.has(name) && node.arguments[0] && stringy(node.arguments[0])) report("eval", node.callee, `${name}(string)`);
    else if (name === "require" && node.callee.type === "Identifier") vm(node, node.arguments[0]);
  }
  ancestor(tree, {
    MemberExpression(node, ancestors) {
      const name = memberName(node);
      if (name === "eval" || evalMembers.has(name)) report("eval", node.property, name);
      const parent = ancestors.at(-2);
      if (node.object.type === "Identifier" && node.object.name === "document" &&
          documentWriteMethods.has(name) && parent?.type === "CallExpression" && parent.callee === node) {
        report("dom", node.property, `document.${name}()`);
      }
      if (parent?.type === "AssignmentExpression" && parent.left === node &&
          parent.operator === "=" && literal(parent.right) === "") return;
      check(node.property, node.computed);
    },
    Identifier(node, ancestors) {
      if (node.name !== "eval") return;
      const parent = ancestors.at(-2);
      if ((parent?.type === "MemberExpression" && parent.property === node && !parent.computed) ||
          (parent?.type === "Property" && parent.key === node && !parent.computed && !parent.shorthand)) return;
      report("eval", node, "eval");
    },
    Literal(node) {
      if (typeof node.value === "string" && evalProtocol.test(node.value)) report("eval", node, node.value);
    },
    CallExpression: call,
    NewExpression: call,
    ImportDeclaration(node) { vm(node, node.source); },
    ImportExpression(node) { vm(node, node.source); },
    Property(node) { check(node.key, node.computed); },
    ObjectPattern(node) {
      for (const prop of node.properties) if (prop.type === "Property") check(prop.key, prop.computed);
    },
  });
  return findings;
}

export function lintHTML(source) {
  const findings = [];
  function visit(node) {
    for (const { name, value } of node.attrs || []) {
      if (/^on[a-z]+$/.test(name)) {
        const { startLine } = node.sourceCodeLocation.attrs[name];
        findings.push(...lintJS(`function handler(event) {${value}\n}`, {
          sourceType: "script", lineOffset: startLine - 1,
        }));
      }
    }
    if (node.tagName === "script") {
      const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
      const type = (attrs.type || "").trim().toLowerCase();
      if (!("src" in attrs) && (!type || type === "module" || /^(text|application)\/(java|ecma)script$/.test(type))) {
        const code = node.childNodes[0];
        if (code) findings.push(...lintJS(code.value, {
          sourceType: type === "module" ? "module" : "script", lineOffset: code.sourceCodeLocation.startLine - 1,
        }));
      }
    }
    for (const child of node.childNodes || []) visit(child);
    if (node.content) visit(node.content);
  }
  visit(parseHTML(source, { sourceCodeLocationInfo: true }));
  return findings;
}
