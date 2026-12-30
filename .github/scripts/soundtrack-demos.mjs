export function demoOptions(name, options = {}) {
  if (typeof options === "string") {
    if (!options) throw new TypeError(`demo(${JSON.stringify(name)}): path must be non-empty.`);
    return { path: options, startsMuted: false };
  }
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError(`demo(${JSON.stringify(name)}): expected a path string or options object.`);
  }
  const { path = `demos/${name}`, startsMuted = false } = options;
  if (typeof path !== "string" || !path) {
    throw new TypeError(`demo(${JSON.stringify(name)}): path must be a non-empty string.`);
  }
  return { path, startsMuted: Boolean(startsMuted) };
}
