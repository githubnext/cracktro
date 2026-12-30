---
deck: .
category: Research
description: A research-informed guide to predictive test selection, its measurement limits, and a safe prototype path for CI.
tags: CI, test selection, software testing, research, GitHub Actions, gh-aw
slides: slides.md
serve: ../..
publish: references
url: https://githubnext.github.io/cracktro/demos/fastlane/
social-image: https://githubnext.github.io/cracktro/demos/fastlane/og.png
social-image-alt: Predictive Test Selection for CI. A cobalt test lane meets an open gate beside a must-run rail.
audience: CI and workflow engineers with basic Git, pull-request and testing knowledge; no ML background assumed.
imageGeneration: off
visualization: analytical
---

# Predictive Test Selection for CI

## Audience

CI/workflow engineers and test-platform owners deciding whether to prototype
predictive selection for multiple test suites. They know Git, pull requests,
CI cost and basic testing; introduce model, recall and APFD terminology in
plain language. No production gh-aw implementation is evaluated here.

## Creative direction

- **Brief:** Research talk, inferred at 8–10 minutes. Help readers decide
  whether and how to trial self-configuring test selection in gh-aw.
- **Story:** What may we safely defer? → FastLane's described decisions →
  what its metrics do and do not mean → evidence contracts across the field →
  a proposed, reversible gh-aw rollout → prototype measurement first.
- **Skin:** Editorial engineering field guide: warm paper `#F5F2EA`, charcoal
  `#202830`, ink `#253442`, cobalt `#315F82`, restrained ochre `#A86B2D`.
  Literal 2D diagrams, generous margins and tabular numerals. Use a small
  lane-and-gate line motif only for navigation; never as data encoding.
- **Cracktro-ness:** One continuous, quiet signal soundtrack; an audience-
  operable synthetic policy gate; keyboard, touch and reduced-motion paths.
  No product mascots, third-party logos, generated imagery or implied live
  predictions.

## Storyboard

- **decision** (`decision`): Enter with a delayed PR and a choice to run all
  tests or defer work. Establish the all-tests comparison, must-run checks and
  false-skip consequence; exit by asking which decisions a selector makes.
  Audience action: name one non-negotiable test.
- **fastlane** (`fastlane-flow`, `reported-denominators`, `commrisk-roc`,
  `precision-tradeoff`): Enter with one reported industrial system; trace its
  commit-risk, correlated-outcome and runtime decisions plus background
  validation. Move from integrated flow to metric definitions, then ranking
  and threshold tradeoff; exit with the rule that AUC is not a safe operating
  point. Show all three FastLane figures, label figures as reported, and preserve
  the unresolved specification and baseline discrepancies.
- **landscape** (`contracts-history`, `labels-and-ground-truth`,
  `units-and-costs`, `dependency-overhead`): Enter with the question of whether
  other percentages settle the decision. Group all added studies by signal,
  selection granularity and evaluation contract, keeping populations, labels,
  units and live/simulated status adjacent. Explain co-change training labels
  separately from failure-based evaluation; exit without a leaderboard.
- **prototype** (`proposed-portfolio`, `marginal-value`, `paired-evidence`,
  `synthetic-control`, `rollout-gate`): Enter with reusable signals, not a
  validated gh-aw design. Compare overlapping and distinct regression catches
  in a synthetic replay before proposing a local shadow trial.
  Propose a mandatory-test rail, conservative fallback, audit and rollback.
  Let readers test a clearly synthetic budget/evidence gate; exit with the
  local paired evidence needed before changing execution.
- **finale** (`finale`): Resolve to “Prototype the measurement first. Change
  selection only when local evidence shows worthwhile cost reduction within
  an approved missed-failure budget—and fallback still works.” One visual,
  one takeaway, no recap.

## References and evidence

FastLane is the pinned anchor: *FastLane: Test Minimization for Rapidly
Deployed Large-Scale Online Services*, PDF SHA-256
`1f29263afb7dbdce91c53db0887395e2ae35d6c9b31006725a27b3e80cf65fb0`.
The title slide keeps the paper title, title-page author order and Microsoft
Research affiliation, plus verified ICSE 2019/DOI metadata; its sole tagline
is “A skipped test is an engineering decision, not a successful test.”
The additional papers and Mozilla engineering report are separately cited.
Reported values retain their own populations and denominators; they are not a
leaderboard. No result is independently reproduced. Full-text access was
incomplete for several added sources. The gh-aw architecture and rollout are
proposals, not implemented or validated features.

## Confirmed and inferred

- **Confirmed:** The user requested a deck anchored in the FastLane paper and
  expanded to the predictive-test-selection research landscape and gh-aw
  workflow implications.
- **Inferred:** Audience, 8–10 minute duration, editorial visual treatment,
  interaction and final takeaway above. These choices favor measurement clarity
  and do not imply approval to publish.

## Acceptance

Readers can distinguish prediction accuracy, test recall, commit/session
detection, APFD, test-runtime savings, build duration, task count and pipeline
wall-clock. They can identify what each cited study actually measured, name a
must-run/fallback rule, and state what local shadow evidence would be required
before any selection changes execution. Keep every caveat visible beside its
claim; no hover-only evidence. Preserve legible labels in both themes and with
reduced motion. The synthetic control is clearly labeled and never represents
measured repository data.

## Production

1. Finish story and metaphor review; keep the three FastLane figures mapped to
   `fastlane-flow`, `commrisk-roc` and `precision-tradeoff`.
2. Register only verified references and build the shell from this workspace
   member.
3. Produce and integrate one slide at a time; regenerate metadata after each.
4. Run independent fact, story, accessibility, interaction, liveness and Rank
   reviews on the integrated revision; repair through a fresh one-slide task.
5. Keep the deck local and unpublished unless publication is explicitly
   authorized.

## Skill

This repository workspace uses the source skill at `skills/cracktro`; do not
add a runtime pin or another workflow.

## Docs system

Workspace config: `cracktro.workspace.json`; member: `demos/fastlane`;
source layout and slides live in that member. The workspace engine is built
from this checkout.

## Deployment

The existing GitHub Pages workspace serves members beneath
`https://githubnext.github.io/cracktro/`. This deck is not being published by
this task.

## Preview

Run `node skills/cracktro/workspace.mjs preview demos/fastlane --port 0` from
the repository root.

## Integrations

Bibliography and reading metadata are generated from the member's references
and slides. No external dataset, private paper capture, voice track or custom
test fixture is included.

## Before publishing

Run workspace validation and the required paper/deck finish reviews on the
same revision, inspect the generated social card and links, then obtain
explicit publication authorization. Do not copy source PDFs or unlicensed
figures into the published site.
