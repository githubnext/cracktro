### Both slice settings agree on all 261 bits {#measured-replay}

#### Summary

LLMatcher 1.3.0 · replay.py · Six probes per strip. At each prefix, both masks match an independent prefix test, with EOS checked separately. At '[12]', all six probes read zero. Which ID can the sampler still choose?

#### Keywords

llguidance, measured, measured replay, show evidence

#### Captions

- Read columns three and six at '[12': the bracket survives and the bracket followed by zero does not.
- A comma leaves us needing a digit. A close leaves only ID 260, the end-of-sequence marker outside our six probes.
- The XOR compares all 256 byte IDs, four extra strings and EOS. Zero differences tell us neither whether a slice fired nor how much time it saved.
- So far viability predicts every ordinary bit. Keep the byte vocabulary and change the alphabet the grammar describes.

#### Reading

[
  {
    "type": "text",
    "text": "LLMatcher 1.3.0 · replay.py · Six probes per strip. At each prefix, both masks match an independent prefix test, with EOS checked separately."
  },
  {
    "type": "table",
    "caption": "Both slice settings agree on all 261 bits",
    "columns": [
      "Prefix",
      "3 / ,4 / ] / 3,4] / ,] / ]0",
      "Total set bits"
    ],
    "rows": [
      [
        "'[12'",
        "111100",
        "14"
      ],
      [
        "'[12,'",
        "100100",
        "11"
      ],
      [
        "'[12]'",
        "000000",
        "1 · EOS only"
      ]
    ]
  },
  {
    "type": "text",
    "text": "At '[12]', all six probes read zero. Which ID can the sampler still choose?"
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
