### CE and CF admit disjoint byte ranges {#utf8-split}

#### Summary

LLMatcher 1.3.0 · replay.py · no_forcing · toy byte IDs in hex. /[α-ω]/ matches one scalar. Neither lead byte can end the match. Each selects a different range for the next byte.

#### Keywords

llguidance, utf-8, utf8 split, show evidence

#### Captions

- These are next-token masks from the same toy vocabulary, with byte IDs now displayed in hexadecimal.
- The range starts at α encoded as CE B1 and ends at ω encoded as CF 89.
- CE and CF each leave a nonempty residual, but neither residual contains the empty word.
- After CE B1 the residual contains only the empty word, so only EOS remains.

#### Reading

[
  {
    "type": "text",
    "text": "LLMatcher 1.3.0 · replay.py · no_forcing · toy byte IDs in hex. /[α-ω]/ matches one scalar."
  },
  {
    "type": "table",
    "caption": "CE and CF admit disjoint byte ranges",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "Start",
        "{CE, CF}",
        "2 lead bytes"
      ],
      [
        "After CE",
        "B1–BF only",
        "15 continuations"
      ],
      [
        "After CF",
        "80–89 only",
        "10 continuations"
      ],
      [
        "After CE B1",
        "EOS only",
        "α complete"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Neither lead byte can end the match. Each selects a different range for the next byte."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
