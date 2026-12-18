# Year in Review: what the evidence supports

An observed GitHub event can anchor a memory. It cannot tell us how hard
someone worked, what they learned, how they felt, or who mattered most.
Start with **“What changed in the work I can see?”** and let the person
decide what it meant.

This is a targeted reading guide, not a systematic review or a benchmark.
The linked papers supply the questions, methods and results. **Limits**
include threats when transferring those results to a single person's year;
**Story** is a proposed editorial and visual treatment, not a finding or a
promise that a particular collector has the data. Omit a story without its
inputs. Examples are prompts, not claims about a real person.

## Reading repository traces

<a id="R1"></a>

### R1 · [The SPACE of Developer Productivity: There’s more to it than you think](https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/)

Forsgren et al., *ACM Queue*, 2021.

- **Question and method.** How should teams measure developer productivity?
  A framework synthesizing research and examples of measures at different
  levels, not a newly mined cohort, fitted model or validated scoring rule.
- **Result.** Satisfaction and well-being, performance, activity,
  communication and collaboration, and efficiency and flow are distinct.
  More visible activity need not mean a better outcome.
- **Limits.** A PR count touches activity; it cannot recover missing
  dimensions. Combining several counts still does not measure satisfaction.
- **Story.** Pair a strip of authored changes with a separate strip of
  reviews given, then ask which change made life easier. Leave the answer
  to the author; no composite score, radar of inferred traits or ranking.

<a id="R2"></a>

### R2 · [The Promises and Perils of Mining GitHub](https://chisel.cs.uvic.ca/pubs/kalliamvakou-MSR2014.pdf)

Kalliamvakou et al., MSR 2014 (conference paper, not the extended study).

- **Question and method.** Do GitHub records mean what miners assume?
  GHTorrent distributions, inspection of a random sample of 434 projects
  and merge heuristics using repository history and discussion checked
  assumptions about projects, activity and integration.
- **Result.** Many repositories were personal, inactive or not software
  projects. Some PRs without a recorded merge had evidence of integration
  by other means.
- **Limits.** Historical platform, imperfect heuristics and uneven project
  activity. The sample's discrepancy is not a correction factor for today's
  API. One repository is not necessarily one project.
- **Story.** Open with a coverage strip showing the observed window and
  exclusions. Use “recorded as merged,” “closed without a recorded merge”
  and “open at snapshot” rather than accepted/rejected. Show unknown
  coverage differently from an observed zero.

<a id="R3"></a>

### R3 · [Social Coding in GitHub: Transparency and Collaboration in an Open Software Repository](https://doi.org/10.1145/2145204.2145396)

Dabbish et al., CSCW 2012.

- **Question and method.** How does visibility affect distributed work?
  Interviews and session walkthroughs with 24 GitHub users; open coding
  compared visible cues, inferences and goals, not statistical prediction.
- **Result.** People used others' traces to infer intent and project
  prospects, coordinate, learn and manage reputation.
- **Limits.** Reports of inferences are not tests of their accuracy.
  A shared repository does not establish collaboration or friendship.
- **Story.** Trace a documented exchange as a short sequence of dated
  marks: change proposed → review received → revision. Label actions, not
  personalities; omit identities unless cleared for the audience.

<a id="R4"></a>

### R4 · [Activity-Based Analysis of Open Source Software Contributors: Roles and Dynamics](https://arxiv.org/pdf/1903.05277)

Cheng and Guo, CHASE 2019.

- **Question and method.** What patterns of work and role changes appear
  in action logs? Across 29 GitHub projects, factor analysis reduced action
  metrics to activities; hierarchical clustering identified roles. Transition counts
  and distances between cluster centers summarized change over 12 periods.
- **Result.** Six activities distinguished four active and five supporting
  roles. Contributors moved between patterns, including broad participation
  and issue fixing.
- **Limits.** The sample, event taxonomy, scale and clustering choices shape
  the labels. They are not stable identities or a promotion ladder.
- **Story.** “What did you do more of this season?” Use aligned quarterly
  bars for reviews, issues and PRs with counts. Compare like windows and
  count each event once within its own series; don't assign a persona.

