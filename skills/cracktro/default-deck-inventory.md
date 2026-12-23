---
keywords: default deck, phase 2, inventory, agentic workflows, campaigns, GitHub Actions
---

# Default deck phase 2: inventory AWs, campaigns and Actions

Inventory researcher ([phase 2](default-deck.md) §Rules): `context.md` → `.cracktro-work/inventory.json`
including [mode](default-deck.md#repository-modes).

## Agentic workflows

AWs are `.github/workflows/*.md` with a sibling `.lock.yml`; skip `shared/`, imports and README-like files.

```bash
gh aw list --json                                  # workflow, engine_id, compiled, labels, on, source
gh aw health --days 30 --json                      # runs and success rates per workflow
```

- Add Azure DevOps `# @ado-aw` locks via `ado-pipelines.md`; `gh aw` misses them.
- Use local checkouts. For external repos clone read-only into scratch or use:
  `gh api "repos/$OWNER_REPO/actions/workflows/<file>.lock.yml/runs?per_page=100&created=>=<date>"`.
  Record each AW repo slug for per-repo evidence pins (`refresh/evidence.mjs`).
- Front matter: id, `name`, `description`, `on` (schedule in words, event, slash command, label,
  manual), `engine`, `tools`, `safe-outputs` kinds, `permissions`, `network`, `imports`, `source:`
  (upstream-managed). Pin `on:` and `safe-outputs:` line ranges.
- `status`: active (a run in the window), dormant, failing (success under 50%), uncompiled.

## Plain Actions

`.github/workflows/*.yml` that are not `.lock.yml`: name, triggers, job count, notable `uses:` (deploy,
release, test, copilot-setup-steps).

- AW deck → one overview slide.
- Actions-only → `actions[]` per `github-actions.md` §§1–2.

## No AWs (Actions-only)

- Band per role (verify, deliver, release, protect + maintain); slide per notable pipeline.
- Phase 3 per pipeline (`github-actions.md` §3). Animate main CI/CD flow instead of AW flow.
- Finale: path of change. AW proposal only on request.
- Dynamic API workflows (Dependabot, Copilot) → list, exclude from repo counts.
- No workflows → disclose; keep context, product, finale.

## Experiments

Per GitHub repo, [cross-check](gh-aw-experiments.md) deployed declarations and compiled locks
against the live ledger, even if empty. Record lifecycle, coverage and sources in `experiments[]`;
always retain discovery status.

## Campaigns

After listing AWs, detect campaigns: one cross-repo outcome, one selecting/dispatching orchestrator,
≥1 independently dispatchable single-target worker ([Central Agentic Ops](https://github.com/githubnext/gh-cao),
`gh cao`). Parse YAML and JSON, never regex or names alone. Signal priority:

1. Policy: `.github/workflows/cao.json` `control-plane.campaigns.<slug>` → `workers.<key>.workflow` slugs,
   `enabled`, `mode` (`review`/`live`), `max-repositories`, exact `targets`.
   Exclude standalone `control-plane.workflows`.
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

≥1 campaign → control repo. Tell fleet story, never single AW.
