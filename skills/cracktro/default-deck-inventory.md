# Default deck phase 2: inventory AWs, campaigns and Actions

Load as the Inventory researcher ([default-deck.md](default-deck.md) phase 2; its §Rules apply). Reads
`context.md`; writes `.cracktro-work/inventory.json`, including `mode` ([Repository
modes](default-deck.md#repository-modes)).

## Agentic workflows

AWs are `.github/workflows/*.md` with a sibling `.lock.yml`; skip `shared/`, imports and README-like files.

```bash
gh aw list --json                                  # workflow, engine_id, compiled, labels, on, source
gh aw health --days 30 --json                      # runs and success rates per workflow
```

- Azure DevOps pipelines compiled by ado-aw (lock files starting with `# @ado-aw`) are invisible to `gh aw`:
  inventory and mine them with `ado-pipelines.md` into the same inventory.
- Both need a local checkout. For other repositories (multi-repo deck), clone read-only into scratch, or use
  the Actions API:
  `gh api "repos/$OWNER_REPO/actions/workflows/<file>.lock.yml/runs?per_page=100&created=>=<date>"`.
  Record each AW's repository slug; evidence permalinks may point at any of them (`refresh/evidence.mjs`
  resolves each pin in its own repository).
- From each source's front matter record: id, `name`, `description`, `on` (trigger kind: schedule, event,
  slash command, label, manual; schedule in words), `engine`, `tools`, `safe-outputs` kinds, `permissions`,
  `network`, `imports`, `source:` (upstream-managed), and the line ranges of `on:` and `safe-outputs:` for
  evidence.
- `status`: active (a run in the window), dormant, failing (success under 50%), uncompiled.

## Plain Actions

`.github/workflows/*.yml` that are not `.lock.yml`: name, triggers, job count, notable `uses:` (deploy,
release, test, copilot-setup-steps).

- AW deck: the conveyor agents ride on; one overview slide, not one each.
- Actions-only deck: the subject; map with `github-actions.md` §1, §2 into `actions[]`.

## No AWs (Actions-only)

- One band per pipeline role (verify, deliver, release, protect + maintain); one slide per pipeline worth
  explaining.
- Phase 3 runs per pipeline with `github-actions.md` §3, not per-AW mining.
- The main CI/CD pipeline's animated flow explainer replaces the AW flow explainer.
- Finale = the path of a change; an AW-proposal slide only if the user asks.
- Dynamic workflows (Dependabot, Copilot) in the Actions API: list them, never count them as repository Actions.
- No workflows at all: keep context, product and finale; say so honestly.

## Experiments

For each GitHub repository in scope, follow [the experiments playbook](gh-aw-experiments.md). Cross-check
deployed declarations and compiled locks against the live ledger; an empty ledger alone does not rule out an
active trial. Record lifecycle, coverage and sources as `experiments[]`, and keep the discovery status even
when no entries qualify.

## Campaigns

A campaign is one outcome rolled out across many target repositories by an orchestrator AW that selects and
dispatches, plus one or more independently dispatchable worker AWs that each act on one target
([Central Agentic Ops](https://github.com/githubnext/gh-cao), `gh cao`). Detect campaigns after listing the
AWs, from parsed YAML and JSON (never regular expressions or names alone), strongest signal first:

1. Policy: `.github/workflows/cao.json` `control-plane.campaigns.<slug>` with `workers.<key>.workflow` slugs,
   `enabled`, `mode` (`review` or `live`), `max-repositories` and exact `targets`. Entries under
   `control-plane.workflows` are standalone workflows, not campaigns.
2. Imports: an AW importing `shared/control.md` with `with.campaign: <slug>` and `role: orchestrator` or
   `role: worker` (plus `worker: <key>`). `role: standalone` is not a campaign.
3. Package and ownership records: `<slug>/cao.json` (`campaign`, `orchestrator`, `workers`) beside an
   `aw.yml` (`name`, `icon`, `description`, `experimental`) in a catalog repository, or
   `.github/aw/campaigns/<slug>.json` in a control repository.
4. Without CAO: an orchestrator whose `safe-outputs.dispatch-workflow.workflows` lists sibling worker AWs
   that take a `target_repo` input; a campaign only when every listed worker exists.

Record `campaigns[]`: `slug`, display `name` (orchestrator's `name`, or `aw.yml` `name`), `description`,
`source` (signal and file), `orchestrator`, `workers` (`{ key, workflow }`), `enabled`, `mode`, `targets`
(count, plus names only for public repositories), `experimental`; on each member AW, `campaign: <slug>` and
`role`.

A repository hosting campaigns is a control repository: its deck is a fleet of campaigns, never a single-AW
story, even with one campaign.
