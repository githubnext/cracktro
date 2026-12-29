### D³: Data-Driven Documents {#paper-title}

#### Summary

*D³: Data-Driven Documents* by Michael Bostock, Vadim Ogievetsky and Jeffrey Heer of Stanford University binds data directly to the browser's own document elements instead of a toolkit scenegraph. IEEE Transactions on Visualization and Computer Graphics, 2011.

#### Keywords

D3, Data-Driven Documents, paper title, Bostock, Ogievetsky, Heer, Stanford, IEEE TVCG, DOM, data join

#### Captions

- This talk is about D³: Data-Driven Documents, by Michael Bostock, Vadim Ogievetsky and Jeffrey Heer at Stanford, published in IEEE TVCG in 2011.
- Its claim: bind data straight to the page’s own elements. Three records join to three native rectangles, and each record sets its rectangle’s width.

#### Reading

[
  {"type":"text","text":"D³: Data-Driven Documents. Michael Bostock, Vadim Ogievetsky and Jeffrey Heer. The authors are with the Computer Science Department of Stanford University, Stanford, CA 94305."},
  {"type":"text","text":"Published in IEEE Transactions on Visualization and Computer Graphics, volume 17, issue 12, pages 2301–2309, December 2011. DOI 10.1109/TVCG.2011.185. The paper cites its code as d3.js at mbostock.github.com/d3/ (reference [6]); the project now lives at github.com/d3/d3."},
  {"type":"text","text":"The paper's central claim is representational transparency: rather than hide the scenegraph in a toolkit-specific abstraction, D3 binds input data to arbitrary elements of the standard document object model (DOM). The opening animation shows three synthetic records joining one-to-one to three native SVG rect elements, with each record setting its rectangle's width."}
]

#### Visualization

slide-type: title
techniques: illustration, custom:data-join-marks
composition: juxtaposed
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: d3-paper
  role: supporting
  claim: Title, authors, affiliation and central claim of the paper; D3 binds input data to elements of the native DOM rather than a toolkit-specific scenegraph.
  locator: page 1
  note: Front matter and abstract on page 1 of the authors' PDF; venue, pages and DOI from the publisher record. The record-to-rect animation uses synthetic values.
  display: footer
- ref: d3-project
  role: supporting
  claim: The D3 project repository, cited in the paper as d3.js at mbostock.github.com/d3/ (reference [6]).
  note: The paper's reference [6] URL now points to the project that lives at github.com/d3/d3.
