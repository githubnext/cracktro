# Accessibility

Cracktro is a skill for creating interactive, browser-based data-story decks.
This page describes the Cracktro skill, runtime, and authoring tools; the
accessibility of an individual deck also depends on its content, host page, and
the browser and assistive technology used to view it.

## Priorities

We aim to make decks usable with keyboards and assistive technology, provide
alternatives to visual information, respect reduced-motion preferences, and
make text and controls distinguishable. The skill includes keyboard and
screen-reader authoring guidance, captions and step descriptions, accessibility
settings, and tools for checking rendered decks.

## Supported environments and known limitations

Cracktro does not currently publish a browser and assistive-technology support
matrix. Its automated accessibility checks run in Chromium; this is not evidence
that every browser and assistive-technology combination has been tested.

The accessibility scanner checks rendered slides and interface states with
axe-core, and separate tools check text contrast and focus order. Some content,
including text over images or gradients and WebGL or canvas visualizations,
requires manual review. Scanner results marked incomplete need review, and a
clean scan does not establish WCAG conformance. Individual decks may also have
barriers introduced by their authored content or host integration.

See the [accessibility guide](skills/cracktro/a11y.md) for scanning instructions,
manual review guidance, and known gaps.

## Reporting an accessibility barrier

Report a barrier in a [new GitHub issue](https://github.com/githubnext/cracktro/issues/new).
Include the Cracktro version or commit, the steps to reproduce the barrier, what
you expected and what happened, and the browser, operating system, assistive
technology, and viewport involved when relevant. A small example or a
redacted screenshot can help; please do not include sensitive information.
You do not need to disclose a disability or other personal information.

For a deck generated in another repository, report the issue in that repository
when the barrier is specific to its content or host. If it appears to be caused
by Cracktro itself, report it here and include a minimal reproduction if
possible.

## Contributions and maintenance

Contributors changing runtime controls, rendering, themes, motion, or media
should follow the [accessibility review guide](skills/cracktro/a11y.md), test
relevant keyboard and reduced-motion behavior, and document both automated
results and manual checks. Do not describe a scan as proof of conformance.

The Cracktro maintainers review accessibility reports and update this page as
support, known limitations, and reporting guidance change.
