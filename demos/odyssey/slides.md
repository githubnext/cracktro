# Into the Radio Shadow

### Into the Radio Shadow {#title}

#### Summary

A 1997 mobile system explored how applications can stay useful when their shared link gets worse.

#### Keywords

Odyssey, mobile computing, SOSP 1997

#### Captions

- Imagine watching a video, fetching a web image, and issuing a voice command on the same portable computer. Then you turn a corner and lose most of the link.
- Odyssey asks which layer should notice the problem, and which layer should decide what to give up.

#### Reading

[{"type":"text","text":"This deck explains the Odyssey prototype by Brian D. Noble, M. Satyanarayanan, Dushyanth Narayanan, James Eric Tilton, Jason Flinn, and Kevin R. Walker. It examines an imagined walk, the system's adaptation loop, and the measurements the team reported at SOSP in 1997."}]

#### Visualization

slide-type: title
techniques: illustration
composition: single
animation: progressive-reveal

#### Bibliography

- ref: odyssey
  role: attribution
  locator: abstract
  display: footer

### A city block cuts the link {#radio-shadow}

#### Summary

Fidelity is how closely delivered data matches the reference; applications can trade particular dimensions of fidelity for usable service.

#### Keywords

radio shadow, fidelity, bandwidth

#### Captions

- A building can block the link, but it doesn't tell the laptop which action to take.
- A video player might prefer softer frames to missed deadlines. A browser can request a smaller image instead. They face the same constraint but value different outcomes.

#### Reading

[{"type":"text","text":"The walk is imagined. The paper's controlled experiments use 120 and 40 KB/s as high and low settings. Fidelity is application-specific: a picture can have less detail, a video can lose frame quality or frame rate, and a cached item can be less current. Lowering a dimension is only useful if it serves the application's goal."}]

#### Visualization

slide-type: concept
techniques: illustration
composition: single
animation: staged-transition

#### Bibliography

- ref: odyssey
  role: supporting
  claim: Mobility motivates application-specific fidelity tradeoffs; high and low rates are experimental settings.
  locator: sections 2.1–2.2
  note: Bandwidth settings appear in section 6.1.3, PDF page 6.
  display: footer

### Share the estimate, not the policy {#shared-signal}

#### Summary

Odyssey coordinates monitoring across applications without making all of them follow the same quality policy.

#### Keywords

viceroy, warden, upcall, architecture

#### Captions

- Applications register a range they can tolerate. The viceroy estimates which resources are available and notifies interested applications when the estimate exits that range.
- The application decides its response. A type-specific warden helps it request the data at the chosen fidelity.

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

### Each app sheds a different cost {#three-choices}

#### Summary

Video changes tracks, web images change compression, and speech recognition changes where it does the work.

#### Keywords

Xanim, Netscape, image distillation, speech recognition

#### Captions

- The video player aims to keep its frame schedule; the browser aims to fetch an image within its time budget.
- Speech recognition has another lever: move part of the processing onto the client instead of doing it all remotely. Recognition quality is constant in the reported comparison.

#### Reading

[{"type":"text","text":"Xanim selects from differently encoded video tracks. The adapted Netscape setup uses a client component called the cellophane and a distillation server to request a more compressed image. The speech system switches between remote recognition and a hybrid mode that separates feature extraction from matching. These are decisions about three different workloads, not a universal quality slider."}]

#### Visualization

slide-type: diagram
techniques: illustration
composition: sequential
animation: staged-transition

#### Bibliography

- ref: odyssey
  role: implementation
  claim: The three Odyssey applications use distinct adaptation knobs.
  locator: figures 4–6
  display: footer

### A falling link is slower to detect {#agility}

#### Summary

Agility is how quickly and accurately estimates respond to changes in bandwidth supply or demand.

#### Keywords

agility, passive estimation, trace modulation, settling time

#### Captions

- The team replayed steps and short pulses using trace modulation. Odyssey does not receive the programmed capacity: it estimates capacity from traffic it can observe.
- When capacity falls during a transfer window, Odyssey has to wait longer for the sample that tells it about the drop. Another stream joining can also change the share a connection can expect.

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

