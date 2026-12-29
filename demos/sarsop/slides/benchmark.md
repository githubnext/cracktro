### Three go left. Which goes right? {#benchmark}

#### Summary

Pick which of four tasks went against the timing pattern at similar reported reward. Three tickets move left for SARSOP; only Rock Sample (7,8) goes right: masked HSVI2 took 250 s to SARSOP’s 400 s at the same reported mean of 21.27. The separate matched-time reward comparisons are in Reading and Show the math. No uniform speedup, and no independent rerun.

#### Keywords

SARSOP, benchmark, Table I, Rock Sample, HSVI2, α-vector masking, planning time, timing exception, prediction, task direction, matched time, reward, confidence interval, pruning neighborhood, delta

#### Captions

- A pruning proof tells you what you can skip, not which solver will finish sooner. At similar reported reward, which one of these four tasks goes the other way?
- Rock Sample alone goes right. The authors point to masking: the rover’s position is known, and the rocks’ states are independent. Equal reported means don’t prove equivalence.

#### Steps

- Sort the four tasks by which solver took less planning time at similar reported reward. Three go left: SARSOP vs HSVI2 took 72 vs 720 s in Underwater Navigation, 8 vs 60 s in Grasping, and 960 vs 2,880 s in Homecare. Only Rock Sample (7,8) goes right: masked HSVI2 took 250 s and SARSOP 400 s; both reported 21.27 mean reward, with 95% reward interval half-widths of ±0.09 and ±0.13 respectively. Table I, PDF p. 8.

#### Reading

[
  {"type":"text","text":"Four task tickets start in the center. Pick the exception or advance without picking. Three sort left toward SARSOP; only Rock Sample (7,8) sorts right toward HSVI2. Left and right indicate which solver took less planning time, not the size of the difference. Masked HSVI2 reported 21.27 ± 0.09 at 250 s, and SARSOP reported 21.27 ± 0.13 at 400 s: 150 fewer seconds at the same reported mean, not proof of equivalent policies. The authors attribute the reversal to α-vector masking, which computes only selected vector entries and is aided by the fully observed rover position and independent rock states. Without masking, HSVI2 reported 18.98 ± 0.09 at 400 s (PDF p. 8, below Table I)."},
  {"type":"text","text":"At similar reported mean reward SARSOP took 72 vs 720 s on Underwater Navigation, 8 vs 60 s on Grasping, and 960 vs 2,880 s on Homecare. A separate question holds planning time fixed: SARSOP reported higher means in Integrated Exploration (5,400 s each) and Tag (6 s each). The extra HSVI2 rows are at the two-hour cutoff, not matched-time comparisons against SARSOP. Higher reward is better within a task; do not compare reward magnitudes across tasks."},
  {"type":"table","caption":"RSS 2008 Table I (PDF p. 8): exact reported values, with million-scaled rewards converted to base units","columns":["Task","States","Actions","Observations","Solver","Solver seconds","Estimated mean reward","95% CI half-width"],"rows":[
    ["Underwater Navigation","2653","6","103","SARSOP","72","722.59","1.30"],
    ["Underwater Navigation","2653","6","103","HSVI2","720","721.45","0.75"],
    ["Grasping","1253","6","96","SARSOP","8","320.00","0.16"],
    ["Grasping","1253","6","96","HSVI2","60","319.88","0.14"],
    ["Integrated Exploration","15517","8","1015","SARSOP","5400","1580000","30000"],
    ["Integrated Exploration","15517","8","1015","HSVI2","5400","1410000","20000"],
    ["Integrated Exploration","15517","8","1015","HSVI2","7200","1430000","20000"],
    ["Rock Sample (7,8)","12545","13","2","SARSOP","400","21.27","0.13"],
    ["Rock Sample (7,8)","12545","13","2","HSVI2","250","21.27","0.09"],
    ["Tag","870","5","30","SARSOP","6","-6.13","0.12"],
    ["Tag","870","5","30","HSVI2","6","-7.43","0.11"],
    ["Tag","870","5","30","HSVI2","7200","-6.40","0.10"],
    ["Homecare","5408","9","928","SARSOP","960","16.86","0.45"],
    ["Homecare","5408","9","928","HSVI2","2880","16.88","0.37"]
  ]},
  {"type":"text","text":"The authors used preliminary runs to choose approximate reward targets, then simulated the computed policies to estimate their expected total reward (PDF p. 7, §IV-B–C). The reported 95% confidence intervals are for reward, not computation times or between-solver differences. Similar rewards are descriptive, not a test of equivalence. These are the paper’s results, not an independent reproduction or a run of the later APPL repository."},
  {"type":"text","text":"The setup (PDF p. 7, §IV-B) assigns a pruning neighborhood δ of 10⁻² to Rock Sample and Homecare and 10⁻⁴ to the rest, calling those two the largest. Table I’s state counts rank Integrated Exploration (15,517), Rock Sample (12,545), and Homecare (5,408) in that order. This discrepancy does not establish corrected settings."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, reveal
techniques: custom:direction-ledger, big-number
composition: juxtaposed
animation: staged-transition
devices: predict-reveal, direct-labels, evidence-drill

#### Bibliography

- ref: sarsop-2008
  role: data-source
  claim: Table I reports similar rewards sooner for SARSOP on three tasks, higher means at matched times on two, and a reversal on Rock Sample at the same reported mean.
  locator: page 8, Table I
  note: Directional task ledger from tabulated values; horizontal position is categorical. Reward intervals do not quantify timing uncertainty. No new measurements.
  display: footer
- ref: sarsop-2008
  role: supporting
  claim: The authors attribute Rock Sample’s reversal to HSVI2’s alpha-vector masking. Unmasked HSVI2 reported 18.98 ± 0.09 at 400 seconds.
  locator: page 8
  note: Results text immediately below Table I.
  display: footer
- ref: sarsop-2008
  role: methodology
  claim: Reward is estimated with policy simulations; the setup’s description of the two largest tasks differs from Table I’s state counts.
  locator: page 7
  note: Sections IV-B and IV-C; compare the state counts in Table I on PDF p. 8.
  display: footer

#### Evidence

data: research/table-i.tsv

#### Rank

total: 86.4
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: bc5f9f993c47
rubric: 3
ranked: 2026-12-29
why: A prediction bridges safe pruning and observed solver speed, then three tickets left and one right make the exception retrievable. The exact reward and timing evidence is visible together, but the question persists in the headline and the detached shared-mean strip splits focus on reveal.
fix: Anchor the times and reward directly to the lone Rock Sample ticket and make the revealed title name the counterexample.
