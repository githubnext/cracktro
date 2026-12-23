### cat stays live because cats! can finish {#exclusion-witness}

#### Summary

Take X = [a-z] and exclude the complete word cat. A fourth letter escapes the exclusion before the required !. Every run in Y{1,3} can reach four letters, beyond the exclusion bound. The entire slice is viable.

#### Keywords

llguidance, slices, exclusion witness

#### Captions

- For a residual of the form (X{m,n} minus E) followed by a satisfiable tail, the shortcut checks that n exceeds an upper bound on excluded word length and X contains a nonempty word.
- In this ASCII example any excluded run can grow beyond the exclusion bound before the required exclamation mark is appended.
- The documented sufficient test checks base-language inclusion and the upper repetition bound; the lower bound can be met by completing the prefix.
- These checks are sufficient, not a complete inclusion decision procedure.

#### Reading

[
  {
    "type": "text",
    "text": "Take X = [a-z] and exclude the complete word cat. A fourth letter escapes the exclusion before the required !."
  },
  {
    "type": "table",
    "caption": "cat stays live because cats! can finish",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "lexeme L",
        "(X{1,4} ∖ {cat}) · '!'",
        "n = 4"
      ],
      [
        "exclusion E",
        "max word length = 3",
        "3 < n"
      ],
      [
        "cat",
        "cat!  ✗      cats!  ✓",
        "cat ∈ P(L)"
      ],
      [
        "slice Y{1,3}",
        "Y = [a-t] ⊆ X  ·  3 ≤ 4",
        "bulk proof succeeds"
      ]
    ]
  },
  {
    "type": "text",
    "text": "Every run in Y{1,3} can reach four letters, beyond the exclusion bound. The entire slice is viable."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: c2fe3bd8a426
review: 02126a36-81f9-48c6-8289-375509ab3dd0
rubric: 3
ranked: 2026-12-23
why: The fork from t to immediate failure or an accepting s! path proves the distinction; the bound and captions justify generalizing beyond one witness.
fix: Progressive reveal — “Extending to four letters escapes every exclusion here”: carry s past a three-letter limit line before expanding to the slice.
