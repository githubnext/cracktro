# Into the Radio Shadow

### In the radio shadow, each app decides what to give up {#title}

#### Summary

Odyssey, a 1997 mobile system, lets each app decide what to sacrifice when its shared link weakens.

#### Keywords

Odyssey, mobile computing, SOSP 1997

#### Captions

- You turn a corner with a video running, a picture loading, and a voice command to send. They all have to get through the same weakening link.
- What counts as a good compromise depends on the job: a blurrier image can still be useful, but a voice command has to keep its meaning.

#### Reading

[{"type":"text","text":"This deck explains the Odyssey prototype by Brian D. Noble, M. Satyanarayanan, Dushyanth Narayanan, James Eric Tilton, Jason Flinn, and Kevin R. Walker. It examines an imagined walk, the system's adaptation loop, and the measurements the team reported at SOSP in 1997."}]

#### Visualization

slide-type: title
techniques: illustration
composition: single
animation: custom:route-crossing

#### Bibliography

- ref: odyssey
  role: attribution
  locator: abstract
  display: footer

#### Rank

total: 73.7
scores: thesis 2, arc 3, focus 2, encoding 2, evidence -, voice 2, memorability 2
fingerprint: 4eb39f6b768d
rubric: 3
ranked: 2026-12-23
why: Heading is an evocative label; the finding (each app decides what to give up) lives only in the subtitle.
fix: Hero illustration with one moving mark: walk the laptop into the red shadow as its waveform flattens; title "In the radio shadow, each app decides what to give up".

### Each app pays for the shadow differently {#radio-shadow}

#### Summary

An imagined walk uses Odyssey's high and low experiment settings to show one link weakening and recovering. All apps face the same bandwidth constraint, but each can trade a different dimension of fidelity (how closely delivered data matches the original) to keep its service useful.

#### Keywords

radio shadow, available bandwidth, recovery, application fidelity

#### Captions

- Nothing in the radio says what to drop. A player racing frame deadlines and a page waiting on a picture value different things.
- When the link recovers, a question remains: who should notice the drop, and who should decide what to give up?

#### Steps

- The city block cuts the laptop's line of sight to the base station. Under this stop the zero-based bar drops from 120 to 40 KB/s beside a dashed outline of the missing bandwidth, and the same drop costs each app something different: the video frames turn blocky, while the web page shows a smaller image inside the outline of the full one.
- The laptop clears the shadow and regains line of sight. The third column returns to 120 KB/s with full frames and a full image, so the three columns hold the whole walk and the shadow column keeps both sacrifices.

#### Reading

[{"type":"text","text":"The walk is imagined. The paper's controlled experiments use 120 and 40 KB/s as high and low settings. Fidelity is application-specific: a picture can have less detail, a video can lose frame quality or frame rate, and a cached item can be less current. Lowering a dimension is only useful if it serves the application's goal."}]

#### Visualization

slide-type: concept
techniques: illustration, bar-chart, small-multiples
composition: single
animation: staged-transition
devices: direct-labels
continuity: The opening walk makes the changing link tangible before the next slide separates the OS estimate from app policy.

#### Bibliography

- ref: odyssey
  role: supporting
  claim: Mobility motivates application-specific fidelity tradeoffs; high and low rates are experimental settings.
  locator: sections 2.1–2.2
  note: Bandwidth settings appear in section 6.1.3, PDF page 6.
  display: footer

#### Rank

total: 65.2
scores: thesis 1, arc 2, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: b7f81e74878a
rubric: 3
ranked: 2026-12-23
why: Thesis 1: "Bandwidth dips and then rebounds" describes the event; the point that apps make different sacrifices is only in the subtitle and captions and is never drawn.
fix: data-stories §8 before/after contrast with a small-multiples strip of video/web/speech lanes that each lose something different at the 40 KB/s dip; title "One link drops to a third; three apps make three different cuts".
### Odyssey signals the change; the app chooses the response {#shared-signal}

#### Summary

Odyssey coordinates monitoring across applications without making all of them follow the same quality policy.

#### Keywords

viceroy, warden, upcall, architecture

#### Captions

