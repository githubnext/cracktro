import { compile, MonarchTokenizer, parseExpressionAt } from "./monarch-vendor.js";

// Only data crosses the network. Never import a remote module or run its TypeScript.
const definitions = "https://raw.githubusercontent.com/microsoft/monaco-editor/0418f2436ebd5e7af507e42d78d060091d3d8b80/src/languages/definitions";
const downloads = new Map();

function languageLiteral(source, tsLanguage) {
  const start = /^export\s+const\s+language\s*(?::\s*languages\.IMonarchLanguage\s*)?=\s*(?:<languages\.IMonarchLanguage>\s*)?(?=\{)/m.exec(source);
  if (!start) throw new Error("Expected a literal Monaco language export");
  const read = node => {
    if (node.type === "Literal") return node.value;
    if (node.type === "ArrayExpression") return node.elements.map(read);
    if (node.type === "ObjectExpression") return Object.fromEntries(node.properties.map(p => {
      if (p.type !== "Property" || p.computed || p.shorthand || p.method || p.kind !== "init")
        throw new Error("Expected a literal grammar property");
      return [p.key.name ?? p.key.value, read(p.value)];
    }));
    // The JavaScript definition reuses TypeScript's tokenizer, operators and regexes.
    if (tsLanguage && node.type === "MemberExpression" && !node.computed && node.object.name === "tsLanguage" &&
        Object.hasOwn(tsLanguage, node.property.name)) return tsLanguage[node.property.name];
    throw new Error(`Unsupported expression in Monaco language: ${node.type}`);
  };
  return read(parseExpressionAt(source, start.index + start[0].length, { ecmaVersion: "latest" }));
}

function download(id) {
  if (!downloads.has(id)) {
    const source = fetch(`${definitions}/${id}/${id}.ts`, {
      credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", signal: AbortSignal.timeout(5000),
    }).then(response => {
      if (!response.ok) throw new Error(`Monaco definition ${id}: HTTP ${response.status}`);
      return response.text();
    });
    const pending = Promise.all([source, id === "javascript" ? download("typescript") : null])
      .then(([text, ts]) => languageLiteral(text, ts))
      .catch(error => { downloads.delete(id); throw error; });
    downloads.set(id, pending);
  }
  return downloads.get(id);
}

// These languages aren't in monaco-editor/src/languages/definitions.
const kql = {
  ignoreCase: true,
  keywords: "as by count datatable distinct evaluate extend externaldata find fork getschema in invoke join kind let limit lookup make-series mv-apply mv-expand on order parse partition print project project-away project-keep project-rename project-reorder range render sample search serialize set sort summarize take top union where with asc desc".split(" "),
  operators: "and or not between contains has has_any has_all startswith endswith matches regex".split(" "),
  tokenizer: {
    root: [
      [/\/\/.*$/, "comment"], [/```/, "string", "@multiline"],
      [/@?"(?:""|\\.|[^"\\])*"|@?'(?:''|\\.|[^'\\])*'/, "string"],
      [/\b\d+(?:\.\d+)?(?:ms|[smhd])?\b/, "number"],
      [/[a-z_]\w*(?:-(?:series|apply|expand|away|keep|rename|reorder))?/, {
        cases: { "@keywords": "keyword", "@operators": "operator", "true|false|null": "constant", "@default": "identifier" },
      }],
      [/[|!=<>+*/-]+/, "operator"],
    ],
    multiline: [[/```/, "string", "@pop"], [/[^`]+|`/, "string"]],
  },
};
const lean = {
  unicode: true,
  keywords: "import open namespace section end variable universe structure inductive class instance def abbrev theorem lemma example axiom opaque noncomputable private protected partial mutual where deriving match with if then else do let in fun forall exists by have show from calc suffices exact apply intro intros rfl simp rw cases induction constructor assumption decide omega trivial sorry".split(" "),
  types: "Prop Type Sort Nat Int Bool List String True False".split(" "),
  tokenizer: {
    root: [
      [/--.*$/, "comment"], [/\/-/, "comment", "@comment"],
      [/"(?:[^"\\]|\\.)*"/, "string"], [/#\w+/, "keyword.directive"], [/\d+/, "number"],
      [/[\p{L}_][\p{L}\p{M}\p{N}_'!?]*/u, { cases: { "@keywords": "keyword", "@types": "type", "@default": "identifier" } }],
      [/[∀∃λ→←↔⇒∧∨¬≠≤≥∈⟨⟩:=<>+*/-]+/, "operator"],
    ],
    comment: [[/\/-/, "comment", "@push"], [/-\//, "comment", "@pop"], [/[^/-]+|[/-]/, "comment"]],
  },
};

export async function loadGrammar(id, custom) {
  if (typeof id !== "string" || !/^[a-z][a-z0-9_-]*$/.test(id)) throw new Error("Invalid language ID");
  const grammar = custom ?? (id === "kql" ? kql : id === "lean" ? lean : await download(id));
  // Monarch annotates its input during compilation. Do not mutate shared definitions.
  const lexer = compile(id, structuredClone(grammar));
  const languages = {
    getLanguageIdByLanguageName: () => null, getLanguageIdByMimeType: () => null, isRegisteredLanguageId: () => false,
  };
  const tokenizer = new MonarchTokenizer(languages, null, id, lexer, {
    getValue: () => 20000,
    onDidChangeConfiguration: () => ({ dispose() {} }),
  });
  return lines => {
    let state = tokenizer.getInitialState();
    return lines.map(line => {
      const result = tokenizer.tokenize(line, true, state);
      state = result.endState;
      return result.tokens.map(({ offset, type }, i, tokens) => ({
        text: line.slice(offset, tokens[i + 1]?.offset), token: type,
      }));
    });
  };
}

if (typeof self !== "undefined" && typeof document === "undefined") {
  const tokenizers = new Map();
  self.onmessage = async ({ data: { job, id, grammar, lines } }) => {
    try {
      if (!tokenizers.has(id)) {
        const pending = loadGrammar(id, grammar).catch(error => { tokenizers.delete(id); throw error; });
        tokenizers.set(id, pending);
      }
      const tokenize = await tokenizers.get(id);
      self.postMessage({ job, result: tokenize(lines) });
    } catch (error) {
      self.postMessage({ job, error: String(error.message || error) });
    }
  };
}
