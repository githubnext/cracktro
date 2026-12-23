### One comma ends N and starts its own scan {#comma-overread}

#### Summary

Lexer::advance tries ',' against N and reaches DEAD. The previous state q matched '12', so it can hand off. One input byte triggers two scans. It ends the number by failing, then belongs only to the comma.

#### Keywords

llguidance, lexer, comma overread

#### Captions

- On a dead transition, advance first checks that the byte can start some lexeme globally and that the previous state has a greedy match; otherwise it returns Error.
- The parser excludes the carried byte from N, scans the number and tests the comma against the new row's contextual start state, which can still reject it.
- Here check_for_single_byte_lexeme sees ForcedEOI and creates a second PreLexeme with the same byte but byte_next_row false.
- The recursive scan folds the two lexer stack entries into one, so rolling back one input byte also undoes both scans.

#### Reading

[
  {
    "type": "text",
    "text": "Lexer::advance tries ',' against N and reaches DEAD. The previous state q matched '12', so it can hand off."
  },
  {
    "type": "table",
    "caption": "One comma ends N and starts its own scan",
    "columns": [
      "Input",
      "Transition",
      "Result"
    ],
    "rows": [
      [
        "After '2'",
        "LexerResult::State(q, '2')",
        "N still open"
      ],
      [
        "Read ','",
        "LexerResult::Lexeme(pre)",
        "idx = GreedyAccepting(q)"
      ],
      [
        "PreLexeme",
        "byte = Some(',')",
        "byte_next_row = true"
      ],
      [
        "Scan N = '12'",
        "transition_start_state on ','",
        "comma → ForcedEOI"
      ],
      [
        "Scan comma",
        "byte_next_row = false",
        "expect another N"
      ]
    ]
  },
  {
    "type": "text",
    "text": "One input byte triggers two scans. It ends the number by failing, then belongs only to the comma."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
