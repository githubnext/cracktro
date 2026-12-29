### SARSOP: Efficient Point-Based POMDP Planning by Approximating Optimally Reachable Belief Spaces {#title}

#### Summary

SARSOP, by Hanna Kurniawati, David Hsu and Wee Sun Lee of the National University of Singapore, appeared in Robotics: Science and Systems IV in 2008. It plans under uncertainty by sampling near the beliefs an optimal policy can reach rather than across the whole belief space.

#### Keywords

SARSOP, title, RSS 2008, Robotics: Science and Systems IV, Kurniawati, Hsu, Lee, National University of Singapore, POMDP, point-based planning, optimally reachable belief space, belief tree, APPL

#### Captions

- A robot can’t see its full state, so it plans over beliefs. There are far too many to visit. Which ones are worth sampling?
- The ones an optimal policy can actually reach. SARSOP grows its belief tree toward them and leaves the rest unexplored.

#### Steps

none

#### Reading

[
  {"type":"text","text":"SARSOP: Efficient Point-Based POMDP Planning by Approximating Optimally Reachable Belief Spaces. Hanna Kurniawati, David Hsu and Wee Sun Lee, Department of Computer Science, National University of Singapore, Singapore 117590, Singapore. Published in Robotics: Science and Systems IV (2008), DOI 10.15607/RSS.2008.IV.009."},
  {"type":"text","text":"An original schematic grows a belief search tree from the initial belief b₀. Branches inside a highlighted band, the optimally reachable beliefs R*(b₀), extend to full depth. Branches outside it, still within the reachable beliefs R(b₀), stop after one or two levels and fade. A marker repeatedly travels from b₀ along a deep branch inside the band. The picture is illustrative, not a recorded run of the algorithm."},
  {"type":"text","text":"The paper names a software package implementing the algorithm. The linked APPL repository is a later release from the same National University of Singapore group, pinned to one commit; the deck does not run it."}
]

#### Visualization

slide-type: title
analytical-intent: flow
narrative-pattern: transformation
techniques: illustration
composition: juxtaposed
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: sarsop-2008
  role: supporting
  claim: The paper's title, authors, affiliation and its idea of sampling near optimally reachable belief spaces.
  locator: page 1
  note: Title, author list, affiliation and abstract on PDF p. 1. Venue, year and DOI come from the Crossref record for the DOI; the page itself doesn't print them. The belief tree is an original schematic.
  display: footer
- ref: appl-code
  role: implementation
  claim: The APPL toolkit is a C++ implementation of SARSOP, copyrighted by the National University of Singapore and citing the RSS 2008 paper.
  locator: lines 4-12
  note: README.md at the pinned commit links the same motion.comp.nus.edu.sg download page the paper names; the GitHub repository is a later release.
  display: footer
