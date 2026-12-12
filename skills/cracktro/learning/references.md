# Annotated bibliography

Dates below are publication dates. “Review/meta-analysis” summarizes a body of
studies; “controlled study” describes an empirical comparison; “framework” or
“system description” supports a model or design rationale, not necessarily
causal efficacy. Evidence strength is claim-specific and does not guarantee
transfer to adult software engineering workshops.

## Evidence rules

Shared reference for all guides; carry task-specific caveats into outputs.

- Distinguish empirical finding, framework, system description, local design
  inference, and untested hypothesis. Source type is not a universal quality score.
- Record population, intervention/version, comparator, outcome, delay,
  assistance, uncertainty, and limitations. School/university averages do not
  automatically transfer to short adult developer workshops.
- Clicks, completion, chat length, time, logs, artifacts, and automated grades
  are not proof of learning. Separate assisted performance from independent
  retention/transfer; report access/environment failures separately.
- Synthetic learners test assumptions, routes, and state consistency, not
  human efficacy, demographics, cognitive load, or accessibility.
- Do not infer stable traits from one response, prescribe learning styles,
  gate on opaque predictions, or assume choice/games inherently teach.
- Preserve exact R-identifiers, bibliographic metadata, DOI/source links, and
  material qualifications when summarizing. Verify the source before adding
  a stronger claim; avoid citation laundering through secondary summaries.

## Research backlog

