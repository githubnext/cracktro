### Find your position or check the crossing {#four-worlds}

#### Summary

Two navigation decisions make the contrast concrete: reach a border beacon to locate yourself on a known map, or weigh a shortcut whose bridge may be damaged. Grasping and Homecare extend the contrast to contact sensing and tracking a moving person. All four examples are from simulation.

#### Keywords

underwater navigation, border beacons, bridge damage, detour, grasping, contact sensing, integrated exploration, homecare, partial observability, robot pose, map uncertainty, moving target, movement cost

#### Captions

- Both robots need to get somewhere. What should each find out before choosing a route?
- Underwater, reach a border beacon to fix your position before navigating past rocks. On the flood-damaged map, even knowing your position doesn’t tell you which bridge works.
- Does that distinction still hold when the robot isn’t choosing a route across a map?
- Touch helps the gripper locate itself on a known block. In Homecare, staying close helps track a moving person, but following them means more moves.

#### Steps

- Reach a top or bottom border beacon to fix the vehicle’s position before navigating around known rocks.
- A possibly flood-damaged bridge offers a shortcut if passable. The longer route avoids that uncertain crossing.
- In grasping, use contact at the tips and sides of two fingers to locate the gripper relative to a known block.
- In Homecare, stay within sensing range of a moving person to track them and respond in time, while limiting movement cost.

#### Reading

[
  {"type":"text","text":"These are original, simplified schematics of simulated tasks. Their marks and routes are not to scale, not solver trajectories, and not records of hardware trials. A highlight shows one possible action or observation, not an outcome measured by the paper."},
  {"type":"table","caption":"What’s hidden, and what can the robot do?","columns":["Task","What matters next"],"rows":[["Underwater navigation (Fig. 3a)","On a static, known map, the vehicle can localize itself only at the top or bottom border using beacons, then navigate around rocks near the right-hand goals. The benchmark grid is 51 × 52; neither the paper’s reduced 11 × 12 map nor this drawing depicts the full grid."],["Integrated exploration (Fig. 3c)","The environment is static but the map is uncertain, moves have uncertain results, and the robot can localize at some locations. Flood damage leaves at most two bridges usable. The schematic shows just one possible shortcut; the longer routes remain alternatives."],["Grasping (Fig. 3b)","On a static, known map, sensors at the tips and sides of two fingers help locate the gripper relative to a known stepped block. The arm makes guarded moves and aims to straddle the block."],["Homecare (Fig. 3d)","The person can pause or move along a fixed path. The robot observes the person’s position only at close range; staying close helps it track the person and arrive before a call expires, but movement has a cost. The paper motivates moving less by citing power consumption; the schematic shows no power data."]]},
  {"type":"text","text":"The four tasks produce different possible observations. The next slide asks which unresolved successors are worth exploring."}
]

#### Visualization

slide-type: diagram
analytical-intent: uncertainty, comparison
narrative-pattern: contrast
techniques: illustration, flow-diagram
composition: juxtaposed
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: sarsop-2008
  role: supporting
  claim: Four simulated robotics tasks illustrate uncertainty about robot pose, map state, or a moving target.
  locator: section IV-A
  note: Fig. 3a–d (PDF p. 6); the task descriptions continue on p. 7. The underwater benchmark uses a 51 × 52 grid. The diagrams are original, simplified schematics, not recorded trajectories or hardware evidence.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: ecd8e4f69100
rubric: 3
ranked: 2026-12-28
why: The matched beacon fix and uncertain crossing distinguish robot pose from map state; the two compact transfer cases reduce focus at the end. The marked 51 × 52 is a labeled simulated grid size, not a result.
fix: Keep the two lead navigation images dominant when revealing the transfer cases.
