window.CracktroDeck.slide({
  id: "crossing-cuts",
  scope: true,
  build({ frame, label, wire, figure, ink, bracket }) {
    const data = {
      id: "crossing-cuts",
      chapter: "Boundaries",
      title: "A token boundary can split a number",
      lead: "S → '[' N (',' N)* ']' with N = [0-9]+. No whitespace. The model has already emitted '[12'.",
      rows: [
        ["Bytes", "[ 1 2 3 , 4 ]", "7 bytes"],
        ["Model tokens", "'[12' │ '3,4]'", "2 token IDs"],
        ["Lexemes", "'[' │ '123' │ ',' │ '4' │ ']'", "5 lexemes"],
        ["First number", "'12' │ '3' → '123'", "one N across the cut"]
      ],
      take: "The next token finishes 123, then crosses three more lexemes: the comma, 4 and the closing bracket.",
      notes: [
        "The spacing in the byte row separates symbols for display and contributes no input bytes.",
        "At the model cut, the first number could end at 12, but nothing yet forces it to end there.",
        "Scanning the candidate as a fresh lexeme would lose the fact that its first byte extends an existing match."
      ],
      source: "docs/optimizations.md"
    };

    const visual = figure(data,
      label(24, 80, "tokens", 31, "warm", "start"),
      label(24, 223, "bytes", 31, "soft", "start"),
      label(24, 355, "lexemes", 31, "cool", "start"),
      bracket(220, 146, 812, -44, "warm", 0), bracket(828, 146, 1620, -44, "warm", 90),
      label(516, 74, "'[12'", 42, "warm"), label(1224, 74, "'3,4]'", 42, "warm"),
      ink("warm", wire("M820 125V273", 200)),
      ...Array.from("[123,4]", (byte, i) => label(320 + 200 * i, 237, byte, 85)),
      ...[[0,1,"open"],[1,4,"N = 123"],[4,5,"comma"],[5,6,"N = 4"],[6,7,"close"]].map(
        ([lo, hi, text]) => ink("cool", bracket(228 + lo * 200, 273, 212 + hi * 200, 36, "cool", 300 + lo * 55),
          label(220 + (lo + hi) * 100, 365, text, 33, "cool"))));
    return frame(data, visual, 3, 40);
  },
});
