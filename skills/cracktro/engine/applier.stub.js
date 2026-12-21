self.onmessage = ({ data }) => {
  if (data.type === "init") self.postMessage({
    type: "patch", layoutVersion: 1,
    ops: [
      { op: "create", id: 1, parent: 0, tag: "section" },
      { op: "create", id: 2, parent: 1, tag: "output" },
      { op: "create", id: 3, parent: 2, tag: "span" },
      { op: "text", id: 3, text: "Moving" },
    ],
    slots: [{ slot: 0, id: 2, prop: "--x" }],
  });
  if (data.type === "tick") {
    const values = Float32Array.of(50 * data.t);
    self.postMessage({ type: "frame", layoutVersion: 1, values, t: data.t }, [values.buffer]);
  }
};
