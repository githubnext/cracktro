# Cracktro references and acknowledgements

This bibliography connects sources from Cracktro's planning sessions and guides
to design choices a deck author can use. The linked guides hold the full
citation lists and explain where the evidence stops. The final section keeps
planning references separate from sources whose influence is documented.

## Storytelling and presentation

See [story craft](story-craft.md#references) and [concept design](story-delight.md).

| Reference | Application in Cracktro |
| --- | --- |
| Aristotle, [*Poetics*](https://classics.mit.edu/Aristotle/poetics.1.1.html) | Build a causal arc from evidence; use reversal and recognition only when the events support them. |
| William Labov and Joshua Waletzky, [*Narrative Analysis: Oral Versions of Personal Experience*](https://doi.org/10.1075/jnlh.7.02nar) (1967; linked reprint, 1997) | Organize a recorded episode into orientation, complication, why it matters, result, and a return to the present. |
| Nancy Duarte, [*Resonate*](https://www.resonatebook.com/chapter-2/) | Contrast what is with what could be; don't promise an outcome the record hasn't earned. |
| Michael Alley, [*The Craft of Scientific Presentations*](https://doi.org/10.1007/978-1-4419-8279-7) | Use a full-sentence assertion and visual evidence instead of a topic heading and a wall of bullets. |
| Robert McKee, *Story*; Paul Joseph Gulino, *Screenwriting: The Sequence Approach*, building on Frank Daniel | Give each slide band its own dramatic question and build toward an answer while the deck's larger question remains open. |
| Brian Chesky, [Airbnb's eleven-star exercise](https://mastersofscale.com/brian-chesky/) | Imagine an unconstrained experience, then work backward to a feasible slide concept. |

## Narrative visualization and graphical perception

See [visual language](visual-language.md#references) and [data stories](data-stories.md#sources).
For temporal charts, the [research synthesis and bibliography](temporal-charts/research.md#sources)
separates evidence about tracking motion from evidence about comparing trends.
The [interactive transit map](temporal-charts/demo.html) illustrates both tasks using original MIT-licensed code and synthetic counts; the cited papers are not bundled or relicensed.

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

## Simulation and reader interaction

See [simulation design](simulation/SKILL.md#references) and [interaction design](interaction-design.md#research-scope-and-license-gate).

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

## Branding and accessibility

| Reference | Application in Cracktro |
| --- | --- |
| [GitHub Brand color](https://brand.github.com/foundations/color) and [typography](https://brand.github.com/foundations/typography); Primer [brand colors](https://primer.style/brand/primitives/color) and [product color tokens](https://primer.style/foundations/color) | Inform the [GitHub reference deck's palette and typography](brand.md). Use the consuming project's identity when making a new deck. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Provides the [accessibility review checklist](a11y.md#wcag-22-review-checklist), including keyboard navigation, focus, and contrast. This is a review standard, not a claim of conformance. |
| Gustavo Machado, Manuel Oliveira, and Leandro Fernandes, [*A Physiologically-based Model for Simulation of Color Vision Deficiency*](https://doi.org/10.1109/TVCG.2009.113) ([project page and matrices](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html)) | Provides the color matrices used by the [dark color-vision themes](theme.md#dark-color-vision-themes), which compensate colors rather than simulate deficient vision. |

## Runtime precedents, inputs, and dependencies

| Reference | Role in Cracktro |
| --- | --- |
| [GitHub Agentic Workflows](https://github.com/github/gh-aw) and its [original Cracktro deck](https://github.github.com/gh-aw/cracktro/) | The skill started in the original deck, whose diagrams and simulations supply [reference slide patterns](slide-patterns.md). Its [runner-queue experiment](https://github.com/github/gh-aw/commit/ae50a24902f7bab9c95882435649be945280bdf3) led to the slider-first example. |
| Demoscene crack intros; [Microsoft ZoomIt](https://learn.microsoft.com/en-us/sysinternals/downloads/zoomit) | Demoscene intros inspired [title openings](slide-patterns.md#title-slide-a-demo-opening); ZoomIt is the precedent for [clearing slide ink when leaving zoom](mechanics.md#tours-presentation-and-overlays). |
| [Git branch graphs](https://git-scm.com/docs/git-log#Documentation/git-log.txt---graph); gh-aw Unified Agent Session recordings | Branch/fork marks inspired the [explorer's lanes](uas-explorer.md). UAS provides the replay data; the [recording guide](refresh/uas-recordings.md) documents `gh aw logs --format jsonl`. |
| [`debug`](https://github.com/debug-js/debug) | Model for the [namespace logging API](debug.md); not a runtime dependency. |
| [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) | Upstream implementation used for [voice generation](voice.md). |
| Microsoft's [MSAGL for JavaScript](https://github.com/microsoft/msagljs) | Supplies [layout for the graph viewer and static diagrams](graph.md). The [companion MSAGL skill](../msagljs/SKILL.md) documents where the engine's defaults need care. |
| Landon Cox, [*Token Efficiency Is Security*](https://githubnext.com/posts/token-efficiency-is-security/) | Source for a [reference slide's subject](refresh/token-efficiency-is-security.md), not a runtime design source. |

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
was considered but excluded at the [interaction guide's rights check](interaction-design.md#research-scope-and-license-gate).
No implementation was reviewed and no patterns were attributed to it.
