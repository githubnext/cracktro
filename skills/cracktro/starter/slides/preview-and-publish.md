### You preview the folder that goes live {#preview-and-publish}

#### Summary

The deck is static files in a folder the layout file names: the scaffold writes it, the deck server previews it at its path under serve with no build, and publishing changes only the origin in front of that same path; rerunning the scaffold recopies the engine and never overwrites the talk.

#### Keywords

.github/cracktro.md, setup.md, scaffold.mjs, serve.mjs, deck, slides, serve, url, static files, no build step, local preview, publishing, docs deploy, Before publishing, canonical URL, Open Graph, engine update, talk files

#### Captions

- Where should a deck live, so the thing you rehearse is the thing people open?
- In a plain folder your docs site already publishes. The skill writes down where, once, so nothing has to guess.
- And the jump from my laptop to the real site?
- Only the address changes. The folder ships as it is, and a later engine update never touches your talk.

#### Reading

[{"type": "text", "text": "One layout file, .github/cracktro.md, names the deck folder (deck) and the folder the deck server serves (serve). scaffold.mjs writes the deck there; serve.mjs previews it with no build step at the deck's path under serve, here /cracktro/. Publishing changes only the origin in front of that path: your docs site's deploy publishes the same folder, and the url key (the published address) fills the canonical and Open Graph links of a new index.html. Follow the layout's Before publishing steps for each change. For an engine update, rerun the scaffold: it recopies runtime.js, pdf.js and fonts/ and never overwrites talk files (index.html, deck.js, deck/, slides/, slides.md)."}, {"type": "code", "text": "---\ndeck: docs/public/cracktro\nserve: docs/public\nurl: https://OWNER.github.io/REPO/cracktro/\n---\n\nnode <skill-dir>/serve.mjs\n# preview: http://127.0.0.1:4329/cracktro/\n# live:    https://OWNER.github.io/REPO/cracktro/"}]

#### Visualization

slide-type: diagram
narrative-pattern: journey, transformation
techniques: custom:address-bar, tree-diagram, code-listing, custom:folder-transfer
composition: juxtaposed
animation: progressive-reveal, morph
devices: highlight, annotation
continuity: The spatial pane shows the same folder moving from preview to publication; the grid retains the address-bar morph.

#### Rank

total: 86
scores: thesis 3, arc 3, focus 1, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 430f972ed961
rubric: 1
ranked: 2026-12-08
why: By the last step the slide prints its narration as prose (docs deploy, Before publishing checks, engine-update rerun), about 126 words, and adds a second message (engine recopy vs kept talk files) beside the preview-equals-live thesis.
fix: visual-language.md direct-labels on the address-bar morph: replace the right panel's sentences with short labels under the bar (serve root → published base, same folder), and leave Before publishing and the engine update to the captions and Reading; title "Only the origin changes; the folder you previewed ships"
