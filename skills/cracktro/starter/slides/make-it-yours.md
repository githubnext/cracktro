### Your talk replaces this tutorial; the engine stays {#make-it-yours}

#### Summary

This tutorial is scaffolding: delete its slides with their Markdown files and index links and ask the skill for your talk. runtime.js, the skins and themes, and the skill stay, and rerunning the scaffold updates the engine without overwriting deck.js or slides.md.

#### Keywords

next steps, replace, your talk, customize, scaffold, engine update, prompt, finale

#### Captions

- Every band we just walked through lives in two files. What happens to them now?
- You empty them. You keep everything that made them move: the runtime, the skins, and the skill that wrote them.
- So how does my own talk get started?
- One sentence to the skill, and that blank slide has your topic on it. When the engine improves, rerun the scaffold; it never touches your talk.
- Thanks for joining us, and happy building!

#### Reading

[{"type":"text","text":"A miniature of this tutorial, read live from the deck, shows one row per band and one tile per slide, with this closing slide outlined. Beside it, under Stays: runtime.js for the keys, map, kiosk and voice; the SKINS and THEME data in deck.js, beside the slides; and the cracktro skill, which writes your next slide."},{"type":"text","text":"The tiles collapse into one blank slide while the Stays side is unchanged: delete each slide with its Markdown file and index link, keeping one as a reference if you like. At the peak the prompt types in, Use the cracktro skill to replace the tutorial with a talk about your topic, and the blank slide takes your topic as its title. Finally, rerunning the scaffold refreshes runtime.js and never overwrites deck.js or slides.md."}]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: custom:live-slide-map, illustration
composition: juxtaposed
animation: morph, progressive-reveal
devices: highlight, annotation, direct-labels
continuity: reuses the live slide-map tiles from the slide map slide as a callback to the whole tutorial

#### Rank

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 51bcc5470ecc
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md 'Transform pipeline' with visual-language.md `transformation` object continuity: empty the tutorial tiles into one '<your topic>' tile while the STAYS column stays lit, so the callback reads as a distinct turn rather than a second slide map; title "Empty two files; the engine and the skill stay running"
