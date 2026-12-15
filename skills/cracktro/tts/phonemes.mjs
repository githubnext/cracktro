const boundary = /((?<!\d)[.,]|[.,](?!\d)|[^.,\p{L}\p{M}\p{N}\s'’‐‑-])/u;
const punctuation = /^(?:(?<!\d)[.,]|[.,](?!\d))$|^[^.,\p{L}\p{M}\p{N}\s'’‐‑-]$/u;

export async function phonemizeWithPunctuation(text, phonemize) {
  const parts = text.split(boundary);
  const output = [];
  for (const part of parts) {
    if (!part) continue;
    if (punctuation.test(part)) {
      output.push(part);
      continue;
    }
    const leadingSpace = /^\s/u.test(part);
    const trailingSpace = /\s$/u.test(part);
    const phonemes = await phonemize(part.trim(), "en-us");
    output.push(`${leadingSpace ? " " : ""}${phonemes.join(" ")}${trailingSpace ? " " : ""}`);
  }
  return output.join("");
}
