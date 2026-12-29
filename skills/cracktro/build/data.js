// JSON containers keep each slide or asset on a separate line for independent edits.
export function renderData(data) {
  const entries = Object.entries(data);
  const value = item => {
    if (Array.isArray(item)) {
      if (!item.length) return "[]";
      return `[\n${item.map((entry, i) => `    ${i ? "," : " "}${JSON.stringify(entry)}`).join("\n")}\n  ]`;
    }
    if (item && typeof item === "object") {
      const members = Object.entries(item);
      if (!members.length) return "{}";
      return `{\n${members.map(([key, entry], i) => `    ${i ? "," : " "}${JSON.stringify(key)}: ${JSON.stringify(entry)}`).join("\n")}\n  }`;
    }
    return JSON.stringify(item);
  };
  return `{\n${entries.map(([key, item], i) => `  ${i ? "," : " "}${JSON.stringify(key)}: ${value(item)}`).join("\n")}\n}\n`;
}

export function renderLegacyData(global, data) {
  return `window.${global} = ${JSON.stringify(data).replaceAll("<", "\\u003c")};\n`;
}

// Parse only a complete JSON assignment, never execute a deck's script.
export function parseLegacyData(text, global) {
  const match = /^(?:\s*\/\/[^\n]*\n)*\s*window\.(CracktroCaptions|CracktroReading|CracktroImages|CracktroVoice)\s*=\s*([\s\S]*?);?\s*$/.exec(text);
  if (!match || match[1] !== global) throw new Error(`expected a generated window.${global} JSON assignment`);
  return JSON.parse(match[2]);
}
