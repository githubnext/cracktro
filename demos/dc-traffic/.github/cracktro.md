---
deck: .
category: Systems
description: "Audit a quiet dashboard: the same average load can fill one queue and leave another empty."
tags: systems, networking, performance
slides: slides.md
serve: ../..
publish: references, slides
url: https://githubnext.github.io/cracktro/demos/dc-traffic/
social-title: Network Traffic Characteristics of Data Centers in the Wild
social-description: Audit a quiet dashboard: the same average load can fill one queue and leave another empty.
social-image: https://githubnext.github.io/cracktro/demos/dc-traffic/og.png
social-image-alt: Two output gates show the same 20% average; one queue overflows while the other stays empty.
audience: Software developers who know packets, racks and averages but not network measurement.
imageGeneration: off
thumbnailGeneration: on
visualization: analytical
scheme: light
skin: academic
---

# Network Traffic Characteristics of Data Centers in the Wild

## Audience

Assume packets, racks and averages; teach SNMP counters, packet traces, ON/OFF
periods, link tiers and discards before asking for a diagnosis. Separate what
the authors observed from synthetic demos and from untested explanations.
Keep derivations and locators available on demand.

## Creative direction

- Brief: Audit a quiet dashboard before clearing the network for a slow service.
- Story: Two identical gates get the same average load; only one spills.
- Skin: Academic light paper, dark ink, teal gates, amber overflow and dashed proposed explanations.
- Cracktro-ness: Replay arrivals into a finite queue, flip denominators, and hear one pulse thin to a diagnosis.
Bands / storyboard:
- intro: P1 same average, different queue; predict which gate spills.
- template: P2 instruments → P3 small vs short flows → P4 rack swap → P5 rebin the trace; would one template fit every site?
- dashboard: P6 hot links both ways → P7 day clock → P8 route the same load → P9 discards on quiet links; does a busy core or spare capacity name the troubled output?
- finale: P10 trace the wait; choose the telemetry that separates a queue wait from a dependency wait.
- References: Benson, Akella and Maltz (2010) Figures 1–16, Tables 1–5; Roy et al. (2015) and Zhang et al. (2017) as later qualifications.
- Confirmed: The author-hosted IMC 2010 PDF is the source (SHA-256 0b5d2235…3e4).
- Inferred: Original redrawn vectors only; the ACM notice withholds republishing the paper's figures.
- Acceptance: Predict an overflow under a fixed average, name the denominator of a hot-link statistic, and choose a discriminating measurement without claiming cause.
- Production: Original vectors and synthesized sound, shared workspace runtime over HTTPS, independent review before handoff.
