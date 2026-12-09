import { parse as parseJS } from "acorn";
import { ancestor } from "acorn-walk";
import { parse as parseHTML } from "parse5";

const properties = new Set(["innerHTML", "outerHTML"]);
const literal = node => node.type === "Literal" ? node.value
  : node.type === "TemplateLiteral" && !node.expressions.length ? node.quasis[0].value.cooked : undefined;

export function lintJS(source, { sourceType = "module", lineOffset = 0 } = {}) {
  const tree = parseJS(source, { ecmaVersion: "latest", sourceType, locations: true });
  const findings = [];
  function check(key, computed) {
    const name = !computed && key.type === "Identifier" ? key.name : literal(key);
    if (properties.has(name)) findings.push({ line: key.loc.start.line + lineOffset, property: name });
  }
  ancestor(tree, {
    MemberExpression(node, ancestors) {
      const parent = ancestors.at(-2);
      if (parent?.type === "AssignmentExpression" && parent.left === node &&
          parent.operator === "=" && literal(parent.right) === "") return;
      check(node.property, node.computed);
    },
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
