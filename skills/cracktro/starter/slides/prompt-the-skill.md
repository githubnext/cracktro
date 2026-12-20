### One prompt loads only the guides it needs {#prompt-the-skill}

#### Summary

The /cracktro skill keeps its SKILL.md core always loaded and lets each prompt pull only the guides its task needs; name the skill, the outcome and the slide id.

#### Keywords

/cracktro, slash command, prompt, SKILL.md, router, reference guides, on demand, lazy loading, brand.md, theme.md, a11y.md, speaker-notes.md, slide id

#### Captions

- So what should you actually say to the agent?
- Less than you'd think. Its core rules ride along on every task; the rest of the skill stays on disk until a prompt asks for it.
- So asking for a skin loads different guides than asking about notes?
- Right: the colour guides load, then swap out for one notes guide. That swap is the whole trick.
- Then my prompt just needs the skill, the outcome and the slide id?
- That's it. The core does the routing.

#### Reading

[
  {"type": "text", "text": "The /cracktro skill's core file, SKILL.md, is always loaded. Its reference-file table and rules route each task to the guides it needs; the other guides stay on disk. A prompt such as \"Use /cracktro to add a high-contrast skin for a bright projector\" matches colour, contrast, skins and themes, so brand.md, theme.md and a11y.md load. \"Use /cracktro to tighten the speaker notes on #kiosk-captions-and-voice\" swaps them for speaker-notes.md alone. A good prompt names the skill, the outcome and the slide id."},
  {"type": "table", "caption": "Two example prompts and the guides they load", "columns": ["Prompt", "Guides loaded besides SKILL.md"], "rows": [["Use /cracktro to add a high-contrast skin for a bright projector", "brand.md, theme.md, a11y.md"], ["Use /cracktro to tighten the speaker notes on #kiosk-captions-and-voice", "speaker-notes.md"]]}
]

#### Visualization

slide-type: diagram
narrative-pattern: contrast, journey
techniques: flow-diagram
composition: single
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 84.2
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 2
fingerprint: 8c7905c4b25e
rubric: 1
ranked: 2026-12-08
fix: visual-language.md direct-labels + highlight: mute the 14 unloaded guide names to a count so only the swapping LOADED pair carries colour; title "Each prompt swaps in only the guide it names"
