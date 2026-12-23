### A valid token can have a zero bit {#verdict}

#### Summary

After '[[x', both modes validate ID 261 for ']]'. Default forcing follows the byte encoder’s split instead. Validation checks the bytes. The mask tells the sampler which IDs it can choose.

#### Keywords

llguidance, verdict, validation, sampling mask, no_forcing, show evidence

#### Captions

- Back at the opening list, ']' finished '[12' but ']0' failed on the extra zero. Here no byte fails.
- Follow either path from '[[x'. Two copies of ID 93 and one copy of ID 261 reach the same accepting state.
- Does validation guarantee a sampling choice? No. Default forcing offers only 93. With no_forcing, the sampler can start with 93 or 261.

#### Reading

[
  {
    "type": "text",
    "text": "After '[[x', both modes validate ID 261 for ']]'. Default forcing follows the byte encoder’s split instead."
  },
  {
    "type": "text",
    "text": "The split path takes ID 93 ']' to '[[x]' and ID 93 ']' again to '[[x]]'. The combined path takes ID 261 ']]' directly to the same accepting state. At '[[x', the default mask offers only 93, so bit 261 is 0. With no_forcing, the mask offers 93 and 261, so bit 261 is 1."
  },
  {
    "type": "text",
    "text": "Validation checks the bytes. The mask tells the sampler which IDs it can choose."
  }
]

#### Visualization

slide-type: diagram
analytical-intent: comparison
narrative-pattern: reveal
techniques: custom:transition-diagram
composition: sequential
animation: progressive-reveal
