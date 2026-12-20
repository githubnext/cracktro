### Find any slide by name, never by number {#search-map-and-links}

#### Summary

Search finds a slide by its words and an #id link keeps pointing at it when slides are added, while its number shifts.

#### Keywords

search, slash, Ctrl K, fuzzy search, stable id, share link, S key, anchor, slide number, renumbering

#### Captions

- Someone shares a link to this slide by number, then a slide gets added above it. Where does the link go now?
- To the wrong slide: the number shifts every time the deck grows.
- So how should I find and share a slide?
- By name: press slash to search, and S to share its id. That link still lands here, wherever the slide moves.

#### Reading

[
  {"type":"text","text":"The stage shows this slide in a strip of its real neighbours, each with its current number and stable id, then walks three steps."},
  {"type":"table","caption":"Find, share, then add a slide in front","columns":["Step","What you do","What happens"],"rows":[["Search","Press / or Ctrl+K (⌘+K) and type a few words","Matches headings, slide text and notes; Enter opens this slide"],["Share","Press S","The link carries ?slide=search-map-and-links; the address bar already reads #search-map-and-links"],["Add a slide in front","Insert a new slide before this one","Every later number shifts by one, so an old #N link opens the new slide, while #search-map-and-links still lands here"]]},
  {"type":"text","text":"Search by name, share by id. Without an id, the heading's slug is used, so set an id to keep old links working after a rename."}
]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: custom:live-deck-strip, illustration
composition: panels
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 1, memorability 3
fingerprint: e4aff03b8ef3
rubric: 1
ranked: 2026-12-08
why: Voice: captions mostly recite the slide's printed steps (search with slash, share with S, #24 opens the wrong slide) instead of adding perspective; the simulated insertion also lacks a visible illustrative label.
fix: data-stories.md Predict, then reveal: ask 'where does #24 go after an insert?', reveal the renumbering with a visible SIMULATED INSERT label, and let captions say why ids matter for shared links; "A number link breaks on the next insert; an id link never does"
