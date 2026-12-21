window.CracktroDeck.slide({
  id: "chunked-default",
  scope: true,
  build({ s, scene, diagram, node, wire, flow, label, layer }) {
    return { group: "recurrence", ...scene({
      index: "03", topic: "GatedDeltaNet / Routing",
      title: "The exported default now opens the chunking gate",
      lead: "GatedDeltaNet updates a running state. The exported setting was sending eligible prompts down the recurrent route.",
      diagram: diagram(
        node(30, 147, 220, 138, "old"), label(140, 208, "EXPORTED", "label ink"), label(140, 249, "chunk_size = 64", "small ink"),
        wire("M250 214h158", "trace"),
        layer(0,
          s("path", { d: "M408 174l76-39 76 39v80l-76 39-76-39Z", class: "cell" }),
          label(485, 210, "16 only"), label(485, 244, "NO ENTRY", "small"),
          wire("M485 293v68h316", "wire dash warm-wire"), label(816, 368, "RECURRENT", "small", "start")),
        layer(1,
          flow("M250 214h158"),
          s("path", { d: "M408 174l76-39 76 39v80l-76 39-76-39Z", class: "new" }),
          label(485, 210, "Above 1", "label ink"), label(485, 244, "ELIGIBLE", "small ink"),
          flow("M560 214h98", "handoff"), flow("M753 214h30", "handoff"), flow("M878 214h30", "handoff"),
          [658, 783, 908].map((x, i) => [
            node(x, 180, 95, 70), label(x + 47, 222, `C${i + 1}`, "label"),
          ]), label(824, 311, "CHUNKED ROUTE", "small"),
          wire("M485 293v68h316", "trace dash"), label(816, 368, "FALLBACK", "small", "start"))),
      diagramLabel: "Dispatch gate · recurrent fallback stays available",
      hint: "The Apple path only recognized chunk_size = 16. The model exported 64, so it missed chunking.",
      mechanism: "Use chunking for supported calls with chunk_size > 1. Keep 1 as an opt-out and fall back if workspace exceeds 64 MiB.",
      analogy: "The dispatcher opens the batch lane to more jobs. If the staging area is too small, the old lane stays open.",
      metric: "199.0 → 187.8 s",
      context: "Time to first token at 32K, a 1.06× speedup. All 128 generated tokens matched and decode speed did not change.",
      benchmark: "PR-reported · Apple M5 Max · Qwen3.8-27B INT4 + DFlash2 · 5 runs · Dec 2026",
      sourceButton: CracktroDeck.evidence({
        kind: "pull", title: "Default chunking benchmark and fallback", file: "microsoft/onnxruntime #34613", first: 14,
        lines: ["| 32,768 | 199.0 s | 187.8 s | 1.06x |"],
        note: "The 64 MiB workspace guard still sends longer calls to the recurrent path. Other GPUs keep their existing parallel prefill.",
        href: "https://github.com/microsoft/onnxruntime/pull/34613",
      }),
    }) };
  },
});
