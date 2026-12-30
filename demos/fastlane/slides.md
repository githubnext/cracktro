# Cracktro slide list

### FastLane: Test Minimization for Rapidly Deployed Large-Scale Online Services {#title}

#### Summary

A decision to skip a test is not evidence that it passed.

#### Keywords

predictive test selection, continuous integration, FastLane, test minimization

#### Captions

- What does it mean to skip a test in CI?
- It is a decision to defer evidence, not proof that the test would pass.

#### Reading

[{"type":"text","text":"Predictive Test Selection for CI introduces FastLane: Test Minimization for Rapidly Deployed Large-Scale Online Services, by Adithya Abraham Philip, Ranjita Bhagwan, Rahul Kumar, Chandra Sekhar Maddila, and Nachiappan Nagappan of Microsoft Research, ICSE 2019, DOI 10.1109/ICSE.2019.00054. The conceptual lane and gate are an original illustration, not a figure from the paper. A skipped test is an engineering decision, not a successful test."}]

#### Visualization

slide-type: title
techniques: illustration
composition: single
animation: none

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: page 1
  display: footer

### Decision {#decision-band}

#### Summary

Skipping a test on a stalled pull request leaves one question unanswered: would it pass or fail on this change?

#### Keywords

stalled pull request, test selection, skipped test, pass/fail evidence

#### Captions

- Host: The PR is stuck. Can we skip a test?
- Builder: We could. But we’d lose the result. Would that test have caught a failure?

### A delayed PR forces an execution choice {#decision}

#### Summary

A selector chooses what runs now; a skipped test has no observed pass/fail result.

#### Keywords

delayed pull request, run-all comparison, test selection, deferred test, must-run policy, observed result

#### Captions

- Host: A pull request is delayed. Do we run every suite or defer some work?
- Builder: Run-all is the comparison: every test runs, so each yields an observed pass or fail.
- Host: Could non-negotiable checks sit outside prediction?
- Builder: As a proposed safety policy, yes—not a FastLane feature. A skipped test has no observed pass/fail. Name one test you would never defer. What decision does the selector actually make?

#### Reading

[{"type":"text","text":"A delayed pull request presents a choice: run every suite or defer some work. In the all-tests comparison, every test runs and yields an observed pass or fail. A selector instead chooses which tests run now. A proposed must-run safety rail could keep non-negotiable checks outside prediction; this is a policy proposal, not a FastLane feature. A skipped test has no observed pass/fail result for this run. Audience prompt: name one test you would never defer. Closing question: what decision does the selector actually make? This is a conceptual comparison, not a measured result or a reproduction of the cited paper."},{"type":"text","text":"Host: A pull request is delayed. Do we run every suite or defer some work?"},{"type":"text","text":"Builder: Run-all is the comparison: every test runs, so each yields an observed pass or fail."},{"type":"text","text":"Host: Could non-negotiable checks sit outside prediction?"},{"type":"text","text":"Builder: As a proposed safety policy, yes—not a FastLane feature. A skipped test has no observed pass/fail. Name one test you would never defer. What decision does the selector actually make?"}]

#### Visualization

slide-type: concept
techniques: illustration, table
composition: juxtaposed
animation: none

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: page 1

### FastLane {#fastlane-band}

#### Summary

FastLane predicts commit risk, whether each test needs to run, and the outcome of a test in progress. A wrong prediction can hide a failure, and background checks cover only a sample.

#### Keywords

FastLane, commit risk, test selection, runtime prediction, missed failures, background validation

#### Captions

- Host: Our PR is still waiting. Where does FastLane make predictions, and what if it gets one wrong?
- Builder: It assesses the commit, picks tests, then predicts outcomes as tests run. Skipping or stopping a test too soon can hide a failure.

### Three predictions, plus a background check {#fastlane-flow}

#### Summary

FastLane's Figure 1 describes three prediction decisions and a separate background validation loop, but does not verify implemented behavior.

#### Keywords

FastLane, Figure 1, CommPred, CommRisk, TestCorr, RunPred, background validation, correlation rules, specification conflict

#### Captions

- Host: What decisions does the paper's integrated flow actually show?
- Builder: A commit enters CommPred, called CommRisk in the prose. TestCorr asks whether a test needs to run: yes runs it; no goes to background validation.
- Host: What happens while a selected test runs?
- Builder: RunPred uses runtime so far. A yes prediction stops the test; no continues execution. A fraction of predicted tests runs in the background to validate the models.
- Host: Does that diagram establish how the system ran?
- Builder: No. Learning feeds all three predictors, but the TestCorr prose and Algorithm 1 conflict about correlation rules. The diagram is the authors' description, not implementation verification.

#### Reading