Phase 2 design hypotheses, not established findings. Use the
[study protocol](assessment.md#run-a-study); preregister numerical thresholds,
non-inferiority margins, analysis, sample size, and stopping rules before data.

| Hypothesis / comparison | Outcome / predeclared success criterion |
| --- | --- |
| Predict + explain + retrieve vs explain + restudy | Better delayed unassisted score; no meaningful immediate loss |
| Hint-first vs answer-first vs no-AI | Delayed non-inferiority to no-AI within specified margin; better practice time/completion without increased misconception recurrence |
| Independent difficulty controls vs bundled easy/hard; matched competency/exposure | Better delayed transfer or less time to mastery at equivalent accuracy; no added hint dependency/subgroup harm |
| Checkpoint + remediation choice vs linear review | Better dependent-task performance; no material widening of completion/outcome gaps |
| Learner-chosen spaced revisit vs massed review; equal practice time | Better delayed retention; report actual delay, exposure, missed sessions |
| Graph recommendation vs fixed next-lesson list | Better transfer or less time to independent mastery; no added prerequisite failures or reduced perceived agency |

Unresolved: developer skills assessable in short tasks vs authentic work;
transfer across languages/repos/tools; defensible mastery thresholds and
minimum observations; forgetting/context/recency; learner challenge/override
of inferred state; useful adaptivity at small scale; delayed-test attrition;
generalization from school-based studies. Pilot feasibility before efficacy.

## Learning science

- **[R1] Dunlosky, J. et al. (2013).** “Improving Students’ Learning With
  Effective Learning Techniques: Promising Directions From Cognitive and
  Educational Psychology.” *Psychological Science in the Public Interest*,
  14(1), 4–58. [DOI](https://doi.org/10.1177/1529100612453266).
  **Review.** Reviews ten techniques; rates practice testing and distributed
  practice highly useful across the reviewed conditions, while noting
  limitations and less general support for several popular strategies.
- **[R2] Roediger, H. L. & Karpicke, J. D. (2006).** “Test-Enhanced Learning:
  Taking Memory Tests Improves Long-Term Retention.” *Psychological Science*,
  17(3), 249–255. [DOI](https://doi.org/10.1111/j.1467-9280.2006.01693.x).
  **Controlled experiments.** Supports retrieval over repeated study for
  delayed retention in the studied verbal-material tasks; it is not a
  universal result for all skills.
- **[R3] Cepeda, N. J. et al. (2006).** “Distributed Practice in Verbal Recall
  Tasks: A Review and Quantitative Synthesis.” *Psychological Bulletin*,
  132(3), 354–380. [DOI](https://doi.org/10.1037/0033-2909.132.3.354).
  **Meta-analysis.** Spacing effects depend on the interval and retention
  horizon; use it to motivate spaced revisiting, not a fixed optimal schedule.
- **[R4] Agarwal, P. K., Nunes, L. D. & Blunt, J. R. (2021).** “Retrieval
  Practice Consistently Benefits Student Learning: A Systematic Review of
  Applied Research in Schools and Classrooms.” *Educational Psychology
  Review*, 33, 1409–1453.
  [DOI](https://doi.org/10.1007/s10648-020-09595-9). **Systematic review.**
  Applied classroom studies generally support retrieval practice; contexts,
  implementations, and outcome measures vary.
- **[R5] Sweller, J. (1988).** “Cognitive Load During Problem Solving: Effects
  on Learning.” *Cognitive Science*, 12(2), 257–285.
  [DOI](https://doi.org/10.1207/s15516709cog1202_4). **Empirical/theoretical
  foundation.** Explains why means-ends search can consume resources needed
  for schema acquisition; use as a design lens, not a direct load meter.
- **[R6] Atkinson, R. K. et al. (2000).** “Learning from Examples:
  Instructional Principles from the Worked Examples Research.” *Review of
  Educational Research*, 70(2), 181–214.
  [DOI](https://doi.org/10.3102/00346543070002181). **Review.** Supports
  carefully designed worked examples, with learner and task conditions
  affecting their value.
- **[R7] Kalyuga, S. (2007).** “Expertise Reversal Effect and Its
  Implications for Learner-Tailored Instruction.” *Educational Psychology
  Review*, 19, 509–539.
  [DOI](https://doi.org/10.1007/s10648-007-9053-4). **Review/framework.**
  Guidance can become redundant as prior knowledge grows; adaptation needs
  evidence, not fixed learner labels.
- **[R8] Sinha, T. & Kapur, M. (2021).** “When Problem Solving Followed by
  Instruction Works: Evidence for Productive Failure.” *Review of Educational
  Research*. [DOI](https://doi.org/10.3102/00346543211019105).
  **Meta-analysis/review.** Investigates conditions under which problem
  solving before instruction is effective; productive failure is not
  unguided or indefinite struggle.
- **[R9] Bisra, K. et al. (2018).** “Inducing Self-Explanation: A Meta-Analysis.”
  *Educational Psychology Review*, 30, 703–725.
  [DOI](https://doi.org/10.1007/s10648-018-9434-x). **Meta-analysis.** Reports
  an average effect of g=0.55 for self-explanation
  prompts across included studies; prompt and task design still matter.
- **[R10] Chi, M. T. H. et al. (1994).** “Eliciting Self-Explanations Improves
  Understanding.” *Cognitive Science*, 18(3), 439–477.
  [DOI](https://doi.org/10.1207/s15516709cog1803_3). **Controlled study.**
  Learners who generated explanations while studying examples showed improved
  understanding in the investigated science task.
- **[R11] Wisniewski, B., Zierer, K. & Hattie, J. (2020).** “The Power of
  Feedback Revisited: A Meta-Analysis of Educational Feedback Research.”
  *Frontiers in Psychology*, 10, 3087.
  [DOI](https://doi.org/10.3389/fpsyg.2019.03087). **Meta-analysis.** Feedback
  effects vary widely; content and information value matter more than a
  message merely being present.
- **[R12] Kulik, C.-L. C., Kulik, J. A. & Bangert-Drowns, R. L. (1990).**
  “Effectiveness of Mastery Learning Programs: A Meta-Analysis.” *Review of
  Educational Research*, 60(2), 265–299.
  [DOI](https://doi.org/10.3102/00346543060002265). **Meta-analysis.** Across
  108 controlled evaluations, the reported mean
  achievement effect was about 0.52 SD; self-pacing can also increase time
  demands and reduce completion.
- **[R13] Chi, M. T. H. & Wylie, R. (2014).** “The ICAP Framework:
  Linking Cognitive Engagement to Active Learning Outcomes.” *Educational
  Psychologist*, 49(4), 219–243.
  [DOI](https://doi.org/10.1080/00461520.2014.965823). **Framework/review.**
  Distinguishes passive, active, constructive, and interactive engagement;
  visible activity alone is not evidence of constructive thought.
- **[R14] Barnett, S. M. & Ceci, S. J. (2002).** “When and Where Do We Apply
  What We Learn? A Taxonomy for Far Transfer.” *Psychological Bulletin*,
  128(4), 612–637.
  [DOI](https://doi.org/10.1037/0033-2909.128.4.612). **Review/framework.**
  Transfer distance has multiple dimensions; define the changed context before
  classifying an assessment as near or far transfer.
- **[R15] CAST (2024).** *Universal Design for Learning Guidelines, version
  3.0.* [Guidelines](https://udlguidelines.cast.org/). **Design framework.**
  Organizes options for engagement, representation, and action/expression;
  use for barrier review, not as a causal estimate or substitute for
  accessibility testing.

## Adaptive learning and assessment

- **[R16] Corbett, A. T. & Anderson, J. R. (1995).** “Knowledge Tracing:
  Modeling the Acquisition of Procedural Knowledge.” *User Modeling and
  User-Adapted Interaction*, 4, 253–278.
  [DOI](https://doi.org/10.1007/BF01099821). **Model description and empirical
  work.** Introduces BKT-style latent skill mastery estimates from response
  sequences; the estimate depends on skill assignment and model assumptions.
- **[R17] Pelánek, R. (2017).** “Bayesian Knowledge Tracing, Logistic Models,
  and Beyond: An Overview of Learner Modeling Techniques.” *User Modeling and
  User-Adapted Interaction*, 27, 313–350.
  [DOI](https://doi.org/10.1007/s11257-017-9193-2). **Review.** Compares
  learner-modeling families and their assumptions; response prediction and
  learning evidence are distinct.
- **[R18] Pavlik, P. I. Jr., Cen, H. & Koedinger, K. R. (2009).**
  “Performance Factors Analysis—A New Alternative to Knowledge Tracing.”
  *Artificial Intelligence in Education*, 531–538.
  [Proceedings record](https://link.springer.com/chapter/10.1007/978-3-642-03358-3_65).
  **Model study.** Presents a response model using practice factors; predictive
  fit does not by itself establish durable learning or useful adaptation.
- **[R19] de Ayala, R. J. (2009).** *The Theory and Practice of Item Response
  Theory.* Guilford Press. **Measurement text.** A reference for item and
  ability models; IRT requires fit and item-bank assumptions and is not a
  complete learning theory.
- **[R20] Piech, C. et al. (2015).** “Deep Knowledge Tracing.” *Advances in
  Neural Information Processing Systems*, 28.
  [Proceedings](https://papers.nips.cc/paper/5654-deep-knowledge-tracing).
  **Model study.** Applies recurrent neural networks to response sequences;
  stronger prediction does not make latent representations interpretable or
  establish that an intervention improves learning.
- **[R21] Arieli-Attali, M. et al. (2019).** “The Expanded Evidence-Centered
  Design (e-ECD) for Learning and Assessment Systems.” *Frontiers in
  Psychology*, 10, 853.
  [DOI](https://doi.org/10.3389/fpsyg.2019.00853). **Framework.** Connects
  learner/proficiency claims, evidence, tasks, learning processes, and
  assessment validity.

## Simulations, games, and learning systems

- **[R22] de Jong, T. & van Joolingen, W. R. (1998).** “Scientific Discovery
  Learning with Computer Simulations of Conceptual Domains.” *Review of
  Educational Research*, 68(2), 179–201.
  [DOI](https://doi.org/10.3102/00346543068002179). **Review.** Simulation
  discovery benefits from support for hypothesis generation, experimentation,
  and drawing conclusions.
- **[R23] Smith, A. M. et al. (2012).** “A Case Study of Expressively
  Constrainable Level Design Automation Tools for a Puzzle Game.” *FDG 2012*.
  [DOI](https://doi.org/10.1145/2282338.2282370). **System/design study.**
  Refraction demonstrates constraint-based generation and validation of
  educational puzzle levels; guarantees concern the modeled game properties,
  not learner achievement.
- **[R24] Andersen, E. et al. (2013).** “A Mixed-Initiative Tool for Designing
  Level Progressions in Games.” *UIST 2013*.
  [DOI](https://doi.org/10.1145/2501988.2502011). **System/design study.**
  Describes mixed-initiative progression design for Refraction; a progression
  tool is an authoring precedent, not a validated universal sequence.
- **[R25] Murphy, R. et al. (2020).** “Investigating Efficacy, Moderators and
  Mediators for an Online Mathematics Homework Intervention.” *Journal of
  Research on Educational Effectiveness*.
  [ERIC record](https://eric.ed.gov/?id=EJ1254362). **Randomized controlled
  trial.** ASSISTments study in Maine public schools reported math learning
  gains in a package combining online feedback, teacher reports, and
  professional support; details of this intervention and population bound
  generalization.
- **[R26] Graesser, A. C., Wiemer-Hastings, K., Wiemer-Hastings, P. & Kreuz, R.
  (1999).** “AutoTutor: A Simulation of a Human Tutor.” *Cognitive Systems
  Research*, 1(1), 35–51.
  [DOI](https://doi.org/10.1016/S1389-0417(99)00005-4). **System description.**
  Describes mixed-initiative tutorial dialogue; do not equate its constrained
  system with an unrestricted generative tutor.
- **[R27] Wieman, C. E., Adams, W. K. & Perkins, K. K. (2008).** “PhET:
  Simulations That Enhance Learning.” *Science*, 322(5902), 682–683.
  [DOI](https://doi.org/10.1126/science.1161948). **Research program and
  design description.** Presents research-based interactive simulations;
  instructional context and guidance remain important.
- **[R28] Papert, S. (1980).** *Mindstorms: Children, Computers, and Powerful
  Ideas.* Basic Books. **Theory/design foundation.** Constructionist ideas
  motivate learning by making and reflecting; they are not proof that any
  open-ended coding task yields learning.
- **[R29] Wouters, P. et al. (2013).** “A Meta-Analysis of the Cognitive and
  Motivational Effects of Serious Games.” *Journal of Educational Psychology*,
  105(2), 249–265.
  [DOI](https://doi.org/10.1037/a0031311). **Meta-analysis.** Reports a
  positive average effect on learning and retention in included studies, but
  no significant average motivation advantage; results vary by instructional
  supplementation, sessions, and group work.
- **[R30] Kulik, J. A. & Fletcher, J. D. (2016).** “Effectiveness of
  Intelligent Tutoring Systems: A Meta-Analytic Review.” *Review of
  Educational Research*, 86(1), 42–78.
  [DOI](https://doi.org/10.3102/0034654315581420). **Meta-analysis.**
  Supports positive average ITS effects in the included studies; systems,
  populations, and comparators differ.

## AI-assisted learning

- **[R31] Bastani, H. et al. (2025).** “Generative AI without Guardrails Can
  Harm Learning: Evidence from High School Mathematics.” *Proceedings of the
  National Academy of Sciences*, 122(26), e2422633122.
  [DOI](https://doi.org/10.1073/pnas.2422633122) |
  [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/).
  **Large field experiment.** Nearly 1,000 high-school math students used
  either an unrestricted GPT-4 interface, a hint-oriented tutor, or textbook
  practice. Assisted performance rose in both AI conditions; the
  unrestricted group performed worse on the later unassisted exam, while
  losses were mitigated in the guarded tutor arm. The finding is tied to this
  course, population, model, intervention, and follow-up; the published paper
  was corrected in August 2025, so use the corrected record.

## Additional learning and assessment references

- **[R32] Ruitenburg, S. K. et al. (2026).** “A Meta-Analysis of the
  Effectiveness and Boundary Conditions of Retrieval Practice, Distributed
  Practice, and Interleaved Practice in Authentic School Classrooms.”
  *Educational Psychology Review*, 38(1).
  [DOI](https://doi.org/10.1007/s10648-026-10225-5). **Three-level
  meta-analysis.** Synthesizes 233 effect sizes from 53 studies (7,303 learners;
  studies published 2006-2024): average effects g=0.37 for testing, 0.20 for
  spacing, and 0.40 for interleaving. Each was moderated by task, comparison,
  feedback, or assessment conditions; these are school-classroom averages, not
  direct estimates for adult developer workshops.
- **[R33] Zimmerman, B. J. (2002).** “Becoming a Self-Regulated Learner: An
  Overview.” *Theory Into Practice*, 41(2), 64–70.
  [DOI](https://doi.org/10.1207/s15430421tip4102_2). **Theory/review.**
  Describes cyclical forethought, performance, and self-reflection processes;
  supports goal setting and monitoring as a framework, not as a claim that one
  interface feature causes self-regulation.
- **[R34] Paas, F. G. W. C. (1992).** “Training Strategies for Attaining
  Transfer of Problem-Solving Skill in Statistics: A Cognitive-Load Approach.”
  *Journal of Educational Psychology*, 84(4), 429–434.
  [DOI](https://doi.org/10.1037/0022-0663.84.4.429). **Controlled study.**
  Compares conventional practice, completion problems, and worked examples
  with transfer and subjective mental-effort ratings in statistics; the scale
  is a self-report measure, not a sensor-derived cognitive state.

## Recent AI-tutoring research

- **[R35] Han, X., Peng, H. & Liu, M. (2025).** “The Impact of GenAI on Learning
  Outcomes: A Systematic Review and Meta-Analysis of Experimental Studies.”
  *Educational Research Review*, 48, 100714.
  [DOI](https://doi.org/10.1016/j.edurev.2025.100714). **Systematic
  review/meta-analysis.** Synthesizes 337 effect sizes across educational
  levels, subject domains, and instructional contexts; reports a moderate
  overall effect (SMD=0.45, 95% CI [0.43, 0.47]). This pooled result spans
  different GenAI interventions and outcomes; it does not specifically
  establish independent learning or the efficacy of every tutor design.
- **[R36] Xi, L., Zhang, Y. & Wang, Q. (2026).** “Investigating the Effects
  of an LLM-Based
  Socratic Conversational Agent on Students’ Academic Performance and
  Reflective Thinking in Higher Education.” *Computers & Education*, 241,
  105494.
  [DOI](https://doi.org/10.1016/j.compedu.2025.105494). **Randomized study.**
  Reports 94 university students in China randomly assigned to a Socratic
  conversational agent or a non-Socratic conversational agent; the former
  group scored higher on academic achievement and reflective-thinking
  measures. The source does not establish delayed unassisted transfer or
  generalization beyond that course and population.

## Adaptive hypermedia and Refraction experiments

- **[R37] O’Rourke, E., Peach, E., Dweck, C. S. & Popović, Z. (2016).**
  “Brain Points: A Deeper Look at a
  Growth Mindset Incentive Structure for an Educational Game.” *Proceedings
  of the Third ACM Conference on Learning @ Scale*, 51–60.
  [DOI](https://doi.org/10.1145/2876034.2876040). **Large online
  experiment.** Five versions of Refraction's incentive intervention were
  studied with 25,000 children. The study measured persistence and gameplay
  strategies; those outcomes should not be read as direct measures of
  independent fraction learning.
- **[R38] Brusilovsky, P. (2001).** “Adaptive Hypermedia.” *User Modeling and
  User-Adapted Interaction*, 11, 87–110.
  [DOI](https://doi.org/10.1023/A:1011143116306). **Review/framework.**
  Surveys user models that adapt content presentation and navigation to goals,
  preferences, or knowledge; personalization requires explicit design and
  validation, not one universal sequencing policy.

## Upstream workshop

The source reviewed was [githubnext/gh-aw-workshop at commit
`40f83658f373697fb664c0766cd43edfd092b6b4`](https://github.com/githubnext/gh-aw-workshop/tree/40f83658f373697fb664c0766cd43edfd092b6b4).
Immutable source links:

- [Research-driven training node](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/workshop/19-research-driven-training-node.md)
  and [research workflow](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/training-plan-research.md):
  research metadata records focus, primary/secondary sources, curriculum gap,
  and rationale before proposing a lesson.
- [Agentic-workflows agent instructions](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/agents/agentic-workflows.md),
  [workshop authoring workflow](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/workshop-author.md),
  and [skill activity author](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/workshop-skill-activity-author.md):
  domain-specific instructions, scoped authoring tasks, and learner-first
  outcomes and checkpoints.
- [Workshop curriculum](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/workshop/README.md)
  and [welcome lesson](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/workshop/00-welcome.md):
  numbered sequence with optional side paths, lesson objectives, prerequisites,
  and checkpoints. These are structural examples, not imported lesson copy.
- [Workshop order review](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/workshop-order-review.md):
  curriculum ordering, prerequisites, cycles, and feedback loops are analyzed
  as graph properties and findings are verified against actual pages.
- [Curriculum evaluator](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/curriculum-evaluator.md)
  and [quantitative rubric skill](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/skills/curriculum-quantitative-assessment/SKILL.md):
  use readable dimensions for cognitive load, active learning, checkpoint
  quality, scaffolding, and style; metrics help locate issues but require
  contextual human review.
- [Synthetic learner journey](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/workshop-student-simulator.md)
  and [simulator skill](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/skills/micro-environment-simulator/SKILL.md):
  replay explicit profiles and assumptions to detect journey failures; the
  source explicitly distinguishes these from measured learner outcomes.
- [A/B experiments lesson](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/workshop/23-ab-experiments.md)
  and [quality evaluation lesson](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/workshop/27-evaluate-workflow-quality.md):
  compare variants and use explicit quality signals, while remembering that
  output-quality checks do not substitute for learner outcome measures.
- [Skills and domain knowledge lesson](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/workshop/29-skills-and-domain-knowledge.md)
  and [activity author](https://github.com/githubnext/gh-aw-workshop/blob/40f83658f373697fb664c0766cd43edfd092b6b4/.github/workflows/workshop-skill-activity-author.md):
  progressive domain-knowledge discovery, practical outcomes, and checkpoints.

Repository attribution: githubnext, *gh-aw-workshop*, inspected at the
immutable commit above. The GitHub repository metadata returned no declared
license at that revision, and its tree contained no license file. The
collection above summarizes independently generalized process ideas and
links to the source; it does not copy workshop text, agent prompts, code, or
assets. No upstream license is implied.