<a id="R5"></a>

### R5 · [Hidden Figures: Roles and Pathways of Successful OSS Contributors](https://igor.pro.br/publications/journals-pacmhci-TrinkenreichGWS20.pdf)

Trinkenreich et al., *Proceedings of the ACM on Human-Computer Interaction*, CSCW 2020.

- **Question and method.** Which paths into and through OSS are missed by a
  coding-centric account? Qualitative analysis of 17 interviews with
  well-known contributors reconstructed individual career paths rather
  than estimating population frequencies.
- **Result.** Community work such as advocacy, mentoring and licensing
  coexisted with project work. People moved across roles and projects,
  sometimes pursuing several paths at once.
- **Limits.** Recognition-based selection and retrospective accounts
  privilege visible successes. No count of comments establishes mentoring.
- **Story.** Invite a voluntary “work the graph missed” annotation beside
  a timeline, e.g. a workshop the author chooses to remember. Distinguish
  personal recollection from mined events; do not manufacture either.

<a id="R6"></a>

### R6 · [Unveiling Elite Developers’ Activities in Open Source Projects](https://arxiv.org/pdf/1908.08196)

Wang et al., 2019 preprint; [*ACM Transactions on Software Engineering and
Methodology* 29(3), article 16, 2020](https://doi.org/10.1145/3387111).

- **Question and method.** What do contributors with write access do as
  projects grow? The authors inferred privileges from actions in GH Archive
  and GitHub issue events for 20 large projects, grouped monthly events,
  compared activity growth rates with one-way ANOVA and used fixed-effects
  panel regressions to model associations with project outcomes.
- **Result.** Coding was a minority of this group's events. Support and
  communication grew relative to coding. Associations with outcome proxies
  varied: generally negative for nontechnical activity, positive for bug
  fix rate.
- **Limits.** Events are neither time nor effort. Projects in trouble may
  need more coordination; the results don't show that support causes harm.
  Permissions inferred from actions can miss quieter maintainers.
- **Story.** Reveal a second timeline under changes for triage or review.
  Annotate a month where the two diverged, not an inferred change of
  seniority. Never use “elite” as a badge.

<a id="R7"></a>

### R7 · [Will you come back to contribute? Investigating the inactivity of OSS core developers in GitHub](https://doi.org/10.1007/s10664-021-10012-6)

Calefato et al., *Empirical Software Engineering*, online 2021, issue year 2022.

- **Question and method.** When do core contributors pause and return?
  The authors mined coding and noncoding histories across 18 GitHub OSS
  organizations, detected breaks relative to individual patterns, checked
  the state model with a survey and estimated state-transition probabilities
  and odds of disengagement.
- **Result.** Breaks were common. A return could be a code change or
  noncoding participation; even a long absence was not necessarily final.
- **Limits.** A window can end before a return. Planning, private work and
  activity elsewhere need not appear. The paper's state labels describe
  modeled traces, not reasons or personal well-being.
- **Story.** If both endpoints and the interval are covered, mark two
  visits to a project on a calendar ribbon. Say “another review in May,”
  not “back from burnout.” Do not gamify unbroken streaks.

<a id="R8"></a>

### R8 · [An Exploratory Study of the Pull-Based Software Development Model](https://doi.org/10.1145/2568225.2568260)

Gousios, Pinzger and van Deursen, ICSE 2014.

- **Question and method.** What predicts PR integration and elapsed time,
  and why do changes close unmerged? The authors studied GHTorrent, then
  291 selected projects. They examined distributions and correlations,
  compared classifiers including random forests and logistic regression,
  and manually examined closure reasons.
- **Result.** Many changes integrated quickly but times varied widely.
  Timing and competing changes accounted for some closures; technical
  problems were only one explanation.
- **Limits.** Selected early adopters are not a current service target.
  Unresolved PRs lack a final duration. Opening-to-merge includes waiting,
  drafting and revision; it is not review effort.
- **Story.** For PRs opened in the window and recorded merged by the
  snapshot, plot elapsed times as dots with median, sample size and units.
  State how many remain open separately; don't silently drop them from an
  alleged turnaround rate for all work.

<a id="R9"></a>

### R9 · [On the Nature of Commits](https://doi.org/10.1109/ASEW.2008.4686322)

Hattori and Lanza, 2008.

- **Question and method.** How do commit size and maintenance activity
  relate? For 72,351 commits across nine OSS projects, the authors counted
  files, examined size distributions and grouped sizes on an exponential
  scale. They checked message-based classification against manual labels
  using precision, recall and F-measure.
- **Result.** A Pareto-like pattern: many commits touched few files, a few
  touched many. The mix varied by activity; message labels were imperfect.
- **Limits.** A bulk rename, a squash and a one-line fix are incomparable
  as effort. File count is not lines changed; a PR is not a commit.
- **Story.** When per-commit file counts exist, use a labeled binned bar
  chart of small edits and the long tail. Explain bin edges and separate
  missing counts. Let the author pick a tiny change worth remembering.

<a id="R10"></a>

### R10 · [The dynamics of leadership and success in software development teams](https://www.nature.com/articles/s41467-025-59031-7)

Betti et al., *Nature Communications*, 2025.

- **Question and method.** How does the distribution of contributions
  change, and how does turnover relate to project uptake? The study linked
  temporal commit shares in Rust, JavaScript and Python projects to stars
  and package downloads, using rank correlations and Wilcoxon tests of
  growth differences around changes in the leading committer.
- **Result.** Commit activity was often concentrated early. Changes in
  who led by commit count were associated with faster growth in popularity
  measures.
- **Limits.** Most commits does not mean formal leadership; downloads and
  stars are not quality. Association is not a benefit caused by turnover.
  One user's history cannot recover a team's denominator.
- **Story.** With only personal data, invert the lens: show how **your**
  recorded changes shifted between projects in two equal periods with
  paired bars. Call it a change of focus, not a transfer of leadership.

<a id="R11"></a>

### R11 · [AIDev: Studying AI Coding Agents on GitHub](https://arxiv.org/abs/2602.09185v1)

Hao Li, Haoxiang Zhang and Ahmed E. Hassan, arXiv v1, February 2026.
The [paper](https://arxiv.org/html/2602.09185) reports an August 1, 2025
data cutoff; the publication year is not the observation year.

- **Question and method.** What trace data enable study of agent-authored
  changes? The authors assembled GitHub PR records attributed to five
  coding agents, linked repository and developer metadata, and enriched
  a subset with reviews, timelines, commits and related issues. This is
  dataset construction and descriptive counting, not an experiment.
- **Result.** The release reports 932,791 PRs across 116,211 repositories;
  the richer subset has 33,596 PRs from 2,807 repositories with over 100
  stars. These are different populations, not two estimates of AI usage.
- **Limits.** Detectable agent authorship misses invisible assistance.
  Attribution conventions change; the richer sample selects for popularity.
  Neither a bot flag alone nor coding style identifies AI use.
- **Story.** With explicit attribution, show agent-opened PRs reviewed by
  the person as a separate labeled track, linking the two actions by PR ID.
  Never claim human authorship for the agent's work, infer “AI-free” from
  missing evidence, or convert counts to time saved.

## From an observation to a story

<a id="R12"></a>

### R12 · [Narrative Visualization: Telling Stories with Data](https://idl.uw.edu/papers/narrative)

Segel and Heer, IEEE InfoVis 2010.

- **Question and method.** How do graphics balance author direction with
  reader discovery? A design-space analysis classified 58 examples from
  journalism, research and other media by visual and narrative devices.
  This was comparative analysis, not an audience experiment.
- **Result.** Seven genres and structures such as the martini glass (guided
  opening, then exploration), interactive slideshow and drill-down story
  offer different balances of sequence and choice.
- **Limits.** A curated corpus describes possibilities, not an ideal
  number of scenes or a proven attention span.
- **Story.** Begin with a year overview, zoom to a single documented
  exchange, then return to the same overview with that moment marked.
  Offer optional detail after the main sequence, not a compulsory dashboard.

<a id="R13"></a>

### R13 · [Animated Transitions in Statistical Data Graphics](https://jheer.org/publications/2007-AnimatedTrans-InfoVis.pdf)

Heer and Robertson, IEEE InfoVis 2007.

- **Question and method.** Does motion help viewers follow data through
  chart changes? Two controlled experiments compared static and animated
  transitions, including staged changes. Repeated-measures ANOVA and
  follow-up comparisons examined task errors; preferences were also recorded.
- **Result.** Animation often improved target tracking. Staging could be
  preferred without being more accurate, and results differed by chart and
  task.
- **Limits.** Brief laboratory judgments are not year-long recall. The
  study does not justify decorative motion or a universal transition speed.
- **Story.** When sorting project bars, keep each label attached to its
  bar. Separate a reorder from a scale change. Hold a readable final frame
  and provide the same comparison without motion, e.g. two labeled columns.

<a id="R14"></a>

### R14 · [Visualization Rhetoric: Framing Effects in Narrative Visualization](https://www.hullmanlab.northwestern.edu/assets/papers/2011-vis-rhetoric.pdf)

Hullman and Diakopoulos, IEEE InfoVis 2011.

- **Question and method.** How do editorial choices favor interpretations?
  The authors analyzed 51 professionally produced narrative graphics,
  tallied rhetorical techniques and examined two cases in depth.
- **Result.** Selection, aggregation, visual prominence, words and learned
  conventions all affect what a display suggests, even without explicit
  argument.
- **Limits.** Technique frequency is not a measured persuasion effect.
  Readers bring different assumptions to a color or metaphor.
- **Story.** Retitle “best month” as “most recorded reviews submitted.”
  Highlight ties equally on a zero-based monthly bar chart. Say whether
  partial months were excluded and keep the other months visible.

<a id="R15"></a>

### R15 · [What Makes a Visualization Memorable?](https://vcg.seas.harvard.edu/publications/20130101-what-makes-a-visualization-memorable/paper)

Borkin et al., IEEE InfoVis 2013.

- **Question and method.** Which images are recognized after a glance?
  An online repeat-detection task embedded 410 target visualizations among
  fillers. Signal-detection sensitivity (d′) combined hits and false alarms;
  correlations and group comparisons related scores to coded attributes.
- **Result.** Recognition patterns were consistent across viewers.
  Pictograms and distinctive chart forms were associated with higher
  memorability.
- **Limits.** Features co-occurred in existing graphics. Recognizing an
  image is not reading the right number or retaining its meaning.
- **Story.** Give the review chapter one recognizable speech-bubble motif
  beside a directly labeled count. Keep quantity in the text or bar length,
  not in the icon's area.

<a id="R16"></a>

### R16 · [Beyond Memorability: Visualization Recognition and Recall](https://ieeexplore.ieee.org/document/7192646)

Borkin et al., InfoVis 2015; [IEEE TVCG 22(1), 2016](https://www.ccs.neu.edu/home/borkin/publications.html).

- **Question and method.** What do people look at and later describe?
  For a corpus of 393 labeled graphics, the authors analyzed eye movements
  of 33 participants and thousands of descriptions. They compared fixation
  and recognition measures and correlated recognition with description
  quality using Spearman ranks.
- **Result.** Titles were prominent in recall. Supporting text and
  redundant cues helped convey the message; recognition and quality of
  recall were related but not interchangeable.
- **Limits.** Short experimental exposure to static graphics is not
  evidence of durable recall of an animated personal story.
- **Story.** Put the supported takeaway in the title, label the relevant
  mark and repeat the idea in the closing caption. Ask a reader to explain
  what was counted, not just whether they remember the icon.

<a id="R17"></a>

### R17 · [A Stage-Based Model of Personal Informatics Systems](https://doi.org/10.1145/1753326.1753409)

Ian Li, Dey and Forlizzi, CHI 2010.

- **Question and method.** Where do people encounter barriers when
  tracking themselves? Descriptive survey responses from 68 people and
  11 follow-up interviews informed a qualitative model, not an intervention
  trial.
- **Result.** Preparation, collection, integration, reflection and action
  can repeat. An earlier barrier can compromise every later stage.
- **Limits.** Technically engaged self-trackers are not representative
  of everyone. Reflection need not lead to behavior change.
- **Story.** Agree on scope, collect, reconcile duplicates and inspect
  coverage **before** narrating. End with a still of one chosen moment and
  “What would you like to carry forward?” Allow correction or no answer.

## Additional evidence that changes the design

<a id="R18"></a>

### R18 · [A Lived Informatics Model of Personal Informatics](https://pmc.ncbi.nlm.nih.gov/articles/PMC12435389/)

Epstein et al., UbiComp 2015.

- **Question and method.** What happens when tracking fits unevenly into
  everyday life? Descriptive comparisons of physical activity, finance and
  location surveys (105, 99 and 83 respondents respectively) and 22
  interviews examined adoption, switching and lapses.
- **Result.** Tracking and reflection overlap. People stop, switch and
  resume; some still identify as trackers after long gaps.
- **Limits.** These are self-reports outside software development. A lapse
  in recording is not necessarily a lapse in the underlying activity.
- **Story.** Temper [R7](#R7) with a visible break in a timeline where
  collection is incomplete. Prefer two observed moments over an interpolated
  trend or a story about personal absence.

<a id="R19"></a>

### R19 · [Accessible Visualization via Natural Language Descriptions: A Four-Level Model of Semantic Content](https://vis.mit.edu/pubs/vis-text-model/)

Lundgard and Satyanarayan, IEEE VIS 2021.

- **Question and method.** What information do chart descriptions convey
  and what do readers value? Grounded theory coding of 2,147 sentences
  yielded four levels; the authors compared usefulness rankings from blind
  and sighted readers.
- **Result.** Descriptions can identify encodings, statistics, patterns or
  contextual interpretations. Blind readers often prioritized quantitative
  comparisons and trends over speculation or descriptions of marks alone.
- **Limits.** Preferences vary. Ranking a description is not a test of
  accessibility of a particular deck or player.
- **Story.** Pair the review chart with an equivalent text summary naming
  the period, measure, values and direction, not “blue bars rise.” Keep
  the author's explanation separate from this factual description.

<a id="R20"></a>

### R20 · [An algorithmic event: The celebration and critique of Spotify Wrapped](https://doi.org/10.1177/14614448251391301)

Annabell and Rasmussen, *New Media & Society*, online 2025.

- **Question and method.** How do people respond to annual platform
  portraits? Thematic analysis of five creative workshops with 106
  university students examined reactions to personalized listening stories,
  not share-rate or engagement experiments.
- **Result.** Participants described both recognition and misrepresentation.
  Some adjusted listening with future recaps in mind.
- **Limits.** Music and employment have different stakes. A student workshop
  cannot establish willingness to share work activity.
- **Story.** Make the final card a private preview, not an automatic post.
  Let the person replace the selected memory, remove identifiers or skip
  sharing entirely. Don't package a behavioral pattern as an identity.

## Editorial check before playback

1. **Can the claim be recomputed?** Record the source, actor, event unit,
   time zone, window, snapshot, filters and denominator privately. Count
   distinct PRs reviewed separately from review submissions. Compare the
   same unit over the same coverage. If a source is capped or inaccessible,
   qualify a count and omit unsupported superlatives ([R2](#R2), [R8](#R8)).
2. **What would disprove the story?** A quieter commit series alongside
   more reviews could reflect different work, incomplete ingestion or a
   changed workflow. Show the two series, not a diagnosis. If there is only
   one reliable moment, tell that one story ([R1](#R1), [R5](#R5), [R18](#R18)).
3. **Does it survive a still frame and a text-only reading?** The comparison
   and its qualification should remain clear without sound, motion, color
   or hover. Distinctiveness serves the message, not the reverse
   ([R13](#R13)–[R16](#R16), [R19](#R19)).
4. **Who gets to decide?** Ask the subject to check the interpretation and
   audience. Recheck labels, captions and any export for revealing names,
   links or recognizable combinations. Omit questionable details rather than
   relying on pseudonyms ([R3](#R3), [R17](#R17), [R20](#R20)).
