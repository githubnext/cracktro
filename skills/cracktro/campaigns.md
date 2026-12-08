# Campaigns: detecting them and giving each a band

Load this guide when the repository's agentic workflows (AWs) include campaigns. It extends
`default-deck.md` phases 2 to 4; clustering, storytelling, number rules and refresh plans still apply.

A campaign is one outcome rolled out across many target repositories by an orchestrator AW that selects and
dispatches, plus one or more independently dispatchable worker AWs that each act on one dispatched target
([Central Agentic Ops](https://github.com/githubnext/gh-cao), `gh cao`).

## 1. Detect campaigns (phase 2)

Detect campaigns after listing the AWs, from parsed YAML and JSON (never by regular expressions or names
alone), strongest signal first:

1. Policy: `.github/workflows/cao.json` `control-plane.campaigns.<slug>` with its `workers.<key>.workflow`
   slugs, `enabled`, `mode` (`review` or `live`), `max-repositories` and exact `targets`. Entries under
   `control-plane.workflows` are standalone workflows, not campaigns.
2. Imports: an AW importing `shared/control.md` with `with.campaign: <slug>` and `role: orchestrator` or
   `role: worker` (plus `worker: <key>`). `role: standalone` is not a campaign.
3. Package and ownership records: `<slug>/cao.json` (`campaign`, `orchestrator`, `workers`) beside an
   `aw.yml` (`name`, `icon`, `description`, `experimental`) in a catalog repository, or
   `.github/aw/campaigns/<slug>.json` in a control repository.
4. Without CAO: an orchestrator AW whose `safe-outputs.dispatch-workflow.workflows` lists sibling worker AWs
   that take a `target_repo` input. Record it as a campaign only when every listed worker exists.

Record each campaign in `inventory.json` as `campaigns[]`: `slug`, display `name` (the orchestrator's `name`,
or `aw.yml` `name`), `description`, `source` (the signal above and its file), `orchestrator`, `workers`
(`{ key, workflow }`), `enabled`, `mode`, `targets` (count, plus names only for public repositories),
`experimental`, and on each member AW `campaign: <slug>` and `role`.

The repository that hosts the campaigns is a control repository: its deck is a fleet of campaigns, never a
single-AW story, even when it has one campaign.

## 2. Mine campaign evidence (phase 3)

Mine from the control repository: orchestrator runs and dispatches, worker runs per target, and Worker
Report issues and PRs found by the campaign and worker labels. Private target repositories appear only as
counts (`content-rules.md`).

## 3. One dedicated band per campaign (phase 4)

Every campaign in `campaigns[]` gets a dedicated band (`group: "campaign-<slug>"`), and its orchestrator and
workers leave the job-to-be-done clustering. Never merge a campaign into another band or spread its AWs across
bands. Its header is the campaign's display name (or its outcome, within the header length rule in
`default-deck.md`), its theme is the outcome, and its question is how one orchestrator carries that outcome
across repositories. Plan 3 to 7 main-line slides from the evidence:

- Dispatch flow (the band's Establisher): orchestrator selects and ranks targets within the CAO policy, then
  dispatches workers, each acting on one repository, ending at the review or live gate (`aw.lanes`,
  `aw.edges`, `aw.process`). Pin the orchestrator's `dispatch-workflow` and the worker's `safe-outputs`
  excerpts as evidence.
- One slide per worker: its single-target job and its measured outcome (Worker Reports, PRs, issues).
- Rollout: targets reached and each target's `review` or `live` mode, from `cao.json` and dispatch runs;
  label `experimental` campaigns.
- Results: dispatches, worker runs and outcomes over the window.

A campaign with more than 7 slides splits into bands by worker. One whose evidence cannot support 3 slides
(for example a disabled campaign with no runs) stays its own band with the dispatch flow, its workers on one
roster and the rollout policy; never pad it. Campaign bands come after the job-to-be-done bands, before the
closing band, ordered by measured activity. In a control repository, campaign bands are the workflow bands;
cluster only the remaining standalone AWs.

In the closing band's guardrails slide, add the CAO policy: scope and review versus live targets.
