// Bind only to the applied graph sample, never to computed CSS or wall time.
export function value(binding, frame) {
  if (typeof binding === "function") return binding(frame);
  if (typeof binding !== "string" || !binding.startsWith("--")) return binding;
  const sample = frame?.values?.[binding];
  if (!Number.isFinite(sample)) throw new RangeError(`CracktroSketch: missing or invalid ${binding}`);
  return sample;
}
