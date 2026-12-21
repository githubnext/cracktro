// Editorial judgements are supplied by a reviewer, not inferred from pixels.
export const IMAGE_CRITERIA = [
  "relevance", "originality", "composition", "craft", "hierarchy",
  "narrative", "consistency", "integration", "integrity", "accessibility",
];

export const IMAGE_BLOCKERS = [
  "generic-ai-aesthetic", "irrelevant-decoration", "corporate-safety-failure",
  "missing-ai-disclosure", "missing-provenance", "misleading-imagery", "unapproved-brand",
  "malformed-subject", "bad-crop", "unreadable-overlay", "style-inconsistency",
];

const text = s => typeof s === "string" && !!s.trim();

export function gradeImage(review) {
  const errors = [];
  const { producer, reviewer, rendered, scores, blockers, why } = review ?? {};
  if (!text(producer) || !text(reviewer) || reviewer.trim().toLowerCase() === producer.trim().toLowerCase())
    errors.push("an independent reviewer and producer are required");
  if (!Array.isArray(rendered) || !rendered.length || !rendered.every(text))
    errors.push("name the rendered captures inspected");
  if (!text(why)) errors.push("explain the rendered judgment in why");
  if (!Array.isArray(blockers)) errors.push("list blockers (empty array if none)");
  else for (const flag of blockers)
    errors.push(IMAGE_BLOCKERS.includes(flag) ? flag : `unknown blocker: ${flag}`);
  let sum = 0;
  for (const key of IMAGE_CRITERIA) {
    const value = scores?.[key];
    if (!Number.isInteger(value) || value < 0 || value > 3) {
      errors.push(`${key} must be an integer 0–3`);
      sum = NaN;
    } else {
      sum += value;
      if (value < 2) errors.push(`${key} below 2`);
    }
  }
  for (const key of Object.keys(scores ?? {}))
    if (!IMAGE_CRITERIA.includes(key)) errors.push(`unknown image criterion: ${key}`);
  const total = Number.isFinite(sum) ? Math.round(sum / (3 * IMAGE_CRITERIA.length) * 1000) / 10 : null;
  if (total !== null && total < 80) errors.push(`${total}/100 below 80`);
  return { total, pass: !errors.length, errors };
}

export function imageErrors(record, entry) {
  const required = new Set(record?.images);
  const reviews = entry.imageReviews ?? [];
  if (!Array.isArray(reviews)) return [`${entry.id}: imageReviews must be an array`];
  const errors = [];
  const seen = new Set();
  for (const review of reviews) {
    const id = review?.id;
    if (!text(id) || seen.has(id) || (record && !required.has(id)))
      errors.push(`${entry.id}: unknown or duplicate image review: ${id}`);
    seen.add(id);
    for (const error of gradeImage(review).errors) errors.push(`${entry.id}/${id}: ${error}`);
  }
  for (const id of required) if (!seen.has(id)) errors.push(`${entry.id}/${id}: missing independent image review`);
  return errors;
}
