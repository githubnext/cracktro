window.CracktroDeck.slide({
  id: "dead-branches",
  scope: true,
  build({ frame, label, wire, point, ring, figure, ink, phase }) {
    const data = {
      id: "dead-branches",
      chapter: "Trace",
      title: "Both second bytes empty the quotient",
      lead: "Restart at '[12' for each probe. Both first bytes are legal, but neither second byte can be repaired.",
      rows: [
        ["',]' · byte 1", "'[12,' → expect N", "witness '0]'"],
        ["',]' · byte 2", "'[12,]' → no digit", "Q = ∅"],
        ["']0' · byte 1", "'[12]' → S complete", "Q = {ε}"],
        ["']0' · byte 2", "'[12]0' → extra byte", "Q = ∅"]
      ],
      take: "A live intermediate prefix cannot rescue a dead token. Even acceptance can disappear.",
      notes: [
        "After the comma there is an obligation to consume a digit before the list can close.",
        "After the bracket the only legal suffix is the empty word, since the grammar permits exactly one list.",
        "Once the quotient is empty, every further derivative stays empty, so neither candidate has a suffix witness."
      ],
      source: "docs/optimizations.md"
    };

    const visual = figure(data,
      label(110, 230, "'[12'", 52), point(240, 212, 8),
      phase(0, wire("M240 212C340 212 330 91 474 91H542", 0),
        label(405, 64, "','", 39, "cool"), label(748, 105, "'[12,'", 47),
        label(748, 162, "need N · try '0]'", 30, "cool")),
      phase(1, ink("warm", wire("M925 91H1150C1290 91 1305 184 1418 184l-16 -12M1418 184l-16 12", 340)),
        label(1070, 63, "']'", 39, "warm"), label(1070, 144, "missing digit", 29, "warm")),
      phase(2, wire("M240 212C340 212 330 329 474 329H542", 220),
        label(405, 383, "']'", 39, "cool"), label(748, 344, "'[12]'", 47),
        label(748, 282, "complete · Q = {ε}", 30, "cool")),
      phase(3, ink("warm", wire("M925 329H1150C1290 329 1305 240 1418 240l-16 -12M1418 240l-16 12", 560)),
        label(1070, 383, "'0'", 39, "warm"), label(1070, 295, "extra byte", 29, "warm")),
      ink("warm", ring(1530, 212, 99)), label(1530, 229, "Q = ∅", 46, "warm"));
    return frame(data, visual, 14, 40);
  },
});