[{"type":"text","text":"Original schematic after FastLane page 6, Figure 1 and its caption. A developer commit enters Step 1, CommPred, which asks whether the commit is safe. The paper's prose calls this module CommRisk. YES routes down to Step 4 background validation; NO continues horizontally to Step 2, TestCorr. TestCorr asks whether a test needs to run: YES runs the test; NO also goes to Step 4 background validation. Step 3, RunPred, predicts the outcome from runtime so far: YES stops the test; NO continues test execution. Step 4 runs a fraction of tests for which FastLane makes predictions, in the background, to validate the models; learning and updates follow. The caption identifies the prediction types as commit risk, test-outcome correlation and runtime-based outcome prediction. The prose and Algorithm 1 conflict about TestCorr's correlation rules: the prose describes joint-failure and joint-pass filters and pass/fail rules, while Algorithm 1 uses a different condition and emits a pass rule. The conflict is unresolved. Figure 1 is an author-described design, not proof of actual runtime behavior; the background fraction and its cost are not quantified here."},{"type":"text","text":"Host: What decisions does the paper's integrated flow actually show?"},{"type":"text","text":"Builder: A commit enters CommPred, called CommRisk in the prose. TestCorr asks whether a test needs to run: yes runs it; no goes to background validation."},{"type":"text","text":"Host: What happens while a selected test runs?"},{"type":"text","text":"Builder: RunPred uses runtime so far. A yes prediction stops the test; no continues execution. A fraction of predicted tests runs in the background to validate the models."},{"type":"text","text":"Host: Does that diagram establish how the system ran?"},{"type":"text","text":"Builder: No. Learning feeds all three predictors, but the TestCorr prose and Algorithm 1 conflict about correlation rules. The diagram is the authors' description, not implementation verification."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, swimlane
composition: sequential
animation: progressive-reveal

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: pages 4-6
  note: Combined locator covers the TestCorr prose (page 4), Algorithm 1 (page 5), and Figure 1 (page 6) for the unresolved rule conflict. The implementation is unavailable; background fraction and cost are not quantified here.

### Read the result inside its population {#reported-denominators}

#### Summary

FastLane's combined result belongs to one service and a chronological split; its reported run counts do not reconcile to the total. Equal-width labeled boxes show the dates without encoding duration.

#### Keywords

FastLane, evaluation population, chronological split, denominators, test time, accuracy, pass rate, unreconciled remainder

#### Captions

- Host: What population sits behind the headline?
- Builder: One O365 service, with 2017 training and January–February 2018 testing; the paper reports over 63 million test runs.
- Host: Do the pass and fail counts account for every run?
- Builder: No. Their derived remainder is unreconciled; we cannot assign it to a particular outcome.
- Host: Is the pass baseline the same as overall accuracy?
- Builder: No. Table VIII reports 99.99% overall accuracy and 18.04% test-time saved; 99.72% is a different pass-rate baseline, not a safety guarantee.

#### Reading

[{"type":"text","text":"FastLane, PDF page 6, Table III and data setup: one O365 email and collaboration service, 20,462 commits from January 2017 through February 2018, approximately 1,000 test suites, 74,213 individual tests and 63,377,917 test runs. Training uses January–December 2017; testing uses January–February 2018. The paper reports 59,619,979 passed and 51,102 failed. Pass and fail counts exclude outcomes that are neither, for example not-run or missing. Their sum is 59,671,081; subtracting it from the reported total gives a derived unreconciled remainder of 3,706,836. It is not assigned to a particular outcome. PDF page 9, Table VIII reports the combined three-technique result of 18.04% test-time saved and 99.99% overall test-outcome accuracy, including observed outcomes of tests run. Test-time saved is not deployment wall-clock. PDF page 2 reports a 99.72% test pass rate, appearing as Ppass(random) in predictor result Tables VI–VII, PDF pages 8–9; it is not overall accuracy and its population is not reconciled with the pass/fail counts. Results are reported, not independently reproduced. One service and a historical split do not establish transfer or a causal safety guarantee."}]

#### Visualization

slide-type: data
analytical-intent: uncertainty, comparison
narrative-pattern: contextualization
techniques: table, big-number
composition: juxtaposed
animation: none

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: page 6, table III
  note: Data setup and population, reported totals, pass/fail counts and chronological train/test split. Remainder is arithmetic derived from the reported values, not an attributed outcome.
- ref: fastlane-test-minimization
  role: attribution
  locator: page 9, table VIII
  note: Combined three-technique test-time saved and overall accuracy are reported results, not independently reproduced.
- ref: fastlane-test-minimization
  role: attribution
  locator: pages 8-9, tables VI-VII
  note: Ppass(random) is 99.72%; the study's pass rate is also stated on PDF page 2. Its population is not reconciled with the reported pass/fail counts.

### Ranking is not a safe skip setting {#commrisk-roc}

#### Summary

The authors report a CommRisk commit-level AUC of 0.8357, but ranking across thresholds does not identify a safe skip setting. The ROC is schematic, not digitized or to scale.

#### Keywords

FastLane, CommRisk, ROC, AUC, commit risk, safe recall, false-positive rate, threshold, FastTree

#### Captions

- Host: Does a strong ranking score tell us which tests are safe to skip?
- Builder: No. The authors report CommRisk's commit-level AUC as 0.8357, compared with 0.5 for a random classifier.
- Host: What can we read from the curve?
- Builder: It summarizes discrimination across thresholds; this sketch is not digitized or to scale, and does not show operating points.
- Host: What would a skip decision still need?
- Builder: A chosen threshold and local evidence, including precision and missed failures. AUC is not per-test regression recall or a safety guarantee.

#### Reading

[{"type":"text","text":"FastLane, PDF page 7 Figure 2, shows a CommRisk commit-risk receiver operating characteristic (ROC): false-positive rate FP/(FP+TN) on the horizontal axis and safe recall on the vertical axis. The paper reports AUC 0.8357 against 0.5 for a random classifier. Page 8 Table V lists FastTree boosted trees at AUC 0.8357. AUC summarizes ranking discrimination across thresholds, not a particular operating threshold, threshold-specific precision or per-test regression recall. The slide's curve is schematic, not digitized or to scale; it has no inferred coordinates or operating points. The figure inventory notes approximate curve reading and no uncertainty interval or exact operating-point labels. Results are attributed to the authors and not independently reproduced."}]

#### Visualization

slide-type: data
analytical-intent: ranking, uncertainty
narrative-pattern: contrast, contextualization
techniques: big-number, line-chart
composition: juxtaposed
animation: progressive-reveal

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: page 7, figure 2
  note: CommRisk ROC axes and paper-reported AUC versus the random classifier. Curve reading is approximate; the slide is schematic and no uncertainty interval or exact operating points are supplied.
- ref: fastlane-test-minimization
  role: attribution
  locator: page 8, table V
  note: FastTree boosted trees, AUC 0.8357. This is commit-level classification, not per-test regression recall.

### Saving more test time trades against precision {#precision-tradeoff}

#### Summary

Figure 3 shows a qualitative tradeoff between CommRisk safe precision and test-time saved, separate from aggregate ranking. Table VIII reports 8.63% saved and the prose reports 8.7%. These figures are not additive, and neither establishes a safe policy.

#### Keywords

FastLane, CommRisk, Figure 3, safe precision, pass precision, commit level, test-time saved, threshold tradeoff

#### Captions

- Host: If AUC summarizes ranking, what does a threshold decision add?
- Builder: The authors' Figure 3 illustrates a tradeoff: saving more test time comes with lower safe precision. This sketch is not digitized.
- Host: What did the paper report alongside that figure?
- Builder: For CommRisk, the page 7 prose reports 8.7% test-time saved and 89.7% pass precision at commit level.
- Host: Is Table VIII's 8.63% a second saving?
- Builder: No. Both figures describe CommRisk alone. They differ, so report each with its source rather than adding them. Neither measures deployment wall-clock or guarantees safety.

#### Reading

[{"type":"text","text":"FastLane, PDF page 7 Figure 3, relates CommRisk safe precision to percent test-time saved. The figure's reading is approximate; this slide is a qualitative schematic, not a digitization or a scale drawing. It supplies no inferred coordinates, thresholds, points or intervals. Adjacent prose reports 8.7% test-time saved at 89.7% pass/safe precision at the commit level. PDF page 9 Table VIII reports 8.63% test-time saved for CommRisk alone. The two CommRisk savings figures differ and should not be added. The separate test-case-level pass precision of 99.91% and overall system accuracy of 99.99% have different scopes and are not the commit-level precision. Test-time saved is not deployment wall-clock. No uncertainty interval or operating-point labels are supplied by the figure; the reported results do not recommend a safe threshold or guarantee a safe policy. These authors' results are not independently reproduced."}]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, contextualization
techniques: line-chart, big-number
composition: juxtaposed
animation: progressive-reveal

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: page 7, figure 3
  note: Qualitative CommRisk safe-precision versus percent-test-time-saved tradeoff; approximate figure reading, no digitized coordinates, uncertainty interval or labeled operating points.
- ref: fastlane-test-minimization
  role: attribution
  locator: page 7
  note: For CommRisk, adjacent prose reports 8.7% test-time saved and 89.7% pass precision at the commit level; separately reports 99.91% test-case-level pass precision.
- ref: fastlane-test-minimization
  role: attribution
  locator: page 9, table VIII
  note: Table VIII reports 8.63% test-time saved for CommRisk alone. This differs from the 8.7% in the page 7 prose and is not an additional saving. Overall system accuracy is 99.99%, a different metric.

### Landscape {#landscape-band}

#### Summary

Catching one failure can flag a pull request while other regressions go undetected. Before comparing studies, check whether they count flagged changes, failing tests or individual regressions.

#### Keywords

test selection, flagged pull requests, failing tests, missed regressions, unit of analysis

#### Captions

- Host: If one test flags our PR, did we catch every regression?
- Builder: Not necessarily. A skipped test might have caught another. So what does each study count: flagged changes, failing tests or distinct regressions?

### Different windows, not a leaderboard {#contracts-history}

#### Summary

Evaluation windows and populations differ across studies, so their results cannot be compared as a leaderboard.

#### Keywords

evaluation contract, chronological holdout, historical simulation, cross-validation, live deployment, multi-repository study, external validity

#### Captions

- Host: Can the other papers' percentages settle our decision?
- Builder: Not as a leaderboard. Start with the evaluation window, population and whether the evidence is live or historical.
- Host: Which example actually includes a live deployment?
- Builder: T-TS ran for one month at T-Bank; its offline evaluation is separate. Mozilla describes operational task-count reductions, not runtime or regression recall.
- Host: What about the historical studies?
- Builder: FastLane, CoEvo and Google use different chronological holdouts; other work uses simulation, revisions, multiple repositories or project-wise cross-validation.
- Host: So which result transfers to our CI?
- Builder: None establishes transfer on its own. Several added full texts were inaccessible; indexed excerpts or sections were checked, and no result was independently reproduced.

#### Reading

[{"type":"text","text":"Evaluation contracts are author-reported, not independently reproduced. Live and operational: T-TS (2025) includes one month live at T-Bank, separate from its offline evaluation; Mozilla Firefox (2020) is an operational engineering report about task-count reductions, not runtime or regression recall. Chronological holdouts: FastLane (2019) studies one O365 service, training in January–December 2017 and testing in January–February 2018. CoEvo (ICSME 2026) covers three projects with a temporal 80/10/10 split. Google Regression Test Selection at Scale (2026) uses ten months of historical data for ten libraries and a 70/15/15 chronological split; its historical results are not live recall. Historical replay and experiment: Assessing Transition-based Test Selection (2019) uses a one-month historical simulation; THEO (2015) simulates history across three Microsoft products; Ekstazi (2015) evaluates 615 revisions across 32 open-source Java projects. Cross-project studies: Data-driven Test Selection at Scale (2021) evaluates 22 large Microsoft repositories; it is a distinct case study, not an independent reproduction of FastLane. HybridCISave (2023) uses 100 projects and project-wise 10-fold cross-validation. Group headings organize evidence modes, not a shared protocol. Different windows and populations preclude a percentage leaderboard. Several added primary full texts were inaccessible; indexed excerpts or sections were checked. Labels, cost units and dependency overhead are treated separately."}]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contextualization
techniques: table
composition: panels
animation: none

#### Bibliography

- ref: targeted-test-selection-ci
  role: attribution
  note: One-month T-Bank live study and separate offline evaluation; reported, not reproduced.
- ref: firefox-machine-learning-testing
  role: attribution
  note: Mozilla operational engineering report; task counts rather than runtime or regression recall.
- ref: fastlane-test-minimization
  role: attribution
  locator: page 6, table III
  note: Single-service population and chronological train/test setup.
- ref: predictive-test-optimization
  role: attribution
  note: CoEvo three-project evaluation and temporal split; indexed sections checked, full-text access incomplete.
- ref: regression-test-selection-at-scale
  role: attribution
  note: Ten-library historical evaluation and chronological split; historical results are not live recall.
- ref: transition-based-selection-google
  role: attribution
  note: One-month historical simulation.
- ref: testing-less-without-sacrificing-quality
  role: attribution
  note: THEO historical simulation across three Microsoft products.
- ref: dynamic-file-dependencies
  role: attribution
  note: Ekstazi evaluation across revisions and open-source Java projects.
- ref: data-driven-test-selection
  role: attribution
  note: Twenty-two-repository Microsoft case study, not a FastLane reproduction.
- ref: hybridcisave
  role: attribution
  note: Project-wise cross-validation across 100 projects; indexed evidence checked where full text was inaccessible.

### Train on co-change. Grade on failures. {#labels-and-ground-truth}

#### Summary

CoEvo uses co-changing tests and source files as training labels without historical failures, but its evaluation still needs failure outcomes. Reported “caught” outcomes use different test, session and commit denominators.

#### Keywords

co-evolution, training labels, ground truth, failing-test recall, session recall, breaking commits, APFD, temporal split

#### Captions

- Host: Can a ranker start without historical failure labels?
- Builder: CoEvo learns from tests and source files changing together. Its three-project evaluation still needs failures, with a temporal 80/10/10 split.
- Host: Is its APFD of 0.88 the fraction of failures caught?
- Builder: No. It's a ranking score under an equal-severity, one-fault-per-failing-test assumption, not 88% recall.
- Host: What does “caught” count elsewhere?
- Builder: T-TS counts failing tests, Microsoft counts failed test sessions, and Google counts breaking commits. Their reported results have different populations and evaluation modes.

#### Reading

[{"type":"text","text":"CoEvo (Jungwirth et al., 2026) trains a ranking model using Git co-evolution: tests and source files changing together supply labels without historical test-failure labels. Its evaluation still uses failure outcomes. The reported three-project study uses an 80/10/10 temporal split. APFD 0.88 is a ranking score under the assumption of one equally severe fault per failing test, not 88% recall. This supports cold-start training, not validation without failures. T-TS (Plyusnin et al., 2025), one-month live study at T-Bank: Table VI reports 95% failing-test recall at 15% selection, while the abstract says over 95%; 97% is a separate offline evaluation. The unit is failing tests, not failed pull requests. Microsoft (Mehta et al., 2021), 22 repositories: approximately 99% test-session recall means at least one failing test entity caught in a failed session, not all failing tests or true field bugs. Google RTS (Mehnaz et al., 2026): historical data from ten libraries over ten months, with a 70/15/15 chronological split and 1,428 confirmed breaking commits, stable commits excluded. Top 2,000 of about 220,000 candidates catch a failing test in 40% of breaking commits; this is not test recall or live production recall. Approximately 0.9% refers to affected-test count; the abstract describes execution cost. These results have different populations and denominators and are not a leaderboard. All are author-reported, not independently reproduced. Some full texts were inaccessible and indexed sections or excerpts were checked. CoEvo's official program and IEEE/arXiv titles differ, and an indexed arXiv date conflicts with its identifier prefix; the inconsistency remains unresolved."}]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, contextualization
techniques: flow-diagram, table
composition: juxtaposed
animation: none

#### Bibliography

- ref: predictive-test-optimization
  role: attribution
  note: CoEvo training signal, three-project temporal evaluation and APFD assumption. Indexed sections checked; full text access incomplete. Program and record titles and indexed arXiv date differ.
- ref: targeted-test-selection-ci
  role: attribution
  locator: table VI
  note: One-month live result is 95% failing-test recall at 15% selection; abstract says over 95%. The 97% offline result is separate.
- ref: data-driven-test-selection
  role: attribution
  note: Approximately 99% recall at failed test-session level in a 22-repository study, not all failing tests or field bugs.
- ref: regression-test-selection-at-scale
  role: attribution
  note: Historical top-2000 result among breaking commits; ten libraries and ten months. Candidate count and execution-cost language are not test recall or a live evaluation.

### What did each study save? {#units-and-costs}

#### Summary

Test-selection results use different units and baselines: compute time, execution and pipeline time, build duration, testing time, counts, candidate budgets and ranking scores. Keep each claim in its own measurement frame; there is no shared percentage scale.

#### Keywords

test-selection cost, compute time, test execution time, pipeline wall-clock, build duration, end-to-end testing time, execution count, test task count, candidate-test budget, APFD, measurement units, baseline

#### Captions

- Host: What did each study actually save?
- Builder: Some report time, some report fewer executions or tasks, and some report a candidate budget or ranking score. Those units do not share a scale.
- Host: Which time result is closest to a pipeline clock?
- Builder: T-TS reports test execution and whole-pipeline minutes separately. Its one-month live result is author-reported, not a general guarantee.
- Host: Can we read all the count reductions as runtime savings?
- Builder: No. THEO counts executions; Firefox counts tasks against two distinct baselines. Ekstazi reports elapsed testing time and even finds short-suite slowdowns.
- Host: What should gh-aw measure?
- Builder: Proposal, not implemented: runner compute, build/pipeline wall-clock, test execution time, execution count and task count—separately. First choose the local cost that matters.

#### Reading

[{"type":"text","text":"Each number belongs to its own measurement unit and baseline; the results are author-reported and are not independently reproduced. Microsoft Data-driven Test Selection reports 15–30% compute-time saved. Its COGS estimate uses VM specifications and suite time, so it is not necessarily developer PR turnaround. T-TS Table VI reports a one-month live result at 15% selected tests: test execution was 34.0 minutes and pipeline duration 36.2 minutes against a 202-minute all-tests baseline, equivalent to 5.9× test-execution and 5.6× pipeline acceleration. These are separate measures and author-reported observations, not general guarantees. HybridCISave reports 14% median saved build duration and 100% median observed build failures across project medians, in a study of 100 projects with project-wise 10-fold cross-validation; medians are not per-project guarantees. Ekstazi reports 32% average end-to-end testing-time reduction and 54% for longer suites; some short suites took up to 138% of retest-all time. This is time, not test-count reduction. THEO's historical simulation across three Microsoft products reports up to 50% fewer test executions; count reduction is not runtime savings. Mozilla's Firefox engineering report gives 70% fewer test tasks than its prior integration-branch solution and nearly 99% fewer than a hypothetical no-selection baseline; the denominators differ, and these are neither runtime nor recall results. Google RTS reports that selecting the top 2,000 tests from about 220,000 candidates (about 0.9% of affected-test count; the abstract describes execution cost) caught a failing test in 40% of breaking commits in historical data; this is not a compute-cost reduction. CoEvo's APFD 0.88 is a ranking score, not a resource-saving percentage; its three-project evaluation assumes one equally severe fault per failing test. The card layout is a taxonomy, not a shared axis or leaderboard. Proposed gh-aw measurement—not an implemented feature: record runner compute, build/pipeline wall-clock, test execution time, execution count and task count independently. Some primary full texts were inaccessible; indexed abstracts or sections were checked. No result was independently reproduced."}]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, contextualization
techniques: table, big-number
composition: juxtaposed
animation: progressive-reveal

#### Bibliography

- ref: data-driven-test-selection
  role: attribution
  locator: abstract
  note: Author-reported 15–30% compute-time/COGS result; cost basis is not necessarily developer PR turnaround.
- ref: targeted-test-selection-ci
  role: attribution
  locator: table VI
  note: One live month at 15% selection; 34.0 minutes test execution and 36.2 minutes pipeline duration against 202 minutes all-tests. Acceleration ratios are arithmetic from those separate values.
- ref: hybridcisave
  role: attribution
  locator: abstract; figure 2
  note: Median saved build duration and median observed build failures; 100-project, project-wise 10-fold CV. Project medians are not guarantees.
- ref: dynamic-file-dependencies
  role: attribution
  locator: abstract; figure 4
  note: 32% average and 54% longer-suite end-to-end time reductions; Figure 4 shows short-suite cases up to 138% of retest-all time.
- ref: testing-less-without-sacrificing-quality
  role: attribution
  locator: abstract
  note: Up to 50% fewer executions in historical simulation across three Microsoft products; not runtime savings.
- ref: firefox-machine-learning-testing
  role: attribution
  note: Mozilla article result paragraph beginning “Compared to our previous solution”; operational task-count changes against prior integration-branch and hypothetical no-selection baselines; not runtime or regression recall.
- ref: regression-test-selection-at-scale
  role: attribution
  locator: abstract
  note: Historical top-2,000 result and failing-test catch among breaking commits; affected-test share is not compute savings.
- ref: predictive-test-optimization
  role: attribution
  locator: abstract
  note: APFD 0.88 is a ranking score. Three-project assumption: one equally severe fault per failing test.

### Skipped tests aren’t free to find {#dependency-overhead}

#### Summary

Test selection spends resources before tests can be avoided: daily data preparation and batch learning, per-build prediction, and runtime dependency tracking. Those costs belong in any net-savings account, but the cited numbers come from different studies and cannot be combined into one ratio.

#### Keywords

test-selection overhead, dependency tracking, data collection, batch learning, model training, prediction overhead, per-PR selection, downstream test time, O365 service, HybridCISave, Ekstazi, net savings, proposed measurement contract

#### Captions

- Host: What has already cost time before a selector skips a test?
- Builder: In FastLane’s O365 service, source-data loaders and test-log analyses run daily. Its report gives preparation and learning costs—not per-PR prediction latency.
- Host: What does prediction itself add?
- Builder: HybridCISave reports a median model/prediction overhead of 11.6 milliseconds and a separate median build duration of 441.5 seconds. Those medians are not paired per-build measurements.
- Host: Can tracking overhead erase the benefit?
- Builder: It can for a short suite: Ekstazi reports cases reaching 138% of retest-all time. That is measured suite time, not a test-count change.
- Host: What should a local evaluation count?
- Builder: Proposal, not implemented: report data and training overhead, per-PR selection overhead, and downstream test time separately; compare like-for-like totals with a local baseline.

#### Reading

[{"type":"text","text":"Three distinct studies show where selection cost can land; do not combine them arithmetically. FastLane reports that source-data loaders and test-log analyses run daily for its O365 service. Its PDF page 6 reports 1.24 TB of test logs, commit-risk model training on 16,958 commits (about 36 MB) taking about 10 minutes, and TestCorr and RunPred rule-learning times of 4 hours and 1 hour, respectively. These are batch preparation/learning figures, not per-PR prediction latency or a general model-training benchmark. HybridCISave reports median model/prediction execution overhead of 11.6 ms and a median build duration of 441.5 seconds over its evaluation. They are separate medians, not paired observations from each build, so their ratio is not a guaranteed overhead fraction. Ekstazi’s dynamic file dependency tracking can add overhead; its reported short-suite cases reach 138% of retest-all time (Figure 4). This is elapsed suite time, not a test-count reduction, and shows that net savings can reverse for short suites. These values come from separate systems, populations and study designs. Proposed measurement contract for gh-aw, not implemented: report data collection and training cost, per-PR selection cost, and downstream test time separately, then compare local like-for-like totals against a baseline. No result was independently reproduced here."},{"type":"text","text":"The three overhead examples are from different systems and evaluation scopes; they do not establish a shared cost ratio. FastLane’s preparation metrics are specific to its O365 service, HybridCISave’s medians are not paired, and Ekstazi’s slowdown is an exception among short suites. The proposed gh-aw measurement contract is not an implemented or validated feature. Results are author-reported and were not independently reproduced for this slide."}]

#### Visualization

slide-type: data
analytical-intent: flow, comparison, uncertainty
narrative-pattern: journey, contrast
techniques: flow-diagram, big-number, custom:cost-ledger
composition: sequential
animation: none

#### Bibliography

- ref: fastlane-test-minimization
  role: attribution
  locator: page 6
  note: O365 service context; daily source-data loaders and test-log analyses; 1.24 TB test logs; commit-risk training set and time; TestCorr and RunPred rule-learning times. Batch preparation/learning, not per-PR prediction latency.
- ref: hybridcisave
  role: attribution
  locator: Table 5
  note: Experiment 3 and the execution-time comparison paragraph; median model/prediction execution time 11.6 ms and median build duration 441.5 seconds are separate medians across the evaluation, not paired per-build observations or a guaranteed overhead fraction.
- ref: dynamic-file-dependencies
  role: attribution
  locator: abstract; Figure 4
  note: Dynamic dependency tracking adds overhead; some short suites reach 138% of retest-all time. This is measured suite time, not test-count reduction.

### Prototype {#prototype-band}

#### Summary

The studies can’t tell us which failures a selector would miss in gh-aw. A proposed shadow trial would record its choices before results arrive and compare them with the full suite’s results.

#### Keywords

gh-aw, test selection, shadow trial, full test suite, missed failures

#### Captions

- Host: We’ve seen the studies. How could we try a selector in gh-aw without skipping a single test?
- Builder: Record its picks for each PR, then run the full suite. Did any test it left out fail?

### Different signals, one evidence interface {#proposed-portfolio}

#### Summary

Six research-inspired candidate families need different evidence; a proposed common policy would always run mandatory checks and fall back conservatively when evidence is missing or ambiguous. None is a validated universal selector.

#### Keywords

predictive selection, co-evolution, statistical association, failure prediction, test correlation, dependency impact, economic selection, mandatory tests, fallback, proposed interface

#### Captions

- Host: Can we bring the research signals together without picking a universal winner?
- Builder: As a proposal, yes: six candidate families need different inputs, from Git co-change to dependency instrumentation and cost assumptions. These separate studies are not a benchmark.
- Host: What must a shared policy never forget?
- Builder: Mandatory checks always run. If evidence is missing or ambiguous, the proposed conservative fallback runs all eligible tests.
- Host: Is this a proven gh-aw feature?
- Builder: No. No production gh-aw implementation was evaluated. Some full texts were unavailable, and the reported research was not independently reproduced here.

#### Reading

[{"type":"text","text":"This proposed portfolio combines complementary candidates behind a common evidence interface and selection policy, not an implemented or validated gh-aw design. Git co-evolution (Jungwirth et al., 2026) uses tests and source files changing together in Git history, without historical test-failure labels for training; evaluation still needs failure outcomes. Microsoft data-driven selection uses changed files and past suite outcomes for statistical association. T-TS illustrates failure prediction using change, test and historical outcome labels. FastLane uses test-outcome co-occurrence for correlation; its TestCorr prose and algorithm conflict, so the exact rule remains unresolved. Ekstazi tracks runtime file dependencies. THEO uses test costs and assumptions about regression impact in economic selection. These sources describe distinct methods and settings, not a head-to-head benchmark, and no family is a validated universal selector. Proposed policy: aggregate available evidence, always run mandatory tests regardless of prediction, and run all eligible tests if evidence is missing or ambiguous. No production gh-aw implementation is evaluated. Some full texts were inaccessible and indexed sections or excerpts were checked; results were not independently reproduced. The next slide considers paired local evidence."}]

#### Visualization

slide-type: diagram
techniques: table, flow-diagram
composition: juxtaposed
animation: staged-transition

#### Bibliography

- ref: predictive-test-optimization
  role: attribution
  note: CoEvo uses co-change rather than historical test-failure labels for training; evaluation still uses failures. Indexed sections checked; full text access incomplete.
- ref: data-driven-test-selection
  role: attribution
  note: Microsoft data-driven selection associates changed files with historical suite outcomes.
- ref: targeted-test-selection-ci
  role: attribution
  note: T-TS illustrates prediction from changes, tests and historical outcome labels.
- ref: fastlane-test-minimization
  role: attribution
  locator: pages 4-5
  note: TestCorr uses test-outcome correlations; its prose and Algorithm 1 conflict about the rules.
- ref: dynamic-file-dependencies
  role: attribution
  note: Ekstazi uses dynamic file dependencies recorded during test execution.
- ref: testing-less-without-sacrificing-quality
  role: attribution
  note: THEO frames test selection economically using execution costs and the impact of missed regressions.

### What does the next test catch that A missed? {#marginal-value}

#### Notes

illustrative

#### Summary

In a synthetic replay, B repeats A’s catches while C finds different regressions. The proposed greedy rule chooses the next test by additional regressions caught per extra second, not by its own failure probability.

#### Keywords

marginal value, synthetic replay, greedy selection, distinct regressions, overlapping failures, test cost, failure probability

#### Captions

- Host: A is already running. B fails more often than C. Why not add B?
- Builder: In this synthetic replay of 100 changes, A and B flag the same ten changes for the same ten regressions. B adds no new catches.
- Host: What do the three diamonds show?
- Builder: Only C catches those three other regressions. With fixed serial costs and no setup, A plus C catches thirteen for thirty seconds per change.
- Host: And A plus B?
- Builder: Ten catches for a hundred seconds per change. Try picking the most new catches per extra second, then recount after each pick.

#### Reading

[{"type":"text","text":"SYNTHETIC example, not measured CI results. Replay 100 changes with one distinct regression on each of 13 affected changes and none on the other 87. A and B flag the same ten regressions on the same ten changes. C alone flags three other changes. Each test runs once per change, serially, with fixed costs and no setup: A takes 10 seconds, B takes 90 and C takes 20. With A selected, A + B catches 10 distinct regressions for 100 seconds per change. A + C catches 13 for 30 seconds per change. Compare gains and costs over the same replay: B adds zero catches in 9,000 extra seconds; C adds three in 2,000. The proposed greedy rule picks C next, then recomputes which regressions remain uncovered. A test’s individual failure probability does not account for overlap with tests already chosen."}]

#### Visualization

slide-type: data
analytical-intent: comparison, ranking
narrative-pattern: contrast, reveal
techniques: membership-matrix, unit-chart
composition: single
animation: progressive-reveal

### Pair the prediction with the same change {#paired-evidence}

#### Summary

Propose a chronological, matched shadow evaluation: log each holdout change's proposed test set before outcomes, retain all-tests CI, and compare the set with complete results for that same change and environment. Record failures, regression severity, actual costs, selector overhead and predicted gross savings separately; counterfactual skipped runtime is not directly observed.

#### Keywords

paired evidence, shadow evaluation, retest all, chronological holdout, leakage, omitted failures, regression severity, runner minutes, critical path, counterfactual

#### Captions

- Host: Can unlike research papers prove this selector is safe for our workflow?
- Builder: No. Propose a local matched shadow evaluation: train on earlier history and hold out later changes, avoiding future leakage.
- Host: What makes each pair fair?
- Builder: On the same commit or PR and test environment, record the proposed set before outcomes. Keep retest-all CI running; do not skip tests or gate merges.
- Host: What evidence should we keep apart?
- Builder: Compare omitted-test failures per test or run, affected changes, and unique or missed regressions and severity. Record actual runner minutes, wall-clock and selector overhead separately.
- Host: Do predictions tell us what we saved?
- Builder: No. Predicted gross savings are estimates; the skipped-test counterfactual runtime was not directly observed in shadow mode.

#### Reading

[{"type":"text","text":"This is a proposed measurement methodology, not an existing data set or validated result. Different studies use different populations, labels, units and evaluation settings, so their results cannot validate a local workflow. Split chronologically: train on earlier history and evaluate later holdout changes without future information. For each same commit or PR and test environment, record the selector's proposed set before outcomes are available. Keep retest-all CI running without skipping tests or gating merges; use its complete test results as observed labels and compare those results with the proposed set. Track omitted-test failures at the test/run unit, affected PRs or changes at the change unit, and unique or missed regressions and their severity at the regression unit. Separately record actual all-tests runner minutes, critical-path or wall-clock time, and selector overhead; estimate predicted gross savings separately. Shadow mode does not directly observe skipped-test counterfactual runtime and predictions alone do not establish actual savings. The proposed protocol is not attributed as a claim to any one paper."}]

#### Visualization

slide-type: diagram
techniques: swimlane, timeline
composition: sequential
animation: staged-transition

### A budget cannot veto the must-run rail {#synthetic-control}

#### Notes

illustrative

#### Summary

An illustrative policy toy always runs mandatory checks, runs all eligible tests when evidence is missing or ambiguous, and otherwise considers optional tests in categorical signal order within a synthetic budget. Required work and fallback may exceed that budget, with the overrun reported.

#### Keywords

synthetic policy, mandatory checks, conservative fallback, execution budget, test selection, categorical evidence, optional tests, budget overrun

#### Captions

- Host: What does a policy do when the budget is tight?
- Builder: In this synthetic toy, the mandatory rail always runs. Complete evidence orders optional tests; each runs only if it fits the remaining toy budget.
- Host: What if the evidence is missing or ambiguous?
- Builder: The conservative fallback runs every eligible test, even above budget. The board reports any overrun, including when mandatory work alone exceeds the budget.
- Host: Are those values evidence for a rollout?
- Builder: No. The names, signals, costs and budget are invented; this is neither measured data nor a production gh-aw implementation or a safety result.

#### Reading

[{"type":"text","text":"This synthetic policy toy illustrates a proposed rule, not a production gh-aw feature or a measured repository. Contract checks are mandatory and cost four invented units. Eligible optional Alpha costs three invented units and Beta costs two. Choose a toy budget of two, four, seven or nine units. With complete categorical evidence, the selected signal order is Alpha then Beta, or Beta then Alpha. Starting with mandatory work, examine each optional test in that order and run it only if its cost fits the remaining budget; otherwise defer it and continue. Missing or ambiguous evidence instead runs every eligible test, ignoring the budget as a selection limit. Mandatory work is never deferred. The displayed total reports any overrun, including when mandatory work alone exceeds budget. These invented values are not probabilities, research results, a scientific benchmark, live predictions, measured savings or evidence of safety. The previous slide proposes matched shadow evidence; the next addresses rollout. No paper is cited for these toy inputs or rules."}]

#### Visualization

slide-type: diagram
techniques: conditional-table, flow-diagram
composition: dashboard
animation: progressive-reveal, staged-transition
analytical-intent: intervention, flow
narrative-pattern: contextualization, contrast

### Graduate only on local evidence {#rollout-gate}

#### Summary

Propose a reversible path from Observe through Shadow and Prioritize to Optimize, with isolated Explore experiments. Local evidence and explicit approval precede optional-test deferral; no universal threshold is implied.

#### Keywords

rollout, observe, shadow, prioritize, optimize, explore, local evidence, risk budget, audit, rollback

#### Captions

- Host: How do we move from the toy policy to a real trial?
- Builder: Propose Observe, Shadow, Prioritize and Optimize as reversible stages. Explore stays isolated and never gates a merge.
- Host: What evidence comes before changing execution?
- Builder: Discover the complete suite and results inventory, capture predictions before outcomes, then evaluate a chronological holdout with adequate labels.
- Host: Does prioritizing skip tests?
- Builder: No. It only reorders; all tests still run, including required checks. Compare paired local missed and unique regression risk and net cost before considering optimization.
- Host: When can optional tests be deferred?
- Builder: Only in Optimize, after organization-approved risk budget and explicit local approval. Protect mandatory checks, audit randomly, and make the kill switch and rollback observable.
- Host: What stops the rollout?
- Builder: Missing, ambiguous or drifted evidence falls back to running all eligible tests. Stop or roll back for breached missed-failure, drift or telemetry guards. Owners set context-specific thresholds.

#### Reading

[{"type":"text","text":"This operating path is a proposal, not an implemented or validated gh-aw feature or a result from a paper. Observe discovers the complete test-suite and test-result inventory. Before Shadow, arrange to capture predictions before outcomes while retaining complete all-tests results. Shadow evaluates a chronological holdout with adequate labels without changing execution. Compare predictions and outcomes for the same local changes and environment, including missed and unique regressions and their severity, and distinguish net cost from predicted gross savings: skipped-test counterfactual runtime is not directly observed. Prioritize only reorders and still runs all tests, including required checks. Before Optimize, obtain an organization-approved risk budget and explicit local approval grounded in paired local evidence. Only Optimize may defer optional tests; mandatory checks remain protected. Missing, ambiguous or drifted evidence falls back conservatively to running all eligible tests. Use randomized audits and an observable kill switch and rollback. Every gate is reversible: stop or roll back if a missed-failure, drift or telemetry guard is breached. Owners define suitable thresholds for their own context; no single threshold applies universally. Explore is isolated and non-gating, not a bypass around graduation criteria. The preceding synthetic toy demonstrates invented mechanics, not evidence of readiness or performance."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: sequential
animation: none
analytical-intent: flow, resilience
narrative-pattern: journey, contextualization

### Finale {#finale-band}

#### Summary

On the stalled pull request’s next run, change what we record, not which tests run. Log the proposed skips before results arrive, then check them against the full suite.

#### Keywords

stalled pull request, next CI run, shadow evaluation, proposed skips, full suite

#### Captions

- Host: Remember the test we wanted to skip on that stalled PR? Do we run it this time?
- Builder: Yes. Run every test. Before results come in, log which tests the selector would skip. Then check whether any of those tests failed.

### Prototype the measurement first {#finale}

#### Summary

Prototype the measurement first. Change selection only when local evidence shows worthwhile cost reduction within an approved missed-failure budget—and fallback still works.

#### Keywords

measurement, local evidence, cost reduction, missed-failure budget, fallback, selection

#### Captions

- Host: What should we do next?
- Builder: Prototype the measurement first. Change selection only when local evidence shows worthwhile cost reduction within an approved missed-failure budget—and fallback still works.

#### Reading

[{"type":"text","text":"This is a synthesis recommendation for a prospective local trial, not an experimental result. The studies do not establish this proposal's performance or safety, and gh-aw is not claimed to implement it."}]

#### Visualization

slide-type: concept
techniques: illustration
composition: single
animation: none
