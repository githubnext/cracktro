# Evidence snapshot: Organizational Path Dependence

**Source:** Sydow, Schreyögg and Koch, *Organizational Path Dependence: Opening
the Black Box*, Academy of Management Review 34(4), 2009. Read from the
pre-publication proof PDF hosted for the 2009 Pfadkolleg summer school:
<https://www.wiwiss.fu-berlin.de/forschung/pfadkolleg/downloads/summer_school_2009/Paper_Sydow_Schrey__gg_Koch.pdf>
(21 pages). Locators in this deck are PDF pages of that proof, not the
published folios (pp. 689–709, doi:10.5465/amr.2009.44885978).
**Snapshot:** 2026-12-22. **PDF SHA-256:**
`2672698182741548cab9ce16214a0e9971f2b5b5b2d7f0fc00477b6ae4c5e6fe`.

## Reported figures

The paper is conceptual and reports no dataset. Its only count is footnote 1
(PDF p. 1), quoted by the hook slide:

| Journals searched | Period | Papers referring to path dependence | Share of articles | Per issue |
|---|---|---:|---:|---:|
| Administrative Science Quarterly, Organization Science, Organization Studies | 1995–2008 | more than 80 | about 4.3% | 0.3 |

The authors call this "a quick search". They do not report query terms,
article denominators or inclusion rules, so treat it as their rough count,
not a bibliometric measurement. No count was rerun for this deck.

Figure 1 (PDF p. 4) is a schematic without scales or data. The deck redraws
it; it does not reproduce the publisher's image.

## Synthetic illustration

[`sim/urn.js`](../sim/urn.js) simulates seeded adoption histories from a
generalized urn in the spirit of Arthur (1989), where each new adopter picks a
practice with probability proportional to `quality × adopters^alpha`. Alpha,
seeds, the entrant's 3× quality and its arrival at adopter 120 are arbitrary
teaching choices. These runs are not the paper's model, and the paper's own
footnote 3 (PDF p. 5) warns that such urns build the feedback in from the
start. Never present their shares as organizational measurements.

## Refresh

Keep the proof edition pinned. Download the PDF, compare its SHA-256, then
check footnote 1 visually on PDF p. 1. If the host removes or replaces the
file, switch to the published version only after remapping every locator to
its printed pages and updating the bibliography, slide Reading and this
snapshot together. If any urn parameter or seed in `sim/urn.js` or `deck/urn-lab.js` changes,
rerun the model with `skills/cracktro/sim.mjs` and recheck the urn-lab Reading.