### A brief dip leaves little time to adapt {#solo-trials}

#### Summary

Adaptive video and web usually improved the quality–performance tradeoff under the tested conditions; speech selected the best fixed option in this range.

#### Keywords

static baseline, frame drops, latency, fidelity

#### Captions

- The video result isn't uniformly better: a short bandwidth drop can leave the adaptive player looking much like fixed high-quality video.
- The adaptive browser stays near its 0.4-second goal. A brief rise tricks it into requesting a heavier image; the mean reaches 0.42 seconds on that trace.
- Adaptive speech matches the hybrid strategy. The ability to switch is not what makes it faster on these solo traces.

#### Reading

[{"type":"text","text":"At lower bandwidth the player could choose JPEG(50) to reduce late frames. On a short downward impulse, adaptive video dropped 14 frames on average versus 12 for fixed JPEG(99), within the reported trial variation. The adaptive browser stayed near its 0.4-second goal. The brief upward pulse was the only trace with a mean above that goal: 0.42 s (standard deviation 0.06 s). It retained more fidelity than the fastest fixed policies. Hybrid speech was the right choice across all four solo cases at 40 and 120 KB/s."}]

#### Visualization

slide-type: concept
techniques: illustration
composition: sequential
animation: staged-transition

#### Bibliography

- ref: odyssey
  role: data-source
  claim: Solo experiments have different outcomes, including exceptions for video and no adaptive advantage over fixed hybrid speech.
  locator: figures 10–12
  display: footer

#### Evidence

docs: refresh/odyssey-paper.md

### Odyssey traded video detail for fewer drops {#contention}

#### Summary

When three apps shared a 15-minute synthetic link trace, Odyssey traded lower video fidelity for fewer dropped frames than either baseline. Its mean web image fetch-and-display time improved but still missed the 0.4-second target from the solo trials.

#### Keywords

contention, shared estimation, video fidelity, dropped frames, web latency, laissez-faire, blind optimism

#### Captions

- Why isn't a capacity estimate enough to pick an image size?
- It tells you what the pipe can carry in total, not what's left for you once your neighbors start sending. Ask which details you can afford to lose first.

#### Steps

- Compare the three policies by where they land on both video axes. Odyssey dropped the fewest frames at the lowest video fidelity.
- Switch to the separate web time scale. Odyssey's 0.54-second mean was fastest, but it landed past the 0.4-second solo target.

#### Reading

[{"type":"text","text":"The authors compare Odyssey, laissez-faire estimates made independently per application, and blind optimism based on theoretical link bandwidth. Video drops are 1,018 / 2,249 / 5,320, with fidelity 0.25 / 0.39 / 0.80. Web latency is 0.54 / 0.95 / 1.20 seconds, with fidelity 0.47 / 0.93 / 1.00. Speech latency is 1.00 / 1.21 / 1.26 seconds. Each number is the mean of five trials. Video and web fidelity are on different application-specific scales; the paper reports their standard deviations and those of the performance measures in Figure 14."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: scatter-plot, bar-chart
composition: juxtaposed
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

### Let each app choose what to trim {#takeaway}

#### Summary

Coordinate the shared constraint; leave the degradation decision with the application that knows what matters.

#### Keywords

adaptation policy, transfer exercise, call, map

#### Captions

- Suppose a call and a map compete for a suddenly weaker link. What should the runtime tell them both, and what should it never decide for both?
- Share an estimate that accounts for competing demand. Then let the call protect audibility and the map cut expendable detail. That is a design principle, not a measured result for these apps.

#### Reading

[{"type":"text","text":"Transfer exercise: the coordinator estimates how much bandwidth is available to each workload and signals material changes. The call might preserve speech intelligibility at the expense of video clarity, while the map might defer high-resolution tiles. These are hypothetical choices. Odyssey's experiments support the design split under their workload, not a guarantee of modern app behavior."}]

#### Visualization

slide-type: guide
techniques: illustration
composition: sequential
animation: progressive-reveal

#### Bibliography

- ref: odyssey
  role: design-inspiration
  claim: The exercise applies Odyssey's distinction between resource management and adaptation policy to a new case.
  locator: sections 3–4
  display: footer
