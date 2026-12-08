# Cracktro

Cracktro is an agent skill for creating and maintaining an interactive, browser-based talk deck. The starter deck demonstrates navigation, animated slides, sound, and presentation controls.

## Requirements

Start in the root of a Git repository. You need Git, Node.js, a GitHub CLI version with `gh skill` (currently in preview), and Python 3 for the local preview. Use a coding agent that supports repository skills; select Claude Opus 5.5 for deck work.

## Install

Install the skill into the repository where you want the deck:

```bash
gh skills add githubnext/cracktro cracktro --agent github-copilot --scope project
```

This installs the skill for GitHub Copilot under `.agents/skills/cracktro/`. For another agent, see `gh skill install --help`.

## Get started

1. Open the repository in your coding agent and ask it to discover the deck layout:

   ```text
   /cracktro Discover this repository's deck layout and create .github/cracktro.md.
   ```

   The skill examines the docs system and deployment, then asks you to confirm the proposed layout. See [setup.md](setup.md) for the manual steps.

2. From the repository root, create the starter deck:

   ```bash
   node .agents/skills/cracktro/scaffold.mjs
   ```

   The scaffold uses `.github/cracktro.md` to choose the deck and slide-list paths. It copies the engine and creates a tutorial deck without overwriting existing talk files. The starter has no scrolling wavy text, and its title slide has no moving bars. Rerunning the scaffold leaves existing talk files unchanged.

3. Run the preview command printed by the scaffold and open its URL. Use the arrow keys for slide steps and Command or Alt with the arrow keys to move between slides. The static preview does not include build-generated captions, JSON-LD, or the slide index.

4. Ask the skill to replace the tutorial with your own content, for example:

   ```text
   /cracktro Build a talk about this repository's agentic workflows.
   ```

Keep the slide list described in `.github/cracktro.md` in sync with the deck. When recorded voice is available, follow [voice.md](voice.md) when adding, removing, or renaming slides or changing captions. Follow the layout's integration and publishing instructions to verify and deploy the finished deck.

To check the preview for issues such as low contrast or undersized controls, run
the [bundled accessibility scan and review checklist](a11y.md).

## Update

Run `gh skill update cracktro`, then rerun the scaffold. The update overwrites local edits to the installed skill; the scaffold replaces engine files but preserves existing talk files. Skills installed with `--pin` are skipped unless unpinned.

For slide design, themes, speaker notes, and verification, see [SKILL.md](SKILL.md).
