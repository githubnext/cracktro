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

## Runtime accessibility features

The Cracktro runtime provides several built-in options for viewers:

- **Keyboard navigation:** Deck controls are native buttons with accessible
  names and keyboard-shortcut hints. Keyboard shortcuts, the slide map, search,
  and typed slide numbers provide alternatives to the pointer-only slide dots.
  Focus indicators are styled, and the dock's Tab order follows its visual
  rows.
- **Low-vision reading view:** The accessibility settings open from the first
  Tab stop. The reading view presents slide headings, available summaries,
  authored reading blocks (text, code, or tables), and authored captions as a
  reflowing page with Light and Dark palettes. It supports browser text sizing
  and forced-colors preferences. A slide's meaningful visual content still
  needs an adequate authored reading equivalent; the view cannot infer every
  chart, diagram, or animation.
- **Reduced motion:** The runtime honors the system
  `prefers-reduced-motion` preference. Viewers can also disable animations in
  Accessibility settings or use a `motion=0` link. This setting reaches runtime
  slide helpers and reduced-motion CSS rules so transitions can settle without
  animation; authors should still review custom motion and timed content.
- **In-slide step announcements:** Once a step settles, a polite screen-reader
  status announcement describes the step using the slide's description,
  authored step text, or a summary derived from newly shown or removed text.
  It does not move focus. Visual changes that cannot be described from text
  need an authored description.
- **Kiosk playback:** Optional kiosk mode automatically advances through the
  main-line slides in the current view or tour and plays their in-slide steps.
  Captions start on by default; viewers can stop playback with K or Escape.
  Automatic timing may not suit every viewer, so the reading view and manual
  navigation remain available.
- **Captions and voice:** Authored captions appear as a transcript in reading
  view and as an overlay during kiosk playback. Voice is an optional kiosk
  setting that reads those captions from a synchronized recorded track when
  available, or from locally installed browser speech synthesis when
  supported. Voice is not screen-reader step announcement.
- **Color-vision themes:** Viewers can choose derived Dark palettes for protan,
  deutan, or tritan color-vision deficiency families. These are palette
  adjustments, not simulations: authored Light bands, images, and slide-drawn
  canvases are not transformed.

These features provide options, not a guarantee that every deck or interaction
is accessible. Content authors remain responsible for meaningful alternatives,
labels, keyboard operation, and reviewing the rendered result.
See the [runtime accessibility guide](skills/cracktro/mechanics-ui.md#accessibility-settings-and-reading-view)
for keyboard and reading-view details, and the [voice track guide](skills/cracktro/voice.md)
for recorded narration setup.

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
