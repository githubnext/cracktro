window.CracktroDeck.slide({
  id: "hold-the-quote",
  scope: true,
  build({ frame, label, wire, figure, phase, guide, run, span }) {
    const data = {
      id: "hold-the-quote",
      chapter: "Forward",
      title: "Hold the quote for a possible colon",
      lead: "Whitespace before the colon is optional. A token can start at the forced quote and extend beyond it.",
      rows: [
        ["forced bytes", "name_of_the_person\"", "encode provisionally"],
        ["candidate IDs", "name · _of · _the · _person · \"", "inspect suffixes"],
        ["crossing token", "\"  →  \":", "grammar permits it"],
        ["forward four", "name · _of · _the · _person", "hold back the quote"]
      ],
      take: "Batch the four stable tokens. Leave the quote for decoding so the model can still choose quote plus colon.",
      notes: [
        "The boundary check looks for a token that begins in the forced suffix, extends beyond it and is permitted by the grammar.",
        "Removing the final quote token preserves the longer quote-colon option without sacrificing the four earlier tokens.",
        "The documented algorithm examines a bounded lookback; its MaskBench results for Llama 3 are empirical evidence, not a universal guarantee for every tokenizer."
      ],
      source: "docs/fast_forward.md"
    };

    const visual = figure(data,
      phase(0, label(30, 50, "forced", 29, "soft", "start"),
        [...'name_of_the_person"'].map((ch, i) => label(308+i*53, 54, ch, 43)),
        guide(1288, 15, 293), label(1313, 50, "provisional cut", 28, "warm", "start")),
      phase(1, label(30, 148, "encode", 29, "soft", "start"),
        ["name", "_of", "_the", "_person", '"'].map((text,i) => {
          const cuts = [281,493,652,864,1235,1288], x = cuts[i], end = cuts[i+1];
          return [label((x+end)/2, 147, text, 37), span(x+5, end-5, 171, 100*i)];
        })),
      phase(2, label(30, 257, "look back", 29, "soft", "start"),
        label(687, 257, "bounded suffix check", 31), run(961, 1196, 245, 490),
        label(1261, 255, '"', 44), label(1315, 255, ":", 44), span(1239, 1338, 279, 620, "warm"),
        label(1362, 254, "legal token", 29, "warm", "start")),
      phase(3, wire("M1288 305H1235l13-10m-13 10 13 10M1235 306V406", 810),
        span(281, 1220, 350, 960), label(750, 399, "forward four tokens", 33, "cool"),
        label(1262, 393, '"', 43, "warm"), label(1310, 394, "hold quote", 30, "warm", "start")));
    return frame(data, visual, 38, 40);
  },
});