- Why not let each program measure for itself? A transfer reflects more than its own demand: competing apps are using the same link.
- And why not let the monitor choose the fix? It can see competition, but it doesn't know whether a program would rather wait or accept a lower-quality result.

#### Steps

- The estimate moves outside the app's registered range; Odyssey sends an upcall.
- The app chooses a response and issues a separate service request to its type-specific warden.

#### Reading

[{"type":"text","text":"The operating system has a view across competing applications. Each application knows which quality sacrifice makes sense. Odyssey assigns shared resource monitoring to the viceroy, type-specific operations to wardens, and the adaptation decision to the application. After an upcall, the app chooses its new fidelity and can register a revised range. Notifications are not reservations or guarantees. The architecture names several resources, but the prototype evaluated here manages network bandwidth."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: single
animation: progressive-reveal

#### Bibliography

- ref: odyssey
  role: implementation
  claim: Odyssey couples shared estimation and notification with per-application decisions and per-type wardens.
  locator: figures 1–3
  display: footer

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 8df4a9cd72ca
review: c4711b80-30d2-49fc-86f8-c4df1e61ec30
rubric: 3
ranked: 2026-12-23
why: The needle and notification animate the range crossing and finish the handoff. The dark app box competes with the gauge, shared pipe styling suggests a split allocation despite the caveat, and captions mostly repeat range-crossing and warden labels.
fix: Use a flow diagram with different marks: a dashed notification on crossing the threshold and a separate solid service request. Title: Odyssey signals the change; the app chooses the response.

### Video and Web cut bytes; speech moves work {#three-choices}

#### Summary

On one weak link, Xanim switches to a lower-detail track, Netscape requests a more compressed image, and Janus moves feature extraction to the laptop so features cross instead of the raw utterance.

#### Keywords

Xanim, Netscape, image distillation, Janus, feature extraction

#### Captions

- These apps don't face the same trade-off. The video player has to keep its frame schedule, so it asks the server for a cheaper track.
- Netscape's source code was not publicly available, so a client-side proxy asks the distiller for a more compressed copy of the same picture.
- Speech does not have to give up accuracy. It spends laptop CPU on the first recognition phase, so the smaller result crosses the link instead of the raw utterance; the reported comparison held recognition quality constant.

#### Steps

- Xanim moves from the high-detail track to the lower-detail track, and its frames fit through the link.
- Netscape requests a more compressed image. The image keeps its size while its encoded payload shrinks schematically to fit.
- Janus moves feature extraction from the server to the laptop. Features cross the link instead of the raw utterance, and the server still handles matching.

#### Reading

[{"type":"text","text":"Xanim selects from differently encoded video tracks. The adapted Netscape setup uses a client component called the cellophane and a distillation server to request a more compressed image. The speech warden decides whether to run the first recognition phase on the laptop or ship the larger raw utterance to the server; in hybrid mode the server receives the processed utterance and still does matching. These are decisions about three different workloads, not a universal quality slider."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, illustration
composition: sequential
animation: staged-transition

#### Bibliography

- ref: odyssey
  role: implementation
  claim: The three Odyssey applications use distinct adaptation knobs.
  locator: figures 4–6
  display: footer

#### Rank

total: 78.8
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 2, voice 2, memorability 2
fingerprint: 89d5d7b4e87b
rubric: 3
ranked: 2026-12-23
why: The action title describes the adapted state, but the opening still shows three oversized baseline payloads. The shared gate, reversed speech direction, and three moving steps explain the split well. The final row highlight dims the other cases, the not-to-scale prototype claim lacks test conditions, and the opening caption overstates the evidence by declaring one knob would fail all three apps.
fix: Use a staged flow diagram: establish the oversized baseline, then land 'Video and Web send less; speech moves extraction to the laptop.' Restore contrast to all three payloads in the final hold.

### A bandwidth drop takes longer to detect than a rise {#agility}

#### Summary

In Odyssey's step trials, the passive estimator noticed a rise almost immediately but took longer to respond to a drop.

#### Keywords

agility, passive estimation, trace modulation, settling time

#### Captions

- The team programmed changes with trace modulation. The estimator didn't get a copy of that schedule; it had to infer the change from ordinary transfers.
- A late packet is part of the evidence, but only once it arrives. In a separate pulse trial, the brief dip ended before the estimate had settled.

#### Steps

- The delayed final packet arrives, completing the transfer window and yielding a new throughput sample.
- Figure 8 compares the almost-immediate rise detection with the 2.0-second drop settling time on a separate timeline.

#### Reading

[{"type":"text","text":"Figure 7 defines step-up, step-down, impulse-up, and impulse-down inputs. In Figure 8 the step up is detected almost immediately, the step down settles in 2.0 seconds, and the brief downward pulse ends before the estimate settles. In Figure 9 the authors start a second stream at 30 seconds; demand transients are more pronounced at higher attempted utilization, with the full-utilization case taking almost five seconds to settle back to nominal. These timings describe the tested setup, not guaranteed notification bounds."}]

#### Visualization

slide-type: diagram
techniques: line-chart
composition: sequential
animation: staged-transition

#### Bibliography

- ref: odyssey
  role: methodology
  claim: Trace modulation supplies repeatable bandwidth changes; passive observations create asymmetric response.
  locator: figures 7–9
  display: footer

#### Rank

total: 81.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 2
fingerprint: 9aec04456076
review: c4711b80-30d2-49fc-86f8-c4df1e61ec30
rubric: 3
ranked: 2026-12-23
why: The LAST packet makes detection delay tangible. Four small traces compete with it, and the measured 2.0 s looks like the duration of a schematic window. A source and not-a-bound caveat are present; trial count and settling criterion are not shown.
fix: Reveal the late packet first, then compare measured rise and fall on a separate aligned timeline. Title: A bandwidth drop takes longer to detect than a rise.

### Adapting did not cut video drops in the brief dip {#solo-trials}

#### Summary

On the brief downward bandwidth pulse, adaptive video and fixed JPEG(99) dropped about as many frames: 14 versus 12 per trial on average. The trial-to-trial spread was larger than the difference between the means.

#### Keywords

solo video, downward pulse, frame deadline, fixed JPEG(99), trial variation, show evidence

#### Captions

- The last slide showed why a falling link takes time to notice. Why test a short interruption as well as a sustained drop?
- Odyssey could request coarser JPEG(50) frames instead of holding JPEG(99). It mostly stayed put in the short dip: a fallback only helps if there's time to use it.

#### Reading

[{"type":"text","text":"At lower bandwidth the player could choose JPEG(50) to reduce late frames. On the downward impulse in Figure 10, adaptive video dropped 14 frames on average (standard deviation 6.5) versus 12 (standard deviation 5.7) for fixed JPEG(99). The whiskers show variation across trials, not confidence intervals. The motion at the playback deadline is schematic, not reconstructed timing. Other solo results: in Figure 11 the brief upward pulse was the only trace with a web mean above the 0.4-second goal: 0.42 s (standard deviation 0.06 s). The adaptive browser retained more fidelity than the fastest fixed policies. In Figure 12, adaptive speech matched always-hybrid across all four solo traces at 40 and 120 KB/s."}]

#### Visualization

slide-type: data
techniques: interval-plot, dot-plot, illustration
composition: juxtaposed
animation: staged-transition
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, reveal

#### Bibliography

- ref: odyssey
  role: data-source
  claim: Solo experiments have different outcomes, including exceptions for video and no adaptive advantage over fixed hybrid speech.
  locator: figures 10–12
  display: footer

#### Evidence

docs: refresh/odyssey-paper.md

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 788458df4cbe
rubric: 3
ranked: 2026-12-23
why: The headline states the observed outcome for the brief dip. A film frame crosses into the drop zone as the 14-vs-12 means and overlapping SD whiskers appear. The drop zone competes with the plot; the citation, fixed baseline and SD legend are visible, but trial count and dip duration are not.
fix: Use a contrast-and-reveal interval plot titled 'Adaptive video averaged 14 drops versus 12 for fixed quality.' As the plot lands, mute the deadline schematic and show trial count if reported.

### Odyssey cut detail and dropped fewer frames {#contention}

#### Summary

On the same 15-minute synthetic link trace with three apps, Odyssey estimated each app's share and traded lower video fidelity for fewer dropped frames than either baseline. Its mean web image fetch-and-display time was fastest but still missed the 0.4-second solo target.

#### Keywords

contention, shared estimation, video fidelity, dropped frames, web latency, laissez-faire, blind optimism

#### Captions

- Why not tell every app the full link rate and let it work from there?
- That rate doesn't account for what its neighbors are sending. Lower detail helped keep frames arriving, but even the smaller web image missed its display target.

#### Steps

- The film strips illustrate detail while a common-scale bar chart shows frame drops. Odyssey pairs the lowest fidelity with the shortest drop bar.
- The web ruler shows a separate trade-off: Odyssey's 0.54-second mean was fastest at the lowest web fidelity, but it missed the 0.4-second solo target.

#### Reading

[{"type":"text","text":"The authors compare Odyssey, laissez-faire estimates made independently per application, and blind optimism based on theoretical link bandwidth. Video drops are 1,018 / 2,249 / 5,320, with fidelity 0.25 / 0.39 / 0.80. Web latency is 0.54 / 0.95 / 1.20 seconds, with fidelity 0.47 / 0.93 / 1.00. Speech latency is 1.00 / 1.21 / 1.26 seconds. Each number is the mean of five trials. Video and web fidelity are on different application-specific scales; the paper reports their standard deviations and those of the performance measures in Figure 14."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart, illustration, dot-plot
composition: custom:film-comparison
animation: staged-transition
devices: direct-labels, reference-line

#### Bibliography

- ref: odyssey
  role: data-source
  claim: Shared estimation reduced frame drops and latency at the expense of video and web fidelity on the tested concurrent workload.
  locator: figures 13–14
  display: footer

#### Evidence

docs: refresh/odyssey-paper.md

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: ab5d66d4807e
rubric: 3
ranked: 2026-12-23
why: The coarsest film frame aligns with the shortest drop bar; the next reveal shows the web speed/detail trade-off and the missed solo target. The input is visibly synthetic and the results name the source, five trials and prototype, but there is no dedicated Show evidence control. The trace and web strip compete with the main comparison in the final hold.
fix: Use a focus-and-context reveal titled 'Odyssey traded video detail for fewer drops.' Subdue the setup trace as the bars arrive, then spotlight the web target miss and expose the underlying measurements.

### The OS estimates; apps decide {#takeaway}

#### Summary

When the OS shares a lower bandwidth estimate, the call can lower its bitrate to stay live, while the map can keep its overview and defer the detailed tiles. The estimate informs both decisions without making either one.

#### Keywords

bandwidth estimation, adaptation policy, shared link, audio bitrate, map tiles

#### Captions

- If you maintain the OS but not the apps, what can't you tell from the link alone?
- You can't tell which sacrifice a user will notice first. A gap in conversation matters immediately; street detail can arrive when the person zooms in.

#### Steps

- The call sheds audio bytes in the same time window without breaking its waveform. The map slides its detailed tiles into a later queue while the route stays put.

#### Reading

[{"type":"text","text":"Hypothetical design exercise: the OS shares a bandwidth estimate, not a reservation or an adaptation policy. The live call can choose a lower audio bitrate to stay live. The map can choose to defer detailed tiles and preserve the overview. These are design choices, not measured outcomes for these apps."}]

#### Visualization

slide-type: guide
techniques: illustration
composition: custom:cut-line
animation: staged-transition

#### Bibliography

- ref: odyssey
  role: design-inspiration
  claim: The exercise applies Odyssey's distinction between resource management and adaptation policy to a new case.
  locator: sections 3–4
  display: footer

#### Rank

total: 89.5
scores: thesis 3, arc 3, focus 3, encoding 2, evidence -, voice 3, memorability 2
fingerprint: 1cf6c3706b63
rubric: 3
ranked: 2026-12-23
why: One shared cut line connects the room prompt to two app-specific decisions; the map clearly keeps the route and defers the detail tiles. Nine equal-size audio blocks become five in the same time window, which can read as fewer or lost updates rather than a lower bitrate at unchanged cadence. The example is explicitly hypothetical.
fix: Use a before/after cut-line comparison with equally spaced audio blocks that shrink in place while map tiles move to the deferred tray. Action title: 'The OS shares the estimate; each app chooses what to cut.'
