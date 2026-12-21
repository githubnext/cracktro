import { diagnose } from "./timeline.mjs";

// Private, single-reviewer judgments. Never infer audience outcomes from slide features.
export const DIMENSIONS = Object.freeze({
  slide: Object.freeze(["role", "fidelity", "clarity", "craft", "accessibility", "interaction", "contribution"]),
  band: Object.freeze(["question", "coherence", "progression", "curiosity", "appeal", "discovery", "interaction", "pacing", "contrast", "engineFit", "payoff", "understanding", "memory"]),
  deck: Object.freeze(["coherence", "progression", "adventure", "diversity", "rhythm", "learning", "fidelity", "identity", "engagement", "transfer", "memory", "opportunities"]),
});

function fields(value, keys, path) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`${path} must be an object`);
  for (const key of keys) if (!Object.hasOwn(value, key)) throw new TypeError(`${path}.${key} is required`);
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw new TypeError(`unknown field ${path}.${key}`);
}

function text(value, path) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${path} must be a nonblank string`);
}

function collection(value, path) {
  if (!Array.isArray(value) || !value.length) throw new TypeError(`${path} must be a nonempty array`);
}

function gaps({ id, missing, unknown }) {
  return { id, missing, unknown };
}

export function profile(input) {
  fields(input, ["version", "revision", "reviewer", "channel", "deck", "bands"], "review");
  if (input.version !== 1) throw new TypeError("review.version must be 1");
  text(input.revision, "review.revision");
  text(input.reviewer, "review.reviewer");
  if (!["agent", "human-observation", "human-report"].includes(input.channel)) throw new TypeError("invalid review.channel");
  collection(input.bands, "bands");

  const seen = { deck: new Set(), band: new Set(), slide: new Set() };
  const vetoes = [];
  function rate(unit, level, path) {
    const keys = DIMENSIONS[level];
    fields(unit, level === "band" ? ["id", "scores", "evidence", "substantive", "slides"] : ["id", "scores", "evidence"], path);
    const { id, scores, evidence } = unit;
    text(id, `${path}.id`);
    if (seen[level].has(id.trim())) throw new TypeError(`${path}: duplicate ${level} id ${id}`);
    seen[level].add(id.trim());
    fields(scores, keys, `${path}.scores`);
    fields(evidence, keys, `${path}.evidence`);
    const missing = [], unknown = [];
    for (const key of keys) {
      text(evidence[key], `${path}.evidence.${key}`);
      const value = scores[key];
      if (key === "interaction" && value === "n/a") continue;
      if (value === null) unknown.push(key);
      else if (!Number.isInteger(value) || value < 0 || value > 3) {
        throw new TypeError(`${path}.scores.${key} must be an integer 0-3 or null${key === "interaction" ? ' or "n/a"' : ""}`);
      } else if (value < 2) missing.push(key);
    }
    if (missing.includes("fidelity")) vetoes.push({ level, id });
    return { ...unit, missing, unknown };
  }

  const deck = rate(input.deck, "deck", "deck");
  const coverage = { substantive: 0, covered: 0, deficientBands: [] };
  const bands = input.bands.map((unit, i) => {
    const path = `bands[${i}]`;
    const band = rate(unit, "band", path);
    if (typeof band.substantive !== "boolean") throw new TypeError(`${path}.substantive must be boolean`);
    collection(band.slides, `${path}.slides`);
    band.slides = band.slides.map((slide, j) => rate(slide, "slide", `${path}.slides[${j}]`));
    if (band.substantive) {
      coverage.substantive++;
      const slides = band.slides.filter(s => s.missing.length || s.unknown.length).map(gaps);
      if (band.missing.length || band.unknown.length || slides.length) coverage.deficientBands.push({ ...gaps(band), slides });
      else coverage.covered++;
    }
    return band;
  });
  const slides = bands.flatMap(b => b.slides);
  const roles = { total: slides.length, unknown: slides.filter(s => s.scores.role === null).length,
    fulfilled: slides.filter(s => s.scores.role >= 2).length };
  return { ...input, deck, bands, coverage, roles, vetoes };
}

// Called by the independent aggregator, never by the author or the blind tester.
export function adventureEvidence(review, visit, protocol) {
  const { revision, channel, bands, coverage, roles, vetoes, deck } = profile(review);
  const report = diagnose(visit);
  const sameRoute = protocol.route?.length === bands.length && bands.length === report.bands.length && bands.every((band, index) => {
    const observed = report.bands[index];
    const expected = protocol.route[index];
    const tasks = visit.bands[index].attempts?.filter(a => a.discovery) ?? [];
    return band.id === expected.id && band.substantive === expected.substantive &&
      band.id === observed.id && band.slides.length === observed.rows.length &&
      band.slides.length === expected.slides.length &&
      band.slides.every((slide, i) => slide.id === observed.rows[i].id && slide.id === expected.slides[i]) &&
      tasks.length === expected.tasks.length && tasks.every((a, i) =>
        a.task && a.task === expected.tasks[i] && observed.discoveries.length > 0);
  });
  if (!sameRoute || report.revision !== revision || report.channel !== channel ||
      !["agent", "human-observation"].includes(channel) || report.coverage.pin !== protocol.inventoryPin ||
      vetoes.length || bands.some(b => b.slides.some(s => s.missing.includes("accessibility"))))
    return { status: "incomparable" };
  const { attempted, correct, unmeasured } = report.outcomes.discovery;
  if (!attempted || unmeasured || visit.bands.some(b => b.attempts?.some(a => a.discovery && a.assisted == null)) ||
      !coverage.substantive || roles.unknown || deck.unknown.includes("fidelity") ||
      bands.some(b => b.unknown.length || b.slides.some(s => s.unknown.length))) return { status: "missing" };
  return { revision, pin: protocol.pin, channel: channel === "agent" ? "synthetic" : "human",
    independent: protocol.independent, comparable: protocol.comparable, consent: protocol.consent,
    coverage: coverage.covered / coverage.substantive, roleFitness: roles.fulfilled / roles.total,
    verifiedDiscovery: correct / attempted, uncertainty: protocol.uncertainty };
}
