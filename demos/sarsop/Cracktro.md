---
title: "SARSOP: Where to search"
description: Explore a belief tree, decide which routes can be pruned, and find the exception in the original SARSOP benchmark.
category: Robotics
tags: SARSOP, POMDP, robotics, search
deck: public
slides: slides.md
stories: stories
paper: on
url: https://githubnext.github.io/cracktro/demos/sarsop/
social-title: "SARSOP: Where to search"
social-description: Search a belief tree, test a pruning rule, and inspect the original SARSOP benchmark.
social-image: https://githubnext.github.io/cracktro/demos/sarsop/og.png
social-image-alt: A blue and orange belief tree with a branch cut and a destination still reachable.
audience: Robotics and software engineers familiar with basic probability and search, but new to POMDPs.
imageGeneration: off
visualization: analytical
---

# SARSOP: Where to search

## Creative direction

Close one route without losing the destination. Use the same junction to
introduce optimally reachable beliefs, prioritize a successor by its weighted
gap, and show why pruning a strictly inferior action need not remove a belief.
Then predict the Rock Sample exception in the published benchmark and apply
the pruning rule at a fresh fork.

The diagrams and controls are original, synthetic illustrations. The benchmark
uses the paper's reported values, not a run of the later APPL implementation.
