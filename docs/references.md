# Cracktro references and acknowledgements

This bibliography connects sources from Cracktro's planning sessions and guides
to design choices a deck author can use. The linked guides hold the full
citation lists and explain where the evidence stops. The final section keeps
planning references separate from sources whose influence is documented.

## Bibliographies and citation practice

See the [adventure evidence index](adventure/README.md) for the annotated
source-to-decision map and [implementation report](adventure/report.md).

See [authoring a bibliography](../skills/cracktro/bibliography.md). These are
design precedents, not bundled dependencies or claims of full conformance.

| Reference | Application in Cracktro |
| --- | --- |
| [Citation Style Language](https://docs.citationstyles.org/en/stable/specification.html) and [CSL-JSON schema](https://github.com/citation-style-language/schema/blob/master/schemas/input/csl-data.json) | Exchange structured records rather than styled strings. Keep local provenance and slide-specific usage outside each record. |
| [Pandoc citations](https://pandoc.org/MANUAL.html#citations), [Quarto citations](https://quarto.org/docs/authoring/citations.html) and [Zotero export](https://www.zotero.org/support/kb/exporting) | Reuse library keys, put locators on individual citations and generate the bibliography from uses. No Pandoc, Quarto or library account required. |
| [Typst bibliography](https://typst.app/docs/reference/model/bibliography/) and [Schema.org citation](https://schema.org/citation) | Like Typst, separate a reusable library from the rendered list. Cracktro derives uses from ordered slide Markdown, not a document-wide citation syntax. Emit cited `CreativeWork`s on each slide's `hasPart` entry, not private research notes. |
| [Crossref content negotiation](https://www.crossref.org/documentation/retrieve-metadata/content-negotiation/), [DataCite content negotiation](https://support.datacite.org/docs/datacite-content-resolver) and [arXiv identifiers](https://info.arxiv.org/help/arxiv_identifier_for_services.html) | Prefer persistent identifiers to search links. Retrieve metadata explicitly, check the version and store a reviewed snapshot for offline use. |
| [FORCE11 data citation principles](https://doi.org/10.25490/a97f-egyk) and [software citation principles](https://doi.org/10.7717/peerj-cs.86) | Credit the data and software actually used, down to the version, independently of a paper that describes them. |
| [Citation File Format](https://citation-file-format.github.io/), [GitHub's `CITATION.cff` guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-citation-files) and [CodeMeta](https://codemeta.github.io/) | Look for creator-supplied citation metadata and a preferred citation; don't confuse project ownership with authorship. |
| [CiTO](https://sparontologies.github.io/cito/current/cito.html) and [W3C Web Annotation](https://www.w3.org/TR/annotation-model/) | Describe why a slide cites a work and what the citation targets. The local role and target vocabulary is not an ontology serialization. |
| Gao et al., [*Enabling Large Language Models to Generate Text with Citations*](https://arxiv.org/abs/2305.14627) (2023), [ALCE implementation](https://github.com/princeton-nlp/ALCE) | Review support for claims separately from relevance of individual citations. An editorial check, not an automatic truth score. |

Cracktro's roles, step and element targets, reverse links and compact author/year
labels are local choices, not CSL styles. A full processor would require checking
processor and stylesheet licenses, locale data, disambiguation and compatibility
against CSL fixtures; keep that optional and build-time only. Defer RIS and
other import formats until round-trip tests cover repeated authors, types,
version identifiers and lossy conversions; use reviewed CSL-JSON for exchange.

## Learning science and adaptive instruction

Use the [learning task router](../skills/cracktro/learning/index.md) for activity recipes,
adaptation, assessment, system precedents, and the annotated bibliography.
Load only the task-relevant guide; shared evidence rules live in the reference.

## Storytelling and presentation

See [story craft](../skills/cracktro/story-craft.md#references) and [concept design](../skills/cracktro/story-delight.md).

| Reference | Application in Cracktro |
| --- | --- |
| Aristotle, [*Poetics*](https://classics.mit.edu/Aristotle/poetics.1.1.html) | Build a causal arc from evidence; use reversal and recognition only when the events support them. |
| William Labov and Joshua Waletzky, [*Narrative Analysis: Oral Versions of Personal Experience*](https://doi.org/10.1075/jnlh.7.02nar) (1967; linked reprint, 1997) | Organize a recorded episode into orientation, complication, why it matters, result, and a return to the present. |
| Nancy Duarte, [*Resonate*](https://www.resonatebook.com/chapter-2/) | Contrast what is with what could be; don't promise an outcome the record hasn't earned. |
| Michael Alley, [*The Craft of Scientific Presentations*](https://doi.org/10.1007/978-1-4419-8279-7) | Use a full-sentence assertion and visual evidence instead of a topic heading and a wall of bullets. |
| Robert McKee, *Story*; Paul Joseph Gulino, *Screenwriting: The Sequence Approach*, building on Frank Daniel | Give each slide band its own dramatic question and build toward an answer while the deck's larger question remains open. |
| Brian Chesky, [Airbnb's eleven-star exercise](https://mastersofscale.com/brian-chesky/) | Imagine an unconstrained experience, then work backward to a feasible slide concept. |

## From research papers to interactive stories

For extraction choices and limitations see the [PDF reader comparison](../skills/cracktro/paper/dump.md#why-combine-readers)
and the [PromptPex check](../skills/cracktro/paper/dump.md#live-check-promptpex-v2).

### Authoring systems and their evaluations

These are design precedents, not dependencies. The links pin the source
snapshots reviewed, not necessarily the versions used in the experiments.
The evaluations below are the authors' reports; we inspected the repositories
without running their pipelines or reproducing their results. Licenses refer
to repository code, not permission to reuse papers, figures, datasets or voices.

| Reference | Architecture and evaluation | What to try in Cracktro |
| --- | --- | --- |
| Yuhang Chen et al., [*Paper2Web: Let's Make Your Paper Alive!*](https://arxiv.org/abs/2510.15842) (2025) | In [Paper2All](https://github.com/YuhangChen1/Paper2All/tree/0639654f6dc023c0372de5e7f0484e03e5b25c25/Paper2Web), PWAgent refines content and layout iteratively. [Evaluation](https://github.com/YuhangChen1/Paper2All/blob/0639654f6dc023c0372de5e7f0484e03e5b25c25/Paper2Web/Paper2Web-eval/eval_website_pipeline.py) separates connectivity and completeness from model judgments and PaperQuiz. No root or Paper2Web license found; don't copy code. | Walk every path to the result and back. Separately ask which claim a reader can recover and what evidence supports it. A working link doesn't answer either question. |
| Jiacheng Miao et al., [*Paper2Agent: Reimagining Research Papers As Interactive and Reliable AI Agents*](https://arxiv.org/abs/2509.06917) (2025) | [Paper2Agent](https://github.com/jmiao24/Paper2Agent/tree/8c2d059165ef8cdcb70dbea76655b9c2b55b38e6/skills/paper2agent) ([MIT](https://github.com/jmiao24/Paper2Agent/blob/8c2d059165ef8cdcb70dbea76655b9c2b55b38e6/LICENSE)) turns repository tutorials into tested tools exposed through the Model Context Protocol. The paper tests both known results and novel queries; a bundle test alone establishes neither. | Give the reader a known example with a checkable outcome, then change one input. Label a local illustration as such; don't execute a paper's repository or imply the example reproduces its findings. |
| Wei Pang et al., [*Paper2Poster: Towards Multimodal Poster Automation from Scientific Papers*](https://arxiv.org/abs/2505.21497) (NeurIPS 2025) | [PosterAgent](https://github.com/Paper2Poster/Paper2Poster/blob/25e36ea9337d8e96197397d73a2b37538afac213/PosterAgent/new_pipeline.py) ([MIT](https://github.com/Paper2Poster/Paper2Poster/blob/25e36ea9337d8e96197397d73a2b37538afac213/LICENSE)) extracts figures and tables, pairs them with text and partitions a layout tree. The [benchmark](https://github.com/Paper2Poster/Paper2Poster/tree/25e36ea9337d8e96197397d73a2b37538afac213/Paper2Poster-eval) compares author posters, scores visual and textual quality and asks a vision-language model paper questions. | Pair each assertion with its decisive panel and locator before arranging slides. After cutting text, check whether the comparison, units and limitations are still recoverable. |
| Zeyu Zhu, Kevin Qinghong Lin and Mike Zheng Shou, [*Paper2Video: Automatic Video Generation from Scientific Papers*](https://arxiv.org/abs/2510.05096) (2025) | The [pipeline](https://github.com/showlab/Paper2Video/blob/47beb503e24218f8f8b3075f5d2bed7844d199b4/src/pipeline.py) ([MIT](https://github.com/showlab/Paper2Video/blob/47beb503e24218f8f8b3075f5d2bed7844d199b4/LICENSE)) coordinates slides, subtitles, speech and cursor cues. The 101-paper benchmark uses [Meta Similarity, PresentArena, PresentQuiz and IP Memory](https://github.com/showlab/Paper2Video/tree/47beb503e24218f8f8b3075f5d2bed7844d199b4/src/evaluation). | Rehearse the reveal against narration. Pause at the comparison, mute audio and check whether the caption and highlighted marks identify the same evidence. Video scores don't test reader control. |
| Hao Zheng et al., [*PPTAgent: Generating and Evaluating Presentations Beyond Text-to-Slides*](https://arxiv.org/abs/2501.03936) ([EMNLP 2025](https://doi.org/10.18653/v1/2025.emnlp-main.728)) | The [experiment version](https://github.com/icip-cas/PPTAgent/tree/88c29f045ab5b7db331bd8b76cf6efc5f9ea7eee/src) ([MIT](https://github.com/icip-cas/PPTAgent/blob/88c29f045ab5b7db331bd8b76cf6efc5f9ea7eee/LICENSE)) infers slide roles and schemas from examples, outlines, then edits. [PPTEval prompts](https://github.com/icip-cas/PPTAgent/tree/88c29f045ab5b7db331bd8b76cf6efc5f9ea7eee/prompts) distinguish content, design and coherence. | Assign roles such as question, mechanism, comparison and boundary. Review each claim against the paper, each slide for legibility and the sequence for missing reasoning. Don't average away a false claim. |
| Matt Conlen and Jeffrey Heer, [*Fidyll: A Compiler for Cross-Format Data Stories & Explorable Explanations*](https://idl.uw.edu/papers/fidyll) (2022) | [Fidyll](https://github.com/idyll-lang/fidyll/tree/9b84b2287bb9f5559e7da0ab325f569ee9796a86/src) ([ISC](https://github.com/idyll-lang/fidyll/blob/9b84b2287bb9f5559e7da0ab325f569ee9796a86/LICENSE)) parses and normalizes one story for multiple output targets. Seven formative interviews and a markup comparison with Idyll address authoring, not audience comprehension. | Keep the same claim, source and decisive state in the live interaction, reduced-motion path and static explanation. Check each independently. |

### What to measure in a playtest

| Reference | Evidence and limits | Design decision |
| --- | --- | --- |
| Joanna K. Garner and Michael P. Alley, [*How the Design of Presentation Slides Affects Audience Comprehension: A Case for the Assertion-Evidence Approach*](https://pure.psu.edu/en/publications/how-the-design-of-presentation-slides-affects-audience-comprehens/) (*International Journal of Engineering Education* 29(6), 2013, 1564–1579) | Among 110 engineering students the assertion–evidence group showed better comprehension and delayed recall. The study compared slide designs, not headlines in isolation. | Write a sentence the figure can support. Ask readers to explain the mechanism and point to the supporting marks, not repeat the title. |
| M. T. H. Chi and R. Wylie, [*The ICAP Framework: Linking Cognitive Engagement to Active Learning Outcomes*](https://doi.org/10.1080/00461520.2014.965823) (*Educational Psychologist* 49(4), 2014, 219–243) | The framework distinguishes passive, active, constructive and interactive engagement. Moving a slider alone isn't collaborative reasoning. | Ask for a prediction before revealing the result, then a self-explanation. For a pair, observe whether each builds on the other's reasoning. |
| Linda Eckardt and Susanne Robra-Bissantz, [*Playtesting for a Better Gaming Experience: Importance of an Iterative Design Process for Educational Games*](https://aisel.aisnet.org/pacis2018/78/) (PACIS 2018, paper 78) | Across two revisions of an educational game, most EGameFlow dimensions improved. Perceived experience isn't a test of learning or evidence for a particular deck. | Observe unaided attempts, record where readers hesitate or need help, revise one cue and retest. Ask about enjoyment separately from checking explanations. |
| ACM, [*Artifact Review and Badging*](https://www.acm.org/publications/policies/artifact-review-and-badging-current) (v1.1) | Policy, not a study. Archival availability, independent evaluation (functional or reusable) and independent validation of results are separate. Reproduction uses author artifacts; replication does not. | Record the paper version, repository revision, inputs, expected result, actual observation and who checked it. Report missing evidence; neither a public repository nor a successful demo confers a badge. |

**Optimizing a revision.** Before changing the deck, write a held-out question
and a scoring key grounded in the paper, including a boundary case. Compare
baseline and revision on the same task with fresh readers; keep hints and
timing consistent and hide the variant from the scorer. Report correct
explanations, requests for help and time separately, with sample sizes and
failures. Keep a change only if it resolves the observed problem without
losing fidelity or accessibility. Model quizzes and simulated playtests can
flag omissions; without human trials, audience learning remains unmeasured.

## Image direction

### Learning evidence

These studies concern multimedia lessons, not AI images or Cracktro. Ask
what readers can explain or recall separately from which version they like.

| Key | Reference | Evidence and design implication |
| --- | --- | --- |
| `mayer2017` | R. E. Mayer, [*Using multimedia for e-learning*](https://doi.org/10.1111/jcal.12197), *Journal of Computer Assisted Learning* (2017) | Review. Relevant graphics can help learners connect words to what they describe. Identify the relationship the picture explains; this is not a case for a picture on every slide. |
| `fiorella-mayer2021` | L. Fiorella and R. E. Mayer, [*Principles for Reducing Extraneous Processing in Multimedia Learning*](https://doi.org/10.1017/9781108894333.019), *The Cambridge Handbook of Multimedia Learning*, ch. 14 (2021) | Synthesis of coherence, signaling, redundancy and spatial and temporal contiguity. Remove competing detail, cue the relevant part and put its label beside it when it is discussed. Avoid duplicating narration as slide prose; retain accessible captions. |
| `sung-mayer2012` | E. Sung and R. E. Mayer, [*When graphics improve liking but not learning from online lessons*](https://doi.org/10.1016/j.chb.2012.03.026), *Computers in Human Behavior* (2012) | Experiment. Instructive, decorative and seductive graphics all improved satisfaction over no graphics, but only the instructive group outperformed the others on recall. Don't count atmosphere as explanation. |
| `schneider2016` | S. Schneider, S. Nebel and G. D. Rey, [*Decorative pictures and emotional design in multimedia learning*](https://doi.org/10.1016/j.learninstruc.2016.03.002), *Learning and Instruction* (2016) | Experiment. Positive versus negative pictures and school versus leisure settings favored retention and transfer in this task. The comparison was between kinds of decoration, not against no picture. Test the emotional fit rather than assuming decoration always helps or hurts. |

### Production practice

These sources describe craft, accessibility and tools, not evidence that a generated
image improves comprehension. Check the actual crop, labels and continuity
in the deck; a prompt records intent, not what the model delivered.

| Key | Reference | Application in Cracktro |
| --- | --- | --- |
| `adobe-direction` | Emma Gustafson, [*Creative direction: The secret to great AI images*](https://adobe.design/ideas/creative-direction-the-secret-to-great-ai-images), Adobe Design (2026) | Describe composition, material, lighting and mood in reusable terms. Compare drafts against the brief and revise the specific choice that missed. |
| `slide-photos` | *Using photos and illustrations in your slides*, martinfowler.com (exact article unverified; see Sumeet Gayathri Moghe’s [*Never Send The Slides* series](https://martinfowler.com/articles/never-send-slides/) and [*Principles for effective slides*](https://martinfowler.com/articles/never-send-slides/slide-principles.html)) | Rehearse the image with the spoken line. Keep the photograph if it shows something the audience would otherwise have to imagine, not just because it matches a keyword. |
| `wai-images` | W3C Web Accessibility Initiative, [*Images Tutorial*](https://www.w3.org/WAI/tutorials/images/) | Choose alternatives by purpose in context: describe essential information, name the action of a functional image, provide a full equivalent for complex content and use `alt=""` for decoration alone. |
| `openai-image-generation` | OpenAI, [*Image generation*](https://developers.openai.com/api/docs/guides/image-generation) | Check the selected model's supported sizes, formats and editing options before requesting an asset. Use an edit when an existing plate needs a local change. |
| `openai-image-prompting` | OpenAI, [*Image prompting*](https://developers.openai.com/api/docs/guides/image-prompting) and [*GPT Image Generation Models Prompting Guide*](https://developers.openai.com/cookbook/examples/multimodal/image-gen-models-prompting-guide) | Specify subject placement and negative space, identify each reference's role and say what must stay fixed across edits. |

## Narrative visualization and graphical perception

See [visual language](visual-language-references.md#references) and [data stories](data-story-sources.md).
For temporal charts, the [research synthesis and bibliography](../skills/cracktro/temporal-charts/research.md#sources)
separates evidence about tracking motion from evidence about comparing trends.
The [interactive transit map](../skills/cracktro/temporal-charts/demo.html) illustrates both tasks using original MIT-licensed code and synthetic counts; the cited papers are not bundled or relicensed.

| Reference | Application in Cracktro |
| --- | --- |
| Edward Segel and Jeffrey Heer, [*Narrative Visualization*](https://idl.uw.edu/papers/narrative) | Give the presenter a complete path through the story, then let readers explore if they want to. |
| Benjamin Bach and colleagues, [*Narrative Design Patterns for Data-Driven Storytelling*](https://doi.org/10.1201/9781315281575-5) and [*Design Patterns for Data Comics*](https://doi.org/10.1145/3173574.3173612) | Choose reveals, comparisons, journeys, or sequences of panels to serve the takeaway. |
| Leland Wilkinson, *The Grammar of Graphics*; Arvind Satyanarayan and Jeffrey Heer, [*Authoring Narrative Visualizations with Ellipsis*](https://doi.org/10.1111/cgf.12392); Mike Bostock, [*Object Constancy*](https://bost.ocks.org/mike/constancy/) | Compose a chart in layers, vary its state one step at a time, and keep marks identifiable across changes. |
| Financial Times Visual Journalism Team, [*Visual Vocabulary*](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary) | Choose charts by the analytical task, such as ranking, comparison, or change over time. |
| William Cleveland and Robert McGill, [*Graphical Perception*](https://doi.org/10.1080/01621459.1984.10478080) | Prefer position on a shared scale for precise magnitude comparisons over less precise encodings such as angle. |
| Michelle Borkin and colleagues, [*Beyond Memorability*](https://doi.org/10.1109/TVCG.2015.2467732); Cole Nussbaumer Knaflic, [*Storytelling with Data*](https://doi.org/10.1002/9781119055259) | State the takeaway in the title and reinforce it in the visual and caption. Recall is not the same as comprehension. |
| Frank Elavsky, Cynthia Bennett, and Dominik Moritz, [*Chartability*](https://doi.org/10.1111/cgf.14522) | Don't rely on color alone; make each step readable without its animation. |
| Amy Griffin et al., [*A Comparison of Animated Maps with Static Small-Multiple Maps for Visually Identifying Space-Time Clusters*](https://doi.org/10.1111/j.1467-8306.2006.00514.x) (2006) | Use playback when the task is detecting a moving cluster. This result is about coordinated motion, not exact value lookup. |
| George Robertson et al., [*Effectiveness of Animation in Trend Visualization*](https://ieeexplore.ieee.org/document/4658146) (2008); Matthew Brehmer et al., [*A Comparative Evaluation of Animation and Small Multiples for Trend Visualization on Mobile Phones*](https://doi.org/10.1109/TVCG.2019.2934397) (2020) | Keep trends visible for comparison. Static views were faster for analysis in the first study; on phones, small multiples were faster but accuracy depended on the task. |
| Jeffrey Heer and George Robertson, [*Animated Transitions in Statistical Data Graphics*](https://doi.org/10.1109/TVCG.2007.70539) (2007) | Stage changes in chart arrangement to help readers follow marks. Intermediate layouts aren't intermediate observations. |

## Ambient motion

The story determines the pose first. Cracktro adds decorative offsets at render
time using the existing clock. Removing them must leave the same story, data and
interaction state. Amplitudes, periods, weights and glance timing are design
choices, not measured human behavior. Undated web guides were consulted in 2026.

| Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- |
| Eneko Atxa Landa et al., [*Evaluating Idle Animation Believability: A User Perspective*](https://doi.org/10.1002/cav.70116) (2026) | Viewers did not reliably distinguish genuine from acted idle recordings in the ReActIdle study. They judged raw and artist-retouched motion differently. | Judge subtle movement in context. The study tested recordings, not procedural motion; no clips or parameters come from ReActIdle. |
| John Lasseter, [*Principles of Traditional Animation Applied to 3D Computer Animation*](https://doi.org/10.1145/37401.37407) (1987) | Staging and secondary action keep attention on the main action; slow in and out shapes timing. | Ease an occasional glance in and out within a deterministic time window. Keep it subordinate to the authored pose, never a required cue. |
| Epic Games, [*Editing Animation Layers*](https://dev.epicgames.com/documentation/unreal-engine/editing-animation-layers) and [*Blend Spaces in Animation Blueprints*](https://dev.epicgames.com/documentation/en-us/unreal-engine/blend-spaces-in-animation-blueprints-in-unreal-engine) | Additive tracks modify a base animation; blend spaces use inputs to mix samples. These are distinct tools. | Weight individual offsets, then add them to the base pose. No skeletal tracks, clip library or Unreal dependency. |
| Ken Perlin, [*An Image Synthesizer*](https://doi.org/10.1145/325334.325247) (1985) and [*Improving Noise*](https://doi.org/10.1145/566570.566636) (2002) | The first describes coherent procedural noise using lattice gradients; the second revises gradient selection and fixes second-derivative discontinuities. | Vary motion smoothly rather than drawing fresh randomness per frame. Cracktro uses **value noise**, not either Perlin algorithm. |
| Patricio Gonzalez Vivo and Jen Lowe, [*The Book of Shaders*, ch. 11](https://thebookofshaders.com/11/); Unity, [`Mathf.PerlinNoise`](https://docs.unity3d.com/ScriptReference/Mathf.PerlinNoise.html) | The chapter smoothly interpolates adjacent random values in 1D. Unity documents repeatable samples at fixed coordinates in 2D. | Interpolate seeded scalar values along time for drift; use sine and cosine for regular cycles. Borrow repeatability, not Unity's API or range. |
| Daniel Holden, [*Spring-It-On: The Game Developer's Spring-Roll-Call*](https://www.theorangeduck.com/page/spring-roll-call) (2021) | Damped springs smooth changes using initial position and velocity. | No spring to advance or restore on seek: sample the decorative pose directly from time and seed. |
| Holden et al., [*Learned Motion Matching*](https://theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf) (2020); Harvey et al., [*Robust Motion In-betweening*](https://arxiv.org/abs/2102.04942) (SIGGRAPH 2020, arXiv 2021) | The former learns replacements for motion matching operations; the latter synthesizes transitions constrained by sparse keyframes. | Neither task is needed for decorative offsets. No trained model, motion matching or generated story keyframes. |
| Heer and Robertson, [*Animated Transitions in Statistical Data Graphics*](https://idl.uw.edu/papers/animated-transitions) (2007); Kim and Heer, [*Gemini²*](https://idl.uw.edu/papers/gemini2) (2021) | Chart experiments found perceptual benefits for some transitions. Gemini² recommends intermediate chart keyframes and evaluated preference rankings, not comprehension. | Reserve meaningful changes for narrative steps. Neither result justifies idle drift of data marks or claims that decoration improves learning. |
| W3C, WCAG 2.2 (2023), [Understanding SC 2.2.2: Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) and [Technique C39](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) | Nonessential moving information that starts automatically, lasts over five seconds and runs alongside other content needs a pause, stop or hide mechanism. C39 illustrates `prefers-reduced-motion` for interaction-triggered CSS motion (SC 2.3.3), not a substitute for that control. | Honor existing motion controls and return neutral offsets for reduced motion. Neutral export is a separate reproducibility choice, not a WCAG requirement or conformance claim. |

## Adaptive soundtracks

The [soundtrack bibliography](../skills/cracktro/soundtrack-references.md)
separates research on listening and distraction from scoring techniques,
artistic precedents and browser standards. The [composition brief](../skills/cracktro/soundtrack-composition.md)
uses those distinctions to decide where to leave silence. Neither the
research nor the automated grade establishes that music helps a particular
audience understand a talk.

## Execution traces and time-travel debugging

See [execution traces](../skills/cracktro/trace-exploration.md#5-evidence) for the evidence table: Whyline, EXTRAVIS,
CrossCode, ShiViz, TraceDiff, back-stepping, SpaceTime Programming, ZStep, Shneiderman's task taxonomy
and Pernosco/WinDbg product precedents, each with its finding and limit.

## Simulation and reader interaction

See [simulation design](../skills/cracktro/simulation/SKILL.md#references) and [interaction design](../skills/cracktro/interaction-design.md#research-scope-and-license-gate).

| Reference | Application in Cracktro |
| --- | --- |
| Noah Podolefsky and colleagues, [*Implicit Scaffolding in Interactive Simulations*](https://arxiv.org/abs/1306.6544) and [*Factors Promoting Engaged Exploration with Computer Simulations*](https://doi.org/10.1103/PhysRevSTPER.6.020117); [PhET](https://phet.colorado.edu/) | Use a few meaningful controls, visible consequences, and immediate feedback to guide experimentation. |
| Ton de Jong and Wouter van Joolingen, [*Scientific Discovery Learning with Computer Simulations*](https://doi.org/10.3102/00346543068002179) | Ask for a prediction, let the reader test it, and make the outcome interpretable. |
| Richard Mayer, [*Using Multimedia for E-Learning*](https://doi.org/10.1111/jcal.12197) | Remove distractions, signal what matters, and expose complex behavior in steps. |
| John Sterman, *Business Dynamics*; Uri Wilensky, [*NetLogo Models Library*](https://ccl.northwestern.edu/netlogo/models/) | Show stocks and flows directly; use the simplest rules that still produce the behavior you're explaining. |
| Bret Victor, [*Explorable Explanations*](https://worrydream.com/ExplorableExplanations/); Nicky Case, [*Explorable Explanations: Design Patterns*](https://blog.ncase.me/explorable-explanations/); [Explorable Explanations collection](https://explorabl.es/) | Let readers test a claim for themselves after establishing why it matters. |
| [TensorFlow Playground](https://playground.tensorflow.org/) | Keep intermediate model behavior visible while the reader tunes a parameter. |
| Nicky Case, [*The Evolution of Trust*](https://ncase.me/trust/) | Move from a prediction through repeated runs to editable rules. |
| [Observable Framework table selection](https://github.com/observablehq/framework/blob/main/docs/inputs/table.md) | Link a table selection to the chart that explains it. |
| [D3 Drag](https://github.com/d3/d3-drag) | Let readers move the subject itself when placement is the question. |
| Wube Software, *Friday Facts* nos. 361 and 362 | Written design references for showing a running system in tutorials and feature scenes. Use the principle, not Factorio's game content or presentation. |
| Wube Software, *Friday Facts* no. 176 | A case study in explaining a simulation optimization through its invariant. Its reported measurements describe that Factorio example, not general performance benchmarks. |

## Branding and accessibility

| Reference | Application in Cracktro |
| --- | --- |
| [GitHub Brand color](https://brand.github.com/foundations/color) and [typography](https://brand.github.com/foundations/typography); Primer [brand colors](https://primer.style/brand/primitives/color) and [product color tokens](https://primer.style/foundations/color) | Inform the [GitHub reference deck's palette and typography](../skills/cracktro/brand.md). Use the consuming project's identity when making a new deck. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Provides the [accessibility review checklist](../skills/cracktro/a11y.md#wcag-22-review-checklist), including keyboard navigation, focus, and contrast. This is a review standard, not a claim of conformance. |
| Gustavo Machado, Manuel Oliveira, and Leandro Fernandes, [*A Physiologically-based Model for Simulation of Color Vision Deficiency*](https://doi.org/10.1109/TVCG.2009.113) ([project page and matrices](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html)) | Provides the color matrices used by the [dark color-vision themes](../skills/cracktro/theme-schemes.md#dark-color-vision-themes), which compensate colors rather than simulate deficient vision. |

## Runtime precedents, inputs, and dependencies

[Shader authoring](../skills/cracktro/shaders.md) uses typed operations
inspired by [Blender](https://docs.blender.org/manual/en/latest/render/shader_nodes/)
and [TSL](https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language),
and [WebGL uniform reflection](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/getActiveUniform)
for shared layer and material bindings. See the [source and decision register](../skills/cracktro/shaders/references.md)
for verification limits, tradeoffs, licensing and deliberately omitted techniques.

[Cracktro3D](../skills/cracktro/cracktro3d.md) uses [OGL](https://github.com/oframe/ogl)
as its primary architectural precedent, [WebGL2 Fundamentals](https://webgl2fundamentals.org/)
for the native drawing model and [The Book of Shaders](https://thebookofshaders.com/)
for procedural authoring. [MathBox](https://github.com/unconed/mathbox) is a
comparison for mathematical surfaces. The [source register](../skills/cracktro/cracktro3d/references.md)
maps specific passages to decisions, tradeoffs, licensing and deferred alternatives.
None of these projects is a runtime dependency.

| Reference | Role in Cracktro |
| --- | --- |
| [GitHub Agentic Workflows](https://github.com/github/gh-aw) and its [original Cracktro deck](https://github.github.com/gh-aw/cracktro/) | The skill started in the original deck, whose diagrams and simulations supply [reference slide patterns](../skills/cracktro/slide-patterns.md). Its [runner-queue experiment](https://github.com/github/gh-aw/commit/ae50a24902f7bab9c95882435649be945280bdf3) led to the slider-first example. |
| Demoscene crack intros; [Microsoft ZoomIt](https://learn.microsoft.com/en-us/sysinternals/downloads/zoomit) | Demoscene intros inspired [title openings](../skills/cracktro/slide-patterns-title.md#title-slide-a-demo-opening); ZoomIt is the precedent for [clearing slide ink when leaving zoom](../skills/cracktro/mechanics-ui.md#tours-presentation-and-overlays). |
| [Git branch graphs](https://git-scm.com/docs/git-log#Documentation/git-log.txt---graph); gh-aw Unified Agent Session recordings | Branch/fork marks inspired the [explorer's lanes](../skills/cracktro/uas-explorer.md). UAS provides the replay data; the [recording guide](../skills/cracktro/refresh/uas-recordings.md) documents `gh aw logs --format jsonl`. |
| [`debug`](https://github.com/debug-js/debug) | Model for the [namespace logging API](../skills/cracktro/debug.md); not a runtime dependency. |
| [Kokoro-82M](https://github.com/hexgrad/kokoro) | Local [WebGPU voice generation](../skills/cracktro/voice.md) uses its pinned ONNX export. |
| Microsoft's [MSAGL for JavaScript](https://github.com/microsoft/msagljs) | Supplies layout for the [Cracktro graph viewer and static diagrams](../skills/cracktro/graph.md). The [MSAGL reference](../skills/cracktro/msagl/SKILL.md) documents engine behavior; decks use Cracktro's scaffolded, pinned build. |
| Landon Cox, [*Token Efficiency Is Security*](https://githubnext.com/posts/token-efficiency-is-security/) | Source for a [gh-aw reference slide's subject](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/refresh/token-efficiency-is-security.md), not a runtime design source. |

## Code analysis and code graph tours

These sources support the [LSP guide](../skills/cracktro/lsp.md), the [qmd search guide](../skills/cracktro/qmd.md), the [CodeGraph guide](../skills/cracktro/codegraph.md) and the
[graph viewer's](../skills/cracktro/graph.md) code graphs and tours, including the starter deck's gh-aw Go dependency graph.
The tour speed limits in [graph-tours.md](../skills/cracktro/graph-tours.md), about 0.6 screens/s of pan and under one octave/s of zoom,
are Cracktro's own heuristics, tuned in the browser and enforced by a viewer test. None of these sources
states them.

| Reference | Application in Cracktro |
|---|---|
| Microsoft, [*Language Server Protocol Specification 3.17*](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/) | Defines the Content-Length framed JSON-RPC, `initialize` handshake, `documentSymbol`, `definition`, `references` and call hierarchy requests that [`lsp/lsp.mjs`](../skills/cracktro/lsp/lsp.mjs) uses to extract symbol and call graphs. |
| gh-aw [`tools.lsp`](https://github.com/github/gh-aw) (`actions/setup/js/lsp_client.cjs`, `lsp_mcp_*.cjs`) | The client that [`lsp.mjs`](../skills/cracktro/lsp.md) distills: starting a server over stdio, opening documents and querying it per language. |
| [typescript-language-server](https://github.com/typescript-language-server/typescript-language-server), [Pyright](https://github.com/microsoft/pyright) and [gopls](https://go.dev/gopls) | The servers used to evaluate the LSP recipes on TypeScript, Python and Go. gopls extracted the gh-aw package and file graph. |
| Tobi Lütke, [qmd](https://github.com/tobi/qmd) | Local hybrid search over large codebases, used by the [qmd guide](../skills/cracktro/qmd.md) to complement LSP. It fuses BM25 and vector results, then reranks them with a local model. |
| Colby McHenry, [CodeGraph](https://github.com/colbymchenry/codegraph) (1.6.7) | The off-the-shelf code graph in [codegraph.md](../skills/cracktro/codegraph.md): a tree-sitter index in SQLite, queried for callers, impact and affected tests, and exported for `graph.md` by `graph/codegraph-export.mjs`. On gh-aw, 98.8% of the gopls edges also appear in its file graph, and 97.9% of its edges appear in the gopls graph. |
| Stephen Robertson and Hugo Zaragoza, [*The Probabilistic Relevance Framework: BM25 and Beyond*](https://doi.org/10.1561/1500000019) (2009) | Background for qmd's lexical `search`: use exact identifiers when you know the name. |
| Gordon Cormack, Charles Clarke and Stefan Büttcher, [*Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods*](https://doi.org/10.1145/1571941.1572114) (2009) | Background for qmd's hybrid `query`, which merges the lexical and vector rankings. |
| Ulrik Brandes and Christian Pich, [*Eigensolver Methods for Progressive Multidimensional Scaling of Large Data*](https://doi.org/10.1007/978-3-540-70904-6_6) (2006) | PivotMDS, behind MSAGL's `mds` layout, which places the 1,937-node gh-aw graph quickly. Precompute layouts that large. |
| Sergey Pupyrev, Lev Nachmanson, Sergey Bereg and Alexander Holroyd, [*Edge Routing with Ordered Bundles*](https://arxiv.org/abs/1209.4227) (2011) | MSAGL's bundled routing, which gathers dense dependency edges into readable channels. |
| Jacques Bertin, *Semiology of Graphics*; Christopher Healey and James Enns, [*Attention and Visual Memory in Visualization and Computer Graphics*](https://doi.org/10.1109/TVCG.2011.127) (2012) | Basis for [graph-input.md](../skills/cracktro/graph-input.md)'s advice to encode node kinds with icon shape and hue, which readers notice before reading labels. Use only a few distinct values. |
| [GitHub Octicons](https://primer.style/octicons/) | The icon set for code graph nodes, available through `CracktroDeck.aw.icons`. |
| Jarke van Wijk and Wim Nuij, [*Smooth and Efficient Zooming and Panning*](https://doi.org/10.1109/INFVIS.2003.1249004) (2003); d3's [`interpolateZoom`](https://d3js.org/d3-interpolate/zoom); Google Earth's fly-to | The tour camera's zoom out, pan and zoom in path (ρ = √2), with duration proportional to path length so perceived speed stays constant. |
| Bay-Wei Chang and David Ungar, [*Animation: From Cartoons to the User Interface*](https://doi.org/10.1145/168642.168647) (1993) | Slow in and slow out: a tour stop accelerates once, cruises through its path nodes and decelerates once, instead of easing each hop. |

## Repository analysis

This portfolio supports the [repository analysis playbook](../skills/cracktro/repo-analysis.md), the
[issue and PR mining guide](../skills/cracktro/github-usage-mining.md) and the [GitHub Actions guide](../skills/cracktro/github-actions.md).
Each entry says what the source is good for and the pitfall it warns about or carries. Papers describe
populations and associations, not rules for one repository: use them to choose questions and validity
checks, not as benchmarks a deck must meet.

### Methods, sampling and validity

| Reference | Good for | Watch out |
| --- | --- | --- |
| Eirini Kalliamvakou and colleagues, [*The Promises and Perils of Mining GitHub*](https://doi.org/10.1145/2597073.2597074) (MSR 2014) and [*An in-depth study*](https://doi.org/10.1007/s10664-015-9393-5) (EMSE 2016) | The checklist behind [qualifying a repository](../skills/cracktro/repo-analysis.md#2-qualify-the-repository-first). | Most repositories are personal or inactive; PRs merged outside GitHub look unmerged; many projects track issues elsewhere. |
| Christian Bird and colleagues, [*The Promises and Perils of Mining Git*](https://doi.org/10.1109/MSR.2009.5069475) (MSR 2009) | History caveats for commit counts and authorship. | Rebases, squashes and imports rewrite who and when. |
| Meiyappan Nagappan, Thomas Zimmermann and Christian Bird, [*Diversity in Software Engineering Research*](https://doi.org/10.1145/2491411.2491415) (FSE 2013) | Building a representative comparison sample. | Comparisons against "GitHub" in general are unfounded. |
| Nuthan Munaiah and colleagues, [*Curating GitHub for Engineered Software Projects*](https://doi.org/10.1007/s10664-017-9512-6) (EMSE 2017); Ozren Dabic, Emad Aghajani and Gabriele Bavota, [*Sampling Projects in GitHub for MSR Studies*](https://arxiv.org/abs/2103.04682) (MSR 2021) and [SEART GitHub Search](https://seart-ghs.si.usi.ch/) | Filtering engineered projects and drawing matched samples by language, age, size and activity. | Filters encode assumptions; state the criteria. |
| Valerio Cosentino, Javier Luis Cánovas Izquierdo and Jordi Cabot, [*A Systematic Mapping Study of Software Development With GitHub*](https://doi.org/10.1109/ACCESS.2017.2682323) (IEEE Access 2017) | A map of what GitHub studies measure. | Pre-Actions literature; check the date of any finding. |
| Per Runeson and Martin Höst, [*Guidelines for Conducting and Reporting Case Study Research in Software Engineering*](https://doi.org/10.1007/s10664-008-9102-8) (EMSE 2009); Paul Ralph and colleagues, [*Empirical Standards for Software Engineering Research*](https://arxiv.org/abs/2010.03525) ([repository mining standard](https://acmsigsoft.github.io/EmpiricalStandards/docs/?standard=RepositoryMining)) | Treating one repository as a case and reporting sampling, data, filters and threats. | One case explains, it doesn't generalize. |
| Kim Herzig, Sascha Just and Andreas Zeller, [*It's Not a Bug, It's a Feature*](https://doi.org/10.1109/ICSE.2013.6606585) (ICSE 2013) | Why labels and issue types need a manual spot check. | Many issues labelled as bugs aren't bugs. |
| Jacek Śliwerski, Thomas Zimmermann and Andreas Zeller, [*When Do Changes Induce Fixes?*](https://doi.org/10.1145/1083142.1083147) (MSR 2005) | SZZ, the standard heuristic for bug-introducing commits. | Noisy; label any result as heuristic. |

### Datasets and infrastructure

| Reference | Good for | Watch out |
| --- | --- | --- |
| [GH Archive](https://www.gharchive.org/) (public events since 2011, also in BigQuery) | Cross-repository event history and ecosystem baselines. | Event payloads changed over time; no private activity; costs for large BigQuery scans. |
| Georgios Gousios, [*The GHTorrent Dataset and Tool Suite*](https://doi.org/10.1109/MSR.2013.6624034) (MSR 2013) | Reproducing older studies. | Collection stopped in 2019; history only. |
| Yuxing Ma and colleagues, [*World of Code*](https://doi.org/10.1109/MSR.2019.00031) (MSR 2019; [site](https://worldofcode.org/)) | Ecosystem-wide code reuse, author identity and project relationships. | Heavy infrastructure; access through the hosted service. |
| Antoine Pietri, Diomidis Spinellis and Stefano Zacchiroli, [*The Software Heritage Graph Dataset*](https://doi.org/10.1109/MSR.2019.00030) (MSR 2019); [Software Heritage](https://www.softwareheritage.org/) | Archived code provenance across forges. | Code and history, not issues or PRs. |
| [GitHub Innovation Graph](https://innovationgraph.github.com/) ([data](https://github.com/github/innovationgraph)) | Economy- and language-level aggregates for context. | Aggregated by economy and quarter; never a repository metric. |
| [deps.dev](https://deps.dev/) and [ecosyste.ms](https://github.com/ecosyste-ms) | Dependents, dependencies, releases and advisories across package registries. | Dependents are undercounted; downloads include CI and mirrors. |

### Collaboration, flow and people

| Reference | Good for | Watch out |
| --- | --- | --- |
| Laura Dabbish and colleagues, [*Social Coding in GitHub*](https://doi.org/10.1145/2145204.2145396) (CSCW 2012) | Why visible activity shapes collaboration. | Qualitative; signals of attention aren't contribution quality. |
| Georgios Gousios, Martin Pinzger and Arie van Deursen, [*An Exploratory Study of the Pull-Based Software Development Model*](https://doi.org/10.1145/2568225.2568260) (ICSE 2014); Jason Tsay, Laura Dabbish and James Herbsleb, [*Influence of Social and Technical Factors for Evaluating Contribution in GitHub*](https://doi.org/10.1145/2568225.2568315) (ICSE 2014) | PR acceptance and latency factors. | Associations, not causes; external merges distort acceptance. |
| Xunhui Zhang and colleagues, [*Pull Request Latency Explained*](https://arxiv.org/abs/2108.09946) | Which factors relate to PR latency at each stage. | Effects vary by project and stage. |
| Audris Mockus, Roy Fielding and James Herbsleb, [*Two Case Studies of Open Source Software Development*](https://doi.org/10.1145/567793.567795) (TOSEM 2002) | Core/periphery contribution structure. | Pre-GitHub; check patterns, don't assume them. |
| Igor Steinmacher and colleagues, [*Social Barriers Faced by Newcomers*](https://doi.org/10.1145/2675133.2675215) (CSCW 2015) | Questions about newcomer response time and onboarding. | Prior history outside the window is unknown. |
| Guilherme Avelino and colleagues, [*A Novel Approach for Estimating Truck Factors*](https://doi.org/10.1109/ICPC.2016.7503718) (ICPC 2016); Elgun Jabrayilzade and colleagues, [*Bus Factor in Practice*](https://doi.org/10.1145/3510457.3513082) (ICSE-SEIP 2022); [CHAOSS bus factor](https://chaoss.community/kb/metric-bus-factor/) | Estimating knowledge concentration. | Authorship misses tacit knowledge and reviews; never name people. |

### Code evolution

| Reference | Good for | Watch out |
| --- | --- | --- |
| Nachiappan Nagappan and Thomas Ball, [*Use of Relative Code Churn Measures to Predict System Defect Density*](https://doi.org/10.1145/1062455.1062514) (ICSE 2005); Adam Tornhill, [*Your Code as a Crime Scene*](https://pragprog.com/titles/atcrime2/your-code-as-a-crime-scene-second-edition/) and [Code Maat](https://github.com/adamtornhill/code-maat) | Churn hotspots and change coupling. | Hotspots aren't defects; exclude generated files and formatting sweeps. |
| Christian Bird and colleagues, [*Don't Touch My Code!*](https://doi.org/10.1145/2025113.2025119) (FSE 2011) | Ownership as a code-quality question. | Industrial setting; ownership isn't enforced review. |
| [scc](https://github.com/boyter/scc) | Fast size, language and complexity counts on a checkout. | Lines aren't effort or value. |

### Continuous integration and GitHub Actions

| Reference | Good for | Watch out |
| --- | --- | --- |
| Bogdan Vasilescu and colleagues, [*Quality and Productivity Outcomes Relating to Continuous Integration in GitHub*](https://doi.org/10.1145/2786805.2786850) (FSE 2015); Michael Hilton and colleagues, [*Usage, Costs, and Benefits of Continuous Integration in Open-Source Projects*](https://doi.org/10.1145/2970276.2970358) (ASE 2016) | Questions a CI story can ask: throughput, caught defects, cost. | Travis CI era; check whether results hold for Actions. |
| Moritz Beller, Georgios Gousios and Andy Zaidman, [*TravisTorrent*](https://doi.org/10.1109/MSR.2017.24) (MSR 2017); Thomas Durieux and colleagues, [*An Analysis of 35+ Million Jobs of Travis CI*](https://doi.org/10.1109/ICSME.2019.00044) (ICSME 2019) | Failure classes, restarts and flakiness. | Classify failures before computing rates. |
| Timothy Kinsman and colleagues, [*How Do Software Developers Use GitHub Actions to Automate Their Workflows?*](https://arxiv.org/abs/2103.12224) (MSR 2021); Alexandre Decan and colleagues, [*On the Use of GitHub Actions in Software Development Repositories*](https://doi.org/10.1109/ICSME55016.2022.00029) (ICSME 2022) | Common workflow roles, triggers and actions, which inform [pipeline roles](../skills/cracktro/github-actions.md#2-map-the-pipeline). | Usage counts aren't quality. |
| Mairieli Wessel and colleagues, [*GitHub Actions: The Impact on the Pull Request Process*](https://doi.org/10.1007/s10664-023-10369-w) (EMSE 2023) | Before/after questions when Actions arrive. | Effects differ across projects. |
| Islem Bouzenia and Michael Pradel, [*Resource Usage and Optimization Opportunities in Workflows of GitHub Actions*](https://doi.org/10.1145/3597503.3623303) (ICSE 2024) | Duration, cost and waste questions. | Billed minutes aren't public; use duration. |
| Igibek Koishybayev and colleagues, [*Characterizing the Security of GitHub CI Workflows*](https://www.usenix.org/conference/usenixsecurity22/presentation/koishybayev) (USENIX Security 2022); GitHub Security Lab, [*Preventing pwn requests*](https://securitylab.github.com/resources/github-actions-preventing-pwn-requests/); [actionlint](https://github.com/rhysd/actionlint), [zizmor](https://github.com/zizmorcore/zizmor) | Permissions, pinning, untrusted input and `pull_request_target` checks. | Static findings are candidates; confirm before claiming a vulnerability. |

### Bots and coding agents

| Reference | Good for | Watch out |
| --- | --- | --- |
| Mairieli Wessel and colleagues, [*The Power of Bots*](https://doi.org/10.1145/3274451) (CSCW 2018) | Roles bots play in projects. | Bot work isn't human workload. |
| Mehdi Golzadeh and colleagues, [*A Ground-Truth Dataset and Classification Model for Detecting Bots in GitHub Issue and PR Comments*](https://doi.org/10.1016/j.jss.2021.110911) (JSS 2021; [BoDeGHa](https://github.com/mehdigolzadeh/BoDeGHa)); Tapajit Dey and colleagues, [*Detecting and Characterizing Bots that Commit Code*](https://doi.org/10.1145/3379597.3387478) (MSR 2020) | Finding bots that a `[bot]` suffix misses. | Classifiers err; keep unknown apart. |
| Runzhi He and colleagues, [*Automating Dependency Updates in Practice*](https://arxiv.org/abs/2206.07230) (Dependabot) | Interpreting update-bot PR flow. | Merged update PRs aren't security outcomes. |
| Hao Li, Haoxiang Zhang and Ahmed E. Hassan, [*The Rise of AI Teammates in Software Engineering 3.0*](https://arxiv.org/abs/2507.15003) (AIDev dataset); Miku Watanabe and colleagues, [*On the Use of Agentic Coding*](https://arxiv.org/abs/2509.14745) | Agent-authored PR cohorts and acceptance questions. | Preprints; agent detection depends on author and branch conventions. |

### Popularity, health and security metrics

| Reference | Good for | Watch out |
| --- | --- | --- |
| Hudson Borges and Marco Tulio Valente, [*What's in a GitHub Star?*](https://doi.org/10.1016/j.jss.2018.09.016) (JSS 2018); Hao He and colleagues, [*Six Million (Suspected) Fake Stars in GitHub*](https://arxiv.org/abs/2412.13459) | Reading star curves as attention. | Stars aren't usage; fake-star campaigns exist. |
| [CHAOSS metrics](https://chaoss.community/kb-metrics-and-metrics-models/); Sean Goggins, Kevin Lumbard and Matt Germonprez, [*Open Source Community Health*](https://doi.org/10.1109/SoHeal52568.2021.00010) (SoHeal 2021); [Augur](https://github.com/chaoss/augur); Santiago Dueñas and colleagues, [*GrimoireLab*](https://doi.org/10.7717/peerj-cs.601) (PeerJ CS 2021) | Metric definitions, and narratives that give metrics meaning. | A metric needs the question and story it answers. |
| Nicole Forsgren and colleagues, [*The SPACE of Developer Productivity*](https://doi.org/10.1145/3454122.3454124) (ACM Queue 2021); [DORA metrics](https://dora.dev/guides/dora-metrics/) | Several dimensions of productivity and delivery performance. | Activity alone isn't productivity; DORA needs production deployment data. |
| [OpenSSF Scorecard](https://github.com/ossf/scorecard) ([checks](https://github.com/ossf/scorecard/blob/main/docs/checks.md)); Nusrat Zahan and colleagues, [*OpenSSF Scorecard: On the Path Toward Ecosystem-wide Automated Security Metrics*](https://arxiv.org/abs/2208.03412); [criticality score](https://github.com/ossf/criticality_score) | Automated supply-chain posture checks. | Heuristics; a score isn't security; some checks need admin-only settings. |
| GitHub REST API: [community profile](https://docs.github.com/en/rest/metrics/community), [repository statistics](https://docs.github.com/en/rest/metrics/statistics), [dependency graph SBOM](https://docs.github.com/en/rest/dependency-graph/sboms) | Read-only repository signals used in the playbook. | Statistics exclude merge commits and are cached; a missing file isn't a missing practice. |

## Planning references and exclusions

These items were recovered from planning notes or related skill material. They
are useful reading, but the current guides do not establish that they shaped a
shipped feature.

| Reference | Planning topic |
| --- | --- |
| Kurt Vonnegut, [*Shapes of Stories*](https://www.youtube.com/watch?v=oP3c1h8v2ZQ); Viktor Shklovsky, *Art as Technique* | Emotional arcs and making a familiar mechanism look unfamiliar through metaphor. |
| Jessica Hullman, Robert Kosara, and Heidi Lam, [*Finding a Clear Path*](https://doi.org/10.1111/cgf.13194) | Ordering related views into coherent visualization sequences. |
| Zehua Zeng and Leilani Battle, [*A Review and Collation of Graphical Perception Knowledge for Visualization Recommendation*](https://doi.org/10.1145/3544548.3581349); Zeng and colleagues, [*Too Many Cooks*](https://doi.org/10.1109/TVCG.2023.3326527) | Selecting visual encodings and reconciling conflicting recommendation rules. |
| GitHub Brand [attributes](https://brand.github.com/brand-identity/attributes), [accessibility](https://brand.github.com/foundations/accessibility), [layouts](https://brand.github.com/graphic-elements/layouts), [diagrams](https://brand.github.com/graphic-elements/diagrams), [iconography](https://brand.github.com/graphic-elements/iconography), [motion](https://brand.github.com/motion/principles), [web design](https://brand.github.com/brand-in-action/web), and [experiential design](https://brand.github.com/brand-in-action/experiential) | Further reading from related brand-adaptation material. |
| [Agent Skills specification](https://agentskills.io/specification) | Format reference for skill packaging, not a slide-design influence. |

Bartosz Ciechanowski's [*Mechanical Watch*](https://ciechanow.ski/mechanical-watch/)
was considered but excluded at the [interaction guide's rights check](../skills/cracktro/interaction-design.md#research-scope-and-license-gate).
No implementation was reviewed and no patterns were attributed to it.
