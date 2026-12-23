### Length 21 blocks a blanket proof {#prefix-containment}

#### Summary

After the opening quote, at most 20 JSON characters or escapes (C) fit. Y contains only plain characters in C. One counterexample rules out accepting the whole band. Walk its trie to find the tokens that still fit.

#### Keywords

llguidance, slices, prefix containment

#### Captions

- A plain run of ten letters is not itself in L because it lacks the closing quote, but appending that quote witnesses prefix membership.
- The 11–30 band in the flat example contains a word that exceeds the remaining budget, even though many shorter members still fit. The same counterexample rules out the Rust implementation’s inclusive 1–30 slice.
- That counterexample defeats the bulk proof for the regex; it does not imply that every token in the group is invalid.

#### Reading

[
  {
    "type": "text",
    "text": "After the opening quote, at most 20 JSON characters or escapes (C) fit. Y contains only plain characters in C."
  },
  {
    "type": "table",
    "caption": "Length 21 blocks a blanket proof",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "residual L",
        "C{0,20} · '\"'",
        "20 places left"
      ],
      [
        "prefix closure",
        "P(L) = {w | ∃q : wq ∈ L}",
        "q may be just '\"'"
      ],
      [
        "Y ⊆ C",
        "Y{1,10} ⊆ P(L)",
        "OR the short mask"
      ],
      [
        "a repeated 21 times",
        "a²¹ ∈ Y{11,30} ∖ P(L)",
        "walk the next trie"
      ]
    ]
  },
  {
    "type": "text",
    "text": "One counterexample rules out accepting the whole band. Walk its trie to find the tokens that still fit."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
